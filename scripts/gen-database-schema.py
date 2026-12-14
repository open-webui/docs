#!/usr/bin/env python3
"""Regenerate the table reference in docs/reference/database-schema.md.

Reads the SQLAlchemy model classes in backend/open_webui/models/ of an
open-webui checkout with ``ast`` (nothing is imported, so no dependencies are
needed) and rewrites the part of the page between the BEGIN GENERATED and
END GENERATED markers. Descriptions and per-table notes come from
scripts/database-schema-notes.json, keyed by table and column name.

Usage:
    python3 scripts/gen-database-schema.py [path/to/open-webui]

The path defaults to ../open-webui next to this docs repository. Tables or
columns that have no entry in the notes file are printed so they can be
described there.
"""

# Only use stdlib to avoid needing to install dependencies
import ast
import json
import sys
from pathlib import Path

DOCS_ROOT = Path(__file__).resolve().parent.parent
PAGE = DOCS_ROOT / 'docs' / 'reference' / 'database-schema.md'
NOTES = Path(__file__).resolve().parent / 'database-schema-notes.json'
BEGIN = '{/* BEGIN GENERATED: run scripts/gen-database-schema.py, do not edit by hand */}'
END = '{/* END GENERATED */}'

TYPE_NAMES = {'JSONField': 'JSON (text)'}


def literal(node):
    """Render a default value the way it reads in SQL docs."""
    if isinstance(node, ast.Constant):
        if isinstance(node.value, bool):
            return 'true' if node.value else 'false'
        if isinstance(node.value, str):
            return f"'{node.value}'"
        return repr(node.value)
    if isinstance(node, ast.Call):  # e.g. sqlalchemy.true()
        return ast.unparse(node.func).split('.')[-1]
    return ast.unparse(node)


def kwarg(call, name):
    for kw in call.keywords:
        if kw.arg == name:
            return kw.value
    return None


def is_true(node):
    return isinstance(node, ast.Constant) and node.value is True


def parse_column(name, call):
    args = list(call.args)
    if args and isinstance(args[0], ast.Constant) and isinstance(args[0].value, str):
        name = args.pop(0).value
    type_node = args.pop(0) if args else kwarg(call, 'type_')
    col_type = ast.unparse(type_node) if type_node is not None else '?'
    if col_type.endswith('()'):
        col_type = col_type[:-2]
    col_type = TYPE_NAMES.get(col_type, col_type)

    primary = is_true(kwarg(call, 'primary_key'))
    nullable_node = kwarg(call, 'nullable')
    nullable = (not primary) if nullable_node is None else bool(nullable_node.value)

    parts = []
    if primary:
        parts.append('primary key')
    elif not nullable:
        parts.append('not null')
    else:
        parts.append('nullable')
    if is_true(kwarg(call, 'unique')) and not primary:
        parts.append('unique')
    if is_true(kwarg(call, 'index')):
        parts.append('indexed')
    for fk in args:
        if isinstance(fk, ast.Call) and ast.unparse(fk.func).endswith('ForeignKey'):
            target = fk.args[0].value if fk.args else '?'
            text = f'FK `{target}`'
            ondelete = kwarg(fk, 'ondelete')
            if ondelete is not None:
                text += f', on delete {ondelete.value.lower()}'
            parts.append(text)
    for key in ('default', 'server_default'):
        value = kwarg(call, key)
        if value is not None:
            parts.append(f'default `{literal(value)}`')
            break
    return {'name': name, 'type': col_type, 'constraints': ', '.join(parts)}


def index_column(node):
    """A column name, or an expression such as ``updated_at.desc()``."""
    if isinstance(node, ast.Constant):
        return str(node.value)
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
        return f'{ast.unparse(node.func.value)} {node.func.attr.upper()}'
    return ast.unparse(node)


def parse_table_args(node):
    """Return composite keys, unique constraints and indexes from __table_args__."""
    items = node.elts if isinstance(node, ast.Tuple) else [node]
    out = []
    for item in items:
        if not isinstance(item, ast.Call):
            continue
        kind = ast.unparse(item.func).split('.')[-1]
        cols = [index_column(a) for a in item.args]
        if kind == 'Index':
            label = 'unique index' if is_true(kwarg(item, 'unique')) else 'index'
            where = ' (partial)' if kwarg(item, 'sqlite_where') or kwarg(item, 'postgresql_where') else ''
            out.append(f"{label} `{cols[0]}` on ({', '.join(cols[1:])}){where}")
        elif kind == 'UniqueConstraint':
            out.append(f"unique ({', '.join(cols)})")
        elif kind == 'PrimaryKeyConstraint':
            out.append(f"primary key ({', '.join(cols)})")
    return out


def parse_models(models_dir):
    tables = {}
    for path in sorted(models_dir.glob('*.py')):
        tree = ast.parse(path.read_text(), filename=str(path))
        for cls in ast.walk(tree):
            if not isinstance(cls, ast.ClassDef):
                continue
            if not any(ast.unparse(b) == 'Base' for b in cls.bases):
                continue
            name, columns, keys = None, [], []
            for stmt in cls.body:
                if isinstance(stmt, ast.Assign):
                    target, value = stmt.targets[0], stmt.value
                elif isinstance(stmt, ast.AnnAssign) and stmt.value is not None:
                    target, value = stmt.target, stmt.value
                else:
                    continue
                if not isinstance(target, ast.Name):
                    continue
                if target.id == '__tablename__':
                    name = value.value
                elif target.id == '__table_args__':
                    keys = parse_table_args(value)
                elif isinstance(value, ast.Call) and ast.unparse(value.func).split('.')[-1] == 'Column':
                    columns.append(parse_column(target.id, value))
            if name:
                tables[name] = {'file': path.name, 'columns': columns, 'keys': keys}
    return tables


def cell(text):
    return (text or '').replace('|', '\\|').replace('\n', ' ')


def render(tables, notes):
    missing = []
    out = []
    for name in sorted(tables):
        table = tables[name]
        note = notes.get(name, {})
        if not note:
            missing.append(name)
        out.append(f'### {name}\n')
        intro = ' '.join(t for t in (note.get('summary', ''), note.get('intro', '')) if t)
        if intro:
            out.append(intro + '\n')
        out.append('| Column | Type | Constraints | Description |')
        out.append('| --- | --- | --- | --- |')
        descriptions = note.get('columns', {})
        for col in table['columns']:
            if col['name'] not in descriptions:
                missing.append(f"{name}.{col['name']}")
            desc = descriptions.get(col['name'], '')
            out.append(f"| {col['name']} | {col['type']} | {col['constraints']} | {cell(desc)} |")
        out.append('')
        if table['keys']:
            out.append('Keys and indexes: ' + '; '.join(table['keys']) + '.\n')
        if note.get('notes'):
            out.append(note['notes'].strip() + '\n')
        out.append(f"Model: `backend/open_webui/models/{table['file']}`\n")
    return '\n'.join(out).rstrip() + '\n', missing


def main():
    repo = Path(sys.argv[1]) if len(sys.argv) > 1 else DOCS_ROOT.parent / 'open-webui'
    models_dir = repo / 'backend' / 'open_webui' / 'models'
    if not models_dir.is_dir():
        sys.exit(f'No models directory at {models_dir}')

    tables = parse_models(models_dir)
    notes = json.loads(NOTES.read_text())['tables']
    body, missing = render(tables, notes)

    page = PAGE.read_text()
    if BEGIN not in page or END not in page:
        sys.exit(f'Markers not found in {PAGE}')
    head, rest = page.split(BEGIN, 1)
    _, tail = rest.split(END, 1)
    PAGE.write_text(f'{head}{BEGIN}\n\n{body}\n{END}{tail}')

    print(f'Wrote {len(tables)} tables to {PAGE.relative_to(DOCS_ROOT)}')
    stale = sorted(set(notes) - set(tables))
    if stale:
        print('Notes for tables no longer in the models: ' + ', '.join(stale))
    if missing:
        print('Missing descriptions: ' + ', '.join(missing))


if __name__ == '__main__':
    main()

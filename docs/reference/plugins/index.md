---
title: "Plugin Development"
sidebar_position: 1
---

# Plugin Development

Open WebUI runs two kinds of Python plugin. A **Tool** is something the model decides to call. A **Function** changes Open WebUI itself: it adds a model, rewrites requests, puts a button under replies or reacts to server events. Both run inside the server process with full access, so read [Is it safe to install tools and functions?](/features/tools/#security) before giving anyone the right to create them. The editor formats Python code in your browser with Ruff on save and with `Ctrl+Shift+F` (`Cmd+Shift+F` on macOS).

```python
"""
title: Shout
description: Repeats text in capitals
version: 1.0.0
"""


class Tools:
    async def shout(self, text: str) -> str:
        """
        Repeat the text in capital letters.
        :param text: The text to repeat
        """
        return text.upper()
```

## Which kind should I write?

| You want to | Write | Class | Page |
| :--- | :--- | :--- | :--- |
| Give the model an ability it calls when it decides to | Tool | `Tools` | [Tools](/reference/plugins/tools) |
| Add a model, a provider or an agent to the model selector | Pipe | `Pipe` | [Functions: Pipe](/reference/plugins/functions#pipe) |
| Change every request or reply on its way through | Filter | `Filter` | [Functions: Filter](/reference/plugins/functions#filter) |
| Put a button under assistant messages | Action | `Action` | [Functions: Action](/reference/plugins/functions#action) |
| React to sign-ups, deletions, startup and other server events | Event | `Event` | [Functions: Event](/reference/plugins/functions#event) |

Tools live in **Workspace > Tools** and any user with the permission can create them. Functions live in **Settings > Functions** and only admins can create them. The arguments every type receives are in [Arguments & Valves](/reference/plugins/arguments-and-valves), and talking to the chat while you run is in [Events & Rich UI](/reference/plugins/events-and-ui). For the tools Open WebUI ships itself, see [Built-in Tools](/features/tools/built-in-tools).

## What goes in the file header?

A triple-quoted docstring holds the metadata, and the first line of the file must be the opening `"""` on its own. It is read line by line as `key: value` pairs, not as YAML: a key is letters and underscores, and the value is the rest of the line as plain text, so lists and multi-line values are not supported.

```python
"""
title: My Custom Function
author: your_name
author_url: https://github.com/your_name
description: One line about what the function does
funding_url: https://github.com/sponsors/your_name
version: 1.0.0
icon_url: https://example.com/icon.svg
required_open_webui_version: 0.9.0
requirements: httpx, beautifulsoup4
"""
```

| Field | Purpose |
| :--- | :--- |
| `title` | Fills the **Name** and **ID** fields on creation when they are still empty |
| `description` | Fills the **Description** field when it is still empty |
| `author` / `author_url` | Attribution |
| `funding_url` | Adds a **Support** button with a heart to the plugin's row |
| `version` | Shown as a version badge next to the name |
| `icon_url` | Icon of an action's button and of a filter's toggle (a hosted URL, not base64) |
| `required_open_webui_version` | The editor refuses to save on an older Open WebUI and says which version is needed |
| `requirements` | Comma-separated pip packages, see [External packages](#external-packages) |

The editor fills **Name**, **ID** and **Description** as you paste or type, never overwrites a value you entered, and does not re-derive them when you edit an existing plugin. The ID must be a valid Python identifier and is stored lowercased.

## How is the type detected?

A Tool must define a class named `Tools`. For a Function, Open WebUI checks the module for the names `Pipe`, `Filter`, `Action` and `Event`, in that order, and uses the first it finds. A file that defines both `Pipe` and `Filter` is a pipe, and a class named anything else, such as `ContentModerationFilter`, is not found at all: the save fails with `No Function class found in the module`.

## External packages {#external-packages}

List pip packages on the `requirements:` line. Saving runs `python -m pip install` for all of them at once, with the Python that runs Open WebUI. If pip fails, the save fails, and the server log shows `Error installing packages:` after pip's own output. The two usual causes are a standard-library module in the list (`smtplib`, `json`, `datetime`: keep the `import`, drop it from `requirements:`) and an environment without pip, as in some uv setups.

The installs run again after every restart. At startup Open WebUI installs the requirements of every active Function and every active Tool owned by an admin. A Tool owned by any other user is installed the first time it loads after the restart, and that chat waits for pip. Nothing is installed while [`ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS`](/reference/env-configuration#enable_pip_install_frontmatter_requirements) is `False` or [`OFFLINE_MODE`](/reference/env-configuration#offline_mode) is `True`, and the [Tool Sandbox](/features/tools/#tool-sandbox) rejects `requirements:` outright.

:::warning Install packages in the image for production
Every replica installs at startup, and with [`UVICORN_WORKERS`](/reference/env-configuration#uvicorn_workers) above 1 every worker installs into the same environment at once, so the concurrent pip runs crash with `AssertionError` (see [Multiple replicas](/troubleshooting/wont-start#function-dependency-install-crashes)). Set `ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS=False` and install at build time:

```dockerfile
FROM ghcr.io/open-webui/open-webui:main
RUN pip install --no-cache-dir python-docx beautifulsoup4
```
:::

Plugins that pin different versions of one package (`pandas==1.5.0` and `pandas==2.0.0`) install in no fixed order, and a pin that conflicts with Open WebUI's own dependencies can break Open WebUI. Move such code to an [OpenAPI tool server](/features/tools/openapi-servers), which has its own environment.

Rely only on packages you declare. Packages Open WebUI happens to install come and go between releases. `httpx` and `aiohttp` are safe to use without declaring them.

## Why must everything be `async def`? {#async-rules}

Every public method of `Tools` and the function hooks `pipe`, `pipes`, `inlet`, `request`, `stream`, `outlet`, `action` and `event` must be `async def` (an async generator is fine). `__init__`, the Valves classes and helpers whose names start with `_` can stay plain `def`.

When a plugin is saved, imported or loaded, Open WebUI rewrites a plain `def` of those methods to `async def` for you. It leaves a method alone when it has a decorator or is called as `self.<name>` anywhere in the class, because a caller would then receive a coroutine. If the file has a syntax error, or the rewrite would produce invalid code (a generator using `yield from` or returning a value), nothing in the file is converted. The load then fails with `Methods must be defined with async def:` followed by the method names.

`async def` alone does not make code non-blocking. A blocking call inside it stops the event loop, and every user's chat on that worker stalls with it. A tool that calls Open WebUI's own HTTP API with `requests` can end up waiting on the worker it blocks, and hangs until it times out.

- Use `httpx.AsyncClient` or `aiohttp` instead of `requests`.
- Run blocking work you cannot avoid in a thread: `result = await anyio.to_thread.run_sync(legacy_client.fetch, url)`.
- To read or change Open WebUI data, call the model classes (`from open_webui.models.chats import Chats`) instead of the HTTP API.

### Migrating a plugin from 0.8 {#migrating-from-0-8}

Open WebUI 0.9.0 moved the database layer to async SQLAlchemy. Every database-backed method on the model classes (`Users`, `Chats`, `Files`, `Models`, `Functions`, `Tools`, `Knowledges` and the rest) is a coroutine, and so is nearly every helper in `open_webui.utils.*` and `open_webui.retrieval.*` that reaches them. Without `await` you get a coroutine object, not your data.

```python
# 0.8
user = Users.get_user_by_id(user_id)

# 0.9
user = await Users.get_user_by_id(user_id)
```

Add `await` before every model call, then make each helper that now awaits something `async def` and await it in turn, up to the entry point. Code that opens its own session uses `get_async_db_context()` (or `get_async_db()`) with `async with`, and SQLAlchemy 2.0 style queries: `await db.execute(select(User).where(...))` then `.scalars().first()`, `.scalars().all()` or `.scalar_one()`. `get_db_context` is gone. `SessionLocal`, `get_db` and `get_session` still exist for startup and migrations only: calling them from a plugin blocks the loop and can deadlock against the async pool. A route dependency becomes `db: AsyncSession = Depends(get_async_session)`. `__event_emitter__` and `__event_call__` are awaited exactly as before.

## When a plugin fails to load {#when-a-plugin-fails-to-load}

Loading executes the file. It fails on a syntax error, a failing `import`, an exception while the class is constructed, a missing class, a failed `requirements` install, or a hook left synchronous.

- **Saving in the editor** runs the new code first. If it fails, the Python error shows in the editor, nothing is written and the saved version keeps running.
- **Outside the editor**, the code runs again whenever the module loads, for example after a restart. If that fails, Open WebUI switches the plugin off and logs `Error loading module: <id>: <the error>`. A package installed into the container by hand instead of through `requirements` is the usual cause, since it is gone after a restart. Fix the code and switch the plugin back on.

## What does the loader give my code? {#what-the-loader-gives-you}

One loader handles every type. It reads the source from the database, rewrites four import prefixes, `from utils`, `from apps`, `from main` and `from config`, to their `open_webui.` forms, and runs the file with `exec` in a fresh module named `function_<id>_<32 hex>` or `tool_<id>_<32 hex>`. On success the module is published in `sys.modules` under that name and the alias `function_<id>` (or `tool_<id>`), replacing the previous version. The module runs again only when its source changes.

The import rewrite is a plain substring replacement, so `from configparser import ConfigParser` becomes `from open_webui.configparser ...` and fails. Write `import configparser`, and avoid those four prefixes anywhere in the file.

Your code can reach:

- The whole `open_webui` package, the live FastAPI app as `__request__.app` (or `__app__` in Event functions), and `app.state`.
- The standard library and any package you declared.
- The [reserved arguments](/reference/plugins/arguments-and-valves) and the [events](/reference/plugins/events-and-ui) they let you send.

There is no sandbox, allowlist or capability system for Functions. Workspace Tools are the one exception, when the [Tool Sandbox](/reference/plugins/tools#writing-tools-for-the-tool-sandbox) is on.

`__name__` carries the random suffix. Inside a hook use the `__id__` argument (Pipes do not get it); at module level, strip it:

```python
import re

PLUGIN_ID = re.sub(r"^(?:function|tool)_|_[0-9a-f]{32}$", "", __name__)
```

### Useful patterns {#patterns}

- **Change the request's model dict.** The `__model__` a filter's `inlet` receives is the dict the rest of the request reads, so `__model__["provider"] = "llama.cpp"` changes how this request is handled.
- **Keep shared state** in `__request__.app.state.__dict__.setdefault("my_cache", {})`. It is shared across requests and plugins in the process and nothing namespaces it, so pick a unique key.
- **Serve your own page or API** with `app.add_api_route(...)` from the first hook that has the app, or from a `system.startup.completed` [Event function](/reference/plugins/functions#event). Guard against registering twice (`any(r.path == "/my/tool" for r in app.routes)`), since `add_api_route` accepts duplicates. A route returns JSON, HTML, JavaScript or a whole bundled app at its own URL, and it is **unauthenticated** unless you add a check.
- **Start a background task once per process** by setting a flag on `app.state` before `asyncio.create_task(...)`.
- **Run something once across replicas** with Open WebUI's Redis client:

```python
from open_webui.env import REDIS_KEY_PREFIX
from open_webui.utils.redis import get_redis_client

_redis = get_redis_client()


def run_once(key: str, ttl: int = 300) -> bool:
    if _redis is None:
        return True  # single process, nothing to coordinate
    return bool(_redis.set(f"{REDIS_KEY_PREFIX}:plugin:{key}", "1", nx=True, ex=ttl))
```

### Footguns {#footguns}

- **Disabling leaves the module loaded.** Imports, monkey-patches, background tasks and routes from module top level stay installed until the process restarts.
- **Monkey-patches collide.** Two plugins patching the same function, registering the same route or writing the same `app.state` key interfere in no fixed order. If you patched `process_chat_payload` or `generate_chat_completion` to see every provider call, use the filter [`request` hook](/reference/plugins/functions#filter-request) instead.
- **No concurrency control.** Async hooks interleave inside one process, so guard read-modify-write of shared state with an `asyncio.Lock`. Each replica has its own modules and `app.state`, so anything that must happen once globally happens once per replica unless you guard it with Redis.
- **Internal APIs are not stable.** Everything in `open_webui.*` outside the documented arguments and event types can change in any release, and a patch that breaks after an upgrade is yours to repair. A bug report against a code path your plugin patches cannot meet [Rule 5](/security/security-policy#reporting-guidelines), which requires the default configuration.

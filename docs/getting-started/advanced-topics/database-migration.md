---
sidebar_position: 8
title: "Database Migration"
description: Run Alembic database migrations by hand when Open WebUI's automatic migration fails, and recover from partial or failed migrations.
keywords: [alembic, migration, database, troubleshooting, sqlite, postgresql, docker]
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

Open WebUI runs its database migrations automatically on startup, so you rarely need this page. Run migrations by hand only when the startup log shows a migration error, an automatic migration failed after an upgrade, you are doing offline database maintenance or moving between SQLite and PostgreSQL, or a developer asked you to.

Common errors and where to go:

- **`no such table`**: migrations did not apply. Set up the environment ([below](#set-required-environment-variables)) and run `alembic upgrade head`. See [Fix "no such table" errors](#no-such-table-errors).
- **`table ... already exists`**: an earlier migration partly completed. See [Fix "table already exists" errors](#table-already-exists-errors).
- **A different error on each retry after a big version jump** (`duplicate column`, then `already exists`, then `no such column`): step through migrations one at a time. See [Recover after a major version jump](#multiple-failures-after-a-major-version-jump).

A wrong manual migration can corrupt your database. Always make and verify a backup first.

## Before you start

You need:

- Root or admin access to the installation.
- The database location (default `/app/backend/data/webui.db` in Docker).
- Open WebUI fully stopped. Migrations cannot run while it is active.
- A verified backup (next step).
- Access to the container or Python environment Open WebUI runs in.

## Back up the database {#step-1-create-and-verify-backup}

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite (Default)" default>
    ```bash title="Terminal"
    # Find your database location first
    docker inspect open-webui | grep -A 5 Mounts

    # Create timestamped backup
    cp /path/to/webui.db /path/to/webui.db.backup.$(date +%Y%m%d_%H%M%S)
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="Terminal"
    pg_dump -h localhost -U your_user -d open_webui_db > backup_$(date +%Y%m%d_%H%M%S).sql
    ```
  </TabItem>
</Tabs>

## Verify the backup

Check that the backup is readable before going on. Keep it on a different disk or volume than the database.

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite" default>
    ```bash title="Terminal - Verify Backup"
    # Test backup can be opened
    sqlite3 /path/to/webui.db.backup "SELECT count(*) FROM user;"

    # Verify schema matches
    sqlite3 /path/to/webui.db ".schema" > current-schema.sql
    sqlite3 /path/to/webui.db.backup ".schema" > backup-schema.sql
    diff current-schema.sql backup-schema.sql
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="Terminal - Verify Backup"
    # Verify backup file is not empty and contains SQL
    head -n 20 backup_*.sql
    grep -c "CREATE TABLE" backup_*.sql
    ```
  </TabItem>
</Tabs>

## Open a shell where Open WebUI runs {#step-2-diagnose-current-state}

<Tabs groupId="install-type">
  <TabItem value="docker" label="Docker" default>
    ```bash title="Terminal"
    # Stop Open WebUI first
    docker stop open-webui

    # Enter container for diagnostics
    docker run --rm -it \
      -v open-webui:/app/backend/data \
      --entrypoint /bin/bash \
      ghcr.io/open-webui/open-webui:main
    ```

    The image has no `sqlite3` command. Inside the container, the SQLite commands on this page use `python3 -m sqlite3`, the SQLite shell built into Python. It runs SQL statements but not dot-commands such as `.tables` or `.schema`, and prints each row as a Python tuple.
  </TabItem>
  <TabItem value="local" label="Local Install">
    ```bash title="Terminal"
    # Navigate to Open WebUI installation
    cd /path/to/open-webui/backend/open_webui

    # Activate virtual environment if used
    source ../../venv/bin/activate  # Linux/Mac
    # venv\Scripts\activate  # Windows
    ```
  </TabItem>
</Tabs>

Then go to the directory holding `alembic.ini` (in Docker, `/app/backend/open_webui`, whatever `pwd` shows on entry):

```bash title="Terminal - Navigate to the Alembic directory"
# First, verify where you are
pwd

# Navigate to Alembic directory (adjust path if your pwd is different)
cd /app/backend/open_webui  # Docker
# OR
cd /path/to/open-webui/backend/open_webui  # Local

# Verify alembic.ini exists in current directory
ls -la alembic.ini
```

## Set the required environment variables {#set-required-environment-variables}

Alembic needs both [`DATABASE_URL`](/reference/env-configuration#database_url) and [`WEBUI_SECRET_KEY`](/reference/env-configuration#webui_secret_key). Alembic's `env.py` imports the models, which import `open_webui.env`, which checks `WEBUI_SECRET_KEY` before Alembic connects to the database. Without it, while `WEBUI_AUTH` is on, every command fails with `WEBUI_SECRET_KEY is not set. It is a hard requirement when authentication is enabled.`

For SQLite, `sqlite:////app/...` has four slashes (an absolute path: `sqlite://`, then `/`, then `/app/...`), and `sqlite:///../data/...` has three (a relative path).

<Tabs groupId="install-type">
  <TabItem value="docker" label="Docker" default>

```bash title="Terminal - Set Environment Variables (Docker)"
# Required: Database URL
# For SQLite (4 slashes for absolute path)
export DATABASE_URL="sqlite:////app/backend/data/webui.db"

# For PostgreSQL
export DATABASE_URL="postgresql://user:password@localhost:5432/open_webui_db"

# Required: WEBUI_SECRET_KEY
# Get from existing file in backend directory (NOT data directory)
export WEBUI_SECRET_KEY=$(cat /app/backend/.webui_secret_key)

# If the file does not exist, generate one
# export WEBUI_SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_hex(32))")
# echo $WEBUI_SECRET_KEY > /app/backend/.webui_secret_key

# Verify both are set
echo "DATABASE_URL: $DATABASE_URL"
echo "WEBUI_SECRET_KEY: ${WEBUI_SECRET_KEY:0:10}..."
```

  </TabItem>
  <TabItem value="local" label="Local Install">

```bash title="Terminal - Set Environment Variables (Local)"
# Required: Database URL
# For SQLite (relative path from backend/open_webui directory)
export DATABASE_URL="sqlite:///../data/webui.db"

# For absolute path
export DATABASE_URL="sqlite:////full/path/to/webui.db"

# For PostgreSQL
export DATABASE_URL="postgresql://user:password@localhost:5432/open_webui_db"

# Required: WEBUI_SECRET_KEY
# If using .env file, Alembic may not pick it up automatically - export manually
export WEBUI_SECRET_KEY=$(cat ../.webui_secret_key)

# Or if you have it in your environment already
# export WEBUI_SECRET_KEY="your-existing-key"

# Verify both are set
echo "DATABASE_URL: $DATABASE_URL"
echo "WEBUI_SECRET_KEY: ${WEBUI_SECRET_KEY:0:10}..."
```

Running `alembic` loads the repository's `.env` through `open_webui.env`. A `.env` kept anywhere else is ignored, so export the variables in your shell.

  </TabItem>
</Tabs>

## Check the migration state

These commands are read-only:

```bash title="Terminal - Diagnostics (Safe - Read Only)"
# Check current migration version
alembic current -v

# Check target (latest) version
alembic heads

# List all migration history
alembic history

# Show pending migrations (what an upgrade would apply)
alembic history -r current:head

# Check for branching (indicates issues)
alembic branches
```

`alembic current` is the version the database is at, for example `b8f2c6d91a04 (head)`. `alembic heads` is the version the code expects. `alembic history -r current:head` lists every migration from your version to the latest, newest first; every line above the bottom one is pending. If `current` is older than `heads`, migrations are pending; if they are equal, the database is up to date. Several heads or branches mean the history has problems.

To see what is actually in the database:

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite" default>
    ```bash title="Terminal"
    python3 -m sqlite3 /app/backend/data/webui.db "SELECT name FROM sqlite_master WHERE type='table';"
    python3 -m sqlite3 /app/backend/data/webui.db "SELECT * FROM alembic_version;"
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="Terminal"
    psql -h localhost -U user -d dbname -c "\dt"
    psql -h localhost -U user -d dbname -c "SELECT * FROM alembic_version;"
    ```
  </TabItem>
</Tabs>

## Upgrade to the latest version

```bash title="Terminal - Upgrade to Latest"
# Ensure you're in the correct directory
cd /app/backend/open_webui

# Run upgrade
alembic upgrade head
```

Expected output:

```bash
INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
# highlight-next-line
INFO  [alembic.runtime.migration] Running upgrade abc123 -> def456, add_new_column
```

`Will assume non-transactional DDL` is normal on SQLite: it cannot roll back schema changes, so migrations run without transaction protection. If the process seems to hang after it, wait 2 to 3 minutes. Adding indexes to large tables (1M+ rows) takes 1 to 5 minutes, data transformations (100K+ rows) 30 seconds to several minutes, and some migrations rebuild tables because SQLite lacks some ALTER operations. Long steps log progress at the [`GLOBAL_LOG_LEVEL`](/reference/env-configuration#global_log_level) level, such as the running count of chats whose messages were moved; while those lines keep coming, do not restart. For very large databases (10M+ rows), migrate in a maintenance window. If it is really stuck, see [Fix a migration that hangs](#process-hangs-after-will-assume-non-transactional-ddl).

To stop at a specific version:

```bash title="Terminal - Upgrade to Specific Version"
# List available versions first
alembic history

# Upgrade to specific revision
alembic upgrade <revision>
```

## Downgrade to an earlier version {#downgrade-rollback}

Downgrading can permanently lose data when a migration removed columns or tables.

- Past the [Apps](/features/channels/apps) migration (`c92da83b017f`), the downgrade stops with `Export/remove app messages before downgrading apps` while any message posted by an app exists. Once those are gone it removes the app table and every app channel membership.
- Past the migration that adds sign-in records for users who have none (`0bd252b206fb`), the records it added are kept, since those accounts may have gained a password or two-factor sign-in since.
- Past the migration that gives [automations](/features/automations/) triggers and actions (`68fed817af47`), every automation with a code action is deleted with its run history, because the older format cannot hold code. A prompt automation keeps its first schedule and its webhook. Saved state of code actions and output of past runs are removed.

```bash title="Terminal - Downgrade Migrations"
# Downgrade one version
alembic downgrade -1

# Downgrade to specific version
alembic downgrade <revision_id>

# Nuclear option: Remove all migrations (rarely needed)
alembic downgrade base
```

## Verify the migration

```bash title="Terminal - Post-Migration Verification"
# Verify current version matches expected
alembic current
# Should show (head) indicating you're at latest
# Example: b8f2c6d91a04 (head)

# Confirm no pending migrations
alembic history -r current:head
# If it shows a single line marked (head), you're up to date

# Verify key tables exist (SQLite)
python3 -m sqlite3 /app/backend/data/webui.db "SELECT name FROM sqlite_master WHERE type='table';" | grep -E "user|chat|model"
# Should show user, chat, model tables among others

# Test a simple query to ensure schema is intact
python3 -m sqlite3 /app/backend/data/webui.db "SELECT COUNT(*) FROM user;"
# Should return a number, not an error
```

Check integrity before and after migrating:

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite" default>
    ```bash title="Terminal - SQLite Integrity Check"
    python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA integrity_check;"

    # Should output: ('ok',)
    # If it outputs anything else, database is corrupted
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="Terminal - PostgreSQL Integrity Check"
    # Check the PostgreSQL server log for corruption messages, such as "invalid page in block"
    ```
  </TabItem>
</Tabs>

## Start Open WebUI and test it

<Tabs groupId="install-type">
  <TabItem value="docker" label="Docker" default>
    ```bash title="Terminal"
    # Exit the diagnostic container
    exit

    # Start Open WebUI normally
    docker start open-webui
    
    # Watch logs for migration confirmation
    docker logs -f open-webui
    
    # Look for successful startup, then test in browser
    # Navigate to http://localhost:8080 and verify login page loads
    ```
  </TabItem>
  <TabItem value="local" label="Local Install">
    ```bash title="Terminal"
    # Start Open WebUI
    open-webui serve

    # Watch for successful startup messages
    # Test by navigating to http://localhost:8080
    ```
  </TabItem>
</Tabs>

A successful start logs Uvicorn's startup line, for example `INFO:     Uvicorn running on http://0.0.0.0:8080`. Then check that:

- [ ] `alembic current` shows `(head)`
- [ ] The login page loads and you can sign in with existing credentials
- [ ] Chat history, users and models are intact, and chat and model selection work
- [ ] The logs and browser console show no errors

Keep the pre-migration backup for at least 1 to 2 weeks; some problems appear days later in specific workflows.

## Fix "no such table" errors {#no-such-table-errors}

Open WebUI crashes on startup with an error such as:

```
sqlalchemy.exc.OperationalError: (sqlite3.OperationalError) no such table: access_grant
```

or the same for other tables (`message`, `channel`). A migration did not apply: it failed during an automatic upgrade (Open WebUI logs the traceback and aborts startup, so the container restarts in a loop), the upgrade was interrupted, [`ENABLE_DB_MIGRATIONS=False`](/reference/env-configuration#enable_db_migrations) disabled automatic migrations, or several workers or replicas migrated at once. Setting `ENABLE_DB_MIGRATIONS=True` (the default) only lets the next startup *try* again; migrations that already failed or were skipped need the manual steps.

[Open a shell](#step-2-diagnose-current-state), set the variables, then run:

```bash title="Terminal"
cd /app/backend/open_webui  # Docker
alembic upgrade head
```

This applies every pending migration and creates the missing tables. If it stops with another error, such as [table already exists](#table-already-exists-errors), see the sections below.

## Fix the "duplicate emails" migration failure {#duplicate-emails-migration-failure}

The upgrade stops with:

```
RuntimeError: Cannot add unique normalized user email index because duplicate emails exist:
someone@example.com (x2). Merge or remove the duplicate users and rerun migrations.
```

Open WebUI allows one account per email address, compared case-insensitively, through a unique index on the lower-cased `email` column of the `user` table. An instance can still hold `Someone@Example.com` and `someone@example.com` as two accounts, usually from mixed sign-in methods. The migration names every address involved and leaves the choice to you.

1. List the affected accounts:

   ```sql
   SELECT id, email, name, role, created_at, last_active_at
   FROM "user"
   WHERE lower(email) IN (SELECT lower(email) FROM "user" GROUP BY lower(email) HAVING count(*) > 1)
   ORDER BY lower(email), created_at;
   ```

2. Check what each duplicate owns, since chats, folders, notes, files and workspace items reference the owner's `id`:

   ```sql
   SELECT (SELECT count(*) FROM chat WHERE user_id = '<id>') AS chats,
          (SELECT count(*) FROM folder WHERE user_id = '<id>') AS folders,
          (SELECT count(*) FROM note WHERE user_id = '<id>') AS notes;
   ```

3. Reassign content to the surviving account by updating `user_id`, or accept its loss, then delete the duplicate from the **Settings > Users** list, which also removes its `auth` row.
4. Rerun the upgrade.

An emptied duplicate still blocks the migration, because the index covers every row with a non-null `email`. Keep one account per address.

## Fix "table already exists" errors {#table-already-exists-errors}

`alembic upgrade head` fails with:

```
sqlalchemy.exc.OperationalError: (sqlite3.OperationalError) table chat_message already exists
```

or the same for another table (`access_grant`). A previous migration partly completed: it created the table, but `alembic_version` was not updated, usually because the data backfill after table creation was interrupted. The bundled migrations inspect the live schema, skip tables, indexes and columns that already exist, and add missing primary keys to legacy peewee-era tables, so many such databases finish on a plain `alembic upgrade head`. If yours does not, find the stuck migration:

```bash title="Terminal - Identify the Stuck Migration"
# Check where Alembic thinks you are
alembic current
# Example output: 374d2f66af06 (head)

# Check what the next migration is
alembic history
# Look for the migration immediately after your current version
# Example: 374d2f66af06 -> 8452d01d26d7, Add chat_message table
```

Then use one of these, safest first.

**Restore from backup (recommended).** Restore the [backup](#step-1-create-and-verify-backup) and run `alembic upgrade head` on it. This guarantees the full migration, backfills included.

**Drop the table and rerun.** Without a backup, drop the partial table and let the migration run again. This is safe only if the migration *copies* data from old columns into the new table (look for `INSERT INTO ... SELECT FROM` or a similar copy that leaves the source in place). Check first:

```bash title="Terminal - Verify Before Dropping"
# 1. Confirm the migration is incomplete (current revision should be BEFORE the failing one)
alembic current

# 2. Check how much data the table has (if any)
# SQLite:
python3 -m sqlite3 /app/backend/data/webui.db "SELECT COUNT(*) FROM <table_name>;"
# PostgreSQL:
psql $DATABASE_URL -c "SELECT COUNT(*) FROM <table_name>;"

# 3. Open the migration file and verify the source data still exists
#    Find the file by its revision ID:
ls migrations/versions/ | grep <revision_id>
#    Read it and look for which source columns/tables it copies FROM.
#    Then verify those source columns still exist in your database.
```

```bash title="Terminal - Drop and Re-Run"
# SQLite:
python3 -m sqlite3 /app/backend/data/webui.db "DROP TABLE <table_name>;"

# PostgreSQL:
psql $DATABASE_URL -c "DROP TABLE <table_name>;"

# Re-run migrations
alembic upgrade head
```

**Stamp past it (last resort).** This marks the migration applied without running the rest of it, so the data backfill is skipped. Old data stays in the original columns, which the application may no longer read; some features show gaps in history, others may lose settings.

```bash title="Terminal"
# Mark the migration as applied without running it
alembic stamp <revision_id>

# Continue with remaining migrations
alembic upgrade head
```

If another migration then fails with "already exists", repeat for each. If each retry gives a different error, follow the next section.

## Recover after a major version jump {#multiple-failures-after-a-major-version-jump}

After upgrading across several versions, startup crashes with a "no such column" error (for example `no such column: user.scim`), and `alembic upgrade head` fails with "duplicate column" or "already exists" on an *earlier* migration. Fixing that reveals another error on the next one.

At startup Open WebUI runs all pending migrations in sequence. When one fails partway (SQLite `NOT NULL` constraints without defaults, interrupted processes, memory limits on large backfills), its partial schema changes stick because SQLite migrations are non-transactional, but `alembic_version` does not advance. Every restart retries it, crashes on the parts already applied, and never reaches later migrations.

Confirm it:

```bash title="Terminal - Confirm Partial Migration Chain"
# Check where Alembic thinks you are
alembic current
# Example: 37f288994c47  (several versions behind head)

# Check where head is
alembic heads
# Example: b2c3d4e5f6a7  (head)

# List the full chain between current and head
alembic history

# Check for schema elements that shouldn't exist yet at your current revision
# (these indicate partial application of later migrations)
python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA table_info(channel_member);" | grep status
python3 -m sqlite3 /app/backend/data/webui.db "SELECT name FROM sqlite_master WHERE type='table' AND name='chat_message';"
```

If `alembic current` is old but tables or columns from later migrations exist, step through the migrations one at a time:

```bash title="Terminal - Step-by-Step Recovery"
# Get the ordered list of pending migrations
alembic history

# Try the first pending migration
alembic upgrade <first_pending_revision>
```

- If it succeeds, run `alembic upgrade <next_revision>`.
- If it fails with "duplicate column name" or "already exists", its schema changes are already in place. Stamp past it and continue:

  ```bash
  alembic stamp <that_revision>
  alembic upgrade <next_revision>
  ```

- If it fails with any other error (a data type mismatch, a foreign key violation, an unrelated Python traceback), stop. Do not stamp; post the full error in a GitHub issue or on Discord.

Repeat until you reach head. Some migrations also backfill data, such as `chat_message` from the `chat` table's JSON column. If such a table was created but the backfill was interrupted, check it:

```bash title="Terminal - Check if Backfill Completed"
python3 -m sqlite3 /app/backend/data/webui.db "SELECT COUNT(*) FROM <table_name>;"
```

A count above zero means the backfill likely completed; stamp past it. At zero, either drop and rerun (keeps the data, but can take long on large databases):

```bash
python3 -m sqlite3 /app/backend/data/webui.db "DROP TABLE <table_name>;"
alembic upgrade <that_revision>
```

or stamp past it (fast, but history that depends on the new table may have gaps):

```bash
alembic stamp <that_revision>
```

Finally check `alembic current` shows `<latest_revision> (head)`, then start normally:

```bash
exit
docker start open-webui
docker logs -f open-webui
```

## Fix "duplicate column" errors {#duplicate-column-errors}

A migration fails with `sqlite3.OperationalError: duplicate column name: message.reply_to_id`, or startup fails with `UNIQUE constraint failed: alembic_version.version_num`. Causes: a migration partly completed or was interrupted, the database was edited by hand, or the upgrade crossed many versions at once. If the duplicate came from a partial migration, [step through the migrations](#multiple-failures-after-a-major-version-jump) first. If the table really has the column twice, check:

```bash title="Terminal - Check for Duplicate Columns"
# List all columns in the message table
python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA table_info(message);"

# Look for duplicate column names in the output
# Example problematic output:
# (10, 'reply_to_id', 'TEXT', 0, None, 0)
# (15, 'reply_to_id', 'TEXT', 0, None, 0)  <- Duplicate!
```

Rebuilding the table can lose data, so back up first. If you are not comfortable with SQL or unsure which column is the duplicate, stop and ask on GitHub issues or Discord with the `PRAGMA table_info(message);` output, the full error and the versions you upgraded from and to.

```bash title="Terminal - Remove Duplicate Column (SQLite)"
# 1. Backup database first!
cp /app/backend/data/webui.db /app/backend/data/webui.db.pre-fix

# 2. Enter SQLite
python3 -m sqlite3 /app/backend/data/webui.db

# 3. Check current table structure
PRAGMA table_info(message);

# 4. Get the CREATE TABLE statement, then rebuild the table without the duplicate column
SELECT sql FROM sqlite_master WHERE name='message';

# 5. Create new table without duplicate column
-- Copy the CREATE TABLE statement but remove duplicate column definition
-- Example (adjust to your actual schema):
CREATE TABLE message_new (
    id TEXT PRIMARY KEY,
    content TEXT,
    role TEXT,
    -- ... other columns ...
    reply_to_id TEXT,  -- Only one instance
    -- ... remaining columns ...
    FOREIGN KEY (reply_to_id) REFERENCES message(id)
);

# 6. Copy data from old table to new table
INSERT INTO message_new SELECT * FROM message;

# 7. Drop old table
DROP TABLE message;

# 8. Rename new table
ALTER TABLE message_new RENAME TO message;

# 9. Exit SQLite
.quit

# 10. Verify fix worked
python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA table_info(message);"

# 11. Try migration again
cd /app/backend/open_webui
alembic upgrade head
```

To avoid this: back up before upgrading, test upgrades on a copy of the database, don't skip releases, and review the migration scripts on your upgrade path.

## Fix "Required environment variable not found"

`WEBUI_SECRET_KEY` is missing, so Open WebUI stops with `WEBUI_SECRET_KEY is not set. It is a hard requirement when authentication is enabled.` Set it as in [Set the required environment variables](#set-required-environment-variables) and retry.

## Fix "No config file 'alembic.ini' found"

You are in the wrong directory:

```bash title="Terminal"
# Find your container name if not 'open-webui'
docker ps

# Find alembic.ini location
find /app -name "alembic.ini" 2>/dev/null  # Docker
find . -name "alembic.ini"  # Local

# Navigate to that directory
cd /app/backend/open_webui  # Most common path

# Verify you're in the right place
ls -la alembic.ini
```

## Fix "Target database is not up to date"

The database version does not match the schema the code expects. Compare `alembic current` (the database) with `alembic heads` (the code):

- **`current` is older than `heads`**: run `alembic upgrade head`.
- **A fresh database**: run `alembic upgrade head` to build the schema.
- **`current` is right but errors continue**: the schema was edited by hand or a migration partly failed. Restore the backup and migrate again:

  ```bash title="Terminal"
  # Stop everything
  docker stop open-webui

  # Restore backup
  cp /path/to/webui.db.backup /path/to/webui.db

  # Try migration again
  alembic upgrade head
  ```

:::danger Never run `alembic stamp head` as a fix
`alembic stamp head` tells Alembic that *all* migrations were applied without running any of them, so Alembic believes the schema is current when it is not. That corruption is permanent.

`alembic stamp <specific_revision>` is safe only when:

- the migration's schema changes are confirmed present (an "already exists" or "duplicate column" error proves it; see [Recover after a major version jump](#multiple-failures-after-a-major-version-jump)). Never stamp a migration that failed with any other error, because its changes are genuinely missing;
- you created all tables with `create_all()` and need to mark them migrated;
- you are a developer initializing a fresh database that matches the current schema;
- you imported a backup from another system and need to mark it at the right revision;
- you applied migrations by hand with raw SQL and need to update version tracking.
:::

## Fix a migration that hangs {#process-hangs-after-will-assume-non-transactional-ddl}

`Will assume non-transactional DDL` is informational (SQLite cannot roll back schema changes). If the migration seems stuck after it:

1. **Wait 2 to 3 minutes.** Migrations that add indexes or change large tables take time.
2. **Check for a lock** by another process:

   ```bash title="Terminal - Check for Locks"
   # Find processes using database file
   fuser /app/backend/data/webui.db
   
   # Kill any orphaned processes
   pkill -f "open-webui"
   
   # Verify nothing running
   ps aux | grep open-webui
   
   # Try migration again
   alembic upgrade head
   ```

3. **Check for corruption**, which also makes migrations hang. If this does not return `ok`, restore the backup:

   ```bash title="Terminal - Check Integrity"
   python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA integrity_check;"
   ```

## Fix autogenerate wanting to drop tables

`alembic revision --autogenerate` creates new migration files for developers; it does not apply migrations. The command you want is `alembic upgrade head`. If you created a bad migration file by accident, remove it:

```bash title="Terminal - Remove Bad Migration"
# List migration files
ls -la /app/backend/open_webui/migrations/versions/

# Delete the incorrect auto-generated file (newest file)
rm /app/backend/open_webui/migrations/versions/<newest_timestamp>_*.py

# Restore to known good state
git checkout /app/backend/open_webui/migrations/  # If using git
```

## Fix PostgreSQL foreign key errors

On PostgreSQL only, errors like `psycopg2.errors.InvalidForeignKey: there is no unique constraint matching given keys for referenced table "user"` mean the primary key constraint is missing. Add it (the `public.` prefix and quoted `"user"` are PostgreSQL syntax):

```sql title="PostgreSQL Fix"
-- Connect to your PostgreSQL database
psql -h localhost -U your_user -d open_webui_db

-- Add missing primary key constraint (PostgreSQL syntax)
ALTER TABLE public."user" ADD CONSTRAINT user_pk PRIMARY KEY (id);

-- Verify constraint was added
\d+ public."user"
```

## Handle leftover Peewee migration history

Databases from the Peewee era can have a `migratehistory` table beside `alembic_version`. The leftover table is inert. If you see errors about a migration already applied:

```bash title="Terminal - Manual Transition"
# Check if old Peewee migrations exist
python3 -m sqlite3 /app/backend/data/webui.db "SELECT * FROM migratehistory;" 2>/dev/null

# If Peewee migrations exist, ensure they completed
# Then run Alembic migrations
cd /app/backend/open_webui
alembic upgrade head
```

For a database from a very old release, a fresh install with a data export and import is simpler than migrating across several major schema changes.

## Recover from a failed migration

SQLite migrations are non-transactional, so a migration that fails halfway leaves the database partly migrated: tables that don't match the expected schema, foreign key violations, missing columns, application errors about missing fields. Unless the error is "already exists" or "duplicate column" (see [Recover after a major version jump](#multiple-failures-after-a-major-version-jump)), the only safe recovery is the backup:

```bash title="Terminal - Restore from Backup"
# 1. Stop Open WebUI immediately
docker stop open-webui

# 2. Verify backup integrity
sqlite3 /path/to/webui.db.backup "PRAGMA integrity_check;"

# 3. Restore backup
cp /path/to/webui.db.backup /path/to/webui.db

# 4. Investigate root cause before retrying
docker logs open-webui > migration-failure-logs.txt

# 5. Get help with logs before attempting migration again
```

## Migrate several servers

During a rolling update, old and new code run side by side; new code may expect schema changes not yet applied, or old code may break on the new schema. Migrate once, before the new code runs. See also [Multiple replicas](/troubleshooting/broken-page-or-replies#several-replicas).

<Tabs>
  <TabItem value="separate-job" label="Separate Migration Job" default>

Run migrations as a one-time job before deploying, so the schema is updated before any new code runs:

```bash title="Kubernetes Job Example"
# 1. Run migration job
kubectl apply -f migration-job.yaml

# 2. Wait for completion
kubectl wait --for=condition=complete job/openwebui-migration

# 3. Deploy new application version
kubectl rollout restart deployment/openwebui
```

  </TabItem>
  <TabItem value="maintenance" label="Maintenance Window">

Simplest, but needs downtime:

```bash title="Maintenance Workflow"
# 1. Stop all application instances
docker compose down

# 2. Run migrations
docker run --rm -v open-webui:/app/backend/data \
  ghcr.io/open-webui/open-webui:main \
  bash -c "cd /app/backend/open_webui && alembic upgrade head"

# 3. Start all instances with new code
docker compose up -d
```

  </TabItem>
  <TabItem value="blue-green" label="Blue-Green Deployment">

Zero downtime, but needs double the infrastructure:

```bash title="Blue-Green Workflow"
# 1. Green (new) environment gets migrated database
# 2. Deploy new code to green environment
# 3. Test green environment thoroughly
# 4. Switch traffic from blue to green
# 5. Keep blue as instant rollback option
```

  </TabItem>
</Tabs>

## Preview the schema changes without applying them

For DBA review or debugging, run the upgrade on a copy and diff the schema before and after. The upgrade output lists each migration, and the diff shows the resulting changes as SQL.

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite" default>
    ```bash title="Terminal - Preview Upgrade on a Copy"
    # Copy the database and save its current schema
    cp /path/to/webui.db /tmp/webui-preview.db
    sqlite3 /tmp/webui-preview.db ".schema" > /tmp/schema-before.sql

    # Upgrade the copy
    DATABASE_URL="sqlite:////tmp/webui-preview.db" alembic upgrade head

    # Compare the schema after the upgrade
    sqlite3 /tmp/webui-preview.db ".schema" > /tmp/schema-after.sql
    diff /tmp/schema-before.sql /tmp/schema-after.sql
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="Terminal - Preview Upgrade on a Copy"
    # Copy the database (stop Open WebUI first so the source has no open connections)
    createdb -h localhost -U your_user -T open_webui_db open_webui_preview
    pg_dump -h localhost -U your_user -d open_webui_preview --schema-only > /tmp/schema-before.sql

    # Upgrade the copy
    DATABASE_URL="postgresql://user:password@localhost:5432/open_webui_preview" alembic upgrade head

    # Compare the schema after the upgrade, then drop the copy
    pg_dump -h localhost -U your_user -d open_webui_preview --schema-only > /tmp/schema-after.sql
    diff /tmp/schema-before.sql /tmp/schema-after.sql
    dropdb -h localhost -U your_user open_webui_preview
    ```
  </TabItem>
</Tabs>

## Migrate an offline database

If the database server is offline or isolated, upgrade a copy of the SQLite database on a machine running the same Open WebUI version, then put it back:

```bash title="Terminal - Offline Migration Workflow"
# 1. Stop Open WebUI on production, then transfer the database to the development machine
scp production-server:/app/backend/data/webui.db /tmp/webui.db

# 2. On the development machine, upgrade the copy
DATABASE_URL="sqlite:////tmp/webui.db" alembic upgrade head

# 3. Confirm it reached the latest version
DATABASE_URL="sqlite:////tmp/webui.db" alembic current

# 4. Transfer the upgraded database back to production and start Open WebUI
scp /tmp/webui.db production-server:/app/backend/data/webui.db
```

## Ask for help

Collect diagnostics:

```bash title="Terminal - Collect Diagnostic Data"
# Version information
docker logs open-webui 2>&1 | head -20 > diagnostics.txt

# Migration state
cd /app/backend/open_webui
alembic current -v >> diagnostics.txt
alembic history >> diagnostics.txt

# Database info (SQLite)
python3 -m sqlite3 /app/backend/data/webui.db "SELECT name FROM sqlite_master WHERE type='table';" >> diagnostics.txt
python3 -m sqlite3 /app/backend/data/webui.db "SELECT * FROM alembic_version;" >> diagnostics.txt
```

Post on the Open WebUI Discord with your Open WebUI version, install method (Docker or local), database type, the output of `alembic current` and `alembic history`, the complete error and what you were doing. Share only the text output, never `webui.db`: it holds user credentials and other sensitive data.

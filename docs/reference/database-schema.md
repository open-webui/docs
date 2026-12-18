---
sidebar_position: 4
title: "Database Schema"
---

Every table Open WebUI keeps in its database, with each column's type, constraints and purpose.

## Which database does Open WebUI use?

SQLite by default, in a file called `webui.db`. Set [`DATABASE_URL`](/reference/env-configuration#database_url) to use PostgreSQL instead. Both hold the same tables.

## Where is the SQLite file?

In the data directory, set by [`DATA_DIR`](/reference/env-configuration#data_dir):

- **Docker:** `/app/backend/data/webui.db`, inside the volume mounted at `/app/backend/data`.
- **pip install:** the `data` folder of the installed `open_webui` package.

The same directory holds `uploads/`, `cache/` and `vector_db/`.

## How do I inspect it?

Copy the file out of the container and open it with the `sqlite3` CLI or any SQLite browser:

```bash
docker cp open-webui:/app/backend/data/webui.db ./webui.db
sqlite3 webui.db ".tables"
sqlite3 webui.db ".schema user"
```

On PostgreSQL, use `psql` and `\dt` or `\d "user"` (`user` and `group` are reserved words, so quote them). Stop Open WebUI or work on a copy before writing to the database by hand.

## How are JSON columns stored?

Columns of type `JSON` use the database's JSON type: `json` on PostgreSQL, text on SQLite. Columns of type `JSON (text)` are always stored as JSON-encoded text, on both databases. Either way Open WebUI reads and writes whole objects, so query inside them with `json_extract()` on SQLite or `->>` on PostgreSQL (cast `JSON (text)` columns to `json` first).

## How do schema changes reach my database?

Alembic migrations in `backend/open_webui/migrations/versions/` run at startup unless [`ENABLE_DB_MIGRATIONS`](/reference/env-configuration#enable_db_migrations) is off. The `alembic_version` table records the last one applied. To run or repair migrations by hand, see [Database Migration](/getting-started/advanced-topics/database-migration).

The tables below are generated from the SQLAlchemy models, so they show the constraints the models declare. Migrations created the actual tables, and on some columns they are stricter than the model, for example `NOT NULL` on `skill.name` and `skill.content`, a foreign key on `api_key.user_id`, and a composite primary key (`id`, `user_id`) on `folder`. Run `.schema <table>` for the exact definition in your database.

## Which tables are legacy?

Older databases may still contain `chatidtag`, `document` and `migrate_history`. Nothing reads or writes them, and current code has no model for them. Chat tags moved to `resource_tag`, documents to `knowledge`, and migration history to `alembic_version`.

## Can the database be encrypted?

Not by Open WebUI. SQLCipher is not supported: the async database layer has no SQLCipher driver, so Open WebUI refuses to start when `DATABASE_TYPE=sqlite+sqlcipher` or a `sqlite+sqlcipher://` URL is set. For encryption at rest, put the data directory on an encrypted filesystem (LUKS on Linux, BitLocker on Windows, FileVault on macOS), or use PostgreSQL with encrypted storage.

### How do I decrypt an existing SQLCipher database? {#upgrading-an-existing-sqlcipher-database}

Decrypt it into a plain SQLite file with the `sqlcipher` CLI before starting Open WebUI:

```sql
-- run inside: sqlcipher webui.db
PRAGMA key = 'your-secure-password';
ATTACH DATABASE 'webui-plain.db' AS plaintext KEY '';
SELECT sqlcipher_export('plaintext');
DETACH DATABASE plaintext;
```

Replace `webui.db` with `webui-plain.db`, then set `DATABASE_TYPE=sqlite` (or unset it) and remove `DATABASE_PASSWORD`.

Pool size, SQLite pragmas and other database settings are in [Environment Variable Configuration](/reference/env-configuration#database).

## Tables

One section per table, generated from the models. Timestamps are Unix epoch values.

{/* BEGIN GENERATED: run scripts/gen-database-schema.py, do not edit by hand */}

### access_grant

Stores normalized access control grants for all resources.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier |
| resource_type | Text | not null | Type of resource (e.g., `model`, `knowledge`, `tool`) |
| resource_id | Text | not null | ID of the specific resource |
| principal_type | Text | not null | Type of grantee: `user`, `group`, `team` or `anyone` |
| principal_id | Text | not null | ID of the user, group or team (or `*` for public) |
| permission | Text | not null | Permission level: `read` or `write` |
| created_at | BigInteger | not null | Grant creation timestamp |

Keys and indexes: unique (resource_type, resource_id, principal_type, principal_id, permission).

Things to know about the access_grant table:

- Indexed on (`resource_type`, `resource_id`) and (`principal_type`, `principal_id`) for efficient lookups
- `principal_type` of `user` with `principal_id` of `*` represents public access for every signed-in user
- `principal_type` of `anyone` is the no-sign-in grant behind [open share links](/features/chat/sharing#open-links-no-sign-in). It is only ever stored as `anyone` / `*` / `read`. Any other combination is rejected. It is honoured only for the `shared_chat` resource type, and every other resource drops it
- Supports user, group and team grants. A team grant applies to the team's members, and deleting a team deletes its grants
- A group-level grant also applies to the members of that group's subgroups. Deleting a group deletes its grants, and deleting a user deletes the grants made to that user

Model: `backend/open_webui/models/access_grants.py`

### api_key

Stores per-user API keys.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier |
| user_id | Text | not null | Owner of the key |
| key | Text | not null, unique | SHA-256 hash of the API key |
| data | JSON | nullable | Extensible data payload |
| expires_at | BigInteger | nullable | Expiry timestamp |
| last_used_at | BigInteger | nullable | Timestamp of the key's last use |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Things to know about the api_key table:

- Deleting a user cascades to delete their keys.
- Generating a key deletes the account's existing rows first, so an account holds at most one key. Rows carry the fixed id `key_{user_id}`.
- Users generate, retrieve and delete their own key through `/api/v1/auths/api_key`. All three are refused unless the `auth.enable_api_keys` config key is on, and non-admins additionally need the `features.api_keys` permission. Admins can also rotate or revoke another user's key (except the primary admin's), and revocation works even when API keys or the user's permission are disabled.
- `data` holds `hint`, the key's first three and last four characters, which Settings and the API show after creation. `expires_at` and `last_used_at` are present in the schema and no code path writes them. Key lookup joins on `key` alone and does not consult `expires_at`.

Model: `backend/open_webui/models/users.py`

### app

Installed [Apps](/features/channels/apps) and their encrypted credentials. The app table backs [Apps](/features/channels/apps).

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID), the `app_id` sent to the app |
| slug | Text | not null, unique | The app handle chosen at install |
| name | Text | not null | Display name |
| user_id | Text | nullable | Admin who installed the app |
| is_active | Boolean | not null, default `false` | Whether the app is enabled |
| data | JSON | not null | App URL, manifest, granted scopes, settings, installation ID and the encrypted connection credential |
| api_key | Text | nullable | The app's API key, encrypted |
| created_at | BigInteger | not null | Creation timestamp (nanoseconds) |
| updated_at | BigInteger | not null | Last update timestamp (nanoseconds) |

Things to know about the app table:

- `api_key` and the connection credential in `data` are encrypted with a key derived from `WEBUI_SECRET_KEY`.
- Uninstalling an app keeps the row and its `slug`. It clears `api_key`, the connection credential and the installation ID, sets `is_active` to false and deactivates the app's channel memberships.
- Who can use an app is stored in the `access_grant` table with `resource_type = 'app'`.

Model: `backend/open_webui/models/apps.py`

### artifact

Stores saved interactive pages and small apps ([Artifacts](/features/artifacts/)).

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | Owner of the artifact |
| title | Text | not null | Display title |
| data | JSON | not null | Live artifact files and the tools it may call |
| state | JSON | nullable | Key-value state saved by the artifact |
| version_id | Text | nullable | Current version (`artifact_history.id`) |
| meta | JSON | nullable | Artifact metadata |
| folder_id | Text | nullable | Parent folder ID, null when outside a folder |
| created_at | BigInteger | not null | Creation timestamp (nanoseconds) |
| updated_at | BigInteger | not null | Last update timestamp (nanoseconds) |

Keys and indexes: index `ix_artifact_user_id` on (user_id); index `ix_artifact_folder_id` on (folder_id).

Things to know about the artifact table:

- Access control is stored in `access_grant` with `resource_type = 'artifact'`.
- Saved versions live in the [Artifact History Table](#artifact_history), and `version_id` points at the active version.

Model: `backend/open_webui/models/artifacts.py`

### artifact_history

Stores immutable saved versions of artifacts.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| artifact_id | Text | not null, indexed | Artifact the version belongs to |
| parent_id | Text | nullable | Previous version this one was saved on top of |
| snapshot | JSON | not null | Saved artifact snapshot payload |
| user_id | Text | not null | User who saved the version |
| commit_message | Text | nullable | Description entered when saving |
| created_at | BigInteger | not null | Creation timestamp (seconds) |

The active version referenced by `artifact.version_id` cannot be deleted.

Model: `backend/open_webui/models/artifact_history.py`

### auth

Stores user authentication credentials and login information.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | primary key | Unique identifier |
| email | String | nullable | User's email |
| password | Text | nullable | Hashed password |
| mfa | JSON | nullable | Two-factor sign-in state: encrypted authenticator secret, hashed recovery codes, pending sign-in steps and attempt counters |
| session_stamp | Text | nullable | Marker carried by every session token; replacing it signs the account out of every device |

Things to know about the auth table:

- Uses UUID for primary key
- One-to-One relationship with the `user` table (shared id)
- Some accounts have an auth row with an empty `password`, which never matches a login.

Model: `backend/open_webui/models/auths.py`

### auth_session

Renewable sign-in sessions for browsers, native apps such as [Tether](/ecosystem/tether) and API clients.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique session identifier (UUID) |
| user_id | Text | nullable | The signed-in user; empty while a browser sign-in request waits for approval |
| refresh_token_id | Text | nullable | Identifier of the current refresh token; empty until the sign-in is completed |
| data | JSON | not null | Session metadata such as the app name, session type, browser binding data and the state of a pending sign-in request |
| created_at | BigInteger | not null | Session creation timestamp |
| updated_at | BigInteger | not null | Session last update timestamp |
| expires_at | BigInteger | not null | Expiration timestamp |

Keys and indexes: index `idx_auth_session_user` on (user_id); index `idx_auth_session_expires` on (expires_at).

Things to know about the auth_session table:

- A row is either a session created by a signed-in user or a pending sign-in request that becomes a session once the app completes the sign-in. See [native client sign-in](/reference/api/users#native-clients) for the sign-in flow.
- `user_id` carries no foreign key. The relationship to `user` is one-to-many. A user can hold several sessions, one per signed-in browser, app or client.
- `expires_at` of a pending request is 10 minutes after its creation. Of a session, it is fixed when the session is created using [`BROWSER_SESSION_MAX_AGE`](/reference/env-configuration#browser_session_max_age) for browsers (or [`SESSION_MAX_AGE`](/reference/env-configuration#session_max_age) when set to `-1` or `0`) and [`SESSION_MAX_AGE`](/reference/env-configuration#session_max_age) for bearer sessions. When [`ENABLE_BROWSER_SESSION_BINDING`](/reference/env-configuration#enable_browser_session_binding) is on, a new HTTPS browser session starts with a 2-minute `expires_at` (capped at the full deadline) until its first refresh writes the full deadline calculated at creation. Later refreshes keep `expires_at` unchanged. When [`BROWSER_SESSION_IDLE_TIMEOUT`](/reference/env-configuration#browser_session_idle_timeout) is enabled, `updated_at` tracks browser user interaction. Expired rows are deleted whenever a new row is created.
- Signing out and deleting the session through the API remove the row.

Model: `backend/open_webui/models/auth_sessions.py`

### automation

Stores user-defined scheduled automations.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | Owner of the automation |
| folder_id | Text | nullable | Folder the runs' chats are created in |
| name | Text | not null | Automation display name |
| data | JSON | not null | Automation payload holding `triggers` (schedules and a webhook) and one `action` (a prompt or code) |
| state | JSON | nullable | What a code action keeps between runs |
| meta | JSON | nullable | Optional metadata |
| is_active | Boolean | not null, default `true` | Active/paused state |
| last_run_at | BigInteger | nullable | Last execution time |
| next_run_at | BigInteger | nullable | Next scheduled execution time |
| expires_at | BigInteger | nullable | Time after which the automation stops running |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: index `ix_automation_next_run` on (next_run_at); index `ix_automation_user_folder` on (user_id, folder_id).

Things to know about the automation table:

- The `rrule` of each schedule in `data.triggers` defines recurrence and drives scheduler calculations.
- `folder_id` lets an owner list automations per folder, through a (`user_id`, `folder_id`) index. It has no foreign key, so deleting a folder clears the column on that owner's automations and keeps them. A run whose folder has disappeared in the meantime clears the column and files its chat outside any folder.

Model: `backend/open_webui/models/automations.py`

### automation_run

Stores execution history for automation runs.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| automation_id | Text | not null | Reference to automation |
| chat_id | Text | nullable | Chat created by this run (if available) |
| status | Text | not null | Run status (`success` / `error`) |
| error | Text | nullable | Error details when status is `error` |
| output | Text | nullable | What a code run printed and returned |
| created_at | BigInteger | not null | Execution record timestamp |

Keys and indexes: index `ix_automation_run_automation_id` on (automation_id); index `ix_automation_run_aid_created` on (automation_id, created_at).

Things to know about the automation_run table:

- Rows are deleted when an automation is deleted.

Model: `backend/open_webui/models/automations.py`

### calendar

Stores user-owned calendars with access control.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | Owner of the calendar |
| name | Text | not null | Calendar display name |
| color | Text | nullable | Display color (hex, e.g. `#3b82f6`) |
| is_default | Boolean | not null, default `false` | Whether this is the user's default calendar |
| data | JSON | nullable | Extensible data payload |
| meta | JSON | nullable | Optional metadata |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: index `ix_calendar_user` on (user_id).

Things to know about the calendar table:

- A default "Personal" calendar is auto-created on first access.
- The "Scheduled Tasks" calendar is **virtual**. It is not stored in this table. Instead, the API synthesizes it at response time (with constant ID `__scheduled_tasks__`) for users who have Automations access. Automation RRULE future runs and past execution records are rendered as virtual events on this calendar.
- Access control is managed via the `access_grant` table with `resource_type = 'calendar'`, enabling calendar sharing between users and groups.
- A user can only delete non-default calendars. Deleting a calendar cascades to all its events, attendees, and access grants.

Model: `backend/open_webui/models/calendar.py`

### calendar_event

Stores calendar events with recurrence (RRULE) support.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| calendar_id | Text | not null | Reference to parent calendar |
| user_id | Text | not null | User who created the event |
| title | Text | not null | Event title |
| description | Text | nullable | Event description |
| start_at | BigInteger | not null | Start time (epoch nanoseconds) |
| end_at | BigInteger | nullable | End time (epoch nanoseconds) |
| all_day | Boolean | not null, default `false` | Whether this is an all-day event |
| rrule | Text | nullable | iCalendar RRULE for recurrence |
| color | Text | nullable | Per-event color override |
| location | Text | nullable | Event location |
| data | JSON | nullable | Extensible data payload |
| meta | JSON | nullable | Optional metadata (e.g. `automation_id`) |
| is_cancelled | Boolean | not null, default `false` | Soft-cancel flag |
| alert_at | BigInteger | nullable | When the event reminder is due (nanoseconds); null once sent or when there is no reminder |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: index `ix_calendar_event_calendar` on (calendar_id, start_at); index `ix_calendar_event_user_date` on (user_id, start_at); index `ix_calendar_event_alert_at` on (alert_at).

Things to know about the calendar_event table:

- Recurring events store an `rrule` string and are expanded into individual instances at query time (server-side Python expansion using `dateutil`). Expansion runs in the user's time zone, so every instance keeps the local clock time of the stored `start_at`, including across daylight saving changes. Accounts with no usable time zone fall back to the server's.
- Cancelled events (`is_cancelled = True`) are excluded from range queries but retained in the database.

Model: `backend/open_webui/models/calendar.py`

### calendar_event_attendee

Tracks attendee RSVPs for shared calendar events.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| event_id | Text | not null | Reference to the calendar event |
| user_id | Text | not null | User invited to the event |
| status | Text | not null, default `'pending'` | RSVP status: `pending`, `accepted`, `declined`, `tentative` |
| meta | JSON | nullable | Optional metadata |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: unique (event_id, user_id); index `ix_calendar_event_attendee_user` on (user_id, status).

Things to know about the calendar_event_attendee table:

- Attendees are replaced in bulk when an event is updated with a new attendee list.
- Deleting an event cascades to delete all attendee records.

Model: `backend/open_webui/models/calendar.py`

### canvas

Stores shared whiteboards ([Canvas](/features/canvas/)).

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | Owner of the canvas |
| title | Text | not null | Display title |
| data | JSON | nullable | Canvas content and elements |
| meta | JSON | nullable | Canvas metadata |
| folder_id | Text | nullable | Parent folder ID, null when outside a folder |
| created_at | BigInteger | not null | Creation timestamp (nanoseconds) |
| updated_at | BigInteger | not null | Last update timestamp (nanoseconds) |

Keys and indexes: index `ix_canvas_user_id` on (user_id); index `ix_canvas_folder_id` on (folder_id).

Access control is stored in `access_grant` with `resource_type = 'canvas'`.

Model: `backend/open_webui/models/canvases.py`

### channel

Manages chat channels and their configurations.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | nullable | Owner/creator of channel |
| type | Text | nullable | Channel type |
| name | Text | nullable | Channel name |
| description | Text | nullable | Channel description |
| is_private | Boolean | nullable | Private flag for `group` type channels |
| data | JSON | nullable | Flexible data storage |
| meta | JSON | nullable | Channel metadata |
| created_at | BigInteger | nullable | Creation timestamp (nanoseconds) |
| updated_at | BigInteger | nullable | Last update timestamp (nanoseconds) |
| updated_by | Text | nullable | User who last updated the channel |
| archived_at | BigInteger | nullable | Archive timestamp (nanoseconds) |
| archived_by | Text | nullable | User who archived the channel |
| deleted_at | BigInteger | nullable | Deletion timestamp (nanoseconds) |
| deleted_by | Text | nullable | User who deleted the channel |

Things to know about the channel table:

- Uses UUID for primary key
- Case-insensitive channel names (stored lowercase)
- Channel listing and member queries return only rows where both `archived_at` and `deleted_at` are null, so the schema is shaped for archiving and soft deletion.
- No code path writes `archived_at`, `archived_by`, `deleted_at`, `deleted_by` or `updated_by`. Deleting a channel removes the row outright, so a deleted channel leaves nothing behind for the `deleted_at` filter to exclude. Anyone querying this table directly will find those five columns null on every row.
- Channel access is managed through the `access_grant` table with `resource_type = 'channel'`.

Model: `backend/open_webui/models/channels.py`

### channel_file

Links files to channels and messages.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | Owner of the relationship |
| channel_id | Text | not null, FK `channel.id`, on delete cascade | Reference to the channel |
| message_id | Text | nullable, FK `message.id`, on delete cascade | Reference to associated message |
| file_id | Text | not null, FK `file.id`, on delete cascade | Reference to the file |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: unique (channel_id, file_id).

Things to know about the channel_file table:

- All three foreign keys cascade on delete, `message_id` included, so deleting the message a file was attached to removes the row here as well as deleting the channel or the file
- Indexed on `channel_id`, `file_id` and `user_id` for performance

Model: `backend/open_webui/models/channels.py`

### channel_member

Tracks user membership and permissions within channels.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier for the channel membership |
| channel_id | Text | not null | Reference to the channel |
| user_id | Text | nullable | Reference to the user |
| app_id | Text | nullable | Reference to the app, for app memberships |
| role | Text | nullable | Member's role within the channel |
| status | Text | nullable | Membership status: `joined` or `left` |
| is_active | Boolean | not null, default `true` | Whether the membership is live |
| is_channel_muted | Boolean | not null, default `false` | Per-member mute flag |
| is_channel_pinned | Boolean | not null, default `false` | Per-member pin flag |
| data | JSON | nullable | Extensible data payload |
| meta | JSON | nullable | Optional metadata |
| invited_at | BigInteger | nullable | Invitation timestamp (nanoseconds) |
| invited_by | Text | nullable | User who added this member |
| joined_at | BigInteger | nullable | Join timestamp (nanoseconds) |
| left_at | BigInteger | nullable | Leave timestamp (nanoseconds) |
| last_read_at | BigInteger | nullable | Last read timestamp, drives unread state |
| created_at | BigInteger | nullable | Timestamp when membership was created |
| updated_at | BigInteger | nullable | Last update timestamp (nanoseconds) |

Keys and indexes: unique (channel_id, app_id).

Things to know about the channel_member table:

- `status` is written as `joined` when the membership is created. Leaving a channel writes `left`, sets `is_active` to false and stamps `left_at`. The row survives.
- `is_active` is the flag that channel listings and member listings filter on, so a membership someone has left drops out of those results while remaining in the table. It is also written by `POST /api/v1/channels/{id}/members/active`.
- `last_read_at` is stamped when the membership is created and updated over the socket connection when the user reads the channel.
- `role` is read in one place, to test whether a member is a `manager`. Nothing writes `manager`. User memberships leave `role` null and app memberships are written as `member`, so that test never matches. Manager-only actions such as viewing and creating channel webhooks fall through to the other two branches of the check: the channel's own `user_id`, or an instance admin.
- `is_channel_muted` is the member's [**Mentions only**](/features/channels#muting-a-channel) setting, written by `POST /api/v1/channels/{id}/members/mute`. Muting a standard channel the member has never opened creates their membership row. While it is true, channel notification webhooks reach the member only for messages that mention them.
- `joined_at` is NOT NULL in the database while the SQLAlchemy model omits the flag. The database constraint is the one that applies.
- Removing an app from a channel, or uninstalling the app, sets `is_active` to false and stamps `left_at`. `status` stays `joined`. Adding the app again reactivates the same row.
- A check constraint requires exactly one of the two on every row, and (`channel_id`, `app_id`) is unique.
- Deleting a user account leaves their `channel_member` rows in place. Member listings skip rows whose user no longer exists.

Model: `backend/open_webui/models/channels.py`

### channel_webhook

Stores per-channel incoming webhooks for unauthenticated posting. Incoming webhooks that post messages into one channel without a signed-in user.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| channel_id | Text | not null | Channel the webhook posts into |
| user_id | Text | not null | User who created the webhook |
| name | Text | not null | Display name shown on its messages |
| profile_image_url | Text | nullable | Avatar shown on its messages |
| token | Text | not null | Secret used to authorize posting |
| last_used_at | BigInteger | nullable | Timestamp of the last post |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Things to know about the channel_webhook table:

- Deleting a channel cascades to delete its webhooks.
- `token` is a URL-safe random token carrying 32 bytes of entropy, generated with `secrets.token_urlsafe(32)`, stored in plain text and carried in the request path. `POST /api/v1/channels/webhooks/{webhook_id}/{token}` takes no authentication and matches the `id` and `token` pair against this table, so anyone holding the pair can post to the channel.
- `last_used_at` is stamped on each accepted post.
- Listing and creating webhooks require the caller to be an instance admin or the channel's own creator. See the `role` note on the [Channel Member Table](#channel_member) for why the membership-based manager branch of that check never matches.
- The webhook's `id` is stored in the posted message's `meta.webhook`, and the interface labels the message with the name **Webhook**.

Model: `backend/open_webui/models/channels.py`

### chat

Stores chat sessions and their metadata.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | primary key | Unique identifier (UUID) |
| user_id | String | nullable, indexed | Owner of the chat |
| title | Text | nullable | Chat title |
| chat | JSON | nullable | Chat settings such as the models and parameters, with the messages in `chat_message` |
| created_at | BigInteger | nullable, indexed | Creation timestamp |
| updated_at | BigInteger | nullable, indexed | Last update timestamp |
| share_id | Text | nullable, unique | Sharing identifier |
| archived | Boolean | nullable, default `false` | Archive status |
| pinned | Boolean | nullable, default `false` | Pin status |
| meta | JSON | nullable, default `'{}'` | Metadata |
| variables | JSON | nullable | Values filled in for the model's chat variables |
| folder_id | Text | nullable | Parent folder ID |
| task_id | Text | nullable | The task this chat was started from, if any |
| todos | JSON | nullable | Chat-level task/todo list used by agentic workflows |
| summary | Text | nullable | Optional chat summary text |
| current_message_id | Text | nullable | Current (active leaf) message of the chat's history |
| last_read_at | BigInteger | nullable | Last read timestamp used for unread indicators |
| timer_at | BigInteger | nullable | Due time in nanoseconds, set only while a timer chat waits to be claimed |

Keys and indexes: index `folder_id_idx` on (folder_id); index `ix_chat_task_id` on (task_id); index `user_id_pinned_idx` on (user_id, pinned); index `user_id_archived_idx` on (user_id, archived); index `updated_at_user_id_idx` on (updated_at, user_id); index `folder_id_user_id_idx` on (folder_id, user_id); index `user_id_updated_at_id_idx` on (user_id, updated_at DESC, id); index `timer_at_idx` on (timer_at) (partial); index `user_id_timer_at_idx` on (user_id, timer_at) (partial); index `user_id_folder_unread_idx` on (user_id, folder_id, archived, updated_at, last_read_at, id).

Things to know about the chat table:

- `last_read_at` is used by sidebar unread state logic (compare with `updated_at`).
- `share_id` references the `shared_chat.id` token when the chat has an active share link.
- `current_message_id` records the chat's current message, the leaf of the active branch that a new reply continues from. Context compaction and context-usage resolution read it so they work on the active branch only.
- `variables` holds the values a user filled in for the [chat variables](/features/models/system-prompts-and-parameters#chat-variables) declared by the model's system prompt, as a flat map keyed by variable name, and is copied along when the chat's owner forks or clones it. A copy made by anyone else starts with an empty map. Temporary chats keep their values in the request only, so nothing is stored.

Model: `backend/open_webui/models/chats.py`

### chat_file

Links files to chats and messages.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | User associated with the file |
| chat_id | Text | not null, FK `chat.id`, on delete cascade | Reference to the chat |
| message_id | Text | nullable | Reference to associated message |
| file_id | Text | not null, FK `file.id`, on delete cascade | Reference to the file |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: unique (chat_id, file_id).

Things to know about the chat_file table:

- Foreign key relationships with CASCADE delete
- Indexed on `chat_id`, `file_id`, `message_id` and `user_id` for performance

Model: `backend/open_webui/models/chats.py`

### chat_message

Normalized per-message store for chat conversations. The `chat_message` table holds the messages of every chat, one row per message, distinct from the channel [Message Table](#message) (which holds channel and thread messages).

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| chat_id | Text | not null, indexed, FK `chat.id`, on delete cascade | Parent chat |
| user_id | Text | nullable, indexed | Author of the message |
| role | Text | not null | Message role: `user`, `assistant`, or `system` |
| parent_id | Text | nullable | Parent message id (for branched conversations) |
| content | JSON | nullable | Message content (a string or a list of content blocks) |
| output | JSON | nullable | Generated output payload |
| model_id | Text | nullable, indexed | Model that produced the message |
| files | JSON | nullable | Attached files |
| sources | JSON | nullable | Retrieval/citation sources |
| embeds | JSON | nullable | Embedded artifacts |
| meta | JSON | nullable | Message metadata; marks internal sub-agent and timer messages |
| done | Boolean | nullable | Whether generation completed |
| status_history | JSON | nullable | Streamed status updates during generation |
| error | JSON | nullable | Error payload when generation failed |
| usage | JSON | nullable | Token/usage statistics |
| context_summary | Text | nullable | Per-message context summary |
| data | JSON | nullable | Other message fields that have no column of their own |
| created_at | BigInteger | nullable, indexed | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

Keys and indexes: index `chat_message_chat_parent_idx` on (chat_id, parent_id); index `chat_message_model_created_idx` on (model_id, created_at); index `chat_message_user_created_idx` on (user_id, created_at); index `chat_message_chat_role_done_idx` on (chat_id, role, done).

Things to know about the chat_message table:

- Deleting a chat cascades to delete its messages (`chat_id` foreign key with `ON DELETE CASCADE`).
- `context_summary` stores a summary of the message's context.
- `meta` carries per-message metadata and is what marks the messages Open WebUI injects on a user's behalf, such as a [sub-agent](/features/chat/agent-tools#sub-agents) result or a fired [timer](/features/chat/agent-tools#timers), so the interface can render them differently from a message the user typed.
- [Chat search](/features/chat/) matches the text in `chat_message.content` and the chat titles.

Model: `backend/open_webui/models/chat_messages.py`

### chat_view_state

Stores each user's saved tab layout for a chat.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| user_id | Text | primary key | User the view belongs to |
| chat_id | Text | primary key, indexed | Chat the view belongs to |
| state | JSON | not null | Open tabs, split layout and selected terminal |
| updated_at | BigInteger | not null | Last update timestamp (seconds) |

Things to know about the chat_view_state table:

- It holds the tabs a user had open in a chat, so they are restored when the chat is reopened, on any device. `GET` and `POST /api/v1/chats/{id}/view` read and save it for any user who can read the chat.
- Each row is private to its user, even for shared chats. The endpoints only read and write the signed-in user's own row. A saved view is limited to 1 MiB.
- Deleting a chat deletes its rows, and deleting a user deletes that user's rows.

Model: `backend/open_webui/models/chat_views.py`

### comment

Stores comments and replies on workspace items, notes and chats.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | nullable | Author; empty once the comment is deleted |
| resource_type | Text | not null | Type of the commented item: `model`, `knowledge`, `prompt`, `skill`, `tool`, `note`, `chat`, `task` or `canvas` |
| resource_id | Text | not null | ID of the commented item |
| parent_id | Text | nullable | Top-level comment of the thread; empty on a top-level comment |
| reply_to_id | Text | nullable | Comment this reply answers |
| content | Text | not null | Comment text |
| target_type | Text | nullable | Part of the item the comment points at: `note_page`, `chat_message` or `canvas_node` |
| target_id | Text | nullable | ID of that part |
| meta | JSON | nullable | The quoted text range (`anchor`) of a comment on selected text |
| created_at | BigInteger | not null | Creation timestamp (nanoseconds) |
| updated_at | BigInteger | not null | Last update timestamp (nanoseconds) |
| deleted_at | BigInteger | nullable | Deletion timestamp (nanoseconds) |

Keys and indexes: index `ix_comment_resource` on (resource_type, resource_id, parent_id, created_at, id); index `ix_comment_parent` on (parent_id, created_at, id); index `ix_comment_target` on (resource_type, resource_id, target_type, target_id).

Things to know about the comment table:

- Deleting a comment keeps its row so threads and quoted replies stay intact. `content` is emptied, `user_id` and `meta` are cleared and `deleted_at` is set.
- Deleting the commented item deletes its comments and their reactions.

Model: `backend/open_webui/models/comments.py`

### comment_reaction

Records emoji reactions to comments.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | User who reacted |
| comment_id | Text | not null, indexed | Reference to the comment |
| name | Text | not null | Reaction (emoji) name |
| created_at | BigInteger | not null | Creation timestamp |

Keys and indexes: unique (comment_id, user_id, name).

Things to know about the comment_reaction table:

- A user can add each reaction to a comment once.

Model: `backend/open_webui/models/comments.py`

### config

Maintains system-wide configuration settings. The config table is **per-key**. Every setting is its own row, keyed by a dot-notation path.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| key | Text | primary key | Config key in dot notation (e.g. `audio.stt.engine`) |
| value | JSON | not null | The stored value for this key |
| updated_at | BigInteger | nullable | Last update timestamp (epoch) |

Things to know about the config table:

- The old table is kept as **`config_old`** and is not used at runtime.
- Reads/writes go through individual keys, which avoids rewriting the entire configuration blob on every change.

Model: `backend/open_webui/models/config.py`

### feedback

Captures user feedback and ratings.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | nullable | User who provided feedback |
| version | BigInteger | nullable, default `0` | Feedback version number |
| type | Text | nullable | Type of feedback |
| data | JSON | nullable | Feedback data including ratings |
| meta | JSON | nullable | Metadata (chat_id, etc) |
| snapshot | JSON | nullable | Associated chat snapshot |
| created_at | BigInteger | nullable | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

Model: `backend/open_webui/models/feedbacks.py`

### file

Manages uploaded files and their metadata.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | primary key | Unique identifier |
| user_id | String | nullable, indexed | Owner of the file |
| hash | Text | nullable | File hash/checksum |
| filename | Text | nullable | Name of the file |
| path | Text | nullable | File system path |
| data | JSON | nullable | File-related data |
| meta | JSON | nullable | File metadata |
| created_at | BigInteger | nullable, indexed | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

The `meta` field's expected structure:

```python
{
    "name": string,          # Optional display name
    "content_type": string,  # MIME type
    "size": integer,         # File size in bytes
    # Additional metadata supported via ConfigDict(extra="allow")
}
```

- On PostgreSQL, the partial index `file_pending_knowledge_idx` covers files whose `data.status` is `pending` or `processing`, keyed on the knowledge base id in `meta.data.knowledge_id`. Opening a knowledge base uses it to find files still being processed with a short index lookup. SQLite has no such index.

Model: `backend/open_webui/models/files.py`

### folder

Organizes files and content into hierarchical structures.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| parent_id | Text | nullable | Parent folder ID for hierarchy |
| user_id | Text | nullable | Owner of the folder |
| name | Text | nullable | Folder name |
| items | JSON | nullable | Folder contents |
| meta | JSON | nullable | Folder metadata |
| data | JSON | nullable | Additional folder data |
| is_expanded | Boolean | nullable, default `false` | UI expansion state |
| task_counter | BigInteger | not null, default `'0'` | Last task number issued in this folder; the next task gets the following number |
| created_at | BigInteger | nullable | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

Things to know about the folder table:

- Primary key is composite (`id`, `user_id`)
- Folders can be nested (`parent_id` reference)
- Root folders have null `parent_id`
- Folder names must be unique within the same parent

Model: `backend/open_webui/models/folders.py`

### folder_view_state

Stores each user's saved tab layout for a folder.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| user_id | Text | primary key | User the view belongs to |
| folder_id | Text | primary key, indexed | Folder the view belongs to |
| state | JSON | not null | Open tabs, split layout and selected terminal |
| revision | BigInteger | not null | Save counter. A save over an out-of-date revision is refused |
| updated_at | BigInteger | not null | Last update timestamp (seconds) |

Things to know about the folder_view_state table:

- It holds the tabs a user had open in a folder, so they are restored when the folder is reopened, on any device. Each row is private to its user, even for shared folders.
- Deleting a folder deletes its rows, and deleting a user deletes that user's rows.

Model: `backend/open_webui/models/folder_views.py`

### function

Stores custom functions and their configurations.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | primary key | Unique identifier |
| version_id | Text | nullable | Production version (`function_history.id`) |
| user_id | String | nullable, indexed | Owner of the function |
| name | Text | not null | Function name |
| type | Text | not null | Function type |
| content | Text | nullable | Function content/code |
| meta | JSON (text) | nullable | Function metadata |
| valves | JSON (text) | nullable | Function control settings |
| is_active | Boolean | nullable, default `false` | Function active status |
| is_global | Boolean | nullable | Global availability flag |
| updated_at | BigInteger | nullable | Last update timestamp |
| created_at | BigInteger | nullable | Creation timestamp |

Keys and indexes: index `is_global_idx` on (is_global).

Things to know about the function table:

- `type` is one of: `pipe`, `filter`, `action`, `event`. The type is auto-detected from the top-level class name in the function's source code.

Model: `backend/open_webui/models/functions.py`

### function_history

Saved versions of function source code and metadata.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| function_id | Text | not null, indexed | Function the version belongs to |
| parent_id | Text | nullable | Version this one was saved on top of |
| snapshot | JSON | not null | Saved name, source code and metadata |
| user_id | Text | not null | User who saved the version |
| commit_message | Text | nullable | Description entered when saving |
| created_at | BigInteger | not null | Creation timestamp |

Things to know about the function history table:

- The snapshot holds the name, the source code and the description and translations from `meta`. Valves, the active and global switches and the detected type stay on the `function` row.

Model: `backend/open_webui/models/function_history.py`

### group

Manages user groups and their permissions.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| parent_group_id | Text | nullable, indexed, FK `group.id`, on delete set null | Parent group for [nested groups](/features/authentication-access/rbac/groups#nested-groups), `NULL` for a top-level group |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | nullable | Group owner/creator |
| name | Text | nullable | Group name |
| description | Text | nullable | Group description |
| data | JSON | nullable | Additional group data |
| meta | JSON | nullable | Group metadata |
| permissions | JSON | nullable | Permission configuration |
| created_at | BigInteger | nullable | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

Things to know about the group table:

- Members of a group inherit the permissions and access grants of every group above it
- Deleting a group moves its subgroups up to its own parent and deletes its memberships and its access grants
- `data.config.default_models` holds the group's [default models](/features/authentication-access/rbac/groups#default-models-per-group) as a list of model IDs, and `data.config.share` holds the **Who can share to this group** setting

Model: `backend/open_webui/models/groups.py`

### group_member

Tracks user membership within groups.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| group_id | Text | not null, FK `group.id`, on delete cascade | Reference to the group |
| user_id | Text | not null | Reference to the user |
| created_at | BigInteger | nullable | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

Keys and indexes: index `ix_group_member_user_id_group_id` on (user_id, group_id).

Things to know about the group_member table:

- Unique constraint on (`group_id`, `user_id`) to prevent duplicate memberships, which also serves lookups that start from a group
- Foreign key relationships with CASCADE delete to group and user tables

Model: `backend/open_webui/models/groups.py`

### knowledge

Stores knowledge base entries and related information.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | nullable | Knowledge base owner |
| name | Text | nullable | Knowledge base name |
| description | Text | nullable | Knowledge base description |
| meta | JSON | nullable | Additional metadata |
| created_at | BigInteger | nullable | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

Model: `backend/open_webui/models/knowledge.py`

### knowledge_directory

Nestable folders that organize files within a knowledge base. Nestable folders that organize the files inside one knowledge base. The `directory_id` column on the [Knowledge File Table](#knowledge_file) links files to them.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| knowledge_id | Text | not null, FK `knowledge.id`, on delete cascade | Parent knowledge base |
| parent_id | Text | nullable, FK `knowledge_directory.id`, on delete cascade | Parent directory for nesting |
| name | Text | not null | Directory name |
| user_id | Text | not null | User who created the directory |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: unique (knowledge_id, parent_id, name); index `ix_knowledge_directory_knowledge_id` on (knowledge_id); index `ix_knowledge_directory_parent_id` on (parent_id).

Things to know about the knowledge_directory table:

- Directories nest through the self-referencing `parent_id`. Root directories have a null `parent_id`.
- Directory names are unique among siblings within one knowledge base.
- Deleting a knowledge base cascades to its directories. Deleting a directory cascades to the directories nested inside it.

Model: `backend/open_webui/models/knowledge.py`

### knowledge_file

Links files to knowledge bases.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| knowledge_id | Text | not null, FK `knowledge.id`, on delete cascade | Reference to the knowledge base |
| file_id | Text | not null, FK `file.id`, on delete cascade | Reference to the file |
| directory_id | Text | nullable, FK `knowledge_directory.id`, on delete set null | Directory holding the file |
| user_id | Text | not null | Owner of the relationship |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: unique (knowledge_id, file_id); index `ix_knowledge_file_directory_id` on (directory_id).

Things to know about the knowledge_file table:

- Foreign key relationships with CASCADE delete
- Indexed on `knowledge_id`, `file_id` and `user_id` for performance
- `directory_id` is the one foreign key here that sets null on delete while the others cascade. Deleting a directory keeps its files and sets their `directory_id` to null, which puts them at the root of their knowledge base.

Access control for resources (models, knowledge bases, tools, prompts, notes, files, channels) is managed through the `access_grant` table. Each grant entry specifies a resource, a principal (user or group), and a permission level (read or write). See the [Access Grant Table](#access_grant) section above for details.

Model: `backend/open_webui/models/knowledge.py`

### memory

Maintains chat history and context memory.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | primary key | Unique identifier (UUID) |
| user_id | String | nullable, indexed | Memory owner |
| type | String | nullable, indexed, default `'context'` | Memory type: `user` or `context` |
| path | Text | nullable | Optional path for organizing memories into a hierarchy |
| folder_id | Text | nullable | Folder the memory is scoped to, null for every chat |
| content | Text | nullable | Memory content |
| meta | JSON | nullable | Optional metadata |
| updated_at | BigInteger | nullable | Last update timestamp |
| created_at | BigInteger | nullable | Creation timestamp |

Keys and indexes: index `ix_memory_id_user_id` on (id, user_id); index `ix_memory_user_id_folder_id` on (user_id, folder_id).

Things to know about the memory table:

- `type` distinguishes `user` memories (explicit, user-curated facts) from `context` memories (learned from conversation). It is indexed for per-type lookups.
- `path` and `meta` back the expanded builtin memory tools, which let the model organize memories under paths and attach structured metadata.
- The index `ix_memory_user_id_folder_id` on `(user_id, folder_id)` speeds up folder memory lookups. `folder_id` is not a foreign key. Deleting a folder deletes the memories that carry its ID.

Model: `backend/open_webui/models/memories.py`

### message

Stores individual chat messages and their content.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | nullable | Message author |
| app_id | Text | nullable | App that posted the message |
| channel_id | Text | nullable | Associated channel |
| reply_to_id | Text | nullable | Message this one quotes in its reply |
| parent_id | Text | nullable, indexed | Thread root for threaded replies |
| is_pinned | Boolean | not null, default `false` | Whether the message is pinned in its channel |
| pinned_at | BigInteger | nullable | Pin timestamp (nanoseconds) |
| pinned_by | Text | nullable | User who pinned the message |
| content | Text | nullable | Message content |
| data | JSON | nullable | Additional message data |
| meta | JSON | nullable | Message metadata |
| created_at | BigInteger | nullable | Creation timestamp (nanoseconds) |
| updated_at | BigInteger | nullable | Last update timestamp (nanoseconds) |

Keys and indexes: index `ix_message_channel_parent_created` on (channel_id, parent_id, created_at).

Things to know about the message table:

- Indexed on (`channel_id`, `parent_id`, `created_at`) and on `parent_id` (`ix_message_channel_parent_created`, `ix_message_parent_id`) for loading channel message lists and threads.
- `parent_id` and `reply_to_id` do different jobs. `parent_id` is the thread root. A channel's message list selects rows with a null `parent_id`, and a thread is read by selecting rows whose `parent_id` is the root message. `reply_to_id` points at a single message that the reply quotes, and the quoted message is fetched and attached when a message is served.
- `is_pinned`, `pinned_at` and `pinned_by` are written together by `POST /api/v1/channels/{id}/messages/{message_id}/pin`. Unpinning clears `pinned_at` and `pinned_by` back to null. `GET /api/v1/channels/{id}/messages/pinned` reads them.
- Messages posted by an app carry its `app_id` and a null `user_id`, and keep their buttons and cards in `data` under `app` (`actions` and `embeds`).
- `meta` carries the webhook identity for messages posted through a [channel webhook](#channel_webhook), under a `webhook` key, which is what lets those messages render with the webhook's name and image. A model's reply carries the model's ID and name there, plus `done` once the reply is complete. Both messages an automation posts carry its `automation_id`. Open WebUI writes `meta` itself, and a `meta` sent with a request to post or edit a message is ignored.

Model: `backend/open_webui/models/messages.py`

### message_reaction

Records user reactions (emojis/responses) to messages.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | nullable | User who reacted |
| message_id | Text | nullable, indexed | Associated message |
| name | Text | nullable | Reaction name/emoji |
| created_at | BigInteger | nullable | Reaction timestamp |

Things to know about the message_reaction table:

- `user_id`, `message_id` and `name` are NOT NULL in the database while the SQLAlchemy model declares them without the flag. The database constraint is the one that applies.

Model: `backend/open_webui/models/messages.py`

### model

Manages AI model configurations and settings.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Model identifier |
| user_id | Text | nullable | Model owner |
| base_model_id | Text | nullable | Parent model reference |
| name | Text | nullable | Display name |
| params | JSON (text) | nullable | Model parameters |
| meta | JSON (text) | nullable | Model metadata |
| version_id | Text | nullable | Production version (`model_history.id`) |
| is_active | Boolean | nullable, default `true` | Active status |
| updated_at | BigInteger | nullable | Last update timestamp |
| created_at | BigInteger | nullable | Creation timestamp |

Model: `backend/open_webui/models/models.py`

### model_history

Saved versions of workspace model configurations.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| model_id | Text | not null, indexed | Model the version belongs to |
| parent_id | Text | nullable | Version this one was saved on top of |
| snapshot | JSON | not null | Saved name, base model, params and meta |
| user_id | Text | not null | User who saved the version |
| commit_message | Text | nullable | Description entered when saving |
| created_at | BigInteger | not null | Creation timestamp |

Things to know about the model history table:

- The snapshot holds `name`, `base_model_id`, `params` and `meta`. The hidden flag, the enabled switch and the access grants stay on the live model.

Model: `backend/open_webui/models/model_history.py`

### nonce

Stores one-time keys until they expire when Redis is not configured, such as SAML assertion IDs used to block replay across workers and restarts.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique one-time key, for example `auth:saml:<assertion id>` |
| expires_at | BigInteger | not null | Expiration timestamp (epoch seconds) |

Keys and indexes: index `ix_nonce_expires_at` on (expires_at).

Expired rows are deleted whenever a new key is claimed.

Model: `backend/open_webui/models/nonces.py`

### note

Stores user-created notes and annotations.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier |
| user_id | Text | nullable | Owner of the note |
| title | Text | nullable | Note title |
| data | JSON | nullable | Note content and data |
| meta | JSON | nullable | Note metadata |
| folder_id | Text | nullable | Parent folder ID |
| created_at | BigInteger | nullable | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

Keys and indexes: index `ix_note_folder_id` on (folder_id).

Each note's pages live in `data.pages`, and each page holds its markdown body under `content.md`. Top-level `data.content` is kept as a derived copy, and if top-level `data.content.md` holds an object or an array, Open WebUI converts it to a fenced `json` code block on save.

Pin state is stored in the [Resource Pin Table](#resource_pin). The API returns `is_pinned` per request from the calling user's rows.

Model: `backend/open_webui/models/notes.py`

### note_history

Stores saved snapshots of note pages.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| note_id | Text | not null, FK `note.id`, on delete cascade | Note the snapshot belongs to |
| page_id | Text | not null | Page within the note |
| title | Text | not null | Page title at the time of the snapshot |
| snapshot | JSON | not null | Saved page content |
| created_at | BigInteger | not null | Creation timestamp (nanoseconds) |

Keys and indexes: index `ix_note_history_note_id_page_id_created_at` on (note_id, page_id, created_at).

Snapshots are saved when an editing session ends and before page content is replaced. Deleting a note cascades to delete its history rows.

Model: `backend/open_webui/models/notes.py`

### note_link

Stores links and embeds extracted from note pages on every write.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| source_note_id | Text | not null, FK `note.id`, on delete cascade | Note containing the link or embed |
| source_page_id | Text | not null | Page containing the link or embed |
| source_block_id | Text | nullable | Block containing the link or embed, when present |
| target_note_id | Text | not null | Linked or embedded note ID |
| target_page_id | Text | nullable | Linked or embedded page ID, when present |
| target_block_id | Text | nullable | Linked or embedded block ID, when present |
| kind | Text | not null | `link` or `embed` |
| context | Text | nullable | Surrounding text snippet for the link |
| created_at | BigInteger | not null | Creation timestamp (nanoseconds) |

Keys and indexes: index `ix_note_link_source_note_id` on (source_note_id); index `ix_note_link_target` on (target_note_id, target_page_id).

Target columns carry no foreign key, so links to deleted pages remain stored as unresolved. Deleting a source note cascades to delete its outgoing links.

Model: `backend/open_webui/models/notes.py`

### notification

Stores each user's inbox notifications.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | Recipient |
| event_type | Text | not null | Kind of notification, such as `comment.replied`, `channel.mentioned`, `calendar.alert_triggered`, `automation.run_failed` or `system.announcement` |
| event_key | Text | not null | Identifier of the occurrence that caused it |
| actor_type | Text | not null | `user` or `system` |
| actor_id | Text | nullable | User who caused it; empty for `system` |
| resource_type | Text | nullable | Type of the item it belongs to |
| resource_id | Text | nullable | ID of that item |
| object_type | Text | nullable | Type of the specific object, such as `comment` |
| object_id | Text | nullable | ID of that object |
| data | JSON | not null | Event details shown in the inbox |
| seen_at | BigInteger | nullable | When the user saw it in the inbox (nanoseconds) |
| read_at | BigInteger | nullable | When the user read it (nanoseconds) |
| created_at | BigInteger | not null | Creation timestamp (nanoseconds) |
| updated_at | BigInteger | not null | Last update timestamp (nanoseconds) |

Keys and indexes: unique (user_id, event_key); index `ix_notification_user_created` on (user_id, created_at, id); index `ix_notification_unseen` on (user_id, created_at, id) (partial); index `ix_notification_resource` on (resource_type, resource_id); index `ix_notification_object` on (object_type, object_id).

Things to know about the notification table:

- Unique constraint on (`user_id`, `event_key`), so one occurrence notifies a user once.
- `resource_type` and `resource_id` are both set or both empty, and so are `object_type` and `object_id`.
- Rows are created only while the notifications setting is on.
- Indexed on (`user_id`, `created_at`, `id`), on the same columns for unseen rows only, on (`resource_type`, `resource_id`) and on (`object_type`, `object_id`).

Model: `backend/open_webui/models/notifications.py`

### oauth_session

Manages active OAuth sessions for users.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique session identifier |
| user_id | Text | not null | Associated user |
| provider | Text | not null | OAuth provider (e.g., 'google') |
| token | Text | not null | Encrypted OAuth token set |
| expires_at | BigInteger | not null | Token expiration timestamp |
| created_at | BigInteger | not null | Session creation timestamp |
| updated_at | BigInteger | not null | Session last update timestamp |

Keys and indexes: index `idx_oauth_session_user_id` on (user_id); index `idx_oauth_session_expires_at` on (expires_at); index `idx_oauth_session_user_provider` on (user_id, provider).

Things to know about the oauth_session table:

- The relationship to `user` is one-to-many. Each sign-in inserts a new row, so several rows can exist for the same user and the same provider. `OAUTH_MAX_SESSIONS_PER_USER` (default 10) caps how many a user may hold per provider. On sign-in the oldest rows above the cap, by last sign-in or token refresh, are deleted.
- Deleting a user cascades to delete their sessions.
- `token` holds the provider's token set (access token, ID token and refresh token) as JSON, encrypted at rest with Fernet before it is written and decrypted on read. The key comes from `OAUTH_SESSION_TOKEN_ENCRYPTION_KEY`, which falls back to `WEBUI_SECRET_KEY`. A key that is not already 44 characters is hashed with SHA-256 and base64-encoded to the length Fernet requires.

Model: `backend/open_webui/models/oauth_sessions.py`

### prompt

Stores templates and configurations for AI prompts.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| command | String | nullable, unique, indexed | Unique command identifier |
| user_id | String | nullable, indexed | Owner of the prompt |
| name | Text | nullable | Display name of the prompt |
| content | Text | nullable | Prompt content/template |
| data | JSON | nullable | Additional prompt data |
| meta | JSON | nullable | Prompt metadata |
| tags | JSON | nullable | Associated tags |
| is_active | Boolean | nullable, default `true` | Active status |
| version_id | Text | nullable | Current version identifier |
| created_at | BigInteger | nullable | Creation timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |

Model: `backend/open_webui/models/prompts.py`

### prompt_history

Tracks version history and snapshots for prompts.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| prompt_id | Text | not null, indexed | Reference to the prompt |
| parent_id | Text | nullable | Reference to the parent version |
| snapshot | JSON | not null | Snapshot of the prompt at version |
| user_id | Text | not null | User who created the version |
| commit_message | Text | nullable | Version commit message |
| created_at | BigInteger | not null | Creation timestamp |

Model: `backend/open_webui/models/prompt_history.py`

### resource_pin

Tracks per-user pinned folders, notes, canvases and artifacts. Each row records one resource pinned by one user to their own sidebar.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| user_id | Text | not null | User who pinned the resource |
| resource_type | Text | not null | `folder`, `note`, `canvas` or `artifact` |
| resource_id | Text | not null | ID of the pinned resource |
| created_at | BigInteger | not null | Pin creation timestamp (nanoseconds) |

Keys and indexes: unique (user_id, resource_type, resource_id); index `ix_resource_pin_resource` on (resource_type, resource_id).

Model: `backend/open_webui/models/pins.py`

### resource_tag

Links tags to the chats, notes and tasks that carry them.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| resource_type | Text | not null | `chat`, `note` or `task` |
| resource_id | Text | not null | ID of the chat, note or task |
| tag_id | Text | not null | Normalized tag identifier, as in the `tag` table |
| user_id | Text | not null | Owner of the chat, note or task's folder, whose tag this is |
| created_at | BigInteger | not null | Creation timestamp, which keeps the tags in order |

Keys and indexes: unique (resource_type, resource_id, tag_id); index `ix_resource_tag_user_id_tag_id` on (user_id, tag_id).

Things to know about the resource tag table:

- A tag can be linked to the same item only once.
- The tags of a chat, note or task are stored in this table.
- Deleting an item removes its links here.

Model: `backend/open_webui/models/tags.py`

### shared_chat

Stores snapshots of shared chats for link sharing.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Share token (UUID) used in `/s/{id}` URLs |
| chat_id | Text | not null, FK `chat.id`, on delete cascade | Reference to the original chat |
| user_id | Text | not null | User who created the share |
| title | Text | nullable | Chat title at time of sharing |
| chat | JSON | nullable | Snapshot of chat content at share time |
| created_at | BigInteger | nullable | Share creation timestamp |
| updated_at | BigInteger | nullable | Last re-snapshot timestamp |

Things to know about the shared_chat table:

- Each row is an immutable snapshot of the original chat at the time of sharing (or last re-share). The snapshot is updated when the user clicks "Update and Copy Link".
- Deleting the original chat cascades to delete the shared snapshot.
- Access control for shared chats is managed via the `access_grant` table with `resource_type = 'shared_chat'`.

Model: `backend/open_webui/models/shared_chats.py`

### skill

Stores reusable markdown instruction sets (Skills).

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | primary key | Unique identifier (UUID) |
| user_id | String | nullable | Owner/creator of the skill |
| name | Text | nullable, unique | Display name of the skill |
| description | Text | nullable | Short description (used in manifest) |
| content | Text | nullable | Full skill instructions (Markdown) |
| data | JSON | nullable | Skill files: `SKILL.md` and its supporting files |
| version_id | Text | nullable | Production version (`skill_history.id`) |
| meta | JSON | nullable | Skill metadata |
| is_active | Boolean | nullable, default `true` | Active status |
| updated_at | BigInteger | nullable | Last update timestamp |
| created_at | BigInteger | nullable | Creation timestamp |

Things to know about the skill table:

- Uses UUID for primary key
- Access control is managed through the `access_grant` table (resource_type `skill`)
- `description` is listed in the hidden `list_available_skills` result. `content` is loaded on demand via the `view_skill` builtin tool

Model: `backend/open_webui/models/skills.py`

### skill_history

Saved versions of skills, including their supporting files.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| skill_id | Text | not null, indexed | Skill the version belongs to |
| parent_id | Text | nullable | Version this one was saved on top of |
| snapshot | JSON | not null | Saved skill content and its files |
| user_id | Text | not null | User who saved the version |
| commit_message | Text | nullable | Description entered when saving |
| created_at | BigInteger | not null | Creation timestamp |

Model: `backend/open_webui/models/skill_history.py`

### tag

Manages tags/labels for content categorization.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | nullable | Normalized tag identifier |
| name | String | nullable, indexed | Display name |
| user_id | String | nullable, indexed | Tag owner |
| meta | JSON | nullable | Tag metadata |

Keys and indexes: primary key (id, user_id).

Things to know about the tag table:

- A tag row belongs to one user and is shared by that user's chats, notes and tasks (in folders they own). It is deleted once no chat, note or task carries it any more.

Model: `backend/open_webui/models/tags.py`

### task

Stores tasks tracked inside a folder.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| folder_id | Text | not null | Folder the task belongs to |
| number | BigInteger | not null | Task number, unique within the folder (from `folder.task_counter`) |
| user_id | Text | not null | User who created the task |
| title | Text | not null | Task title |
| description | Text | nullable | Task description |
| status | Text | not null | ID of one of the folder's statuses |
| priority | Text | nullable | `urgent`, `high`, `medium` or `low`; null when unset |
| assignee_id | Text | nullable | Assigned user |
| due_date | Text | nullable | Due date as an ISO date string |
| status_at | BigInteger | not null | When the current status began |
| status_durations | JSON | nullable | Seconds spent in each earlier status, keyed by status ID |
| started_at | BigInteger | nullable | When the task first entered a started status |
| completed_at | BigInteger | nullable | When the task was completed |
| canceled_at | BigInteger | nullable | When the task was canceled |
| data | JSON | nullable | Flexible data storage |
| meta | JSON | nullable | Task metadata |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: unique (folder_id, number); index `ix_task_assignee_id` on (assignee_id); index `ix_task_user_id` on (user_id).

Things to know about the task table:

- A folder's statuses live in its `meta.statuses`. A folder without its own uses the default workflow: Backlog, To do, In progress, Done and Canceled.
- `folder_id` and `assignee_id` carry no foreign key. Chats started from a task point back to it through `chat.task_id`.

Model: `backend/open_webui/models/tasks.py`

### task_history

Records each change to a task, one row per changed field.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier |
| task_id | Text | not null, FK `task.id`, on delete cascade | The task that changed |
| user_id | Text | nullable | User who made the change |
| field | Text | not null | Name of the changed column |
| old_value | Text | nullable | Previous value |
| new_value | Text | nullable | New value |
| old_name | Text | nullable | Previous display name when the value is an ID (a status, person or folder) |
| new_name | Text | nullable | New display name when the value is an ID |
| created_at | BigInteger | not null | When the change was made |

Keys and indexes: index `ix_task_history_task_id_created_at` on (task_id, created_at).

Things to know about the task_history table:

- Edits that the task's creator makes in the task's first three minutes are left out of its history.

Model: `backend/open_webui/models/tasks.py`

### team

Stores teams, which group users around shared work and can be nested.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| parent_id | Text | nullable, indexed, FK `team.id`, on delete set null | Parent team; null for a top-level team. Set to null when the parent is deleted |
| user_id | Text | not null | User who created the team |
| name | Text | not null | Team name |
| identifier | Text | nullable, unique | Short key such as `OWUI`, unique across teams |
| description | Text | nullable | Team description |
| is_private | Boolean | not null, default `true` | A private team is invite-only; a public one can be found and joined |
| permissions | JSON | nullable | Lowest team role allowed for each action that owners can open to members |
| data | JSON | nullable | Flexible data storage |
| meta | JSON | nullable | Team metadata |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |
| archived_at | BigInteger | nullable | Archive timestamp; an archived team is read-only and hidden from team lists until restored |
| archived_by | Text | nullable | User who archived the team |
| deleted_at | BigInteger | nullable | Deletion timestamp, reserved for a future grace period |
| deleted_by | Text | nullable | User who deleted the team |

Things to know about the team table:

- Deleting a team removes the row right away, so `deleted_at` and `deleted_by` stay null.
- Access to resources shared with a team is stored in the `access_grant` table with `principal_type = 'team'`.

Model: `backend/open_webui/models/teams.py`

### team_member

Tracks user membership and roles within teams.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier |
| team_id | Text | not null, FK `team.id`, on delete cascade | The team |
| user_id | Text | not null | The member |
| role | Text | not null, default `'member'` | `member` or `owner` |
| status | Text | nullable, default `'joined'` | `joined` or `invited`. Every write currently sets `joined` |
| invited_at | BigInteger | nullable | Invitation timestamp |
| invited_by | Text | nullable | User who sent the invitation |
| created_at | BigInteger | not null | Creation timestamp |
| updated_at | BigInteger | not null | Last update timestamp |

Keys and indexes: unique (team_id, user_id); index `ix_team_member_user_id_team_id` on (user_id, team_id).

Things to know about the team_member table:

- Rows with status `invited` never count for access, roles, lists or member counts.

Model: `backend/open_webui/models/teams.py`

### tool

Stores configurations for system tools and integrations.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | primary key | Unique identifier |
| version_id | Text | nullable | Production version (`tool_history.id`) |
| user_id | String | nullable, indexed | Tool owner |
| name | Text | nullable | Tool name |
| content | Text | nullable | Tool content/code |
| specs | JSON (text) | nullable | Tool specifications |
| meta | JSON (text) | nullable | Tool metadata |
| valves | JSON (text) | nullable | Tool control settings |
| is_active | Boolean | not null, default `true` | Whether the tool is enabled |
| updated_at | BigInteger | not null | Last update timestamp |
| created_at | BigInteger | nullable, indexed | Creation timestamp |

Model: `backend/open_webui/models/tools.py`

### tool_history

Saved versions of tool source code and metadata.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | Text | primary key | Unique identifier (UUID) |
| tool_id | Text | not null, indexed | Tool the version belongs to |
| parent_id | Text | nullable | Version this one was saved on top of |
| snapshot | JSON | not null | Saved name, source code and metadata |
| user_id | Text | not null | User who saved the version |
| commit_message | Text | nullable | Description entered when saving |
| created_at | BigInteger | not null | Creation timestamp |

Things to know about the tool history table:

- The snapshot holds the name, the source code and the description and translations from `meta`. Valves and access grants stay on the `tool` row.

Model: `backend/open_webui/models/tool_history.py`

### user

Maintains user profiles and account information.

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| id | String | primary key | Unique identifier |
| email | String | nullable, unique | User's email |
| username | String(50) | nullable | User's handle |
| role | String | nullable, default `'pending'` | User's role |
| name | String | not null | User's name |
| profile_image_url | Text | nullable | Profile image path |
| profile_banner_image_url | Text | nullable | Profile banner image path |
| bio | Text | nullable | User's biography |
| gender | Text | nullable | User's gender |
| date_of_birth | Date | nullable | User's date of birth |
| timezone | String | nullable | IANA time zone name |
| presence_state | String | nullable | Presence state |
| status_emoji | String | nullable | Emoji shown with status |
| status_message | Text | nullable | Status text |
| status_expires_at | BigInteger | nullable | Status expiry timestamp |
| info | JSON | nullable | Additional user info |
| variables | JSON | nullable | User variables substituted into system prompts |
| settings | JSON | nullable | User preferences |
| oauth | JSON | nullable | Identity provider subjects, keyed by provider |
| scim | JSON | nullable | SCIM provisioning data |
| archived_at | BigInteger | nullable | Archive timestamp (seconds), null when active |
| archived_by | Text | nullable | User ID of the admin who archived the account, `scim` when deactivated through SCIM, or null when active or no actor is recorded |
| last_active_at | BigInteger | nullable | Last activity timestamp |
| updated_at | BigInteger | nullable | Last update timestamp |
| created_at | BigInteger | nullable | Creation timestamp |

Things to know about the user table:

- Uses UUID for primary key
- One-to-One relationship with `auth` table (shared id)
- One-to-Many relationship with `oauth_session` table (via `user_id` foreign key), one row per sign-in
- `email` is unique case-insensitively, enforced by the partial unique index `uq_user_email_lower` on `lower(email)` where `email` is not null. Duplicate emails are covered in [Duplicate Emails](/getting-started/advanced-topics/database-migration#duplicate-emails-migration-failure).
- `variables` holds the user's own [user variables](/features/models/system-prompts-and-parameters#user-variables) as a flat map of string keys to string values, substituted into system prompts at request time. It is excluded from user API responses and is read through its own endpoints instead.
- `oauth` holds one subject per identity provider, so one account can hold a subject from several providers at once. It stores `{"<provider>": {"sub": "<subject>"}}`.
- API keys are rows in the [API Key Table](#api_key).
- `timezone` holds an IANA zone name (for example `Europe/Vienna`), written by `POST /api/v1/auths/update/timezone`. Calendar recurrence expansion, automation scheduling and the per-user usage statistics read it. An unset or unrecognised value falls back to the server's zone for calendars and automations, and to UTC for usage statistics.
- `status_emoji`, `status_message` and `status_expires_at` hold the status a user sets for themselves. They are written through `POST /api/v1/users/user/status/update`, which is refused unless the `users.enable_status` config key is on, and they are returned with the signin response and with channel member listings.
- `presence_state` is returned in channel member listings and in the socket session payload.

The `scim` field's expected structure:

```python
{
    "<provider>": {
        "external_id": string,  # externalId from the identity provider
    },
    # Multiple providers can be stored simultaneously
    # Example:
    # "microsoft": { "external_id": "abc-123" },
    # "okta": { "external_id": "def-456" }
}
```

**What it is for:**

- **SCIM account linking**: Stores per-provider `externalId` values from SCIM provisioning, enabling identity providers (like Azure AD, Okta) to match users by their external identifiers, not only by email.
- **Multi-provider support**: The per-provider key structure allows a single user to be provisioned from multiple identity providers simultaneously, each storing their own `externalId`.
- **OAuth fallback**: When looking up a user by `externalId`, the system falls back to matching it against the subject stored in the `oauth` field for the same provider if no `scim` entry is found, enabling seamless linking of SCIM-provisioned and OAuth-authenticated accounts.

Model: `backend/open_webui/models/users.py`

{/* END GENERATED */}

---
sidebar_position: 8
title: "Users & Auth"
---

# Users & Auth

Sign in, manage API keys, and administer users and groups. Admin-only endpoints say so.

| Endpoint | What it does |
| :--- | :--- |
| `POST /api/v1/auths/signin` | Sign in with `{"email", "password"}`. Non-browser clients receive a short-lived session access token (`token`) when [`ENABLE_BEARER_SESSIONS`](/reference/env-configuration#enable_bearer_sessions) is enabled (default), and `403` when it is off. Browsers receive `HttpOnly` session cookies with no token in the response body. Returns a two-factor challenge when MFA is required. |
| `POST /api/v1/auths/api_key` | Create or replace your API key. Requires a signed-in user session and recent [reauthentication](/features/authentication-access#reauthentication) when enabled. Returns `{"api_key": "sk-..."}`. |
| `GET /api/v1/auths/api_key` | Read the hint for your API key, its first three and last four characters. Only `POST` returns the full key, when it is created. |
| `DELETE /api/v1/auths/api_key` | Revoke your API key. |
| `GET /api/v1/users/user/settings` | Read your settings. |
| `POST /api/v1/users/user/settings/update` | Change your settings. `ui` is patched field by field: fields you leave out keep their value, and `null` resets a field to the instance default. |
| `GET /api/v1/users/?page=1&query=...` | Admin. List users as `{"users": [...], "total": n}`, filterable by `role` and `group_id`. |
| `POST /api/v1/auths/add` | Admin. Create a user, body `name`, `email`, `password`, optional `role` (default `pending`). |
| `POST /api/v1/users/{id}/update` | Admin. Change a user's `role`, `name`, `email`, `profile_image_url` or `password`. |
| `DELETE /api/v1/users/{id}` | Admin. Delete a user. |
| `GET /api/v1/groups/` | List groups. |
| `POST /api/v1/groups/create` | Admin. Create a group, body `name`, `description`, optional `permissions`. |
| `POST /api/v1/groups/id/{id}/users/add` | Admin. Add users, body `{"user_ids": [...]}`. `.../users/remove` takes the same body. |
| `GET /api/events` and `/api/events/webhooks` | Admin. The event catalog and the webhooks that receive events. `POST`, `PUT /{id}` and `DELETE /{id}` manage webhooks. |
| `GET /health` | Health check. No key needed. |
| `GET /api/version` | With a key, returns `version`, `deployment_id` and `revision`. Without one, returns only `revision`, an ID that changes when the version or `DEPLOYMENT_ID` changes. |

## Sign in from a native app {#native-clients}


This reference covers native-client sign-in and the Tether connection handshake. For installing the desktop app and using your computer from chat, see [Open WebUI Tether](/ecosystem/tether).

Each signed-in app has a separate renewable session (requires [`ENABLE_BEARER_SESSIONS`](/reference/env-configuration#enable_bearer_sessions), enabled by default). Signing out or deleting the session revokes it. Sessions expire at a fixed deadline after creation set by [`SESSION_MAX_AGE`](/reference/env-configuration#session_max_age) (default `90d`), and refreshing keeps that deadline. Access tokens last `15m` by default ([`ACCESS_TOKEN_MAX_AGE`](/reference/env-configuration#access_token_max_age)). Refreshing replaces the refresh token.

### Which endpoints does a native client call? {#session-api}

`requests`, `exchange` and `refresh` need no sign-in. Every other endpoint needs a signed-in user session (a browser cookie on the confirmation page or an access token for native clients). `POST /api/v1/auths/sessions`, `exchange` and `refresh` return HTTP `403` for browser requests. `GET /api/v1/auths/sessions` and `DELETE /api/v1/auths/sessions/{id}` accept either a browser cookie or a bearer access token. Calls to create, requests, exchange, refresh and authorize are limited to 30 per minute per IP address.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auths/sessions/requests` | Starts a browser sign-in. Send the app `name`, a loopback `redirect_uri` such as `http://127.0.0.1:<port>/callback` (host `127.0.0.1`, explicit port, no query or fragment), a `state` of 32 to 256 URL-safe characters and a PKCE `code_challenge` (S256, 43 characters). The request is valid for 10 minutes. Returns the `session_id` to open at `/auth/sessions/<id>`. |
| `GET` | `/api/v1/auths/sessions/{id}/request` | Returns the name and expiry of a waiting request. |
| `POST` | `/api/v1/auths/sessions/{id}/authorize` | Pass `?confirm=true` to approve the request as the signed-in user and return the callback address with a one-time `code` valid for 60 seconds (without it, returns HTTP `403` with `detail.code` set to `confirm_device_login`). The `/auth/sessions/<id>` page prompts the user to confirm the app name and [reauthenticate](/features/authentication-access#reauthentication) when required. |
| `POST` | `/api/v1/auths/sessions/exchange` | Trades the `session_id`, `code`, `redirect_uri` and `code_verifier` for an access token and a refresh token. |
| `POST` | `/api/v1/auths/sessions/refresh` | Trades a refresh token for new tokens. Send an optional UUID `request_id` to recover the new tokens when the response was lost. Repeating the call with the same `request_id` returns them again. |
| `POST` | `/api/v1/auths/sessions` | Creates a session directly from a non-browser request that is already signed in. Requires a recent verified sign-in within the [reauthentication](/features/authentication-access#reauthentication) window when enabled. |
| `GET` | `/api/v1/auths/sessions` | Lists your sessions. |
| `DELETE` | `/api/v1/auths/sessions/{id}` | Revokes one of your sessions. |

### How does a client connect? {#connection}

A client connects to the websocket `/api/v1/tether/connect` and sends a `hello` message with `version` (`1` or `2`), the access `token` of a non-browser renewable session, a UUID `connection_id`, a `name` and a list of `services`. Setting `notifications` to `true` opts the connection in to notifications. The server answers with `ready`.

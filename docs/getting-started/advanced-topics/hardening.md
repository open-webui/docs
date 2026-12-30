---
sidebar_position: 4
title: "Hardening Open WebUI"
---

# Hardening Open WebUI

Open WebUI is a self-hosted application that gives authenticated users access to model inference, tool execution, code pipelines and more. Like other self-hosted infrastructure (databases, container registries, CI servers), the deploying organization manages its own environment, network exposure and configuration. Open WebUI provides the controls described in this guide. How you configure them depends on your environment and threat model.

This guide covers the configuration options available for hardening your deployment. Each section explains what a setting does, what the default is and how to change it. Securing your deployment is ultimately your responsibility. Your environment, compliance requirements and threat model will determine which of these are relevant to you.

## Network Placement

Open WebUI is built for private, trusted networks, similar to other self-hosted infrastructure like databases, container registries and CI servers. Most deployments run behind a corporate firewall, VPN or other network boundary where access is limited to known users.

For organizations where security is a priority, the recommended deployment places Open WebUI behind one or more of the following:

- A VPN (WireGuard, Tailscale)
- A zero-trust access proxy (Cloudflare Access, Pomerium)
- A reverse proxy with authentication and IP allowlisting

Automation webhook URLs are reachable without signing in, because the secret in the URL is the credential. If a proxy in front requires authentication on every path, those calls need an exception. Set [`ENABLE_AUTOMATION_WEBHOOKS`](/reference/env-configuration#enable_automation_webhooks) to `false` if you do not use them.

DDoS protection and brute-force prevention (rate limiting, connection throttling, fail2ban) should be handled at the proxy or network layer.

Open WebUI listens on every network interface (`0.0.0.0`) by default. When a reverse proxy on the same machine fronts it, keep Open WebUI on loopback so clients cannot bypass the proxy. Publish the port as `-p 127.0.0.1:3000:8080` in Docker, or run `open-webui serve --host 127.0.0.1`. See [`HOST`](/reference/env-configuration#host). Open WebUI also reaches Ollama from its backend, so Ollama's port `11434` does not need to be open to your users; see [Keep port 11434 off your network](/troubleshooting/models-unreachable#accessing-ollama-from-open-webui).

### Requests for paths that do not exist

Open WebUI serves a single-page application, so a request for a path the application does not know returns the application shell with a status of 200. Requests for JavaScript files return 404, because a missing script must fail and cannot be sent a page of HTML.

The visible consequence is in the access log. Automated scanners probe every host they find for the same handful of paths, `/wp-admin/`, `/phpmyadmin`, `.env` and similar, and each of those probes is answered with a 200. Nothing has been found and nothing has been exposed, since the response is the same shell every visitor receives, but the log gives the impression that the requests succeeded.

Filtering that traffic belongs at the reverse proxy, together with the rate limiting and brute-force protection above. A proxy can answer or drop those paths before they reach the application, which keeps them out of the log entirely and costs the application nothing. Blocking them inside Open WebUI would mean maintaining a list of paths that scanners currently use, and that list would need updating forever.

If you are deploying Open WebUI for the first time, start with the [Quick Reference](#quick-reference) at the bottom of this page for a prioritized summary, then read the sections relevant to your setup.

---

## Secret Key

The `WEBUI_SECRET_KEY` signs session tokens and the `owui-session` cookie, and derives encryption keys for OAuth session data, installed apps and (when `MFA_ENCRYPTION_KEY` is unset) MFA secrets.

**When you need to set it explicitly:**

If you run multiple Open WebUI instances behind a load balancer, every instance must share the same key. Otherwise, a token signed by one instance will be rejected by another, causing login failures. Generate a key with `openssl rand -base64 32` and pass it as an environment variable to all replicas.

**Rotation:** Changing the key invalidates all existing sessions. Users will need to sign in again. If [two-factor sign-in](#two-factor-sign-in) is on, users' authenticator secrets are encrypted with a key derived from `WEBUI_SECRET_KEY`, and once users have enrolled, Open WebUI refuses to start after a rotation. Set [`MFA_ENCRYPTION_KEY`](/reference/env-configuration#mfa_encryption_key) before users enroll to rotate `WEBUI_SECRET_KEY` freely. Installed [apps](/features/channels/apps) stop connecting after a rotation. Uninstall each app, connect it again with its API key and add it back to its channels (see [Apps stop connecting after WEBUI_SECRET_KEY changed](/features/channels/apps#apps-stop-connecting-after-webui_secret_key-changed)).

---

## Authentication and Signup

### Registration

Signup is open only until the first user registers, who becomes the administrator. After that, signup is automatically disabled. No manual configuration is needed for this behavior.

The default role for new accounts is `pending`, which requires admin approval before a user can access any functionality. If an administrator chooses to re-enable signup (`ENABLE_SIGNUP=true`), the `pending` default ensures that new accounts still cannot access the system until explicitly approved.

```bash
# New users are placed in "pending" status until an admin approves them (this is the default)
DEFAULT_USER_ROLE=pending
```

### Password validation

Password complexity is off by default. To enable it:

```bash
ENABLE_PASSWORD_VALIDATION=true
PASSWORD_VALIDATION_REGEX_PATTERN='^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$'
PASSWORD_VALIDATION_HINT='Minimum 8 characters with uppercase, lowercase, number, and special character.'
```

Passwords are hashed with bcrypt before storage. Bcrypt truncates inputs at 72 bytes, and Open WebUI enforces this limit.

### Admin account from environment variables

For automated deployments, you can create the admin account at startup:

```bash
WEBUI_ADMIN_EMAIL=admin@yourcompany.com
WEBUI_ADMIN_PASSWORD=your-strong-password
WEBUI_ADMIN_NAME=Admin
```

This only takes effect when no users exist in the database. Once the admin is created, signup is automatically disabled.

### SSO-only environments

If all authentication is handled by an OAuth/OIDC provider, you can hide the local login form entirely:

```bash
ENABLE_LOGIN_FORM=false
```

This removes the email/password form from the UI and refuses local sign-ups, steering all users through your SSO flow. The same switch is **Login Form** in **Settings > Authentication** (admin section), so it can be turned off without a restart once SSO works. You can also disable password authentication at the backend level (this blocks both local password sign-in and LDAP sign-in, and also trusted-header sign-in, so keep it enabled if you use LDAP or trusted headers).

```bash
ENABLE_PASSWORD_AUTH=false
```

To hide the password change form in **Settings > Profile**, set this:

```bash
ENABLE_PASSWORD_CHANGE_FORM=false
```

This is useful for SSO-focused deployments where local password changes should not be presented to users. The same switch is **Password Change Form** in **Settings > Authentication** (admin section), shown while **Login Form** is on. With **Login Form** off, the password change form is already hidden.

### Two-factor sign-in

Open WebUI can require a code from an authenticator app after every sign-in, for all users:

```bash
ENABLE_MFA=true
```

The same switch is **Require an authenticator for all users** in the **Multi-factor authentication** section of **Settings > Authentication** (admin section). OAuth and trusted-header sign-ins can be exempted when your identity provider or proxy already enforces a second factor (`MFA_ALLOW_OAUTH_BYPASS`, `MFA_ALLOW_TRUSTED_HEADER_BYPASS`). Changing any of these settings signs every user out. While MFA is on, sign-in attempts are also limited per account and per client address. See [Two-Factor Sign-In (MFA)](/features/authentication-access/mfa) for enrollment, recovery and the limits.

---

## Session and Cookie Security

### Cookie settings

Browser sessions use `HttpOnly` access and refresh cookies. Open WebUI sets `Secure` on browser session cookies and the sign-in device cookie automatically when requests arrive over HTTPS, so behind a TLS-terminating proxy you must forward `X-Forwarded-Proto`.

When serving Open WebUI over HTTPS (see [HTTPS Configuration](/getting-started/advanced-topics/https)), set `WEBUI_SESSION_COOKIE_SECURE=true` so `owui-session`, OAuth and MFA cookies carry `Secure`. Also review `SameSite` below.

```bash
WEBUI_SESSION_COOKIE_SECURE=true
# Use lax if you use OAuth sign-in or OAuth MCP tool servers
WEBUI_SESSION_COOKIE_SAME_SITE=strict
```

| Variable | Default | What it does |
|---|---|---|
| `WEBUI_SESSION_COOKIE_SECURE` | `false` | When `true`, sends the `owui-session` cookie only over HTTPS. |
| `WEBUI_SESSION_COOKIE_SAME_SITE` | `lax` | Controls whether cookies are sent with cross-site requests. `strict` offers the most protection. Keep `lax` when using OAuth sign-in or OAuth MCP tool servers, since `strict` breaks their redirects. |
| [`ENABLE_BROWSER_SESSION_BINDING`](/reference/env-configuration#enable_browser_session_binding) | `true` | Binds new HTTPS browser logins to a key in the browser. Requires Web Crypto and IndexedDB. |

`WEBUI_SESSION_COOKIE_SECURE` and `WEBUI_SESSION_COOKIE_SAME_SITE` also apply to auth cookies unless overridden with `WEBUI_AUTH_COOKIE_SECURE` and `WEBUI_AUTH_COOKIE_SAME_SITE`.

Open WebUI runs a same-origin check on cookie-authenticated WebSockets and on state-changing requests (any method other than `GET`, `HEAD` and `OPTIONS`) that either carry a session cookie or come from a browser under `/api/v1/auths`. Behind a reverse proxy, set `WEBUI_URL` to your public URL and forward `Origin` and `Sec-Fetch-Site` unchanged.

### Token expiry

Browser and native-app sessions use short-lived access tokens backed by renewable sessions tracked in the database. Each session's maximum lifetime is fixed at sign-in.

```bash
BROWSER_SESSION_MAX_AGE=24h
BROWSER_SESSION_IDLE_TIMEOUT=4h
```

| Variable | Default | What it does |
|---|---|---|
| [`BROWSER_SESSION_MAX_AGE`](/reference/env-configuration#browser_session_max_age) | `4w` | Maximum lifetime of a browser session. Falls back to [`JWT_EXPIRES_IN`](/reference/env-configuration#jwt_expires_in). Setting `-1` or `0` uses `SESSION_MAX_AGE`. |
| [`SESSION_MAX_AGE`](/reference/env-configuration#session_max_age) | `90d` | Maximum lifetime of native-app sessions such as [Tether](/ecosystem/tether), and the fallback cap for browser sessions. Falls back to [`SESSION_EXPIRES_IN`](/reference/env-configuration#session_expires_in). |
| [`BROWSER_SESSION_IDLE_TIMEOUT`](/reference/env-configuration#browser_session_idle_timeout) | `-1` | Ends a browser session after this period of inactivity (disabled at `-1`). |
| [`ACCESS_TOKEN_MAX_AGE`](/reference/env-configuration#access_token_max_age) | `15m` | Lifetime of each short-lived access token. |
| [`ENABLE_BEARER_SESSIONS`](/reference/env-configuration#enable_bearer_sessions) | `true` | Allows renewable bearer sessions for native apps and API clients. |
| [`ENABLE_REAUTHENTICATION`](/reference/env-configuration#enable_reauthentication) | `true` | Requires recent sign-in or confirmation before sensitive actions such as creating API keys, approving native-app sessions, replacing an authenticator, regenerating recovery codes or changing reauthentication settings. |
| [`REAUTHENTICATION_MAX_AGE`](/reference/env-configuration#reauthentication_max_age) | `5m` | How long a recent sign-in or confirmation satisfies reauthentication checks. |

### Token revocation

Open WebUI stores every browser and native-app session in the database and verifies it on every request. Single-session sign-out, deleting a session through the [Session API](/reference/api/users#session-api) and account-wide revocation all take effect in the database with or without Redis.

Open WebUI signs an account out of every device in these cases.

- The user changes their password, or an administrator sets a new one for them.
- An administrator clicks **Sign out all devices** in the user's edit dialog (see [Signing a User Out of Every Device](/features/authentication-access/rbac/roles#signing-a-user-out-of-every-device)).
- An identity provider sends an OIDC back-channel logout event (`ENABLE_OAUTH_BACKCHANNEL_LOGOUT=true`).
- The user sets up or replaces their authenticator or generates new recovery codes, or an operator resets their MFA.
- An administrator changes the [two-factor sign-in](#two-factor-sign-in) settings, which signs out every account.
- An administrator archives the account in **Settings > Users**, or SCIM sets `active` to `false` for a non-admin (see [Archiving a User](/features/authentication-access/rbac/roles#archiving-a-user)).

From then on, every token issued to the account before that moment is refused. The account's live connections are closed, and automation and sub-agent runs in progress for that user lose access. Every open live connection is also rechecked every 30 seconds and closed once its session has been revoked or has expired. API keys stay valid until you delete or regenerate them. Requests are refused while the database cannot be reached.

Archiving an account (in **Settings > Users** or through SCIM `active=false` for non-admins) revokes its sessions and stored OAuth sessions right away, and blocks sign-in and API keys. See [Archiving a User](/features/authentication-access/rbac/roles#archiving-a-user).

---

## CORS

Cross-Origin Resource Sharing (CORS) controls which websites can make requests to your Open WebUI API from a browser. For example, if your Open WebUI instance is at `https://chat.yourcompany.com`, CORS determines whether a script running on a different domain can interact with it.

The default `CORS_ALLOW_ORIGIN` is `*`, which allows any origin. Open WebUI logs a startup warning when it is set to `*`. With `*`, any page on a sibling subdomain or on another port of the same host can silently read a signed-in user's chats and other private data simply by being open in their browser. With `WEBUI_AUTH_COOKIE_SAME_SITE=none` (or `WEBUI_SESSION_COOKIE_SAME_SITE=none` when unset), any website may be able to read that data. Always set `CORS_ALLOW_ORIGIN` to the exact URL people use to open Open WebUI in production.

To restrict it to your domain:

```bash
CORS_ALLOW_ORIGIN=https://chat.yourcompany.com
```

Multiple origins are separated with semicolons:

```bash
CORS_ALLOW_ORIGIN=https://chat.yourcompany.com;https://internal.yourcompany.com
```

If you want to disable CORS entirely, set it to an [invalid domain](https://en.wikipedia.org/wiki/.invalid):

```bash
CORS_ALLOW_ORIGIN=http://cors.invalid
```

If you use a desktop app with a custom URL scheme, add it via:

```bash
CORS_ALLOW_CUSTOM_SCHEME=app
```

---

## Security Headers

Open WebUI can add HTTP security headers to responses. None are set by default, so you opt in to each one via environment variables. The accepted values and fallbacks for each are listed under [Security Headers](/reference/env-configuration#security-headers) in the environment variable reference.

The following is a recommended starting configuration for production deployments:

```bash
# HTTP Strict Transport Security: tells browsers to only use HTTPS
HSTS=max-age=31536000;includeSubDomains

# Prevents the page from being embedded in iframes on other sites
XFRAME_OPTIONS=DENY

# Prevents browsers from MIME-type sniffing
XCONTENT_TYPE=nosniff

# Controls how much referrer information is sent with requests
REFERRER_POLICY=strict-origin-when-cross-origin

# Restricts access to browser features
PERMISSIONS_POLICY=camera=(),microphone=(),geolocation=()

# Content Security Policy
CONTENT_SECURITY_POLICY=default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob: ws: wss:

# Content Security Policy in report-only mode (logs violations without enforcing)
CONTENT_SECURITY_POLICY_REPORT_ONLY=default-src 'self'; report-uri /csp-report

# Cross-Origin isolation headers
CROSS_ORIGIN_EMBEDDER_POLICY=require-corp    # Options: unsafe-none, require-corp, credentialless
CROSS_ORIGIN_OPENER_POLICY=same-origin       # Options: unsafe-none, same-origin-allow-popups, same-origin
CROSS_ORIGIN_RESOURCE_POLICY=same-origin     # Options: same-site, same-origin, cross-origin

# Reporting API endpoint configuration
REPORTING_ENDPOINTS=default="https://your-report-collector.example/reports"
```

:::tip

If you set a Content Security Policy, start permissive and tighten incrementally. An overly strict CSP will break the frontend. Open WebUI starts with inline scripts, so `script-src` needs `'unsafe-inline'`. Converting HEIC photos also needs `'unsafe-eval'` and `worker-src blob:`. Use `CONTENT_SECURITY_POLICY_REPORT_ONLY` to test a policy before enforcing it. Browser dev tools will show you which resources are being blocked.

:::

:::warning Cross-Origin Isolation

Setting `CROSS_ORIGIN_EMBEDDER_POLICY=require-corp` and `CROSS_ORIGIN_OPENER_POLICY=same-origin` together enables cross-origin isolation. This may break resources loaded from third-party origins (e.g., external images, scripts or iframes) unless those resources explicitly set appropriate CORS headers. Test thoroughly before deploying.

:::

---

## HTTPS and TLS

Run Open WebUI behind a reverse proxy (Nginx, Caddy, HAProxy) that handles HTTPS. Forward `X-Forwarded-Proto` so Open WebUI sees the HTTPS scheme and enables `Secure` browser session cookies and browser session binding. See the [HTTPS Reference](/getting-started/advanced-topics/https) for step-by-step proxy configurations.

Once HTTPS is in place:

```bash
WEBUI_SESSION_COOKIE_SECURE=true
HSTS=max-age=31536000;includeSubDomains
```

### Trusted proxy IPs

[`FORWARDED_ALLOW_IPS`](/reference/env-configuration#forwarded_allow_ips) determines which proxies are trusted to send `X-Forwarded-For` and `X-Forwarded-Proto` headers. The Docker image, `open-webui serve` and `open-webui dev` all read it. By default, this is set to `*` (trust all), which is appropriate only when a reverse proxy that overwrites these headers sits in front and nothing else can reach the backend. Otherwise any client can claim any address or scheme. A spoofed address defeats the per-address sign-in limit and falsifies audit logs, and a spoofed scheme lets a client toggle automatic `Secure` session cookies and browser session binding. Restrict it to your proxy's IP.

```bash
FORWARDED_ALLOW_IPS=192.168.1.100
```

---

## OAuth and SSO

If you use an OAuth/OIDC provider for authentication, several options help you control access. For SAML 2.0 sign-in, set [`SAML_IDP_METADATA_URL`](/reference/env-configuration#saml_idp_metadata_url) in the environment at startup and review strict-mode and replay-protection details in [SAML 2.0](/features/authentication-access/auth/sso#saml-20).

### Domain and group restrictions

```bash
# Only allow users with email addresses from specific domains
OAUTH_ALLOWED_DOMAINS=yourcompany.com

# Keep specific IdP groups out of group sync: never created, joined or left
OAUTH_BLOCKED_GROUPS='["contractors-external", "temp-accounts"]'
```

### Role mapping

Map IdP roles to Open WebUI roles so access is managed at the identity provider:

```bash
ENABLE_OAUTH_ROLE_MANAGEMENT=true
OAUTH_ROLES_CLAIM=roles
OAUTH_ADMIN_ROLES=admin,superadmin
OAUTH_ALLOWED_ROLES=user,admin,superadmin
```

### Account merging

```bash
OAUTH_MERGE_ACCOUNTS_BY_EMAIL=false
```

When enabled, an OAuth login with an email matching an existing local account will merge the two. **This is not recommended.** It depends on your OAuth provider reliably verifying email addresses. If your provider does not guarantee email verification, a user who controls a matching email could gain access to the existing account, effectively an account takeover. Keep this set to `false` unless you have verified that your provider enforces email verification.

### Session limits

```bash
# Maximum concurrent OAuth sessions per user per provider (default: 10)
OAUTH_MAX_SESSIONS_PER_USER=5

# Enable IdP-initiated back-channel logout
ENABLE_OAUTH_BACKCHANNEL_LOGOUT=true
```

---

## Trusted Header Authentication

If your reverse proxy handles authentication (Authelia, Authentik, oauth2-proxy), you can pass the authenticated identity to Open WebUI via HTTP headers. **This is possible but risky depending on your setup.** Incorrect configuration allows any client to authenticate as any user by forging the header:

```bash
WEBUI_AUTH_TRUSTED_EMAIL_HEADER=X-Forwarded-Email
WEBUI_AUTH_TRUSTED_NAME_HEADER=X-Forwarded-Name
```

:::warning

When using trusted headers, your proxy must strip these headers from incoming client requests before injecting its own values. If the proxy does not strip them, any client can send a forged header and authenticate as any user. This is the most common misconfiguration with trusted header auth. Consult your proxy's documentation for how to strip upstream headers.

:::

---

## LDAP

When using LDAP for authentication, enable TLS to protect credentials in transit:

```bash
ENABLE_LDAP=true
LDAP_USE_TLS=true
LDAP_VALIDATE_CERT=true
LDAP_CA_CERT_FILE=/path/to/ca-cert.pem
```

Without TLS, LDAP credentials are transmitted in plaintext. You can restrict cipher suites with `LDAP_CIPHERS` if needed.

---

## Database

### PostgreSQL

For production deployments, PostgreSQL provides better concurrency and reliability than the default SQLite:

```bash
DATABASE_URL=postgresql://user:password@db-host:5432/openwebui
```

See the [Scaling Guide](/getting-started/advanced-topics/scaling#step-1-switch-to-postgresql) for migration details. Use strong, unique credentials and keep the database on an internal network.

### SQLCipher

Open WebUI stops at startup with `DATABASE_TYPE=sqlite+sqlcipher`. For SQLite deployments that need encryption at rest, put the data directory on an encrypted filesystem (LUKS on Linux, BitLocker on Windows, FileVault on macOS). To keep the data of an existing SQLCipher database, decrypt it first as described in [Upgrading an Existing SQLCipher Database](/reference/database-schema#upgrading-an-existing-sqlcipher-database).

### Connection pool tuning

For PostgreSQL, tune the connection pool to match your usage:

```bash
DATABASE_POOL_SIZE=15
DATABASE_POOL_MAX_OVERFLOW=20
DATABASE_POOL_TIMEOUT=30
DATABASE_POOL_RECYCLE=3600
```

Total connections across your deployment can reach (pool size + max overflow) x number of instances. Keep this below your PostgreSQL `max_connections` limit (default 100).

---

## API Keys

API keys provide programmatic access to Open WebUI with the same permissions as the user who created them. Open WebUI stores a SHA-256 hash and a masked hint for each key. See [API Keys](/features/authentication-access/api-keys).

```bash
# Enable API key creation and use (default: false, disabled for all users including admins)
ENABLE_API_KEYS=true
```

### Endpoint restrictions

You can limit which API routes a key is allowed to call:

```bash
ENABLE_API_KEYS_ENDPOINT_RESTRICTIONS=true
API_KEYS_ALLOWED_ENDPOINTS=/api/chat/completions,/api/v1/models
```

This is useful when distributing keys to external services or automations, where you want to limit what a compromised key can access. With endpoint restrictions on, the same list also limits what a connected [Open Terminal machine](/features/open-terminal#open-webui-from-the-machine) can reach, since commands and coding agents on it call Open WebUI as your user. **Open WebUI Access** is off by default for new connections and for existing connections without a saved setting (and always on for Tether machines). Leave it off in a machine's connection settings to block it from calling Open WebUI. See [What `owui` can reach](/features/open-terminal/advanced/security#what-owui-can-reach).

### User permissions

Once `ENABLE_API_KEYS` is `true`, only admins can create API keys by default. Set this variable to allow regular users.

```bash
USER_PERMISSIONS_FEATURES_API_KEYS=true
```

---

## Access Control

Open WebUI uses a layered permission system with roles, groups and per-resource access grants.

### Roles

| Role | Capabilities |
|---|---|
| `admin` | Full system access, user management, all configuration |
| `user` | Chat access, permitted models and resources |
| `pending` | No access until approved by admin |

### Key settings

```bash
# Default role for new users (default: pending)
DEFAULT_USER_ROLE=pending

# Whether admins see all users' items in lists/selectors and bypass grants on skills (default: true)
BYPASS_ADMIN_ACCESS_CONTROL=true

# Whether admins can view all user chats (default: true)
ENABLE_ADMIN_CHAT_ACCESS=true

# Whether all users can access all models regardless of group restrictions (default: false)
BYPASS_MODEL_ACCESS_CONTROL=false
```

See [`BYPASS_ADMIN_ACCESS_CONTROL`](/reference/env-configuration#bypass_admin_access_control) for its scope when set to `false` (it controls lists, selectors and skill access, and is not a full security boundary for admins who know an item's ID).

### OpenAI API passthrough

```bash
ENABLE_OPENAI_API_PASSTHROUGH=false
```

The OpenAI router includes a catch-all proxy endpoint (`/{path:path}`) that forwards any request to the upstream OpenAI-compatible API using the admin-configured API key. **This is disabled by default and should be kept disabled.** When enabled, any authenticated user can reach any upstream endpoint (including endpoints not natively handled by Open WebUI) using the admin's credentials and without model-level access control. Only enable this if you explicitly need direct passthrough to upstream API endpoints and understand the security implications.

### Data sharing and export

Several features control how data can be shared or exported:

```bash
# Show the Open WebUI Community share and discover options (default: true)
ENABLE_COMMUNITY_SHARING=true

# Allow admins to bulk export all user chats from the database (default: true)
ENABLE_ADMIN_EXPORT=true
```

`ENABLE_COMMUNITY_SHARING` controls the options that send your content and usage statistics to the Open WebUI Community. Set it to `false` to keep everything on your instance. Chat share links are a separate feature. A new link stays private until its owner picks who can view it. See [Chat Sharing](/features/chat/sharing).

### Workspace permissions

These settings control what regular users can do in the shared workspace:

```bash
USER_PERMISSIONS_WORKSPACE_MODELS_ACCESS=false
USER_PERMISSIONS_WORKSPACE_KNOWLEDGE_ACCESS=false
USER_PERMISSIONS_WORKSPACE_TOOLS_ACCESS=false
USER_PERMISSIONS_WORKSPACE_PROMPTS_ACCESS=false
```

All default to `false`. Group-level overrides can enable specific permissions for specific user groups.

---

## Audit Logging

Audit logging records API activity for compliance, debugging and usage analysis. It is disabled by default.

```bash
AUDIT_LOG_LEVEL=METADATA
```

| Level | What is logged |
|---|---|
| `NONE` | Nothing (default) |
| `METADATA` | User, IP, user agent, method, URL, timestamp, requested model, response status code |
| `REQUEST` | Metadata plus request body |
| `REQUEST_RESPONSE` | Metadata plus request and response bodies |

### Output configuration

```bash
# Write to a file (default path: /app/backend/data/audit.log)
ENABLE_AUDIT_LOGS_FILE=true
AUDIT_LOGS_FILE_PATH=/app/backend/data/audit.log
AUDIT_LOG_FILE_ROTATION_SIZE=10MB
# Refuse to start when the audit log file cannot be opened
ENABLE_AUDIT_LOGS_FILE_STARTUP_CHECK=true

# Also send to stdout, useful for log aggregators
ENABLE_AUDIT_STDOUT=true

# Maximum bytes captured per request/response body (default: 2048)
MAX_BODY_LOG_SIZE=2048
```

### Path filtering

```bash
# Only audit specific paths (whitelist mode, list openai or ollama to audit those routes)
AUDIT_INCLUDED_PATHS=auths,users,configs

# Exclude specific paths (blacklist mode, default)
AUDIT_EXCLUDED_PATHS=/chats,/chat,/folders
```

The sign-in, sign-out, sign-up and MFA endpoints are always audited regardless of path exclusions. The LDAP sign-in endpoint carries no credential, so it is audited only when [`ENABLE_AUDIT_ANONYMOUS_REQUESTS`](/reference/env-configuration#enable_audit_anonymous_requests) is `true`. Requests under `/api/v1/auths` and `/oauth/` are recorded with their metadata only at every level, which keeps passwords, MFA codes and session tokens out of the log. Elsewhere, every field whose name ends in `password`, `secret`, `token`, `key` or `authorization` (or the plural, such as `tokens`), in any letter case, is masked in both request and response bodies. This includes lists of values and values cut off by the body size limit.

Each entry has a `model_id` field with the model the client asked for, so `METADATA` is enough to see who used which model. The default exclusions skip `/api/chat/completions`, the endpoint the chat interface uses. To record those requests, drop `/chat` from the list.

```bash
AUDIT_EXCLUDED_PATHS=/chats,/folders
```

Within these filters, the audit log covers `POST`, `PUT`, `PATCH` and `DELETE` requests that carry a credential, plus the authentication endpoints. A credential is an `Authorization` header, the session cookie or an API key in the `x-api-key` header. Add `GET` with [`ENABLE_AUDIT_GET_REQUESTS`](/reference/env-configuration#enable_audit_get_requests). Requests with no credential are skipped unless [`ENABLE_AUDIT_ANONYMOUS_REQUESTS`](/reference/env-configuration#enable_audit_anonymous_requests) is `true`.

---

## Network and Outbound Requests

### Outbound TLS

Open WebUI makes outbound HTTPS requests to model APIs, embedding providers, tool servers and web search services. Certificate verification is on by default:

```bash
REQUESTS_VERIFY=true
AIOHTTP_CLIENT_SESSION_SSL=true
AIOHTTP_CLIENT_SESSION_TOOL_SERVER_SSL=true
ENABLE_WEB_LOADER_SSL_VERIFICATION=true
```

### Offline mode

For air-gapped environments:

```bash
OFFLINE_MODE=true
```

This disables HuggingFace Hub downloads, version update checks, and automatic updates of the embedding, reranking and Whisper models. Models and embeddings must be available locally.

Offline mode covers only the connections Open WebUI makes on its own behalf. Connections you configure, such as external model APIs, OAuth providers, web search, tool servers and object storage, need network-level isolation to be blocked. See [`OFFLINE_MODE`](/reference/env-configuration#offline_mode) for the full list of what stays functional.

### SSRF prevention

The RAG web loader can fetch content from URLs. By default, it cannot access local network addresses:

```bash
ENABLE_LOCAL_WEB_FETCH=false
```

Setting this to `true` allows the web loader to fetch content from private IP ranges, which may be necessary in some environments but introduces SSRF risk.

Open WebUI also blocks cloud provider metadata endpoints by default (AWS `169.254.169.254`, GCP `metadata.google.internal`, Azure `metadata.azure.com` and Alibaba Cloud `100.100.100.200`). You can extend this blocklist with additional domains or IPs:

```bash
WEB_FETCH_FILTER_LIST=!internal.yourcompany.com,!10.0.0.0/8
```

Prefix entries with `!` to block them.

Requests to URLs that users or models supply also do not follow `3xx` redirects by default, and model connections follow a redirect only when it stays on the same host and does not go from `https` to `http`. Without this gate, an attacker-supplied URL can pass the allowlist check on the originally-submitted host and then `302`-redirect to an internal address (RFC 1918, `127.0.0.1`, the cloud-metadata IP) that is reached without re-validation. The default closes that bypass across the RAG web loader, image loading, OAuth pre-flight, code-interpreter login, and tool-server execution. Keep the default unless you have a specific need (e.g. shortlink URLs) and other SSRF protections are in place:

```bash
AIOHTTP_CLIENT_ALLOW_REDIRECTS=false
```

[Apps](/features/channels/apps) have their own gate. An app URL must use HTTPS and resolve to public addresses. Open WebUI refuses redirects from an app and always verifies its certificate. [`APP_ALLOWED_PRIVATE_ORIGINS`](/reference/env-configuration#app_allowed_private_origins) lists the app origins allowed on private addresses or plain HTTP.

### Profile image URL forwarding

The user and model profile-image endpoints can issue a `302 Found` redirect to whatever origin is stored in `profile_image_url` so that externally-hosted avatars (e.g. Gravatar via an upstream identity provider) display in the UI. That redirect causes the user's browser to make a request directly to the external origin, leaking client IP, User-Agent and Referer headers. An account whose `profile_image_url` was set to an attacker-controlled host can use that to deanonymize anyone who renders their avatar.

To suppress the redirect entirely and serve the bundled default image instead:

```bash
ENABLE_PROFILE_IMAGE_URL_FORWARDING=false
```

Default is `true` so existing deployments relying on external avatars keep working. Data URIs and same-origin/static images are unaffected by this flag. They continue to render normally.

Profile images stored as base64 `data:` URIs are also constrained to a MIME-type allowlist. The default is `image/png,image/jpeg,image/gif,image/webp`. SVG is intentionally excluded because it can carry inline `<script>`. Responses also set `X-Content-Type-Options: nosniff` so the browser cannot sniff a non-image payload into an executable type. To narrow further (e.g. PNG/JPEG only), set:

```bash
PROFILE_IMAGE_ALLOWED_MIME_TYPES=image/png,image/jpeg
```

Open WebUI checks uploaded tool and model icon files, icon data URIs and tool server connection icon reads against `PROFILE_IMAGE_ALLOWED_MIME_TYPES`. It also validates tool and model icon URLs for safe schemes and paths, clearing or rejecting disallowed icons.

### Iframe content-security-policy

Open WebUI renders LLM-generated and user-uploaded HTML inside `srcdoc` iframes for Previews, code/HTML previews, file previews, citation modals and Visualizations. The `sandbox` attribute on those iframes provides the baseline isolation. For deployments that want a stronger limit on what the rendered HTML can do, particularly outbound network requests, set a CSP that is injected into every iframe document:

```bash
IFRAME_CSP=default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'none'
```

The example above lets inline scripts run inside the sandbox (needed for most previews) but blocks all `fetch`/`XMLHttpRequest`/`WebSocket` traffic, useful when you do not want a model to be able to exfiltrate session data through a generated preview. Tighten or relax as appropriate. An overly strict policy will break legitimate previews.

**iframe Sandbox Allow Downloads** is a per-user setting in **Settings > Preferences** (on by default, with the default set in **Settings > Interface**). It controls `allow-downloads` on Previews, HTML/code previews, file previews, citation modals and visualization iframes, while saved artifacts follow the rules below.

**Saved artifacts** run in sandboxed iframes loaded with session-stamped view tokens and have no origin of their own. Artifacts with tools use `allow-scripts allow-forms allow-modals` and a strict CSP built on `default-src 'none'` that blocks external fetches and CDNs. Artifacts without tools add `allow-downloads allow-popups` and inherit `IFRAME_CSP`. Calling a tool requires the viewer's approval. Once approved, read-only tools run without asking again, while `search_web`, `fetch_url` and every other tool prompt on each call. An allowed artifact can read what these tools return, such as your chats, so allow tools only for artifacts from people you trust. If you serve Open WebUI over HTTPS, [`CROSS_ORIGIN_OPENER_POLICY=same-origin`](/reference/env-configuration#security-headers) also separates it from the website that opened it. Importing items from the Open WebUI Community site then stops working.

### File upload limits

By default, there are no size or count limits on uploaded files. To prevent storage exhaustion:

```bash
# Maximum file size in MB (no default limit)
FILE_MAX_SIZE=50

# Maximum number of files per upload operation (no default limit)
FILE_MAX_COUNT=10

# Restrict allowed file extensions (empty = all allowed)
ALLOWED_FILE_EXTENSIONS=pdf,txt,md,docx,csv
```

Open WebUI checks `FILE_MAX_SIZE` before loading uploads and referenced images into server memory. Oversized stored and remote chat images are skipped. Oversized stored and remote images used for image editing or video generation are rejected with HTTP `413`.

---

## Tools, Functions, and Pipelines

Tools and Functions run arbitrary Python code on your server with the same access as the Open WebUI process. This is fundamental to how they work, and it means they can read files, make network requests, access environment variables, and interact with the database.

For details on the security model, see the [Security Policy](/security/security-policy#tools-functions-and-pipelines-security).

Because Tools and Functions execute server-side code, any user with permission to create or import them effectively has the same level of access as the Open WebUI process itself. This is inherent to how extensibility works. By default, only administrators can create and import Tools and Functions. The settings below control these permissions.

### Disabling the feature entirely

If your deployment does not use Tools or Functions at all, remove the surface completely:

```bash
# Master switch: Tools, Functions, tool servers and Open Terminal
ENABLE_PLUGINS=false

# Or switch off one part only
ENABLE_TOOLS=false
ENABLE_FUNCTIONS=false
ENABLE_TOOL_SERVERS=false
```

This is stronger than [Safe Mode](#safe-mode). Safe Mode deactivates all Functions but leaves the feature in place. `ENABLE_PLUGINS=false` hides the workspace **Tools** and admin **Functions** pages and stops Tools, Functions, OpenAPI and MCP tool servers, Open Terminal machines, Tether machines and Tether tool servers from loading or running. [`ENABLE_TOOLS`](/reference/env-configuration#enable_tools), [`ENABLE_FUNCTIONS`](/reference/env-configuration#enable_functions) and [`ENABLE_TOOL_SERVERS`](/reference/env-configuration#enable_tool_servers) switch off one of those parts each. All four need a restart. To disable Tether desktop connections themselves (and Tether-hosted model connections), turn off `ENABLE_TETHER` (a persisted runtime setting, so changing it needs no restart and drops active connections on the 15-second permission check), or restrict non-admins with [`USER_PERMISSIONS_FEATURES_TETHER`](/reference/env-configuration#user_permissions_features_tether).

### Code execution

Open WebUI has two code execution features enabled by default:

```bash
# Allows code blocks in chat responses to be executed (default: true; engine pyodide, legacy)
ENABLE_CODE_EXECUTION=true
CODE_EXECUTION_ENGINE=pyodide

# Allows the model to run code as part of its reasoning (default: true; engine pyodide, legacy)
ENABLE_CODE_INTERPRETER=true
CODE_INTERPRETER_ENGINE=pyodide
```

`pyodide` (browser/WebAssembly) and `jupyter` (server) are **legacy** code-execution engines. **If you do not need in-chat code execution, disable both features** by setting `ENABLE_CODE_EXECUTION=false` and `ENABLE_CODE_INTERPRETER=false`. If you do need it, isolate it. Prefer **[Open Terminal](/features/open-terminal)**, which runs code in a separate Docker container, with **[Terminals](/features/open-terminal/terminals/)** for per-user isolation in multi-tenant deployments. Do not treat the browser-based `pyodide` engine as a security boundary, and never expose the `jupyter` engine without securing the Jupyter instance, which has direct server-side access.

### Safe Mode

If a Function causes problems at startup, you can deactivate all Functions by starting in Safe Mode:

```bash
SAFE_MODE=true
```

This lets you open Settings > Functions and disable the problematic function. Safe Mode sets every Function to inactive in the database, so after you remove `SAFE_MODE` and restart, turn each Function you need back on in **Settings > Functions**.

### Dependency installation

Tools and Functions can declare Python dependencies in their frontmatter. By default, these are installed automatically via pip:

```bash
# Set to false to prevent automatic pip installs from tool/function frontmatter
ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS=false
```

Disabling this prevents uploaded Tools from pulling in arbitrary packages at runtime. In production deployments, especially those where non-admin users can create Tools, this should be set to `false`.

### Workspace access

Control who can create and import Tools and access Skills (Functions are always admin-only).

```bash
USER_PERMISSIONS_WORKSPACE_TOOLS_ACCESS=false
USER_PERMISSIONS_WORKSPACE_TOOLS_IMPORT=false
USER_PERMISSIONS_WORKSPACE_SKILLS_ACCESS=false
```

All default to `false`, meaning only administrators can manage Tools and Skills (Functions remain admin-only). Keep these restrictive unless you have a specific need and trust the users being granted access.

---

## Container Hardening

### Base image

The default Dockerfile uses `python:3.13-slim-trixie` (Python 3.13 on Debian 13). If your organization requires a hardened or approved base image, you can swap it by modifying the `FROM` line in the Dockerfile. This is common in enterprise environments that mandate minimal, vulnerability-scanned base images.

### Pinned dependencies

The standard and slim images install their Python packages from hash-pinned lock files, so a build installs the exact pinned versions. See [Building it yourself](/getting-started/quick-start#building-it-yourself) for custom images.

### Non-root execution

The Dockerfile supports running as a non-root user:

```bash
docker build --build-arg UID=1000 --build-arg GID=1000 .
```

### OpenShift compatibility

For environments that run containers with arbitrary UIDs (OpenShift):

```bash
docker build --build-arg USE_PERMISSION_HARDENING=true .
```

### Data directory

The data directory (`/app/backend/data`) contains the database, uploaded files and cached plugins. The auto-generated secret key is written to `/app/backend/.webui_secret_key`, outside this directory, so set [`WEBUI_SECRET_KEY`](/reference/env-configuration#webui_secret_key) or point [`WEBUI_SECRET_KEY_FILE`](/reference/env-configuration#webui_secret_key_file) into the data directory to keep it across container recreation. Protect this directory with appropriate filesystem permissions and include it in your backup strategy.

### Development features

The Docker image sets `ENV=prod` by default, which disables the Swagger/OpenAPI documentation UI at `/docs`. If running manually, set `ENV=prod` to ensure these endpoints are not exposed.

---

## Observability

### Structured logging

```bash
LOG_FORMAT=json
GLOBAL_LOG_LEVEL=INFO
```

JSON logging is designed for log aggregators like ELK, Datadog, or Splunk.

### OpenTelemetry

```bash
ENABLE_OTEL=true
ENABLE_OTEL_TRACES=true
ENABLE_OTEL_METRICS=true
OTEL_EXPORTER_OTLP_ENDPOINT=http://your-collector:4317
OTEL_SERVICE_NAME=open-webui
```

For complete setup, see [Monitoring](/getting-started/advanced-topics/monitoring) and [Logging Open WebUI](/getting-started/advanced-topics/logging).

---

## SCIM Provisioning

SCIM 2.0 allows your identity provider to automatically manage user accounts:

```bash
ENABLE_SCIM=true
SCIM_TOKEN=your-bearer-token
SCIM_AUTH_PROVIDER=oidc
```

The SCIM token is a static bearer token that grants full user management access. Treat it with the same care as admin credentials, rotate it periodically and only transmit it over HTTPS.

---

## Keeping Open WebUI Updated

Running the latest version of Open WebUI helps keep your deployment up to date with the most recent security patches and fixes. Check the [changelog](https://github.com/open-webui/open-webui/releases) for security-related updates and apply them promptly.

For Docker deployments, pull the latest image and recreate the container:

```bash
docker pull ghcr.io/open-webui/open-webui:<version>
```

For multi-replica deployments, update every instance at the same time. Stop all replicas, let one instance run the migrations, then bring the rest back on the new version. See [Updates and migrations](/troubleshooting/wont-start#updates-and-migrations).

---

## Quick Reference

The table below summarizes the key hardening actions covered in this guide. Each row links to the relevant section for details.

| Action | Default | Recommended for production |
|---|---|---|
| [Keep on private network](#network-placement) | No restriction | VPN, firewall, or zero-trust proxy |
| [Serve over HTTPS](#https-and-tls) | HTTP | HTTPS via reverse proxy |
| [Set `WEBUI_SECRET_KEY`](#secret-key) (multi-replica) | Auto-generated | Explicit shared key |
| [Review signup policy](#registration) | Disabled after first user | Keep disabled or use `pending` role |
| [Enable password validation](#password-validation) | Disabled | `ENABLE_PASSWORD_VALIDATION=true` |
| [Secure cookies](#cookie-settings) | Browser session and device cookies get `Secure` on HTTPS. OAuth, MFA and `owui-session` cookies default to `Secure=false`. `SameSite` defaults to `lax`. | `WEBUI_SESSION_COOKIE_SECURE=true`, `SameSite=strict` (`lax` with OAuth) |
| [Require two-factor sign-in](#two-factor-sign-in) | Disabled | `ENABLE_MFA=true` |
| [Token revocation](#token-revocation) | Tracked in the database | Automatic with PostgreSQL or SQLite |
| [Restrict CORS](#cors) | `*` | Your specific domain(s) |
| [Set security headers](#security-headers) | None | HSTS, X-Frame-Options, CSP, Cross-Origin policies |
| [Restrict OAuth domains](#domain-and-group-restrictions) | All allowed | `OAUTH_ALLOWED_DOMAINS=yourdomain.com` |
| [Enable audit logging](#audit-logging) | `NONE` | `METADATA` or higher |
| [Restrict API key endpoints](#endpoint-restrictions) | All endpoints | `ENABLE_API_KEYS_ENDPOINT_RESTRICTIONS=true` |
| [Keep API passthrough disabled](#openai-api-passthrough) | Disabled | Keep `ENABLE_OPENAI_API_PASSTHROUGH=false` |
| [Disable Tools and Functions if unused](#disabling-the-feature-entirely) | Enabled | `ENABLE_PLUGINS=false` |
| [Disable auto pip install](#dependency-installation) | Enabled | `ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS=false` |
| [Review community sharing](#data-sharing-and-export) | `true` | Disable if sensitive data |
| [Use PostgreSQL](#postgresql) | SQLite | PostgreSQL |
| [Verify outbound TLS](#outbound-tls) | Enabled | Keep enabled |
| [Enable offline mode](#offline-mode) | Disabled | `OFFLINE_MODE=true` for air-gapped environments |
| [Structured logging](#structured-logging) | Text | `LOG_FORMAT=json` |
| [Keep updated](#keeping-open-webui-updated) | N/A | Latest stable release |

---

## Security-First Deployment

For organizations where security is a priority, the following practices define the recommended deployment baseline. Each item addresses a distinct layer of the deployment, and together they provide defense in depth. Each item links to the relevant section above for detailed configuration.

### Network and Transport

1. **Place Open WebUI behind a VPN, reverse proxy, or zero-trust access layer with rate limiting and IP allowlisting.** Open WebUI is built for private, trusted networks. Do not expose it directly to the public internet without an additional access control layer in front of it. Configure your proxy to throttle connection rates, limit repeated authentication attempts, restrict access to known IP ranges and use tools like fail2ban to block abusive sources. Restrict `FORWARDED_ALLOW_IPS` to your proxy's IP to prevent header spoofing. [Details](#network-placement)

2. **Serve all traffic over HTTPS and enable all security headers.** Use a reverse proxy that terminates TLS and forwards `X-Forwarded-Proto`. Configure session cookies with `Secure=true` and `SameSite=strict` (or `lax` when using OAuth sign-in or OAuth MCP tool servers). Never serve Open WebUI over plain HTTP in production. Enable HSTS, Content Security Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy. Do not leave CORS set to `*`. Restrict it to only the exact domains that need access. [Details](#https-and-tls)

### Authentication and Access Control

3. **Keep registration disabled.** Open WebUI automatically disables signup after the first user registers. The default role for any new account is `pending`, which requires explicit admin approval before the account can access any functionality. Do not re-enable open registration on instances that are accessible beyond a trusted network. [Details](#registration)

4. **Use SSO with your identity provider and disable local authentication.** Integrate with your organization's OAuth/OIDC or LDAP provider. Restrict access to specific email domains and IdP groups, map IdP roles to Open WebUI roles and disable the local login form (plus password authentication when using OAuth/OIDC without LDAP or trusted headers). Limit concurrent sessions per user, enable backchannel logout so sessions are revoked immediately when users are deprovisioned, and do not enable OAuth account merging unless your provider guarantees email verification. [Details](#oauth-and-sso)

5. **Enforce password complexity and shorten session lifetime.** If local accounts are used, enable password validation and two-factor sign-in. Shorten `BROWSER_SESSION_MAX_AGE` from the 4-week default to a duration appropriate for your environment (for example 8 to 24 hours), and set `BROWSER_SESSION_IDLE_TIMEOUT` if idle sessions should expire. [Details](#password-validation)

6. **Review user accounts and permissions periodically.** Remove inactive accounts, audit group memberships and verify that workspace permissions remain appropriate. Use SCIM provisioning to automate account lifecycle management through your identity provider. [Details](#access-control)

### Tools, Functions, and Extensions

7. **Keep Tool and Function creation restricted to administrators and review all code before importing.** By default, only administrators can create, import and manage Tools and Functions. Do not grant workspace permissions to untrusted users. Treat third-party Tools with the same scrutiny as any code running on your infrastructure. Never import Tools without reviewing their source code first. [Details](#tools-functions-and-pipelines)

8. **Disable automatic dependency installation and disable code execution if not needed.** Set `ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS=false` to prevent Tools from pulling in arbitrary packages at runtime. If your deployment does not require in-chat code execution, disable it entirely (`ENABLE_CODE_EXECUTION=false`, `ENABLE_CODE_INTERPRETER=false`). If it is needed, isolate it with **Open Terminal** (container-isolated) for code execution, and avoid the legacy `pyodide` and `jupyter` engines, and never expose a `jupyter` engine without securing the Jupyter instance. [Details](#dependency-installation)

### Data Protection

9. **Restrict data sharing, file uploads and API key access.** Set maximum file sizes, file count limits and restrict allowed file extensions. Disable community sharing (`ENABLE_COMMUNITY_SHARING=false`) and admin bulk export (`ENABLE_ADMIN_EXPORT=false`) if not operationally needed. Keep API keys disabled if unused, or restricted to administrators when enabled, and enable endpoint restrictions to limit which routes each key can access. [Details](#data-sharing-and-export)

10. **Encrypt data at rest and maintain regular backups.** For SQLite, use an encrypted filesystem. For PostgreSQL, use disk-level or Transparent Data Encryption. Maintain regular backups, store them in a separate security domain and periodically test your restore procedure. [Details](#sqlcipher)

### Outbound Network Controls

11. **Keep SSRF protections, outbound TLS verification and network restrictions enabled.** Do not enable local web fetch. The default configuration blocks access to private IP ranges and cloud provider metadata endpoints. Extend the blocklist to include internal domains specific to your environment. Do not disable certificate verification for outbound connections. For air-gapped environments, enable offline mode so Open WebUI stops making its own outbound calls, and isolate the instance at the network level to close the connections you configure. [Details](#ssrf-prevention)

### Supply Chain and Change Management

12. **Use official container images, or build from source.** Pull images from `ghcr.io/open-webui/open-webui` or `openwebui/open-webui` on Docker Hub. For full supply chain control, build directly from [source](https://github.com/open-webui/open-webui) using the provided Dockerfile. Do not use unofficial or third-party images. [Details](#container-hardening)

13. **Pin to a specific release version and validate updates before deploying.** Do not use `:main` or `:latest`. Review changelogs before upgrading. Validate new versions in a staging environment before rolling them out to production, and maintain the ability to roll back. Do not auto-update production deployments. [Details](#keeping-open-webui-updated)

### Container and Infrastructure

14. **Run as non-root with minimal capabilities on a segmented network.** Use a non-root UID/GID, read-only filesystem mounts where possible, drop all unnecessary Linux capabilities and set `--security-opt=no-new-privileges`. Apply restrictive permissions (e.g., `0700`) to the data directory. Use PostgreSQL with strong credentials on a separate network segment, not accessible from the public internet. [Details](#non-root-execution)

### Observability and Incident Response

15. **Enable audit logging at METADATA level or higher and forward to your SIEM.** Always audit authentication endpoints. Configure retention and forward logs to your organization's log aggregation infrastructure. Use JSON log format and enable OpenTelemetry for distributed tracing if supported. [Details](#audit-logging)

16. **Monitor for anomalies.** Track CPU, memory, network and disk usage. Integrate with your alerting infrastructure to detect unexpected compute usage, outbound network activity or storage consumption early. [Details](#observability)

17. **Maintain an incident response plan.** Define procedures for compromised accounts, unauthorized access and unexpected resource consumption. Know how to disable user accounts, sign users out of all devices, reset a user's two-factor sign-in, rotate the secret key and review audit logs.

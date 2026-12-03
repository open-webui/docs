---
sidebar_position: 4
title: "Hardening Open WebUI"
---

# Hardening Open WebUI

Open WebUI is a self-hosted application that gives authenticated users access to model inference, tool execution, code pipelines, and more. Like other self-hosted infrastructure (databases, container registries, CI servers), the deploying organization manages its own environment, network exposure, and configuration. Open WebUI provides the controls described in this guide; how you configure them depends on your environment and threat model.

This guide covers the configuration options available for hardening your deployment. Each section explains what a setting does, what the default is, and how to change it. It is not an exhaustive security guide, and securing your deployment is ultimately your responsibility. Your environment, compliance requirements, and threat model will determine which of these are relevant to you.

## Network Placement

Open WebUI is built for private, trusted networks, similar to other self-hosted infrastructure like databases, container registries, and CI servers. Most deployments run behind a corporate firewall, VPN, or other network boundary where access is limited to known users.

For organizations where security is a priority, the recommended deployment places Open WebUI behind one or more of the following:

- A VPN (WireGuard, Tailscale)
- A zero-trust access proxy (Cloudflare Access, Pomerium)
- A reverse proxy with authentication and IP allowlisting

Automation webhook URLs are reachable without signing in, because the secret in the URL is the credential. If a proxy in front requires authentication on every path, those calls need an exception. Set [`ENABLE_AUTOMATION_WEBHOOKS`](/reference/env-configuration#enable_automation_webhooks) to `false` if you do not use them.

DDoS protection and brute-force prevention (rate limiting, connection throttling, fail2ban) should be handled at the proxy or network layer.

Open WebUI listens on every network interface (`0.0.0.0`) by default. When a reverse proxy on the same machine fronts it, keep Open WebUI on loopback so clients cannot bypass the proxy: publish the port as `-p 127.0.0.1:3000:8080` in Docker, or run `open-webui serve --host 127.0.0.1`. See [`HOST`](/reference/env-configuration#host). Open WebUI also reaches Ollama from its backend, so Ollama's port `11434` does not need to be open to your users; see [Keep port 11434 off your network](/troubleshooting/connection-error#accessing-ollama-from-open-webui).

### Requests for paths that do not exist

Open WebUI serves a single-page application, so a request for a path the application does not know returns the application shell with a status of 200 rather than a 404. Requests for JavaScript files are the exception and do return 404, because a missing script has to fail rather than be handed a page of HTML.

The visible consequence is in the access log. Automated scanners probe every host they find for the same handful of paths, `/wp-admin/`, `/phpmyadmin`, `.env` and similar, and each of those probes is answered with a 200. Nothing has been found and nothing has been exposed, since the response is the same shell every visitor receives, but the log gives the impression that the requests succeeded.

Filtering that traffic belongs at the reverse proxy, together with the rate limiting and brute-force protection above. A proxy can answer or drop those paths before they reach the application, which keeps them out of the log entirely and costs the application nothing. Blocking them inside Open WebUI would mean maintaining a list of paths that scanners currently use, and that list would need updating forever.

If you are deploying Open WebUI for the first time, start with the [Quick Reference](#quick-reference) at the bottom of this page for a prioritized summary, then read the sections relevant to your setup.

---

## Secret Key

The `WEBUI_SECRET_KEY` is used to sign JWTs (login tokens) and derive encryption keys for OAuth session data.

**When you need to set it explicitly:**

If you run multiple Open WebUI instances behind a load balancer, every instance must share the same key. Otherwise, a token signed by one instance will be rejected by another, causing login failures. Generate a key with `openssl rand -base64 32` and pass it as an environment variable to all replicas.

**Rotation:** Changing the key invalidates all existing sessions. Users will need to sign in again. If [two-factor sign-in](#two-factor-sign-in) is on, users' authenticator secrets are encrypted with a key derived from `WEBUI_SECRET_KEY`, and once users have enrolled, Open WebUI refuses to start after a rotation. Set [`MFA_ENCRYPTION_KEY`](/reference/env-configuration#mfa_encryption_key) before users enroll to rotate `WEBUI_SECRET_KEY` freely. Installed [apps](/features/channels/apps) stop connecting after a rotation; uninstall each app, connect it again with its API key and add it back to its channels (see [Apps stop connecting after WEBUI_SECRET_KEY changed](/features/channels/apps#apps-stop-connecting-after-webui_secret_key-changed)).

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

Open WebUI does not enforce password complexity by default. To enable it:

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

This removes the email/password form from the UI and refuses local sign-ups, steering all users through your SSO flow. The same switch is **Login Form** in **Settings > Authentication** (admin section), so it can be turned off without a restart once SSO works. You can also disable local password authentication at the backend level:

```bash
ENABLE_PASSWORD_AUTH=false
```

If you want to keep login-form behavior separate from account-page password updates, you can hide the password change form in **Settings > Account**:

```bash
ENABLE_PASSWORD_CHANGE_FORM=false
```

This is useful for SSO-focused deployments where local password changes should not be presented to users.

### Two-factor sign-in

Open WebUI can require a code from an authenticator app after every sign-in, for all users:

```bash
ENABLE_MFA=true
```

The same switch is **Require an authenticator for all users** in the **Multi-factor authentication** section of **Settings > Authentication** (admin section). OAuth and trusted-header sign-ins can be exempted when your identity provider or proxy already enforces a second factor (`MFA_ALLOW_OAUTH_BYPASS`, `MFA_ALLOW_TRUSTED_HEADER_BYPASS`). Changing any of these settings signs every user out. While MFA is on, sign-in attempts are also limited per account and per client address. See [Two-Factor Sign-In (MFA)](/features/authentication-access/mfa) for enrollment, recovery and the limits.

---

## Session and Cookie Security

### Cookie settings

When serving Open WebUI over HTTPS (see [HTTPS Configuration](/reference/https)), configure cookies accordingly:

```bash
WEBUI_SESSION_COOKIE_SECURE=true
WEBUI_SESSION_COOKIE_SAME_SITE=strict
```

| Variable | Default | What it does |
|---|---|---|
| `WEBUI_SESSION_COOKIE_SECURE` | `false` | When `true`, cookies are only sent over HTTPS connections. |
| `WEBUI_SESSION_COOKIE_SAME_SITE` | `lax` | Controls whether cookies are sent with cross-site requests. `strict` offers the most protection. |

These also apply to OAuth cookies unless overridden with `WEBUI_AUTH_COOKIE_SECURE` and `WEBUI_AUTH_COOKIE_SAME_SITE`.

### Token expiry

JWTs control how long a user stays logged in. The default is `4w` (4 weeks). You can shorten this:

```bash
JWT_EXPIRES_IN=24h
```

Setting `JWT_EXPIRES_IN=-1` disables token expiration entirely. Open WebUI will log a warning if this is set.

Native apps such as [Tether](/ecosystem/tether) use renewable sessions instead, which end after [`SESSION_EXPIRES_IN`](/reference/env-configuration#session_expires_in) without use (default `90d`). Signing out of the app, deleting the session through the [Session API](/reference/tether-client-protocol#session-api) and every account-wide sign-out below revoke such a session at once, with or without Redis.

### Token revocation

Signing an account out of every device is stored in the database and works with or without Redis. It happens when:

- The user changes their password, or an administrator sets a new one for them.
- An administrator clicks **Sign out all devices** in the user's edit dialog (see [Signing a User Out of Every Device](/features/authentication-access/rbac/roles#signing-a-user-out-of-every-device)).
- The user sets up or replaces their authenticator or generates new recovery codes, or an operator resets their MFA.
- An administrator changes the [two-factor sign-in](#two-factor-sign-in) settings, which signs out every account.

From then on, every token issued to the account before that moment is refused. The account's live connections are closed, and automation and sub-agent runs in progress for that user lose access. Every open live connection is also rechecked every 30 seconds and closed once its session has been revoked or has expired. API keys stay valid; delete or regenerate the key to cut it off. The check reads the database on every request, and requests are refused while the database cannot be reached.

Deactivating an account keeps the tokens already issued to it, with the account's role rechecked on every request. Use **Sign out all devices** as well to end its sessions.

:::warning Signing Out of a Single Session Requires Redis

Without Redis, **signing out does not invalidate that session's token**. The token remains valid and usable until it expires naturally (default: 4 weeks). This means:

- A stolen or leaked token cannot be revoked by signing out; **Sign out all devices** or a password change ends it
- OIDC back-channel logout cannot revoke tokens

With Redis configured, signing out adds the token to a revocation list that auto-expires, and OIDC back-channel logout signs the affected users out of every device. This is the intended production behavior.

**Revocation checks fail open.** A revocation check that cannot reach Redis accepts the token and logs `Revocation check failed; accepting token` at most once a minute per worker process. A Redis outage therefore puts the instance back into the no-Redis behavior listed above for as long as it lasts, with sign-outs taking no effect, so treat Redis availability as part of your auth surface and alert on that log line.

**If you cannot deploy Redis**, shorten `JWT_EXPIRES_IN` (e.g., `1h` or `4h`) to limit the window of exposure. See the [Redis tutorial](/tutorials/integrations/redis) for setup instructions.

:::

---

## CORS

Cross-Origin Resource Sharing (CORS) controls which websites can make requests to your Open WebUI API from a browser. For example, if your Open WebUI instance is at `https://chat.yourcompany.com`, CORS determines whether a script running on a different domain can interact with it.

The default `CORS_ALLOW_ORIGIN` is `*`, which allows any origin. Open WebUI logs a warning at startup when this is the case.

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

Open WebUI includes a `SecurityHeadersMiddleware` that injects HTTP security headers into responses. None are set by default, so you opt in to each one via environment variables. The accepted values and fallbacks for each are listed under [Security Headers](/reference/env-configuration#security-headers) in the environment variable reference.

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

Setting `CROSS_ORIGIN_EMBEDDER_POLICY=require-corp` and `CROSS_ORIGIN_OPENER_POLICY=same-origin` together enables cross-origin isolation. This may break resources loaded from third-party origins (e.g., external images, scripts, or iframes) unless those resources explicitly set appropriate CORS headers. Test thoroughly before deploying.

:::

---

## HTTPS and TLS

Open WebUI does not terminate TLS itself. Place it behind a reverse proxy (Nginx, Caddy, HAProxy) that handles HTTPS. See the [HTTPS Reference](/reference/https) for step-by-step proxy configurations.

Once HTTPS is in place:

```bash
WEBUI_SESSION_COOKIE_SECURE=true
HSTS=max-age=31536000;includeSubDomains
```

### Trusted proxy IPs

[`FORWARDED_ALLOW_IPS`](/reference/env-configuration#forwarded_allow_ips) determines which proxies are trusted to send `X-Forwarded-For` headers. The Docker image, `open-webui serve` and `open-webui dev` all read it. By default, this is set to `*` (trust all), which is appropriate only when a reverse proxy that overwrites these headers sits in front and nothing else can reach the backend. Otherwise any client can claim any address, which defeats the per-address sign-in limit and falsifies the address in audit logs. Restrict it to your proxy's IP:

```bash
FORWARDED_ALLOW_IPS=192.168.1.100
```

---

## OAuth and SSO

If you use an OAuth/OIDC provider for authentication, several options help you control access.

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

# Enable IdP-initiated back-channel logout (requires Redis)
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

SQLCipher is not supported, and Open WebUI refuses to start with `DATABASE_TYPE=sqlite+sqlcipher`. For SQLite deployments that need encryption at rest, put the data directory on an encrypted filesystem (LUKS on Linux, BitLocker on Windows, FileVault on macOS). To keep the data of an existing SQLCipher database, decrypt it first as described in [Upgrading an Existing SQLCipher Database](/reference/database-schema#upgrading-an-existing-sqlcipher-database).

### Connection pool tuning

For PostgreSQL, tune the connection pool to match your usage:

```bash
DATABASE_POOL_SIZE=15
DATABASE_POOL_MAX_OVERFLOW=20
DATABASE_POOL_TIMEOUT=30
DATABASE_POOL_RECYCLE=3600
```

Total connections across your deployment = pool size x number of instances. Keep this below your PostgreSQL `max_connections` limit (default 100).

---

## API Keys

API keys provide programmatic access to Open WebUI with the same permissions as the user who created them.

```bash
# Enable API key creation (default: disabled for non-admin users)
ENABLE_API_KEYS=true
```

### Endpoint restrictions

You can limit which API routes a key is allowed to call:

```bash
ENABLE_API_KEYS_ENDPOINT_RESTRICTIONS=true
API_KEYS_ALLOWED_ENDPOINTS=/api/chat/completions,/api/v1/models
```

This is useful when distributing keys to external services or automations, where you want to limit what a compromised key can access.

### User permissions

By default, only admins can create API keys. To allow regular users:

```bash
USER_PERMISSIONS_FEATURES_API_KEYS=true
```

---

## Access Control

Open WebUI uses a layered permission system with roles, groups, and per-resource access grants.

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

# Whether admins bypass resource-level access control (default: true)
BYPASS_ADMIN_ACCESS_CONTROL=true

# Whether admins can view all user chats (default: true)
ENABLE_ADMIN_CHAT_ACCESS=true

# Whether all users can access all models regardless of group restrictions (default: false)
BYPASS_MODEL_ACCESS_CONTROL=false
```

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

`ENABLE_COMMUNITY_SHARING` shows the options that send chats, models, prompts, tools, functions, skills and usage statistics to the Open WebUI Community, and the links to discover community content. Set it to `false` to keep everything on your instance. Chat share links are a separate feature: a new link stays private until its owner picks who can view it, see [Chat Sharing](/features/chat-conversations/chat-features/chatshare).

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

Audit logging records API activity for compliance, debugging, and usage analysis. It is disabled by default.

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

Each entry has a `model_id` field with the model the client asked for. It is filled for chat, completion and embedding requests, namely `/api/chat/completions` (also served as `/api/v1/chat/completions`), `/api/embeddings` (also served as `/api/v1/embeddings`), the Anthropic-compatible `/api/v1/messages` (also served as `/api/message`), `/openai/chat/completions`, `/openai/responses` and the chat, completion, embedding, Messages and Responses requests under `/ollama`. Image generation and editing (`/api/v1/images/generations` and `/api/v1/images/edit`) and video generation (`/api/v1/videos/generations`) record the model as `<connection id>:<model>`. With [`ENABLE_OPENAI_API_PASSTHROUGH`](/reference/env-configuration#enable_openai_api_passthrough) on, every request forwarded to the provider under `/openai` records the `model` from its JSON body when the body has one. A request that makes Open WebUI call a model in turn, such as the task endpoints under `/api/v1/tasks`, can record the model that was called. Other requests record `null`. The field is written at every level and in full, whatever `MAX_BODY_LOG_SIZE` is, so `METADATA` is enough to see who used which model. The default exclusions skip `/api/chat/completions`, the endpoint the chat interface uses. To record those requests, drop `/chat` from the list.

```bash
AUDIT_EXCLUDED_PATHS=/chats,/folders
```

With chat requests recorded, every model reply to a `/api/chat/completions` request writes its own audit entry next to the entry for the request. When a reply calls tools, each round of the model's answer between tool calls gets one. Such an entry has the model that answered in `model_id` and the token counts the provider reported in `usage` (`input_tokens`, `output_tokens` and `total_tokens`). Its `extra.request_id` holds the `id` of the request's entry, which links the two. A reply whose provider reports no token counts writes none. Background tasks, such as title and tag generation, write an entry the same way, with the task name in `extra.task`.

Within these filters, the audit log covers `POST`, `PUT`, `PATCH` and `DELETE` requests (add `GET` with [`ENABLE_AUDIT_GET_REQUESTS`](/reference/env-configuration#enable_audit_get_requests)) that carry a credential, plus the authentication endpoints above. A credential is an `Authorization` header (usually `Bearer`), the session cookie or an API key in the `x-api-key` header (renamed with [`CUSTOM_API_KEY_HEADER`](/reference/env-configuration#custom_api_key_header)). A request signed in with an API key is logged under the user who owns the key. A request with a wrong key is logged without a user. A sign-in or sign-up that starts a session is logged under the account that signed in. With two-factor sign-in on, the entry for the code step carries the account. Requests with no credential are skipped unless [`ENABLE_AUDIT_ANONYMOUS_REQUESTS`](/reference/env-configuration#enable_audit_anonymous_requests) is `true`, which has no effect while `AUDIT_LOG_LEVEL` is `NONE`. Socket.IO traffic is outside it on both transports, including the long-polling requests under `/ws/socket.io` that browsers use when [`ENABLE_WEBSOCKET_SUPPORT`](/reference/env-configuration#enable_websocket_support) is off.

---

## Network and Outbound Requests

### Outbound TLS

Open WebUI makes outbound HTTPS requests to model APIs, embedding providers, tool servers, and web search services. Certificate verification is on by default:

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

This disables HuggingFace Hub downloads, version update checks, and automatic updates of the embedding, reranking, and Whisper models. Models and embeddings must be available locally.

Offline mode governs the connections Open WebUI makes on its own behalf. It does not block connections you configure, such as external model APIs, OAuth providers, web search, tool servers, or object storage. Isolating the instance at the network level is what closes those. See [`OFFLINE_MODE`](/reference/env-configuration#offline_mode) for the full list of what stays functional.

### SSRF prevention

The RAG web loader can fetch content from URLs. By default, it cannot access local network addresses:

```bash
ENABLE_RAG_LOCAL_WEB_FETCH=false
```

Setting this to `true` allows the web loader to fetch content from private IP ranges, which may be necessary in some environments but introduces SSRF risk.

The private-address check looks inside IPv6 as well as at it. An address such as `::ffff:169.254.169.254`, or a 6to4, Teredo or NAT64 address wrapping an RFC 1918 or loopback target, is globally routable as IPv6 while still resolving to somewhere internal; Open WebUI extracts the embedded IPv4 address and blocks the fetch on that basis. This applies both when a URL is validated and again at connection time, so a DNS answer that returns one of these forms is rejected too.

Open WebUI also blocks cloud provider metadata endpoints by default (AWS `169.254.169.254`, GCP `metadata.google.internal`, Azure `metadata.azure.com`, and Alibaba Cloud `100.100.100.200`). You can extend this blocklist with additional domains or IPs:

```bash
WEB_FETCH_FILTER_LIST=!internal.yourcompany.com,!10.0.0.0/8
```

Prefix entries with `!` to block them.

Outbound HTTP requests also do not follow `3xx` redirects by default. Without this gate, an attacker-supplied URL can pass the allowlist check on the originally-submitted host and then `302`-redirect to an internal address (RFC 1918, `127.0.0.1`, the cloud-metadata IP) that is reached without re-validation. The default closes that bypass across the RAG web loader, image loading, OAuth pre-flight, code-interpreter login, and tool-server execution. Keep the default unless you have a specific need (e.g. shortlink URLs) and other SSRF protections are in place:

```bash
AIOHTTP_CLIENT_ALLOW_REDIRECTS=false
```

[Apps](/features/channels/apps) have their own gate: an app URL must use HTTPS and resolve to public addresses. Open WebUI refuses redirects from an app and always verifies its certificate. [`APP_ALLOWED_PRIVATE_ORIGINS`](/reference/env-configuration#app_allowed_private_origins) lists the app origins allowed on private addresses or plain HTTP.

### Profile image URL forwarding

The user and model profile-image endpoints can issue a `302 Found` redirect to whatever origin is stored in `profile_image_url` so that externally-hosted avatars (e.g. Gravatar via an upstream identity provider) display in the UI. That redirect causes the user's browser to make a request directly to the external origin, leaking client IP, User-Agent, and Referer headers. An account whose `profile_image_url` was set to an attacker-controlled host can use that to deanonymize anyone who renders their avatar.

To suppress the redirect entirely and serve the bundled default image instead:

```bash
ENABLE_PROFILE_IMAGE_URL_FORWARDING=false
```

Default is `true` so existing deployments relying on external avatars keep working. Data URIs and same-origin/static images are unaffected by this flag: they continue to render normally.

Profile images stored as base64 `data:` URIs are also constrained to a MIME-type allowlist. The default is `image/png,image/jpeg,image/gif,image/webp`; SVG is intentionally excluded because it can carry inline `<script>`. Responses also set `X-Content-Type-Options: nosniff` so the browser cannot sniff a non-image payload into an executable type. To narrow further (e.g. PNG/JPEG only), set:

```bash
PROFILE_IMAGE_ALLOWED_MIME_TYPES=image/png,image/jpeg
```

### Iframe content-security-policy

Open WebUI renders LLM-generated and user-uploaded HTML inside `srcdoc` iframes for Artifacts, code/HTML previews, file previews, citation modals and Visualizations. The `sandbox` attribute on those iframes provides the baseline isolation. For deployments that want a stronger limit on what the rendered HTML can do, particularly outbound network requests, set a CSP that is injected into every iframe document:

```bash
IFRAME_CSP=default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'none'
```

The example above lets inline scripts run inside the sandbox (needed for most artifacts) but blocks all `fetch`/`XMLHttpRequest`/`WebSocket` traffic, useful when you do not want a model to be able to exfiltrate session data through a generated artifact. Tighten or relax as appropriate; an overly strict policy will break legitimate artifacts.

### File upload limits

By default, there are no size or count limits on uploaded files. To prevent storage exhaustion:

```bash
# Maximum file size in MB (no default limit)
RAG_FILE_MAX_SIZE=50

# Maximum number of files per upload operation (no default limit)
RAG_FILE_MAX_COUNT=10

# Restrict allowed file extensions (empty = all allowed)
RAG_ALLOWED_FILE_EXTENSIONS=pdf,txt,md,docx,csv
```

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

This is stronger than [Safe Mode](#safe-mode). Safe Mode deactivates all Functions but leaves the feature in place; `ENABLE_PLUGINS=false` hides the workspace **Tools** and admin **Functions** pages and stops Tools, Functions, OpenAPI and MCP tool servers, Open Terminal machines, Tether machines and Tether tool servers from loading or running. [`ENABLE_TOOLS`](/reference/env-configuration#enable_tools), [`ENABLE_FUNCTIONS`](/reference/env-configuration#enable_functions) and [`ENABLE_TOOL_SERVERS`](/reference/env-configuration#enable_tool_servers) switch off one of those parts each. All four need a restart.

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

`pyodide` (browser/WebAssembly) and `jupyter` (server) are **legacy** code-execution engines. **If you do not need in-chat code execution, disable both features** by setting `ENABLE_CODE_EXECUTION=false` and `ENABLE_CODE_INTERPRETER=false`. If you do need it, isolate it: prefer **[Open Terminal](/features/open-terminal)**, which runs code in a separate Docker container, with **[Terminals](/enterprise)** for per-user isolation in multi-tenant deployments. Do not treat the browser-based `pyodide` engine as a security boundary, and never expose the `jupyter` engine without securing the Jupyter instance, which has direct server-side access.

### Safe Mode

If a Function causes problems at startup, you can deactivate all Functions by starting in Safe Mode:

```bash
SAFE_MODE=true
```

This lets you access the admin panel and disable the problematic function. Safe Mode sets every Function to inactive in the database, so after you remove `SAFE_MODE` and restart, turn each Function you need back on in **Admin Panel > Functions**.

### Dependency installation

Tools and Functions can declare Python dependencies in their frontmatter. By default, these are installed automatically via pip:

```bash
# Set to false to prevent automatic pip installs from tool/function frontmatter
ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS=false
```

Disabling this prevents uploaded Tools from pulling in arbitrary packages at runtime. In production deployments, especially those where non-admin users can create Tools, this should be set to `false`.

### Workspace access

Control who can create, import, and share Tools and Functions:

```bash
USER_PERMISSIONS_WORKSPACE_TOOLS_ACCESS=false
USER_PERMISSIONS_WORKSPACE_TOOLS_IMPORT=false
USER_PERMISSIONS_WORKSPACE_SKILLS_ACCESS=false
```

All default to `false`, meaning only administrators can manage Tools and Functions. Keep these restrictive unless you have a specific need and trust the users being granted access.

---

## Container Hardening

### Base image

The default Dockerfile uses `python:3.12-slim-trixie` (Python 3.12 on Debian 13). If your organization requires a hardened or approved base image, you can swap it by modifying the `FROM` line in the Dockerfile. This is common in enterprise environments that mandate minimal, vulnerability-scanned base images.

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

For complete setup, see [Monitoring](/reference/monitoring) and [Logging Open WebUI](/getting-started/advanced-topics/logging).

---

## SCIM Provisioning

SCIM 2.0 allows your identity provider to automatically manage user accounts:

```bash
ENABLE_SCIM=true
SCIM_TOKEN=your-bearer-token
SCIM_AUTH_PROVIDER=oidc
```

The SCIM token is a static bearer token that grants full user management access. Treat it with the same care as admin credentials, rotate it periodically, and only transmit it over HTTPS.

---

## Keeping Open WebUI Updated

Running the latest version of Open WebUI helps keep your deployment up to date with the most recent security patches and fixes. Check the [changelog](https://github.com/open-webui/open-webui/releases) for security-related updates and apply them promptly.

For Docker deployments, pull the latest image and recreate the container:

```bash
docker pull ghcr.io/open-webui/open-webui:main
```

For multi-replica deployments, update every instance at the same time: stop all replicas, let one instance run the migrations, then bring the rest back on the new version. See [Updates and migrations](/troubleshooting/multi-replica#updates-and-migrations).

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
| [Secure cookies](#cookie-settings) | `Secure=false`, `SameSite=lax` | `Secure=true`, `SameSite=strict` |
| [Require two-factor sign-in](#two-factor-sign-in) | Disabled | `ENABLE_MFA=true` |
| [Enable token revocation](#token-revocation) | Sign-out of a single session needs Redis | Configure Redis or shorten `JWT_EXPIRES_IN` |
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

1. **Place Open WebUI behind a VPN, reverse proxy, or zero-trust access layer with rate limiting and IP allowlisting.** Open WebUI is built for private, trusted networks. Do not expose it directly to the public internet without an additional access control layer in front of it. Configure your proxy to throttle connection rates, limit repeated authentication attempts, restrict access to known IP ranges, and use tools like fail2ban to block abusive sources. Restrict `FORWARDED_ALLOW_IPS` to your proxy's IP to prevent header spoofing. [Details](#network-placement)

2. **Serve all traffic over HTTPS and enable all security headers.** Use a reverse proxy that terminates TLS. Configure session cookies with `Secure=true` and `SameSite=strict`. Never serve Open WebUI over plain HTTP in production. Enable HSTS, Content Security Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy. Do not leave CORS set to `*`; restrict it to only the exact domains that need access. [Details](#https-and-tls)

### Authentication and Access Control

3. **Keep registration disabled.** Open WebUI automatically disables signup after the first user registers. The default role for any new account is `pending`, which requires explicit admin approval before the account can access any functionality. Do not re-enable open registration on instances that are accessible beyond a trusted network. [Details](#registration)

4. **Use SSO with your identity provider and disable local authentication.** Integrate with your organization's OAuth/OIDC or LDAP provider. Restrict access to specific email domains and IdP groups, map IdP roles to Open WebUI roles, and disable the local login form and password authentication entirely. Limit concurrent sessions per user, enable backchannel logout with Redis so sessions are revoked immediately when users are deprovisioned, and do not enable OAuth account merging unless your provider guarantees email verification. [Details](#oauth-and-sso)

5. **Enforce password complexity and shorten session lifetime.** If local accounts are used, enable password validation and two-factor sign-in. Reduce the default JWT expiration from 4 weeks to a shorter duration appropriate for your environment (e.g., 8 to 24 hours). Do not disable token expiration in production. [Details](#password-validation)

6. **Review user accounts and permissions periodically.** Remove inactive accounts, audit group memberships, and verify that workspace permissions remain appropriate. Use SCIM provisioning to automate account lifecycle management through your identity provider. [Details](#access-control)

### Tools, Functions, and Extensions

7. **Keep Tool and Function creation restricted to administrators and review all code before importing.** By default, only administrators can create, import, and manage Tools and Functions. Do not grant workspace permissions to untrusted users. Treat third-party Tools with the same scrutiny as any code running on your infrastructure. Never import Tools without reviewing their source code first. [Details](#tools-functions-and-pipelines)

8. **Disable automatic dependency installation and disable code execution if not needed.** Set `ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS=false` to prevent Tools from pulling in arbitrary packages at runtime. If your deployment does not require in-chat code execution, disable it entirely (`ENABLE_CODE_EXECUTION=false`, `ENABLE_CODE_INTERPRETER=false`). If it is needed, isolate it with **Open Terminal** (container-isolated) for code execution, and avoid the legacy `pyodide` and `jupyter` engines, and never expose a `jupyter` engine without securing the Jupyter instance. [Details](#dependency-installation)

### Data Protection

9. **Restrict data sharing, file uploads, and API key access.** Set maximum file sizes, file count limits, and restrict allowed file extensions. Disable community sharing (`ENABLE_COMMUNITY_SHARING=false`) and admin bulk export (`ENABLE_ADMIN_EXPORT=false`) if not operationally needed. Keep API key creation restricted to administrators and enable endpoint restrictions to limit which routes each key can access. [Details](#data-sharing-and-export)

10. **Encrypt data at rest and maintain regular backups.** For SQLite, use an encrypted filesystem. For PostgreSQL, use disk-level or Transparent Data Encryption. Maintain regular backups, store them in a separate security domain, and periodically test your restore procedure. [Details](#sqlcipher)

### Outbound Network Controls

11. **Keep SSRF protections, outbound TLS verification, and network restrictions enabled.** Do not enable local web fetch. The default configuration blocks access to private IP ranges and cloud provider metadata endpoints; extend the blocklist to include internal domains specific to your environment. Do not disable certificate verification for outbound connections. For air-gapped environments, enable offline mode so Open WebUI stops making its own outbound calls, and isolate the instance at the network level to close the connections it does not control. [Details](#ssrf-prevention)

### Supply Chain and Change Management

12. **Use official container images, or build from source.** Pull images from `ghcr.io/open-webui/open-webui` or `openwebui/open-webui` on Docker Hub. For full supply chain control, build directly from [source](https://github.com/open-webui/open-webui) using the provided Dockerfile. Do not use unofficial or third-party images. [Details](#container-hardening)

13. **Pin to a specific release version and validate updates before deploying.** Use a tagged release rather than `:main` or `:latest`. Review changelogs before upgrading. Validate new versions in a staging environment before rolling them out to production, and maintain the ability to roll back. Do not auto-update production deployments. [Details](#keeping-open-webui-updated)

### Container and Infrastructure

14. **Run as non-root with minimal capabilities on a segmented network.** Use a non-root UID/GID, read-only filesystem mounts where possible, drop all unnecessary Linux capabilities, and set `--security-opt=no-new-privileges`. Apply restrictive permissions (e.g., `0700`) to the data directory. Use PostgreSQL with strong credentials on a separate network segment, not accessible from the public internet. [Details](#non-root-execution)

### Observability and Incident Response

15. **Enable audit logging at METADATA level or higher and forward to your SIEM.** Always audit authentication endpoints. Configure retention and forward logs to your organization's log aggregation infrastructure. Use JSON log format and enable OpenTelemetry for distributed tracing if supported. [Details](#audit-logging)

16. **Monitor for anomalies.** Track CPU, memory, network, and disk usage. Integrate with your alerting infrastructure to detect unexpected compute usage, outbound network activity, or storage consumption early. [Details](#observability)

17. **Maintain an incident response plan.** Define procedures for compromised accounts, unauthorized access, and unexpected resource consumption. Know how to disable user accounts, sign users out of all devices, reset a user's two-factor sign-in, rotate the secret key and review audit logs.

---
sidebar_position: 2
title: "Reverse Proxy Requirements"
---

# What must a reverse proxy do for Open WebUI?

Any proxy, tunnel or load balancer in front of Open WebUI needs the settings below. The nginx lines are examples; the [HTTPS guides](/getting-started/advanced-topics/https) show the equivalent for Caddy, HAProxy, Apache, IIS and tunnels.

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 300s;
    client_max_body_size 100M;
}
```

## Requirements

| Requirement | Why | Example nginx line |
| :--- | :--- | :--- |
| Forward the WebSocket upgrade on `/ws/socket.io` | The web UI streams chat replies and live updates over Socket.IO at `/ws/socket.io`. When a proxy drops the upgrade, browsers fall back to HTTP long-polling. See [`ENABLE_WEBSOCKET_SUPPORT`](#which-open-webui-settings-go-with-the-proxy) below. | `proxy_http_version 1.1;` `proxy_set_header Upgrade $http_upgrade;` `proxy_set_header Connection "upgrade";` |
| Turn off response buffering | API clients read streamed responses from `/api/chat/completions`, `/openai/*` and `/ollama/*`. A buffering proxy delivers them in bursts or all at the end. | `proxy_buffering off;` |
| Allow long requests | Streaming completions, uploads with processing, web fetches and transcription can take minutes. Use at least 300 seconds. The Socket.IO connection pings every 25 seconds, so it survives any idle timeout above about 45 seconds. | `proxy_read_timeout 300s;` |
| Allow large request bodies | Open WebUI has no upload cap until you set Max Upload Size (**Settings > Documents**, or `FILE_MAX_SIZE`, which falls back to `RAG_FILE_MAX_SIZE`), so the proxy's body limit is what returns `413`. Saving an edited message or a rating sends the whole chat in one request, so a low limit also [loses changes in long chats](/troubleshooting/broken-page-or-replies#edits-and-ratings-lost-after-reload-in-long-chats). nginx defaults to `1m`. | `client_max_body_size 100M;` |
| Pass `Host` and forwarded headers | The SSO callback URL (unless a redirect URI is set) is built from `Host` and `X-Forwarded-Proto`. Open WebUI also reads `X-Forwarded-Proto` to detect HTTPS for automatic `Secure` browser session and device cookies and browser session binding. Audit-log client IPs come from `X-Forwarded-For`. Open WebUI trusts these headers from any peer unless `FORWARDED_ALLOW_IPS` names the proxy's address. | `proxy_set_header Host $host;` `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` `proxy_set_header X-Forwarded-Proto $scheme;` |
| Keep `X-WebUI-Client` | The browser sends `X-WebUI-Client: browser` on Socket.IO HTTP long-polling requests to `/ws/socket.io` and on sign-in, sign-up, LDAP and MFA requests under `/api/v1/auths/`. Leave this header intact so cookie-authenticated polling works when `Origin` and `Sec-Fetch-Site` are absent, and so browser auth requests are recognised as browser sessions. | Default (do not strip) |
| Serve from the root of a hostname | The frontend requests `/api/...`, `/ws/socket.io` and `/_app/...` from the domain root and there is no base-path setting. Use a hostname such as `chat.example.com`, not `example.com/openwebui/` ([FAQ](/faq#q-can-i-serve-open-webui-under-a-subpath-such-as-examplecomopenwebui)). | `location / { ... }` |

## Which Open WebUI settings go with the proxy?

| Setting | What to set |
| :--- | :--- |
| `WEBUI_URL` | Your public URL, such as `https://chat.example.com`. Links in notifications and webhook events use it, and the OAuth and OIDC redirect falls back to the request's own URL when it is empty. SAML sign-in needs this or `SAML_SP_ENTITY_ID`. Same-origin checks also compare `Origin` against it when `Sec-Fetch-Site` is absent. It is [persisted config](/reference/env-configuration): after first startup, change it in **Settings > General**. |
| `CORS_ALLOW_ORIGIN` | Defaults to `*`, so leaving it unset never breaks the WebSocket. If you set it, include your exact public origin (scheme, host and port). A value that omits it, such as an `http://` entry while you serve `https://`, makes Socket.IO connections fail. Separate several origins with `;`. |
| `WEBUI_AUTH_COOKIE_SECURE`, `WEBUI_SESSION_COOKIE_SECURE` | Set `WEBUI_SESSION_COOKIE_SECURE=true` (and set `WEBUI_AUTH_COOKIE_SECURE=true` or leave it unset to inherit) once TLS is in front so `owui-session`, OAuth and MFA cookies carry `Secure`. Browser session and device cookies also get `Secure` automatically when `X-Forwarded-Proto` is `https`. |
| `ENABLE_WEBSOCKET_SUPPORT` | Set to `false` only when the proxy cannot forward WebSocket. Server and browser then use HTTP long-polling. [Tether](/ecosystem/tether) and [encrypted chats](/features/channels/encrypted-chats) need WebSocket and stop working. |
| `WEBSOCKET_MANAGER=redis`, `REDIS_URL` | Required when the proxy balances across several instances, or when `UVICORN_WORKERS` is above 1. Socket.IO state otherwise lives in one process. Also use a shared database and the same `WEBUI_SECRET_KEY` on every instance. See [Scaling](/getting-started/advanced-topics/scaling). |

## What should health checks hit?

`/health` returns `200` while the web server answers (liveness). `/ready` returns `503` until startup has finished and the database, and Redis when configured, answer (readiness).

## How do I check the WebSocket works?

Open **DevTools > Network**, filter by **WS** and reload. A working proxy shows a request to `/ws/socket.io/` with status `101 Switching Protocols`. A `400`, a failed request, or `connect_error` in the console means the proxy is not forwarding the upgrade.

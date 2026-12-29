---
sidebar_position: 7
title: "HTTPS using Nginx"
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

import NginxProxyManager from './_nginx-NginxProxyManager.md';
import SelfSigned from './_nginx-SelfSigned.md';
import LetsEncrypt from './_nginx-LetsEncrypt.md';
import Windows from './_nginx-Windows.md';

# How do I serve Open WebUI over HTTPS with Nginx?

Nginx gives you full control over TLS, caching and timeouts. Every setup below proxies to Open WebUI with the WebSocket upgrade, buffering off, long timeouts and a raised body size, as listed in [Reverse Proxy Requirements](/getting-started/advanced-topics/https/requirements). The core of each is this `location` block:

```nginx
location / {
    proxy_pass http://open-webui:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 1800;
    client_max_body_size 100M;
}
```

Keep `proxy_http_version 1.1` even when you enable HTTP/2 for browsers: the WebSocket upgrade to Open WebUI is more reliable over HTTP/1.1.

## Which setup should I follow?

- **Nginx Proxy Manager**: manage the proxy and Let's Encrypt certificates from a web interface, in Docker.
- **Let's Encrypt**: trusted certificates for a public domain, with Nginx in Docker.
- **Self-Signed**: development and internal use, with Nginx in Docker. Browsers warn about the certificate.
- **Windows**: a self-signed certificate with Nginx on Windows, no Docker, for a `pip` install.

<Tabs>
  <TabItem value="NginxProxyManager" label="Nginx Proxy Manager">
    <NginxProxyManager />
  </TabItem>
  <TabItem value="letsencrypt" label="Let's Encrypt">
    <LetsEncrypt />
  </TabItem>
  <TabItem value="selfsigned" label="Self-Signed">
    <SelfSigned />
  </TabItem>
  <TabItem value="windows" label="Windows">
    <Windows />
  </TabItem>
</Tabs>

## How do I tune Nginx for streaming and many users?

This configuration keeps connections to Open WebUI open, separates streaming routes from cacheable static files and sets timeouts per route. Adapt the upstream address and add your SSL lines.

```nginx
# Pass on WebSocket upgrades only
map $http_upgrade $upgrade {
    default   "";
    websocket websocket;
}
map $http_upgrade $connection_upgrade {
    default   "";
    websocket upgrade;
}

upstream openwebui {
    server 127.0.0.1:3000;
    keepalive 128;
    keepalive_timeout 1800s;
    keepalive_requests 10000;
}

server {
    listen 443 ssl http2;
    server_name chat.example.com;

    # SSL configuration...

    client_max_body_size 100M;           # uploads and saves of long chats
    proxy_buffer_size 128k;              # large headers, such as OAuth tokens
    proxy_buffers 4 256k;
    proxy_busy_buffers_size 256k;
    large_client_header_buffers 4 32k;

    # Never compress streaming types
    gzip on;
    gzip_types text/plain text/css application/javascript image/svg+xml;

    # API and the /openai and /ollama proxies: streaming
    location ~ ^/(api|openai|ollama)/ {
        proxy_pass http://openwebui;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        gzip off;
        proxy_buffering off;
        proxy_request_buffering off;
        proxy_cache off;
        tcp_nodelay on;
        add_header X-Accel-Buffering "no" always;
        add_header Cache-Control "no-store" always;

        proxy_connect_timeout 1800;
        proxy_send_timeout 1800;
        proxy_read_timeout 1800;
    }

    # Socket.IO: the server pings every 25s, so the socket stays open
    location ~ ^/(ws/|socket\.io/) {
        proxy_pass http://openwebui;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        gzip off;
        proxy_buffering off;
        proxy_cache off;

        proxy_connect_timeout 86400;
        proxy_send_timeout 86400;
        proxy_read_timeout 86400;
    }

    # Static files can be buffered and cached
    location /static/ {
        proxy_pass http://openwebui;
        proxy_buffering on;
        add_header Cache-Control "public, max-age=604800, immutable";
    }

    location / {
        proxy_pass http://openwebui;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### What slows down streaming?

| Setting | Effect |
| :--- | :--- |
| `proxy_buffering on` | Holds the response until the buffer fills |
| `gzip` on `application/json` or `text/event-stream` | Buffers to compress |
| `proxy_cache` on `/api/` | Adds a cache layer to responses that are never reused |
| `tcp_nodelay off` | Lets the kernel delay small packets by up to 200 ms |
| HTTP/2 to the backend | Can cut streams short; keep `proxy_http_version 1.1` |

### How large should client_max_body_size be?

`client_max_body_size` applies to every request, including saves of long chats. Saving an edited message, a rating or **Save As Copy** sends the whole chat in one `POST` to `/api/v1/chats/{id}`. Nginx defaults to `1m` and answers larger requests with `413 Request Entity Too Large` ([`client_max_body_size`](https://nginx.org/en/docs/http/ngx_http_core_module.html#client_max_body_size)). Set it above both your largest upload and your longest chat. See [Edits and Ratings Lost After Reload in Long Chats](/troubleshooting/broken-page-or-replies#edits-and-ratings-lost-after-reload-in-long-chats).

## How do I cache images and static files?

Caching profile images, model avatars and static assets cuts backend load. Define cache zones in the `http` block:

```nginx
proxy_cache_path /var/cache/nginx/openwebui levels=1:2
    keys_zone=OPENWEBUI_CACHE:10m max_size=1g inactive=60m use_temp_path=off;
proxy_cache_path /var/cache/nginx/openwebui_images levels=1:2
    keys_zone=OPENWEBUI_IMAGES:10m max_size=2g inactive=7d use_temp_path=off;
```

Create the directories and give them to the Nginx user (`www-data`, `nginx` or `nobody`; check with `ps aux | grep nginx`):

```bash
sudo mkdir -p /var/cache/nginx/openwebui /var/cache/nginx/openwebui_images
sudo chown -R www-data:www-data /var/cache/nginx
```

Then add locations for images and static assets:

```nginx
# User and model profile images
location ~ ^/api/v1/(users/[^/]+/profile/image|models/model/profile/image)$ {
    proxy_pass http://openwebui;
    proxy_cache OPENWEBUI_IMAGES;
    proxy_cache_valid 200 302 1d;
    proxy_cache_valid 404 1m;
    proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;
    proxy_cache_lock on;
    proxy_cache_key "$request_uri$is_args$args$http_cookie$http_authorization";

    add_header Cache-Control "private, max-age=86400, stale-while-revalidate=604800" always;
    add_header X-Cache-Status $upstream_cache_status always;

    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location ~* \.(css|js|jpg|jpeg|png|gif|ico|svg|woff|woff2|ttf|otf|eot)$ {
    proxy_pass http://openwebui;
    proxy_cache OPENWEBUI_CACHE;
    proxy_cache_valid 200 302 60m;
    proxy_cache_valid 404 1m;
    proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;
    proxy_cache_lock on;

    add_header Cache-Control "public, max-age=2592000";
    add_header X-Cache-Status $upstream_cache_status;
}
```

Never cache `/api/v1/auths/`, `/oauth/`, other `/api/` responses or `/ws/`: cached auth responses break sign-in and can serve one user's session to another. For those paths use:

```nginx
proxy_no_cache 1;
proxy_cache_bypass 1;
add_header Cache-Control "no-store, no-cache, must-revalidate";
```

The `X-Cache-Status` header in DevTools shows `HIT`, `MISS`, `EXPIRED` or `BYPASS`. With a one-day image cache, users may see an old profile picture for up to a day after changing it. Shorten `proxy_cache_valid` if that matters, or clear the cache with `rm -rf /var/cache/nginx/openwebui_images/*`.

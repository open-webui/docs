---
sidebar_position: 9
title: "HTTPS using Apache, Synology or IIS"
---

# How do I put Open WebUI behind Apache, Synology DSM or IIS?

Apache httpd, the Synology DSM reverse proxy and IIS each need a setting before they forward the WebSocket upgrade that Open WebUI uses at `/ws/socket.io`. Without it, `/ws/socket.io/` fails or returns `400` in **DevTools > Network** (filter by **WS**), the console logs `connect_error` and the browser falls back to HTTP long-polling.

On Apache 2.4.47 or later, this virtual host is all you need:

```apache
<VirtualHost *:443>
    ServerName chat.example.com

    ProxyPreserveHost On
    RequestHeader set X-Forwarded-Proto "https"
    ProxyTimeout 300

    ProxyPass        "/" "http://127.0.0.1:8080/" upgrade=websocket
    ProxyPassReverse "/" "http://127.0.0.1:8080/"
</VirtualHost>
```

Serve Open WebUI from the root of its own hostname and forward every path unchanged. It [cannot run under a subpath](/faq#q-can-i-serve-open-webui-under-a-subpath-such-as-examplecomopenwebui).

## How do I configure Apache httpd?

Load `mod_proxy`, `mod_proxy_http` and `mod_headers`. On Apache 2.4.46 and earlier, also load `mod_proxy_wstunnel` and `mod_rewrite`. Set up TLS with `mod_ssl` as described in Apache's [SSL/TLS how-to](https://httpd.apache.org/docs/2.4/ssl/ssl_howto.html).

### Apache 2.4.47 and later

Use the virtual host above. Since 2.4.47, `mod_proxy_http` tunnels a protocol upgrade end to end through the `upgrade` parameter of `ProxyPass` ([mod_proxy: Protocol Upgrade](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html#protoupgrade)). Apache tunnels the connection only when the backend answers `101 Switching Protocols`, which Open WebUI does on `/ws/socket.io`, so one rule covers the whole site.

### Apache 2.4.46 and earlier

Use `mod_proxy_wstunnel` with a conditional `mod_rewrite` rule ([mod_proxy_wstunnel](https://httpd.apache.org/docs/2.4/mod/mod_proxy_wstunnel.html)). The `RewriteCond` matches WebSocket upgrade requests on any path (including `/ws/socket.io`, Tether, machines and realtime audio) while leaving HTTP long-polling on `/ws/socket.io` routed over `http://`.

```apache
<VirtualHost *:443>
    ServerName chat.example.com

    ProxyPreserveHost On
    RequestHeader set X-Forwarded-Proto "https"
    ProxyTimeout 300

    RewriteEngine On
    RewriteCond %{HTTP:Upgrade} =websocket [NC]
    RewriteRule ^/(.*) ws://127.0.0.1:8080/$1 [P,L]

    ProxyPass        "/"    "http://127.0.0.1:8080/"
    ProxyPassReverse "/"    "http://127.0.0.1:8080/"
</VirtualHost>
```

### What each directive does

- `ProxyPreserveHost On` passes the browser's `Host` header to Open WebUI. Apache turns this off by default, and the backend then sees `127.0.0.1:8080`.
- `mod_proxy_http` adds `X-Forwarded-For`, `X-Forwarded-Host` and `X-Forwarded-Server` on its own ([Reverse Proxy Request Headers](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html#x-headers)), but not `X-Forwarded-Proto`. `RequestHeader set X-Forwarded-Proto "https"` adds it, so Open WebUI knows the browser used HTTPS.
- `ProxyTimeout 300` gives long requests the 300 seconds recommended in [Reverse Proxy Requirements](/getting-started/advanced-topics/https/requirements).
- If API clients receive streamed responses in one piece, add `flushpackets=on` to the `ProxyPass` line so Apache sends each chunk as it arrives.

## How do I configure the Synology DSM reverse proxy?

The DSM reverse proxy forwards WebSocket only after you add the WebSocket header to the rule ([Synology: Login Portal > Advanced](https://kb.synology.com/en-global/DSM/help/DSM/AdminCenter/system_login_portal_advanced?version=7)):

1. Go to **Control Panel > Login Portal > Advanced** and click **Reverse Proxy > Create**.
2. Under **Source**, choose HTTPS, your hostname and port 443. Under **Destination**, choose HTTP, the host running Open WebUI and the port it listens on (for example `localhost` and `3000` when the container maps `3000:8080`).
3. Open the **Custom Header** tab, click **Create** and choose **WebSocket**.
4. Under **Advanced Settings**, raise **Proxy read timeout (sec.)** for long requests.
5. Click **Save**.

## How do I configure IIS?

IIS needs the WebSocket Protocol feature, introduced in IIS 8.0, plus URL Rewrite and Application Request Routing (ARR) to act as a reverse proxy:

1. Install **WebSocket Protocol**: in **Server Manager**, open **Add Roles and Features** and select **Web Server (IIS) > Web Server > Application Development > WebSocket Protocol** ([IIS 8.0 WebSocket Protocol Support](https://learn.microsoft.com/en-us/iis/get-started/whats-new-in-iis-8/iis-80-websocket-protocol-support)).
2. Install URL Rewrite and ARR. In IIS Manager, select the server node, open **Application Request Routing** and check **Enable proxy** ([Reverse Proxy with URL Rewrite v2 and Application Request Routing](https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing)).
3. Add a rule to the site's `web.config`, under `system.webServer`, that forwards every path to Open WebUI:

```xml
<rewrite>
    <rules>
        <rule name="Open WebUI" stopProcessing="true">
            <match url="(.*)" />
            <action type="Rewrite" url="http://localhost:8080/{R:1}" />
        </rule>
    </rules>
</rewrite>
```

Microsoft's ARR walkthrough does not cover WebSocket traffic, so confirm the connection as described in [How do I check the connection?](#how-do-i-check-the-connection).

## What if the proxy cannot forward WebSocket?

When WebSocket fails, browsers fall back to HTTP long-polling automatically. Set [`ENABLE_WEBSOCKET_SUPPORT=false`](/reference/env-configuration#enable_websocket_support) and restart Open WebUI to accept only HTTP long-polling and skip the initial WebSocket attempt. With several replicas, enable [sticky sessions](/troubleshooting/broken-page-or-replies#session-affinity-sticky-sessions). [Tether](/ecosystem/tether) and [encrypted chats](/features/channels/encrypted-chats) require WebSocket.

## How do I check the connection?

Open **DevTools > Network**, filter by **WS** and reload the page. A working proxy shows a request to `/ws/socket.io/` with status `101`.

For `WEBUI_URL`, `CORS_ALLOW_ORIGIN`, upload size limits, timeouts and secure cookies, see [Reverse Proxy Requirements](/getting-started/advanced-topics/https/requirements).

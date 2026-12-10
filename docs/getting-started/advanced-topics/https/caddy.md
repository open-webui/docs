---
sidebar_position: 6
title: "HTTPS using Caddy"
---

# How do I serve Open WebUI over HTTPS with Caddy?

Caddy gets and renews a Let's Encrypt certificate on its own. With Open WebUI on port `8080` and your domain's DNS `A` record pointing at the server, the whole `/etc/caddy/Caddyfile` is:

```caddyfile
chat.example.com {
	reverse_proxy localhost:8080
}
```

Reload with `sudo systemctl reload caddy` and open `https://chat.example.com`. Ports 80 and 443 must be reachable from the internet so Let's Encrypt can validate the domain.

Caddy forwards WebSocket, streams responses without buffering and sets `X-Forwarded-For` and `X-Forwarded-Proto` by default, so this block meets the [Reverse Proxy Requirements](/getting-started/advanced-topics/https/requirements). Set `WEBUI_URL=https://chat.example.com` on Open WebUI.

## How do I set this up from scratch on Ubuntu?

1. Install Docker Engine with the Compose plugin from [Docker's apt repository](https://docs.docker.com/engine/install/ubuntu/#install-using-the-repository):

    ```bash
    sudo apt-get install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    ```

2. Create `~/open-webui/docker-compose.yml`. Binding the port to `127.0.0.1` keeps Open WebUI reachable only through Caddy:

    ```yaml
    services:
      open-webui:
        image: ghcr.io/open-webui/open-webui:main
        container_name: open-webui
        ports:
          - "127.0.0.1:8080:8080"
        volumes:
          - ./data:/app/backend/data
        environment:
          - WEBUI_URL=https://chat.example.com
        restart: unless-stopped
    ```

3. Start it with `cd ~/open-webui && docker compose up -d`.
4. Install Caddy with [Caddy's Ubuntu instructions](https://caddyserver.com/docs/install#debian-ubuntu-raspbian), put the Caddyfile above in `/etc/caddy/Caddyfile` and reload Caddy.

To update later, run `docker compose pull && docker compose up -d` in `~/open-webui`. Data in `./data` is kept.

## How do I add security headers in Caddy?

Open WebUI can set security headers itself through environment variables, which is the recommended path ([Security Headers](/getting-started/advanced-topics/hardening#security-headers)). Set them in Caddy instead when one Caddy serves several apps or you cannot change Open WebUI's environment. Use one layer only: duplicate `Content-Security-Policy` headers are intersected by browsers, and duplicate `Strict-Transport-Security` or `X-Frame-Options` headers behave differently per browser.

```caddyfile
chat.example.com {
	header {
		Strict-Transport-Security "max-age=31536000; includeSubDomains"
		X-Frame-Options "DENY"
		X-Content-Type-Options "nosniff"
		Referrer-Policy "strict-origin-when-cross-origin"
		Permissions-Policy "camera=(), microphone=(self), geolocation=()"
		-Server
	}

	reverse_proxy localhost:8080
}
```

- **HSTS is hard to undo.** A one-year `max-age` with `includeSubDomains` makes every browser that visited refuse plain HTTP on the domain and all its subdomains for a year. Start with `max-age=300` until HTTPS works everywhere, and do not add `preload` unless you mean it to be near permanent.
- **Permissions-Policy** above allows the microphone for Open WebUI itself, which voice input and Voice Calls need. Set `camera=(self)` too if you use webcam capture.
- **Content-Security-Policy** depends on your plugins, embeds and providers, so set it in the application with `CONTENT_SECURITY_POLICY`, using `CONTENT_SECURITY_POLICY_REPORT_ONLY` to test it first.
- `-Server` removes the `Server` header Caddy adds.

Check the result after reloading:

```bash
curl -sI https://chat.example.com | grep -E "Strict-Transport|X-Frame|X-Content|Referrer|Permissions"
```

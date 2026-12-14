---
sidebar_position: 1
title: "HTTPS & Reverse Proxies"
---

# How do I put Open WebUI behind HTTPS?

Pick the method that matches who needs to reach your instance. To reach a home instance from your own devices, use [Tailscale](/getting-started/advanced-topics/https/tailscale): nothing is exposed to the internet.

```bash
sudo tailscale serve --bg 8080
```

| Method | Best for | Certificates |
| :--- | :--- | :--- |
| [Tailscale](/getting-started/advanced-topics/https/tailscale) | Reaching a home or office instance from your own devices, privately | Automatic |
| [Cloudflare Tunnel](/getting-started/advanced-topics/https/cloudflare-tunnel) | Public access without opening ports | Automatic (Cloudflare edge) |
| [ngrok](/getting-started/advanced-topics/https/ngrok) | A quick demo or test link | Automatic (ngrok edge) |
| [Caddy](/getting-started/advanced-topics/https/caddy) | A server with a domain, least configuration | Automatic (Let's Encrypt) |
| [Nginx](/getting-started/advanced-topics/https/nginx) | A server with a domain, full control | Let's Encrypt, self-signed or Nginx Proxy Manager |
| [HAProxy](/getting-started/advanced-topics/https/haproxy) | Load balancing several instances | Let's Encrypt |
| [Apache, Synology DSM, IIS](/getting-started/advanced-topics/https/apache) | A web server or NAS you already run | Manual |
| Cloud load balancer (AWS ALB, GCP, Azure) | Cloud deployments | Managed by the provider |

Whatever you choose, the proxy must forward WebSocket, turn off buffering and allow long requests and large uploads. [Reverse Proxy Requirements](/getting-started/advanced-topics/https/requirements) lists each setting and the Open WebUI variables (`WEBUI_URL`, `CORS_ALLOW_ORIGIN`, secure cookies) that go with it.

## Why do I need HTTPS at all?

HTTPS encrypts chats, credentials and uploads in transit. Browsers also allow some features only in a secure context, which means HTTPS or `localhost`:

- **Voice Calls** and voice input need the microphone.
- The `{{CLIPBOARD}}` and `{{USER_LOCATION}}` [prompt variables](/features/prompts#system-variables) need the clipboard and location APIs. Over plain `http://`, Open WebUI shows `Failed to read clipboard contents` or `Location access not allowed`, `{{CLIPBOARD}}` stays in the prompt as written and `{{USER_LOCATION}}` becomes `LOCATION_UNKNOWN`.

Copy buttons fall back to another method when the clipboard API is unavailable, so copying works without HTTPS.

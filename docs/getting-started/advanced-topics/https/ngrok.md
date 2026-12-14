---
sidebar_position: 5
title: "HTTPS using ngrok"
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# How do I get a quick HTTPS link with ngrok?

ngrok forwards a public HTTPS address to your local Open WebUI in one command. Use it for a demo or to test a feature that needs HTTPS, such as Voice Calls:

```bash
ngrok http 8080
```

ngrok prints the address, for example `https://a1b2-203-0-113-42.ngrok-free.app`. Anyone with that link reaches your sign-in page while the tunnel runs, so turn off open sign-up first (**Settings > Authentication**) and stop the tunnel with `Ctrl+C` when you are done. To reach your own instance from your own devices, [Tailscale](/getting-started/advanced-topics/https/tailscale) keeps it private; for a lasting public site, use [Cloudflare Tunnel](/getting-started/advanced-topics/https/cloudflare-tunnel) or a reverse proxy.

## How do I install and sign in?

<Tabs>
  <TabItem value="mac" label="macOS" default>

```bash
brew install ngrok
```

  </TabItem>
  <TabItem value="linux" label="Linux">

```bash
curl -sSL https://ngrok-agent.s3.amazonaws.com/ngrok-v3-stable-linux-amd64.tgz \
  | sudo tar xz -C /usr/local/bin
```

  </TabItem>
  <TabItem value="windows" label="Windows">

```powershell
choco install ngrok
```

Or download from [ngrok.com/download](https://ngrok.com/download).

  </TabItem>
</Tabs>

Create a free account at [ngrok.com](https://ngrok.com), copy your authtoken from [the dashboard](https://dashboard.ngrok.com/get-started/your-authtoken) and add it:

```bash
ngrok config add-authtoken YOUR_AUTH_TOKEN
```

## How do I keep the same address?

Reserve a domain under **Domains** in the [ngrok dashboard](https://dashboard.ngrok.com) and start the tunnel with it:

```bash
ngrok http 8080 --url=your-name.ngrok-free.app
```

Then set `WEBUI_URL` once so SSO callbacks and links in notifications use it:

```bash
docker run -d -p 8080:8080 \
  -e WEBUI_URL=https://your-name.ngrok-free.app \
  -v open-webui:/app/backend/data \
  --name open-webui ghcr.io/open-webui/open-webui:main
```

Without a reserved domain the address can change on every restart, and `WEBUI_URL` (or **Settings > General** after first startup) has to follow it.

## What limits does ngrok add?

- Free-plan visitors see an ngrok warning page on their first visit. API clients skip it by sending the `ngrok-skip-browser-warning` header.
- The free plan limits requests and bandwidth. A tunnel also adds latency and depends on the ngrok agent staying up on your machine.
- `http://localhost:4040` shows every request through the tunnel, which helps when something fails.

ngrok forwards WebSocket and streamed responses without extra settings. For the settings every proxy needs, see [Reverse Proxy Requirements](/getting-started/advanced-topics/https/requirements).

---
sidebar_position: 3
title: "HTTPS using Tailscale"
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# How do I reach Open WebUI from my phone or laptop with Tailscale?

Tailscale is the recommended way to reach a home or office instance remotely. It joins your devices into a private network (a tailnet), gives the server a hostname such as `my-server.tail1234.ts.net` and issues a trusted certificate for it. Nothing is exposed to the internet.

On the machine running Open WebUI:

```bash
sudo tailscale up
sudo tailscale serve --bg 8080
```

Open `https://my-server.tail1234.ts.net` from any device signed in to the same tailnet. `tailscale status` shows the hostname.

## What do I need first?

- Open WebUI listening on port `8080` on the server. If you mapped another host port, such as `-p 3000:8080`, use that port.
- A Tailscale account, free for personal use at [tailscale.com](https://tailscale.com).
- Tailscale installed on the server and on every device that connects:

<Tabs>
  <TabItem value="linux" label="Linux" default>

```bash
curl -fsSL https://tailscale.com/install.sh | sh
```

  </TabItem>
  <TabItem value="mac" label="macOS">

Install from the [Mac App Store](https://apps.apple.com/app/tailscale/id1475387142) or with `brew install tailscale`.

  </TabItem>
  <TabItem value="windows" label="Windows">

Download from [tailscale.com/download](https://tailscale.com/download/windows).

  </TabItem>
</Tabs>

Phones use the Tailscale app from the App Store or Google Play.

## Why does `tailscale serve` ask me to enable HTTPS?

Tailscale issues certificates only after you turn on **MagicDNS** and **HTTPS Certificates** in the [admin console DNS page](https://login.tailscale.com/admin/dns). `tailscale serve` prints a link to that page the first time. Enable both and run the command again.

Without `serve`, Open WebUI is still reachable at `http://my-server.tail1234.ts.net:8080`. WireGuard encrypts that traffic, but the browser does not treat it as a secure context, so the microphone and clipboard features need the HTTPS address.

## How do I tell Open WebUI its address?

Set `WEBUI_URL` to the HTTPS address so SSO callbacks and links in notifications point to it:

```bash
docker run -d -p 8080:8080 \
  -e WEBUI_URL=https://my-server.tail1234.ts.net \
  -v open-webui:/app/backend/data \
  --name open-webui ghcr.io/open-webui/open-webui:main
```

After first startup, change it in **Settings > General**. `tailscale serve` already forwards WebSocket and streams responses, so no other proxy settings are needed.

## Can people outside my tailnet reach it?

Tailscale Funnel publishes the same address to the internet:

```bash
sudo tailscale funnel --bg 8080
```

Anyone with the link can then reach your sign-in page. Before enabling it, turn off sign-up or require approval in **Settings > Authentication**, and make sure every account has a strong password. Turn it off with `sudo tailscale funnel --https=443 off`.

For Tailscale sign-in (SSO) and a Docker Compose sidecar setup, see [Tailscale integration](/tutorials/auth-sso/tailscale).

## Quick reference

| Task | Command |
| :--- | :--- |
| Join the tailnet | `sudo tailscale up` |
| Show the hostname | `tailscale status` |
| Serve over HTTPS to the tailnet | `sudo tailscale serve --bg 8080` |
| Show what is being served | `tailscale serve status` |
| Stop serving | `sudo tailscale serve --https=443 off` |
| Publish to the internet | `sudo tailscale funnel --bg 8080` |

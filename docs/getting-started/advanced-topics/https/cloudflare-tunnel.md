---
sidebar_position: 4
title: "HTTPS using Cloudflare Tunnel"
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# How do I publish Open WebUI with Cloudflare Tunnel?

Cloudflare Tunnel (`cloudflared`) makes an outbound connection from your machine to Cloudflare, which serves your site over HTTPS on your own domain. No ports are opened and no certificates are managed, and it works behind NAT. The result is a public address: anyone on the internet can reach your sign-in page, so put [Cloudflare Access](#how-do-i-restrict-who-can-reach-it) in front of it or at least turn off open sign-up in **Settings > Authentication**. If only you and your devices need access, [Tailscale](/getting-started/advanced-topics/https/tailscale) keeps the instance private.

The fastest setup is Docker Compose with a tunnel token:

```yaml
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    volumes:
      - open-webui:/app/backend/data
    environment:
      - WEBUI_URL=https://chat.your-domain.com
    restart: unless-stopped

  cloudflared:
    image: cloudflare/cloudflared:latest
    command: tunnel --no-autoupdate run --token YOUR_TUNNEL_TOKEN
    restart: unless-stopped

volumes:
  open-webui:
```

You need a Cloudflare account (free) and a domain whose DNS Cloudflare manages.

## How do I create the tunnel in the dashboard?

1. Go to [**Zero Trust > Networks > Connectors**](https://dash.cloudflare.com/?to=/:account/one/networks/connectors), click **Create a tunnel** and choose **Cloudflared**.
2. Name it, for example `open-webui`. The install command on the next screen contains the token (it starts with `eyJ`). Paste it into the Compose file above, or run the command on the host.
3. Add a **Public Hostname**: subdomain `chat`, your domain, service type `HTTP`, URL `open-webui:8080` when `cloudflared` runs in the same Compose stack, or `localhost:8080` when it runs on the host.
4. Save. Cloudflare creates the DNS record. Open `https://chat.your-domain.com`.

The `open-webui` service needs no `ports` entry in the Compose setup: `cloudflared` reaches it over the Compose network.

## How do I set it up from the CLI instead?

Use this for headless servers or configuration kept in files.

<Tabs>
  <TabItem value="linux" label="Linux" default>

```bash
curl -sSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
  -o /usr/local/bin/cloudflared && chmod +x /usr/local/bin/cloudflared
```

  </TabItem>
  <TabItem value="mac" label="macOS">

```bash
brew install cloudflared
```

  </TabItem>
  <TabItem value="windows" label="Windows">

```powershell
winget install Cloudflare.cloudflared
```

  </TabItem>
</Tabs>

```bash
cloudflared tunnel login                 # authorize in the browser
cloudflared tunnel create open-webui     # prints the tunnel ID
cloudflared tunnel route dns open-webui chat.your-domain.com
```

Create `~/.cloudflared/config.yml`:

```yaml
tunnel: YOUR_TUNNEL_ID
credentials-file: /home/YOUR_USER/.cloudflared/YOUR_TUNNEL_ID.json

ingress:
  - hostname: chat.your-domain.com
    service: http://localhost:8080
  - service: http_status:404
```

Start it with `cloudflared tunnel run open-webui`. To keep it running after reboot:

```bash
sudo cloudflared service install
sudo systemctl enable --now cloudflared
```

Set `WEBUI_URL=https://chat.your-domain.com` on Open WebUI so SSO callbacks and links in notifications use the public address. After first startup, change it in **Settings > General**.

## How do I restrict who can reach it?

Cloudflare Access puts a Cloudflare sign-in in front of Open WebUI, so strangers never see your sign-in page:

1. Go to [**Zero Trust > Access controls > Applications**](https://dash.cloudflare.com/?to=/:account/one/access-controls/apps) and create a **Self-hosted** application.
2. Set the public hostname to `chat.your-domain.com`.
3. Add a policy, for example allow only emails ending in `@your-company.com`.

## What limits does Cloudflare add?

Cloudflare forwards WebSocket and streamed responses without extra settings. Two of its limits matter for Open WebUI ([Cloudflare connection limits](https://developers.cloudflare.com/fundamentals/reference/connection-limits/)):

- A request whose response does not start within 100 seconds fails with `524`. Streamed chat replies are unaffected; a long non-streaming request, such as processing a large upload, can hit it.
- Request bodies are capped at 100 MB on the Free and Pro plans, so larger uploads fail with `413`.

For the settings every proxy needs, see [Reverse Proxy Requirements](/getting-started/advanced-topics/https/requirements).

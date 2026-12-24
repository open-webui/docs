---
sidebar_position: 3
title: "Wireseal (Verified Free AI Gateway)"
---

[Wireseal](https://wireseal.dev) ([GitHub](https://github.com/arshiaxbt/wireseal)) is an open-source OpenAI-compatible AI gateway that aggregates zero-card free tiers (via 1-click OAuth and 0%-markup BYOK) behind a single `/v1` endpoint with automatic `402`/`429` failover (`:never-stop`), RAM-only secret redaction (`:redact`), fail-closed Zero-Data-Retention (`:zdr`), and offline-verifiable Ed25519 response receipts.

## Prerequisites

1. Create a free API key (`wsl_live_...`) at [wireseal.dev/keys](https://wireseal.dev/keys) and connect one or more free providers (or self-host the gateway locally with `docker run -d -p 8787:8787 ghcr.io/arshiaxbt/wireseal:latest`).
2. Have an active Open WebUI instance with Admin access.

## Option 1: Configure in the Open WebUI Admin Panel

1. Open **Admin Panel → Settings → Connections**.
2. Under **OpenAI API**, click **+** to add a new connection:
   - **URL:** `https://api.wireseal.dev/v1` (or `http://host.docker.internal:8787/v1` if self-hosted)
   - **API Key:** `wsl_live_your_key_here`
3. Click the **Verify Connection** icon to confirm Open WebUI can fetch `/v1/models`.
4. Click **Save**.

:::tip

You can append composable Wireseal modifiers directly to any model ID in Open WebUI, or select built-in virtual routers:
- `wireseal/never-stop:redact` — automatic failover across your connected free pools with RAM-only secret scrubbing.
- `wireseal/auto:zdr` — fail-closed Zero-Data-Retention routing (`HTTP 422` if no ZDR pool is available).
- Append `:online` to any model for zero-key web search grounding, or `:cache` for exact-match edge caching.

:::

## Option 2: Environment Variables (Docker)

```bash
OPENAI_API_BASE_URL=https://api.wireseal.dev/v1
OPENAI_API_KEY=wsl_live_your_key_here
```

## Optional: Connect Wireseal as a Remote MCP Server

Open WebUI can also call Wireseal's Streamable HTTP MCP endpoint (`https://api.wireseal.dev/mcp`) for live model discovery, Ed25519 receipt verification, OCR, embeddings, and image generation.

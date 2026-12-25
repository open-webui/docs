---
sidebar_position: 2
title: "Jarbird (OpenRouter-Compatible Router)"
---

# Jarbird (OpenRouter-Compatible Router)

:::warning

This tutorial is a community contribution and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case.

:::

## What is Jarbird?

[Jarbird](https://jarbird.com/) is an OpenRouter-compatible, cache-aware LLM API router (`https://jarbird.com/api/v1`) for Claude (including `anthropic/claude-opus-5.6` and `anthropic/claude-sonnet-5.6`) and GPT models. Eligible non-PII requests route to audited lower-cost relays at `0%` beta markup, capped at OpenRouter list prices. Accounts fund with prepaid USDC/USDT top-ups (`$1` minimum on Base, Polygon, or Arbitrum, `0%` deposit fee).

You can connect Open WebUI to Jarbird in two ways:

1. **Built-in OpenAI-Compatible Connection** (fastest, zero code) — works out of the box for standard chat completions.
2. **Community Open WebUI Pipe Function** — adds a 1-click `ZDR_ONLY` Valve (`provider: {"zdr": true}`) for private/PII traffic, automatic synchronous chat-model filtering, and an optional API-reported cost receipt footer.

---

## Step 1: Create a Jarbird API Key

1. Sign up at [jarbird.com/app/signup](https://jarbird.com/app/signup) and fund your account with prepaid USDC/USDT (`$1` minimum, `0%` deposit fee).
2. Create an API key in the dashboard (`jb_...`).
3. Optional: check live spreads and admitted relay statuses keyless at [jarbird.com/compare/](https://jarbird.com/compare/) or via `curl -sS https://jarbird.com/api/v1/sightings`.

---

## Option A: Native OpenAI-Compatible Connection (No Code)

1. In Open WebUI, open **Admin Panel → Settings → Connections**.
2. Under **OpenAI API**, click **`+`** to add a new connection:
   - **URL:** `https://jarbird.com/api/v1`
   - **Key:** Your Jarbird API key (`jb_...`)
3. Click the **Verify Connection** icon to confirm Open WebUI reaches `GET https://jarbird.com/api/v1/models`, then click **Save**.
4. Select models such as `anthropic/claude-opus-5.6`, `anthropic/claude-sonnet-5.6`, or `openai/gpt-6.3-astra` in any chat.

---

## Option B: Open WebUI Pipe Function (with `ZDR_ONLY` Toggle & Cost Footer)

If you want a 1-click Zero Data Retention toggle (`provider: {"zdr": true}`) and automatic exclusion of `:batch` SKUs from the chat picker, install the MIT-licensed community Pipe function from [`elevenyellow/openrouter-vs-jarbird-live`](https://github.com/elevenyellow/openrouter-vs-jarbird-live/tree/main/integrations/openwebui):

1. Open **Admin Panel → Functions → `+` (Create New Function)**.
2. Copy the contents of [`integrations/openwebui/jarbird_pipe.py`](https://github.com/elevenyellow/openrouter-vs-jarbird-live/blob/main/integrations/openwebui/jarbird_pipe.py) into the editor and save.
3. Toggle the function **Enabled**, then open its **Valves** (gear icon):
   - **`JARBIRD_API_KEY`:** Paste your Jarbird API key.
   - **`ZDR_ONLY`:** Set to `true` for workspaces handling private PII, secrets, or confidential code (sends `{"provider": {"zdr": true}}` to stay off ordinary discount relays at OpenRouter list price), or leave `false` for non-PII workloads.
   - **`SHOW_COST_FOOTER`:** Optionally append the API-reported `usage.cost` vs. `usage.cost_details.baseline_cost` receipt to non-streamed replies.

---

## Privacy, Failover, and Scope Notes

- **Relay visibility & ZDR:** Ordinary discount relays can observe and may log prompts and completions. Do not send private PII, production secrets, or confidential code over standard discount relays—enable `ZDR_ONLY` (`provider.zdr: true`) or use direct vendor APIs instead. Review [jarbird.com/safety/](https://jarbird.com/safety/).
- **Failover boundary:** Automatic relay failover runs **before streaming starts**.
- **Endpoint scope:** Jarbird serves synchronous OpenAI-compatible Chat Completions (`/api/v1/chat/completions`) and does not serve Anthropic `/v1/messages` or `/api/v1/responses`.
- **Prompt caching:** If your workflow relies on warm single-upstream prompt caches, compare cache crossover at [jarbird.com/pricing/prompt-caching/](https://jarbird.com/pricing/prompt-caching/).

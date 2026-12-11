---
sidebar_position: 3
title: "Vuto 2 (OpenAI-Compatible API)"
---

[Vuto](https://vuto.ai/developers) serves `vuto-2` (524,288 context window, vision, prompt caching, tool calling, and image generation/editing) through a standard OpenAI-compatible API at `https://vuto.ai/v2`.

## Step 1: Create a Vuto API Key

1. Sign in at [vuto.ai/console/keys](https://vuto.ai/console/keys) (supports passkey, Google, email code, or an anonymous 24-character account number).
2. Create an API key and copy your `VUTO_API_KEY`.

## Step 2: Connect Vuto in Open WebUI

### Option A: Admin Settings UI

1. Open **Admin Panel > Settings > Connections**.
2. Under **OpenAI API**, click **+** to add a new connection:
   - **URL**: `https://vuto.ai/v2`
   - **API Key**: your `VUTO_API_KEY`
3. Save the connection. `vuto-2` appears automatically in the model picker.

### Option B: Docker / Environment Variables

```bash
OPENAI_API_BASE_URLS="https://vuto.ai/v2"
OPENAI_API_KEYS="your-vuto-api-key"
```

## Notes

- **Model ID**: `vuto-2` (`524,288` context, `16,384` max output tokens)
- **Pricing**: `$1/1M` input tokens, `$0.03/1M` cached input tokens, `$4/1M` output tokens (details at [vuto.ai/pricing](https://vuto.ai/pricing))
- **Documentation**: [vuto.ai/developers](https://vuto.ai/developers)

---
sidebar_position: 3
title: "GenMagic (Chat, Images & TTS)"
---

# GenMagic (Chat, Images & TTS)

:::warning

This tutorial is a community contribution and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case. Want to contribute? Check out the contributing tutorial.

:::

## What is GenMagic?

[GenMagic](https://genmagic.co) is a pay-as-you-go AI gateway that exposes 450+ text, vision, image, speech, music, and video models behind one OpenAI-compatible API at `https://genmagic.co/api/v1`. Because it implements OpenAI's `/chat/completions`, `/models`, `/images/generations`, and `/audio/speech` endpoints, you can connect Open WebUI directly with no proxy or custom pipeline.

Every new account starts with a free credit balance and access to `:free` text models, and paid credits do not expire.

## Step 1: Create a GenMagic API key

1. Sign in at [genmagic.co/get-api-key](https://genmagic.co/get-api-key).
2. Create a new API key (keys start with `gm_`).
3. Verify the catalog responds from your terminal (no key is required to list models):

```bash
curl -s "https://genmagic.co/api/v1/models?category=text" | head -c 400
```

## Step 2: Connect Chat Models in Open WebUI

1. Open **Admin Panel → Settings → Connections**.
2. Under **OpenAI API**, click **+** to add a new connection:
   - **URL:** `https://genmagic.co/api/v1`
   - **Key:** your `gm_...` API key
3. Click the **Verify Connection** icon, then **Save**.

Open WebUI will pull the available chat and vision models (for example `anthropic/claude-sonnet-5.5`, `openai/gpt-6.3-astra`, `google/gemini-4-neon`, `deepseek/deepseek-v4.1-flash-1214`, or `:free` models) automatically using `<vendor>/<model>` IDs.

### Optional: Configure via Docker Environment Variables

If you manage Open WebUI declaratively, you can pass the connection via environment variables instead of the UI:

```yml
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    environment:
      - OPENAI_API_BASE_URLS=https://genmagic.co/api/v1
      - OPENAI_API_KEYS=${GENMAGIC_API_KEY}
```

## Step 3: Enable Image Generation (Optional)

Because GenMagic also implements `POST /api/v1/images/generations`, you can reuse the same key for Open WebUI's built-in image generator:

1. Open **Admin Panel → Settings → Images**.
2. Set **Image Generation Engine** to **OpenAI**.
3. Set **OpenAI API Base URL** to `https://genmagic.co/api/v1` and paste your `gm_...` key.
4. Choose any live image model ID from [genmagic.co/models](https://genmagic.co/models) (for example `google/gemini-nano-banana-3`, `black-forest-labs/flux-3-1-image`, or `bytedance-seed/seedream-5-5`) and click **Save**.

## Step 4: Enable Text-to-Speech (Optional)

You can also route Open WebUI's voice read-aloud through the same key via `POST /api/v1/audio/speech`:

1. Open **Admin Panel → Settings → Audio**.
2. Under **Text-to-Speech**, set **Text-to-Speech Engine** to **OpenAI**.
3. Set **API Base URL** to `https://genmagic.co/api/v1`, paste your `gm_...` key, pick a model (such as `openai/gpt-audio-mini`) and voice, and click **Save**.

## Troubleshooting

- **Only want text models in the chat dropdown?** Use `https://genmagic.co/api/v1` and filter by model IDs in **Admin Panel → Settings → Connections → Model IDs**, or query `GET https://genmagic.co/api/v1/models?category=text` to see current text and vision IDs.
- **Full API reference and live per-model pricing:** [genmagic.co/developers](https://genmagic.co/developers) and [genmagic.co/models](https://genmagic.co/models).

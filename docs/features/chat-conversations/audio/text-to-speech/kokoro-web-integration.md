---
sidebar_position: 2
title: "Kokoro Web TTS"
description: "Run Kokoro Web in Docker as an OpenAI-compatible text-to-speech server and connect it to Open WebUI."
---

:::note
This is a contributed guide. See the [Audio Troubleshooting Guide](/troubleshooting/audio) if voice playback fails.
:::

## What is `Kokoro Web`?

[Kokoro Web](https://github.com/eduardolat/kokoro-web) provides an OpenAI-compatible API wrapper around the [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) text-to-speech model so Open WebUI can generate spoken replies using its built-in OpenAI TTS engine.

## Setup

### 1. Deploy Kokoro Web

Create a `docker-compose.yml` file with the following service and start it with `docker compose up -d`.

```yaml
services:
  kokoro-web:
    image: ghcr.io/eduardolat/kokoro-web:latest
    ports:
      - "3000:3000"
    environment:
      # Change this to any secret key to use as your OpenAI compatible API key
      - KW_SECRET_API_KEY=your-api-key
    volumes:
      - ./kokoro-cache:/kokoro/cache
    restart: unless-stopped
```

### 2. Connect Open WebUI

1. In Open WebUI, go to **Settings** → **Audio** (admin section).
2. Set **Text-to-Speech Engine** to `OpenAI`.
3. Set **API Base URL** to `http://localhost:3000/api/v1` (or `http://host.docker.internal:3000/api/v1` when Open WebUI runs in Docker on the same host).
4. Set **API Key** to `your-api-key` (matching `KW_SECRET_API_KEY` from step 1).
5. Set **TTS Model** to `model_q8f16` for a balance of size and quality.
6. Set **TTS Voice** to `af_heart`, or choose another voice or voice formula from the [Kokoro Web Demo](https://voice-generator.pages.dev).
7. Click **Save**.

## Supported Languages

Kokoro Web supports 8 languages with dedicated voices for each.

- English (US) (`en-us`)
- English (UK) (`en-gb`)
- Japanese (`ja`)
- Chinese (`cmn`)
- Spanish (`es-419`)
- Hindi (`hi`)
- Italian (`it`)
- Portuguese (Brazil) (`pt-br`)

See the [Kokoro Web repository](https://github.com/eduardolat/kokoro-web) for the full voice list, or preview voices in the browser using the [Kokoro Web Demo](https://voice-generator.pages.dev).

## Model Variants

<ConfigTable>

| Model ID | Precision | Size | Notes |
| :--- | :--- | :--- | :--- |
| `model_q8f16` | Mixed precision | 86 MB | Recommended default balance |
| `model_quantized` | 8-bit | 92.4 MB | Fast CPU inference |
| `model_uint8f16` | Mixed precision | 114 MB | Higher quality on mid-range CPUs |
| `model_q4f16` | 4-bit and fp16 weights | 154 MB | Higher quality with moderate size |
| `model_fp16` | fp16 | 163 MB | High quality |
| `model_uint8` | 8-bit and mixed | 177 MB | Balanced quality and speed |
| `model_q4` | 4-bit matmul | 305 MB | High quality quantized |
| `model` | fp32 | 326 MB | Full precision (slower) |

</ConfigTable>

## Troubleshooting

### Connection Issues

If Open WebUI cannot reach Kokoro Web, check the base URL for your container network.

- **Docker Desktop (Windows/Mac)** Use `http://host.docker.internal:3000/api/v1`.
- **Docker Compose (same network)** Use `http://kokoro-web:3000/api/v1`.
- **Linux Docker** Use your host machine's reachable IP address or add `--add-host=host.docker.internal:host-gateway`.

### Voice Not Working

1. Confirm `KW_SECRET_API_KEY` matches the **API Key** set in Open WebUI.
2. Test the Kokoro Web endpoint directly.

```bash
curl -X POST http://localhost:3000/api/v1/audio/speech \
  -H "Authorization: Bearer your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"input": "Hello world", "voice": "af_heart"}'
```

For general audio issues, see the [Audio Troubleshooting Guide](/troubleshooting/audio).

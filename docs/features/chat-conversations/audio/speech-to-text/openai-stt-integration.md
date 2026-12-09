---
sidebar_position: 0
title: "OpenAI STT Integration"
description: "Configure OpenAI's audio transcription API for speech-to-text in Open WebUI."
---

# Using OpenAI for Speech-to-Text

This guide covers how to use OpenAI's Whisper API for Speech-to-Text with Open WebUI. This provides cloud-based transcription without needing local GPU resources.

:::tip Looking for TTS?
See the companion guide: [Using OpenAI for Text-to-Speech](/features/chat-conversations/audio/text-to-speech/openai-tts-integration)
:::

## Requirements

- An OpenAI API key with access to the Audio API
- Open WebUI installed and running

## Quick Setup (UI)

1. Click your **profile icon** (bottom-left corner)
2. Select **Settings**
3. In the sidebar, choose **Audio** under **Capabilities**.
4. Configure the following:

| Setting | Value |
|---------|-------|
| **Speech-to-Text Engine** | `OpenAI` |
| **API Base URL** | `https://api.openai.com/v1` |
| **API Key** | Your OpenAI API key |
| **STT Model** | `gpt-transcribe` |
| **Supported MIME Types** | Leave empty for the runtime default of `audio/*,video/webm`, or set `audio/wav,audio/mpeg,audio/webm` |

5. Click **Save**

## Available Models

| Model | Description |
|-------|-------------|
| `gpt-transcribe` | Current OpenAI transcription model (recommended), with roughly half the word error rate of `whisper-1` |
| `gpt-live-transcribe` | Low-latency streaming transcription |
| `whisper-1` | Legacy Whisper large-v2 model |

:::info
OpenAI recommends `gpt-transcribe` for new setups. `AUDIO_STT_MODEL` is empty by default, so set the model explicitly. For fully local transcription, use Local Whisper (built into Open WebUI).
:::

:::caution OpenAI is retiring older transcription models
OpenAI is removing `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe` and `gpt-4o-transcribe-diarize` from its API on 2027-02-26. If **STT Model** is set to one of them, switch to `gpt-transcribe` before then. See [OpenAI's deprecations page](https://developers.openai.com/api/docs/deprecations#2026-08-26-transcription-models) for details.
:::

## Environment Variables Setup

If you prefer to configure via environment variables:

```yaml
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    environment:
      - AUDIO_STT_ENGINE=openai
      - AUDIO_STT_OPENAI_API_BASE_URL=https://api.openai.com/v1
      - AUDIO_STT_OPENAI_API_KEY=sk-...
      - AUDIO_STT_MODEL=gpt-transcribe
    # ... other configuration
```

### All STT Environment Variables (OpenAI)

| Variable | Description | Default |
|----------|-------------|---------|
| `AUDIO_STT_ENGINE` | Set to `openai` | empty (uses local Whisper) |
| `AUDIO_STT_OPENAI_API_BASE_URL` | OpenAI API base URL | `https://api.openai.com/v1` |
| `AUDIO_STT_OPENAI_API_KEY` | Your OpenAI API key | empty |
| `AUDIO_STT_MODEL` | STT model | empty |
| `AUDIO_STT_SUPPORTED_CONTENT_TYPES` | Allowed audio MIME types | `audio/*,video/webm` |

### Supported Audio Formats

By default, Open WebUI accepts `audio/*` and `video/webm` for transcription. If you need to restrict or expand supported formats, set `AUDIO_STT_SUPPORTED_CONTENT_TYPES`:

```yaml
environment:
  - AUDIO_STT_SUPPORTED_CONTENT_TYPES=audio/wav,audio/mpeg,audio/webm
```

OpenAI's Whisper API supports: `mp3`, `mp4`, `mpeg`, `mpga`, `m4a`, `wav`, `webm`

## Using STT

1. Click the **microphone icon** in the chat input
2. Speak your message
3. Click the microphone again to stop recording
4. Your speech will be transcribed and appear in the input box

## OpenAI vs Local Whisper

| Feature | OpenAI Whisper API | Local Whisper |
|---------|-------------------|---------------|
| **Latency** | Network dependent | Faster for short clips |
| **Cost** | Per-minute pricing | Free (uses your hardware) |
| **Privacy** | Audio sent to OpenAI | Audio stays local |
| **GPU Required** | No | Recommended for speed |
| **Model Options** | `gpt-transcribe`, `gpt-live-transcribe`, `whisper-1` | tiny, base, small, medium, large |

Choose **OpenAI** if:
- You don't have a GPU
- You want consistent performance
- Privacy isn't a concern

Choose **Local Whisper** if:
- You want free transcription
- You need audio to stay private
- You have a GPU for acceleration

## Troubleshooting

### Microphone Not Working

1. Ensure you're using HTTPS or localhost
2. Check browser microphone permissions
3. See [Microphone Access Issues](/troubleshooting/audio#microphone-access-issues)

### Transcription Errors

1. Check your OpenAI API key is valid
2. Verify the API Base URL is correct
3. Check container logs for error messages
4. If the API Base URL points to another OpenAI-compatible service, set **STT Model** to a model ID that service supports
5. If the error names a `response_format`, see [OpenAI-compatible STT fails behind a proxy](/troubleshooting/audio#openai-compatible-stt-fails-behind-a-proxy)

### Language Issues

Open WebUI sends the language from Settings > Audio > Language, or from `WHISPER_LANGUAGE` if that is set (it also applies to Local Whisper and Deepgram), and retries the request without a language if it fails. Leave both empty to let OpenAI detect the language.

For more troubleshooting, see the [Audio Troubleshooting Guide](/troubleshooting/audio).

## Cost Considerations

OpenAI charges per minute of audio for STT. See [OpenAI Pricing](https://platform.openai.com/docs/pricing) for current rates.

:::tip
For free STT, use **Local Whisper** (the default) or the browser's **Web API** for basic transcription.
:::

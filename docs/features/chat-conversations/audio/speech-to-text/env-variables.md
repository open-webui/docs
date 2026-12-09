---
sidebar_position: 2
title: "Environment Variables"
description: "Pointers to all Speech-to-Text, Text-to-Speech and Realtime Voice environment variables in the main configuration reference."
---

## Environment Variables List

Open WebUI documents every Speech-to-Text, Text-to-Speech and Realtime Voice variable in the [Audio section of Environment Variable Configuration](/reference/env-configuration#audio).

:::tip UI Configuration
Most audio settings can also be changed in **Settings > Audio** (admin section). Environment variables set the starting values on first start. After that, Open WebUI uses the saved UI values and ignores changes to those variables unless `ENABLE_PERSISTENT_CONFIG=false`.
:::

## Speech To Text (STT) Environment Variables

- [Audio preprocessing (`BYPASS_PYDUB_PREPROCESSING`)](/reference/env-configuration#bypass_pydub_preprocessing) skips ffmpeg conversion and chunk splitting before audio reaches the STT engine.
- [Whisper Speech-to-Text (Local)](/reference/env-configuration#whisper-speech-to-text-local) sets the local Whisper model, compute type, language and Voice Activity Detection filter.
- [Speech-to-Text (OpenAI)](/reference/env-configuration#speech-to-text-openai) configures `AUDIO_STT_ENGINE`, model, base URL, API key and request format for OpenAI-compatible endpoints.
- [Speech-to-Text (Azure)](/reference/env-configuration#speech-to-text-azure) configures Azure AI Speech credentials, region, locales and diarization. See the [Azure AI Speech STT guide](/features/chat-conversations/audio/speech-to-text/azure-stt-integration) for setup.
- [Speech-to-Text (Deepgram)](/reference/env-configuration#speech-to-text-deepgram) sets the Deepgram API key.
- [Speech-to-Text (Mistral)](/reference/env-configuration#speech-to-text-mistral) configures Mistral Voxtral credentials and base URL.
- [Speech-to-Text (General)](/reference/env-configuration#speech-to-text-general) sets allowed audio MIME types and file extensions.

## Text To Speech (TTS) Environment Variables

- [Text-to-Speech](/reference/env-configuration#text-to-speech) configures `AUDIO_TTS_ENGINE`, model, voice, text splitting and the API key for ElevenLabs or Azure.
- [OpenAI Text-to-Speech](/reference/env-configuration#openai-text-to-speech) configures OpenAI-compatible TTS base URLs, keys, extra JSON parameters and realtime TTS prompts.
- [Mistral Text-to-Speech](/reference/env-configuration#mistral-text-to-speech) configures Mistral TTS credentials and base URL.
- [Azure Text-to-Speech](/reference/env-configuration#azure-text-to-speech) configures Azure Speech region, output format and custom base URL. See the [Azure AI Speech TTS guide](/features/chat-conversations/audio/text-to-speech/azure-tts-integration) for setup.
- [Elevenlabs Text-to-Speech](/reference/env-configuration#elevenlabs-text-to-speech) sets a custom ElevenLabs API base URL.

## Realtime Voice Calls Environment Variables

- [Voice Mode](/reference/env-configuration#voice-mode) configures the voice mode prompt.
- [Realtime Voice Calls](/reference/env-configuration#realtime-voice-calls) configures **Realtime** call mode for [Voice Mode](/features/chat-conversations/chat-features/voice-mode#realtime-calls), including provider, authentication, model and voice.

For UI setup and provider guides, see [Speech-to-Text & Text-to-Speech](/features/chat-conversations/audio). For error diagnosis, see the [Audio Troubleshooting Guide](/troubleshooting/audio).

---
sidebar_position: 1
title: "Configure Speech-to-Text"
sidebar_label: "Configuration"
description: "Choose a local, browser or hosted speech-to-text engine, configure audio settings and dictate prompts in Open WebUI."
---

Use speech-to-text to dictate prompts in Open WebUI. Choose local Whisper, your browser's speech recognition or a hosted transcription provider, then configure the corresponding admin and user settings below.

![Speech-to-text and text-to-speech settings in the admin Audio panel](/images/tutorials/stt/image.png)

![alt text](/images/tutorials/stt/stt-providers.png)

## Choose a Speech-to-Text Provider {#cloud--remote-speech-to-text-providers}

The following speech-to-text providers are supported:

| Service | API Key Required | Guide |
|---------|------------------|-------|
| Local Whisper (default) | No | Built-in, see [Environment Variables](/features/chat-conversations/audio/speech-to-text/env-variables) |
| OpenAI (Whisper API) | Yes | [OpenAI STT Guide](/features/chat-conversations/audio/speech-to-text/openai-stt-integration) |
| Self-hosted (OpenAI-compatible) | Yes | [Self-Hosted STT Guide](/features/chat-conversations/audio/speech-to-text/self-hosted-stt) (uses an authenticated server) |
| Mistral (Voxtral) | Yes | [Mistral Voxtral Guide](/features/chat-conversations/audio/speech-to-text/mistral-voxtral-integration) |
| Deepgram | Yes | N/A |
| Azure | Yes | [Azure AI Speech STT Guide](/features/chat-conversations/audio/speech-to-text/azure-stt-integration) |

**Web API** provides STT via the browser's built-in speech recognition (no API key needed, configured in user settings).

### Server-side recording storage

When a recording is uploaded to the Open WebUI transcription endpoint, the server writes the original audio to `DATA_DIR/cache/audio/transcriptions` before sending it to the selected engine. The endpoint keeps that original file after processing. Include this directory when deciding what audio to retain and how to protect the data volume and its backups. Browser speech recognition does not send a recording through this endpoint.

## Configuring Your STT Provider

To configure a speech to text provider:

- Navigate to the admin settings
- Choose Audio
- Provide an API key and choose a model from the dropdown

![The Speech-to-Text section of the admin Audio settings with the OpenAI engine](/images/tutorials/stt/stt-config.png)

### Restricting Accepted Audio Extensions

Open WebUI keeps an allowed extensions list that controls which audio file extensions the upload endpoint will accept (default: `mp3,wav,m4a,webm,ogg,flac,mp4,mpga,mpeg`). Uploads with any other extension are rejected with `400 Invalid audio file extension` before transcription runs.

This is enforced server-side in addition to the MIME-type check (`AUDIO_STT_SUPPORTED_CONTENT_TYPES`), so tightening it is a low-cost way to harden the STT endpoint against unexpected file types. Set it with the `AUDIO_STT_ALLOWED_EXTENSIONS` environment variable, or set that variable to an empty value to skip the extension check entirely.

## User-Level Settings

In addition to the instance settings in the admin section of **Settings**, there are a couple of user-level settings.

- **Speech-to-Text Engine:** Determines the engine used for speech recognition (Default or Web API).

These settings are on the **Audio** tab of your **Settings**. The tab shows for admins and for users who hold at least one of **Allow Speech to Text**, **Allow Text to Speech** or **Allow Call** (see [Permissions](/features/authentication-access/rbac/permissions#3-chat-permissions)).

![The personal Audio settings with the Speech-to-Text and Text-to-Speech sections](/images/tutorials/stt/user-settings.png)

## Using STT

To use STT, simply click on the microphone icon:

![The chat composer with the plus menu open and Web Search switched on, with an arrow pointing at the microphone button](/images/tutorials/stt/stt-operation.png)

A live audio waveform will indicate successful voice capture:

![alt text](/images/tutorials/stt/stt-in-progress.png)

## STT Mode Operation

Once your recording has begun you can:

- Click on the tick icon to save the recording (if auto send after completion is enabled it sends the recording for completion, otherwise you can send it manually)
- If you wish to abort the recording (for example, you wish to start a fresh recording) you can click on the 'x' icon to close the recording interface

![alt text](/images/tutorials/stt/endstt.png)

## Troubleshooting

### Common Issues

#### "int8 compute type not supported" Error

If you see an error like `Error transcribing chunk: Requested int8 compute type, but the target device or backend do not support efficient int8 computation`, this usually means your GPU doesn't support the requested `int8` compute operations.

**Solutions:**
- **Upgrade to the latest version.**
- **Switch to the standard Docker image** if the `:cuda` image does not work on your GPU. Older GPUs (Maxwell architecture, ~2014-2016) may not be supported by modern CUDA accelerated libraries.
- **Change the compute type** using the `WHISPER_COMPUTE_TYPE` environment variable:
  ```yaml
  environment:
    - WHISPER_COMPUTE_TYPE=float16  # or float32
  ```

:::tip
For smaller models like Whisper, CPU mode often provides comparable performance without GPU compatibility issues. The `:cuda` image primarily accelerates RAG embeddings and won't significantly impact STT speed for most users.
:::

#### Microphone Not Working

1. **Check browser permissions:** ensure your browser has microphone access
2. **Use HTTPS:** some browsers require secure connections for microphone access
3. **Try another browser:** Chrome typically has the best support for web audio APIs

#### Poor Recognition Accuracy

- **Set the language explicitly** using `WHISPER_LANGUAGE=en` (uses ISO 639-1 codes)
- **Toggles multilingual support:** use `WHISPER_MULTILINGUAL=true` if you need to support languages other than English. When disabled (default), only the English-only variant of the model is used for better performance in English tasks.
- **Use a larger Whisper model:** options: `tiny`, `base`, `small`, `medium`, `large`
- Larger models are more accurate but slower

For more detailed troubleshooting, see the [Audio Troubleshooting Guide](/troubleshooting/audio).

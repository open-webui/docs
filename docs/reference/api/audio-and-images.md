---
sidebar_position: 7
title: "Audio & Images"
---

# Audio & Images

| Endpoint | What it does |
| :--- | :--- |
| `POST /api/v1/audio/transcriptions` | Speech to text. Multipart `file`, optional `language`. The transcript is in `text`. Needs the speech-to-text permission. |
| `POST /api/v1/audio/speech` | Text to speech, body `{"input": "..."}`, optional `voice`. Returns audio. Needs the text-to-speech permission. |
| `GET /api/v1/images/models` | Image models you can use, with `image_generation` and `image_edit` flags. |
| `POST /api/v1/images/generations` | Generate images, body `prompt`, optional `model`, `size`, `n`, `steps`, `negative_prompt`. |
| `POST /api/v1/images/edit` | Edit images, body `image` (base64 or URLs), `prompt`, optional `model`, `size`, `n`, `negative_prompt`, `background`. |

```bash
curl -s "$OWUI_URL/api/v1/audio/transcriptions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -F "file=@recording.wav" -F "language=en" | jq -r '.text'
```

For images, `model` is an image model `id` or its bare `model` ID. Leaving it out uses the admin's default image model. An unknown model returns `400` with `Image model "<model>" was not found`, and a model that cannot do the job returns `400` with `cannot be used for image generation` (or `image edit`). `/images/generations` returns `403` when image generation is off, and `/images/edit` returns `403` when image editing is off. Both return `403` without the image generation permission.

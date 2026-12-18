---
sidebar_position: 1
title: "Quickstart"
---

# Quickstart

Open WebUI serves an OpenAI-compatible API and its own REST API from the same host. Authenticated calls accept a bearer token, an API key header or a browser session cookie, and each call runs as that user with their models, files and permissions.

## How do I get an API key? {#authentication}

1. An administrator turns on **API Keys** in **Settings > Authentication**.
2. Non-admin users also need the **API Keys** feature permission, set under **Settings > Groups** in **Default permissions** or in a group.
3. In **Settings > Profile**, find **API keys**, click **Show** next to **Secrets**, then **Create new secret key**. Copy the `sk-...` key.

Send the key as `Authorization: Bearer sk-...`. Behind a reverse proxy that uses `Authorization` itself, send it in `x-api-key`, or rename that header with [`CUSTOM_API_KEY_HEADER`](/reference/env-configuration#custom_api_key_header). A short-lived session access token from a non-browser sign-in (`POST /api/v1/auths/signin`) or a [native-client session](/reference/api/users#native-clients) works too when [`ENABLE_BEARER_SESSIONS`](/reference/env-configuration#enable_bearer_sessions) is enabled. The [real-time socket](/reference/api/chats#real-time-events) accepts only a session access token or a same-origin browser session cookie. [API Keys](/features/authentication-access/api-keys) covers rotation and the proxy setup.

When **API Key Endpoint Restrictions** is on in **Settings > Authentication**, a key can call only the paths listed in **Allowed Endpoints**. The check matches the exact path called or any subpath beneath it, so listing `/api/v1/chats` also allows `/api/v1/chats/...`, while `/api/chat/completions` does not cover its alias `/api/v1/chat/completions`.

## Quickstart

```bash
export OWUI_URL=http://localhost:3000
export OWUI_KEY=sk-...

# List the models you can use
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/models" | jq -r '.data[].id'

# Ask a model something
curl -s "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol", "messages": [{"role": "user", "content": "Why is the sky blue?"}]}' \
  | jq -r '.choices[0].message.content'

# Upload a file, wait for it to be indexed, then ask about it
FILE_ID=$(curl -s -H "Authorization: Bearer $OWUI_KEY" \
  -F "file=@report.pdf" \
  "$OWUI_URL/api/v1/files/?process_in_background=false" | jq -r '.id')

curl -s "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"model\": \"gpt-5.6-sol\",
       \"messages\": [{\"role\": \"user\", \"content\": \"Summarize this report.\"}],
       \"files\": [{\"type\": \"file\", \"id\": \"$FILE_ID\"}]}" \
  | jq -r '.choices[0].message.content'
```

An OpenAI-compatible client that appends `/models` and `/chat/completions` to its base URL works with the base URL `$OWUI_URL/api/v1`. For Anthropic SDKs and Claude Code, see [Anthropic Messages API](/reference/api/completions#anthropic). For native Ollama clients, see [Ollama proxy](/reference/api/completions#ollama).

## Where is the full list of endpoints?

The backend serves Swagger UI at `/docs` and the OpenAPI schema at `/openapi.json` when it runs with `ENV=dev`. The Docker image sets `ENV=prod`, which turns both off. To browse them on a test instance, set `ENV=dev` and recreate the container. Keep `ENV=prod` in production.

This page lists the endpoints integrations use most. Paths under `/api/v1` can change between releases, so check `/docs` on your version when something does not match.

## Which page covers what?

| To | Go to |
| :--- | :--- |
| Send a prompt from OpenAI, Anthropic or Ollama code, or create embeddings | [Completions](/reference/api/completions) |
| Save replies into chats, read the message tree, follow live events | [Chats](/reference/api/chats) |
| List, create, export or sync models | [Models](/reference/api/models) |
| Upload files, build knowledge bases, search them | [Files & Knowledge](/reference/api/files-and-knowledge) |
| Let Open WebUI run tools, track and cancel runs | [Tools & Runs](/reference/api/tools-and-runs) |
| Transcribe or speak audio, make or edit images | [Audio & Images](/reference/api/audio-and-images) |
| Manage users and groups, sign in from a native app | [Users & Auth](/reference/api/users) |
| Plug your own search service into Web Search | [Search Provider](/reference/api/search-provider) |

---
sidebar_position: 400
title: "API Endpoints"
---

This guide shows how to use the API endpoints for integration and automation.

:::note Endpoints are not documented any more
The API changes often and documenting it makes little sense. To find the latest endpoints and specs, point an AI agent at the Open WebUI backend and let it read them. The endpoints below stay for reference.
:::

## Authentication

To ensure secure access to the API, authentication is required. You can authenticate your API requests using the Bearer Token mechanism. Obtain your API key from **Settings > Profile** in the Open WebUI, or alternatively, use a JWT (JSON Web Token) for authentication. For full instructions on enabling and generating API keys (including the admin toggle and group permissions required for non-admin users) see [API Keys](/features/authentication-access/api-keys).

:::tip Alternate credential header for proxy-heavy setups
When Open WebUI is behind a reverse proxy that already uses the `Authorization` header for its own auth, you can deliver the API key via a custom header instead (`x-api-key` by default). Admins can rename the header via the [`CUSTOM_API_KEY_HEADER`](/reference/env-configuration#custom_api_key_header) environment variable to avoid collisions. See [Behind a reverse proxy that consumes `Authorization`?](/features/authentication-access/api-keys#behind-a-reverse-proxy-that-consumes-authorization) for the full pattern.
:::

## Swagger Documentation Links

Open WebUI serves Swagger UI at `/docs` and its machine-readable OpenAPI schema at `/openapi.json` when the backend starts with `ENV=dev`. The backend defaults to `dev` when `ENV` is unset, but the Docker image sets `ENV=prod`, which disables both routes.

If these URLs are unavailable on a local Docker test instance, set `ENV=dev` in the container environment and recreate the container. Use the same host and port you use to reach Open WebUI. Keep `ENV=prod` on production deployments.

## Notable API Endpoints

### Retrieve All Models

- **Endpoint**: `GET /api/models`
- **Description**: Fetches all models created or added via Open WebUI.
- **Example**:

  ```bash
  curl -H "Authorization: Bearer YOUR_API_KEY" http://localhost:3000/api/models
  ```

**Hidden models are still listed.** Hiding a model in **Settings > Models** or with **Hide Model** in **Workspace > Models** only sets `info.meta.hidden` to `true`. The chat model selector leaves such models out, but `GET /api/models` returns them to every caller with access, and `/api/chat/completions` still answers requests for them. To keep a model away from API users, remove their access to it. A script that should skip hidden models can drop entries where `info.meta.hidden` is `true`.

### Programmatic Model Management (Export / Import / Sync)

Custom models are plain JSON, so you can manage them declaratively (in git, via scripts or from an AI agent) without the UI. These endpoints live under `/api/v1/models`:

| Endpoint | Description |
| :--- | :--- |
| `GET /api/v1/models/all` | **(Admin)** Every saved model record in one unpaginated list, including models no connection is currently offering. Backs the admin models page. |
| `GET /api/v1/models/export` | Export **all** custom models as a JSON array, or the ones you name with a repeated `ids` query parameter (`?ids=a&ids=b`). Asking for a model you cannot write returns `403`. |
| `POST /api/v1/models/import` | Bulk **upsert**: create new models and update existing ones (matched by `id`). Additive, never deletes. |
| `POST /api/v1/models/sync` | **(Admin)** Declarative **reconcile**: makes the instance match the list you send exactly. It creates, updates and **deletes** any model not in the payload. |
| `POST /api/v1/models/create` | Create a single model. |
| `POST /api/v1/models/model/update` | Update a single model. |
| `POST /api/v1/models/model/delete` | Delete a saved custom model by ID. |

**Bulk operations.** `sync` is admin-only. Non-admins need the `workspace.models_import` permission for `import` or the `workspace.models_export` permission for `export`. Both `import` and `sync` take a body of the form `{"models": [ ... ]}`, where the array is exactly what `export` returns.

**Delete a custom model.** Send a JSON body containing the saved custom model's ID as a string. An administrator, the model owner, or a user with Write access to the model can delete it. The response body is the JSON boolean `true` on success.

```bash
curl -X POST https://open-webui.example.com/api/v1/models/model/delete \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"id": "my-custom-model"}'
```

**Background images travel as data.** A model's background is stored as a file on the instance, so `export` reads that file and puts it in the record as `background_image_data`, a `data:image/...;base64,...` URI, leaving `meta.background_image_url` null. `import` reverses this. It decodes the data URI, uploads it again as a file on the target instance and writes the new file URL back into `meta`. That keeps an exported model portable between instances. Two consequences are worth knowing when scripting. Exporting a model whose background file has gone missing fails the whole request with `400`. An image that breaks the limits (5 MiB, 25 megapixels, PNG/JPEG/WebP/GIF) is rejected on import.

**Profile pictures travel as data too.** When `meta.profile_image_url` points at a file on the instance, `export` replaces it with a `data:image/...;base64,...` URI. If that file cannot be read, the picture is exported as `null` and the request still succeeds.

**Voice avatars travel as references.** A [voice avatar](/features/voice/voice-mode#voice-avatars) and its animations stay files on the source instance, and the export only carries their file IDs. Importing or syncing a model whose avatar or animation files are missing or not accessible on the target instance fails with `403` (`Avatar or animation file is not accessible. Upload it again.`). Upload the avatar on the target instance first.

**Version-controlled, code-driven workflow:**

```bash
# 1. Snapshot your live models into a file you can commit to git
curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:3000/api/v1/models/export > models.json

# 2. Edit or generate models.json with your scripts or an agent, commit it, then
#    reconcile the instance to match the file exactly (creates, updates, prunes)
curl -X POST -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"models\": $(cat models.json)}" \
  http://localhost:3000/api/v1/models/sync
```

This gives reproducible, version-controlled model definitions. For additive updates that never delete existing models, use `/import`. Run the sync step on deploy, in CI or at container startup to load your models automatically.

**Functions work the same way.** `GET /api/v1/functions/export` returns every function as a JSON array, with its Valves when you add `?include_valves=true`. `POST /api/v1/functions/sync` takes `{"functions": [ ... ]}` and makes the instance match that list exactly: it creates and updates the functions you send and **deletes** any function that is not in the list, together with its version history. Both are admin only. `created_at` and `updated_at` are optional in the sync payload. A new function gets the current time, an existing one keeps its creation time, and `updated_at` is always set to the time of the sync.

### Chat Completions

- **Endpoint**: `POST /api/chat/completions`
- **Description**: Serves as an OpenAI API compatible chat completion endpoint for models on Open WebUI including Ollama models, OpenAI models, and Open WebUI Function models. A model on a Responses API connection also answers in Chat Completions format, streamed or not, with `finish_reason` set to `length` or `content_filter` when the reply was cut off.

**Connect an OpenAI-compatible chat client.** If the client appends `/models` and `/chat/completions` to its base URL, set the base URL to your Open WebUI URL followed by `/api/v1`, for example `http://localhost:3000/api/v1`. Use a key from **Settings > Profile > API keys > Secrets > Show** and copy the model ID from the response to `GET /api/v1/models`. API keys are disabled by default. An administrator must enable **API Keys**, and non-admin accounts also need the **API Keys** feature permission. See [API Keys](/features/authentication-access/api-keys) for setup.

If **API Key Endpoint Restrictions** is enabled under **Settings > Authentication** (admin section), include `/api/v1/models` and `/api/v1/chat/completions` in **Allowed Endpoints** for a client that calls both. The check uses the path the client actually calls, so an entry for `/api/chat/completions` alone does not cover its `/api/v1/chat/completions` alias.

**Use this endpoint for workspace models.** Only `/api/chat/completions` (and its alias `/api/v1/chat/completions`) applies a workspace model's settings. On a plain API call it applies the base model, system prompt, parameters and filters, but not the model's tools, knowledge or default features, which need extra fields, as listed below the table. The proxy routes under `/openai` skip more:

| Route | Workspace model handling |
| :--- | :--- |
| `POST /api/chat/completions` | Base model, system prompt, parameters and filters apply. Tools, knowledge and default features apply only when the request asks for them. |
| `POST /openai/chat/completions` | Swaps in the base model and applies the workspace model's system prompt and parameters. |
| `POST /openai/responses` | Nothing applies. The `model` you send is forwarded to the provider as is, and a workspace model ID that no connection offers goes to the first OpenAI connection, which usually rejects it. |

To use `/openai/responses`, send the provider's own model ID. On both `/openai` routes, a non-admin asking for a model that has no saved model record gets `403` with `Model not found`, unless [`BYPASS_MODEL_ACCESS_CONTROL`](/reference/env-configuration#bypass_model_access_control) is on.

**What a plain API call leaves out.** The web UI fills in some of a model's settings itself when it builds the request, so an API caller has to send them:

- **Tools.** The tools picked under **Tools** in the model editor are added to the request by the web UI. Send their IDs in `tool_ids`. `GET /api/v1/models/model?id=<model-id>` lists them under `meta.toolIds`.
- **Default features.** The features picked under **Default Features** are turned on by the web UI only. Send them yourself in `features`.
- **Knowledge and web search.** Function calling runs in native mode unless the request sends `params.function_calling`, or the model's **Function Calling** parameter (or the one under **Model Defaults**) is set to `legacy`. In native mode, built-in tools, which include knowledge search and web search, are offered only to requests that carry a `session_id`. Without one, send `"params": {"function_calling": "legacy"}` and Open WebUI searches the model's knowledge, and runs the web search or image generation that `features` asks for, before the model answers. To stay in native mode with built-in tools, follow [Server-Side Tool Calling (API)](/reference/server-side-tool-calling). Files and knowledge bases you list in `files` are searched either way, unless the model has **Preload files** turned off (see [Using a Knowledge Collection in Chat Completions](#using-a-knowledge-collection-in-chat-completions)).
- **Filters.** Global filters and the filters attached to the model run. A filter with a toggle runs only when its ID is in `filter_ids`, and the filters marked **Start enabled in new chats** are sent only by the web UI. `filter_ids` works only with global filters and filters attached to the model.

:::warning Reading `usage` from a reply that used tools

A reply can involve several model calls, one per round of tool use. `input_tokens`, `output_tokens`, `total_tokens` and `cost` add up all calls. `prompt_tokens` and `completion_tokens` hold the latest call only, which is what context compaction reads.

:::

**The parameters in your request are kept.** A workspace model carries its own advanced parameters, and an administrator can set instance-wide ones under **Model Defaults** in **Settings > Models** (admin section). Both only fill in what your request left out, so `temperature`, `max_tokens`, `top_p`, `seed`, `stop`, `reasoning_effort`, `response_format`, `logit_bias` and, for Ollama models, the `options` object all keep the values you sent. For an Ollama model, `max_tokens` or `max_completion_tokens` reaches Ollama as `num_predict`, and `max_completion_tokens` wins when you send both. An Ollama model does not receive `reasoning_effort` or `logit_bias`. Leave one out and the model's saved value applies. The exception is **Stream Chat Response**, which decides whether the reply streams whatever `stream` your request carries. The [Anthropic Messages API](#anthropic-messages-api) below runs through this endpoint, so the same holds there and an SDK's `max_tokens` reaches the provider intact.

**Model controls.** A model with [Model controls](/features/models#model-controls) applies each control's default option to API requests as well, and those parameters also only fill in what your request left out. To pick another option, send the control and option IDs under `params.model_controls`, keyed by model ID. `GET /api/models` lists a model's controls under `info.params.model_controls`, with each control's ID, label, default and the IDs and labels of its options:

```json
{
  "model": "gpt-5",
  "messages": [{ "role": "user", "content": "Plan a three-day trip to Lisbon." }],
  "params": { "model_controls": { "gpt-5": { "thinking": "high" } } }
}
```

Any caller with access to the model can pick an option, whatever their **Allow Chat Controls** and **Allow Chat Params** [permissions](/features/authentication-access/rbac/permissions#3-chat-permissions) say. A pick for a control the model no longer has is ignored, and picking an option the control no longer has returns a `400`.

**Getting a `usage` block at all.** Most OpenAI-compatible providers leave usage out of a streamed reply unless asked. Open WebUI adds `stream_options: {"include_usage": true}` itself when the model has the **Usage** capability enabled, so you do not have to send it. A non-streaming request is left untouched, and a `stream_options` you send keeps its other keys but has `include_usage` forced to `true`, so usage cannot be switched off per request while the capability is on.

**Provider errors.** When the model provider rejects a request, the endpoint returns the provider's own status code and error, for example a `429` when you hit its rate limit, and passes its `Retry-After` and `retry-after-ms` headers through so your client can back off. The OpenAI, Ollama and Anthropic proxy routes forward those retry headers too.

#### Using Open WebUI tools, including MCP, from the API

The chat completions endpoint can run server-side tools when you pass Open WebUI tool IDs in the request body. This includes native Python tools, OpenAPI tool servers, and MCP tool servers that are already configured and enabled in Open WebUI.

1. Configure the tool server in Open WebUI first. For MCP, see [Model Context Protocol (MCP)](/features/tools/mcp).
2. Get the tool ID from the tools list endpoint or the browser network request when enabling the tool in chat. MCP tool server IDs use the `server:mcp:<server-id>` form.
3. Include the ID in `tool_ids` when calling `/api/chat/completions`:

```bash
curl -X POST http://localhost:3000/api/chat/completions \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "qwen3.6:27b",
    "messages": [
      {"role": "user", "content": "Use the configured MCP tool if it helps."}
    ],
    "tool_ids": ["server:mcp:YOUR_MCP_SERVER_ID"]
  }'
```

Open WebUI checks the caller's access to each selected tool server before resolving the tools. For OAuth-protected MCP servers, the user associated with the API key must have already completed the OAuth authorization flow in the web UI; otherwise the tool connection can fail during the API request.

If your external client sends its own OpenAI-style `tools` array, Open WebUI forwards those caller-provided tool definitions to the model, and `tool_ids` are resolved server-side only without them.

To see which tools an MCP connection offers, call `GET /api/v1/tools/id/{id}/specs` with a `server:mcp:<server-id>` ID. It connects to the server and returns `{"specs": [{"name": ..., "description": ...}]}`. Any other ID, or a server you cannot access, returns `404`. An OAuth server you have not signed in to returns `401`, a server that does not answer within 15 seconds returns `504` and any other failure returns `502`.

:::tip Want the model to actually run those tools, in a loop, with the built-in tools too?
Which fields you send decides whether Open WebUI executes tool calls for you or hands them back for your client to run, and whether the answer arrives in the HTTP body or in the chat record. [Server-Side Tool Calling (API)](/reference/server-side-tool-calling) walks through every call for both approaches, streaming and non-streaming, with and without saving the chat, and ends in a reusable script.
:::

- **Curl Example**:

  ```bash
  curl -X POST http://localhost:3000/api/chat/completions \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
        "model": "qwen3.6:27b",
        "messages": [
          {
            "role": "user",
            "content": "Why is the sky blue?"
          }
        ]
      }'
  ```

- **Python Example**:

  ```python
  import requests

  def chat_with_model(token):
      url = 'http://localhost:3000/api/chat/completions'
      headers = {
          'Authorization': f'Bearer {token}',
          'Content-Type': 'application/json'
      }
      data = {
        "model": "granite3.1-dense:8b",
        "messages": [
          {
            "role": "user",
            "content": "Why is the sky blue?"
          }
        ]
      }
      response = requests.post(url, headers=headers, json=data)
      return response.json()
  ```

### Anthropic Messages API

Open WebUI provides an Anthropic Messages API compatible endpoint. This allows tools, SDKs, and applications built for the Anthropic API to work directly against Open WebUI, routing requests through all configured models, filters, and pipelines.

Internally, the endpoint converts the Anthropic request format to OpenAI Chat Completions format, routes it through the existing chat completion pipeline, and converts the response back to Anthropic format. Both streaming and non-streaming requests are supported.

:::info Native Anthropic connections skip the conversion

When the target connection already speaks the Anthropic Messages API, the request is forwarded as-is, without conversion to OpenAI format and back. Nothing is lost in translation, so provider-specific fields survive the round trip without needing `passthrough_params`.

This applies when the connection's base URL is an Anthropic one, or when its **Provider** is set to **LiteLLM** under **Advanced** in the connection's settings, since LiteLLM exposes an Anthropic-compatible route of its own. The forwarded request goes straight to the provider. Filters, tools and knowledge run only on the converted path. Every other connection keeps the conversion behaviour described above, and the rest of the dropdown is covered in [The Provider Setting](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible#the-provider-setting).

:::

- **Endpoints**: `POST /api/message`, `POST /api/v1/messages`
- **Authentication**: Supports both `Authorization: Bearer YOUR_API_KEY` and Anthropic's `x-api-key: YOUR_API_KEY` header
- **Extended thinking**: reasoning output from the underlying model is returned as Anthropic `thinking` content blocks, in both streaming and non-streaming responses.
- **Reasoning effort**: `reasoning_effort`, and `output_config.effort`, are mapped to the underlying model's reasoning-effort setting.
- **Structured outputs**: `output_config.format` (`json_schema` or `json_object`) is mapped to the model's response-format setting.
- **Passing extra parameters**: parameters outside the standard conversion are dropped by default. Set **Passthrough params** on the connection (`passthrough_params`, a comma-separated list of parameter names, or `*` for every non-standard parameter) to forward them verbatim to the upstream provider.

- **Curl Example** (non-streaming):

  ```bash
  curl -X POST http://localhost:3000/api/v1/messages \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
        "model": "gpt-5.6-sol",
        "max_tokens": 1024,
        "messages": [
          {
            "role": "user",
            "content": "Why is the sky blue?"
          }
        ]
      }'
  ```

- **Curl Example** (streaming):

  ```bash
  curl -X POST http://localhost:3000/api/v1/messages \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
        "model": "gpt-5.6-sol",
        "max_tokens": 1024,
        "stream": true,
        "messages": [
          {
            "role": "user",
            "content": "Why is the sky blue?"
          }
        ]
      }'
  ```

- **Python Example** (using the Anthropic SDK):

  ```python
  from anthropic import Anthropic

  client = Anthropic(
      api_key="YOUR_OPEN_WEBUI_API_KEY",
      base_url="http://localhost:3000/api",
  )

  message = client.messages.create(
      model="gpt-5.6-sol",
      max_tokens=1024,
      messages=[
          {"role": "user", "content": "Why is the sky blue?"}
      ],
  )
  print(message.content[0].text)
  ```

  :::warning
  The `base_url` must be `http://localhost:3000/api` (not `/api/v1`). The Anthropic SDK automatically appends `/v1/messages` to the base URL.
  :::

- **Claude Code Configuration**:

  To use [Claude Code](https://docs.anthropic.com/en/docs/claude-code) with Open WebUI as a proxy, configure it to point at your Open WebUI instance:

  ```bash
  # Set environment variables for Claude Code
  export ANTHROPIC_BASE_URL="http://localhost:3000/api"
  export ANTHROPIC_API_KEY="YOUR_OPEN_WEBUI_API_KEY"

  # Then run Claude Code as normal
  claude
  ```

  Alternatively, create or edit `~/.claude/settings.json`:

  ```json
  {
    "env": {
      "ANTHROPIC_BASE_URL": "http://localhost:3000/api",
      "ANTHROPIC_AUTH_TOKEN": "YOUR_OPEN_WEBUI_API_KEY"
    }
  }
  ```

  This routes all Claude Code requests through Open WebUI's authentication and access control layer, letting you use any configured model (including local models via Ollama or vLLM) with Claude Code's interface.

:::info
All models configured in Open WebUI are accessible through this endpoint, including Ollama models, OpenAI models, and any custom function models. The `model` field should use the model ID as it appears in Open WebUI. Filters (inlet/stream) apply to these requests just as they do for the OpenAI-compatible endpoint.

**Tool Use:** The Anthropic Messages endpoint supports tool use (`tools` and `tool_choice` parameters). Tool calls from the upstream model are translated into Anthropic-format `tool_use` content blocks in both streaming and non-streaming responses.

**Usage reporting:** Responses carry the usage the upstream model reported. The closing `message_delta` holds it when streaming, and `usage` holds it when not. Prompt-cache counters (`cache_creation_input_tokens`, `cache_read_input_tokens`), `output_tokens_details`, `server_tool_use` and `service_tier` pass through when the provider sends them. An OpenAI-style provider that reports `prompt_tokens_details.cached_tokens` has them mapped to `cache_read_input_tokens`. `input_tokens` counts the uncached prompt tokens, and cache creation and cache read are each counted once. When streaming, `input_tokens` appears only when it is known.

Usage from the upstream provider is requested only when the model has the **Usage** capability enabled in its editor. Without it, the token counts a client receives come from what Open WebUI can determine on its own.
:::

#### Counting Tokens

A companion to the Messages API that reports how many input tokens a request would use, without running it. This mirrors Anthropic's own token-counting endpoint, so SDKs that pre-flight a request for budgeting or context-fitting work unchanged.

- **Endpoints**: `POST /api/v1/messages/count_tokens`, `POST /api/message/count_tokens`
- **Authentication**: same as the Messages API
- **Returns**: `{"input_tokens": <int>}`

```bash
curl -X POST http://localhost:3000/api/v1/messages/count_tokens \
-H "x-api-key: YOUR_API_KEY" \
-H "Content-Type: application/json" \
-d '{
      "model": "gpt-5.6-sol",
      "messages": [
        {
          "role": "user",
          "content": "Why is the sky blue?"
        }
      ]
    }'
```

The count is obtained from the upstream provider behind the resolved connection, so the provider must implement token counting. If it does not, or answers unexpectedly, the request fails with a `502`.

:::info Input token counts
Input tokens are counted up front and reported in both streaming and non-streaming responses. If counting fails, the request still succeeds, so treat the value as best-effort.
:::

### Speech-to-text transcription

Send recorded audio to `POST /api/v1/audio/transcriptions` with bearer authentication and a `multipart/form-data` body. Include the recording in the required `file` field. The optional `language` field supplies a language hint to transcription engines that use it. Non-admin callers need the speech-to-text permission (`chat.stt`). The endpoint saves the original upload on the server. See [server-side recording storage](/features/voice/speech-to-text#server-side-recording-storage).

```bash
curl https://open-webui.example.com/api/v1/audio/transcriptions \
  -H "Authorization: Bearer $OPEN_WEBUI_TOKEN" \
  -F "file=@recording.wav" \
  -F "language=en"
```

Read the transcript from `text` in the JSON response. To ask a model about the recording, send that transcript as a user message in a separate [chat completions request](#chat-completions).

### Image Generation and Editing

- **Endpoints**: `POST /api/v1/images/generations` (body: `prompt`, optional `model`, `size`, `n`, `steps`, `negative_prompt`) and `POST /api/v1/images/edit` (body: `image` as one or more base64-encoded images or URLs, `prompt`, optional `model`, `size`, `n`, `negative_prompt`, `background`).
- **Listing image models**: `GET /api/v1/images/models` returns the image models you can use. Each entry has an `id` of the form `<connection-id>:<model-id>`, the bare `model` ID, and `image_generation` and `image_edit` flags for what it can do.

The `model` you send must be one of those image models, given as its `id` or its bare `model` ID, and it must be able to do the job: an edit needs a model with `image_edit` set. A model you name is used, or the request fails. A model you cannot use, or one no connection offers, returns `400` with `Image model "<model>" was not found`. A model that cannot do the job returns `400` with `Image model "<model>" cannot be used for image generation` or `Image model "<model>" cannot be used for image edit`. Leave `model` out and the admin's default image model for that job runs, or else the first one you can use. With no usable model at all, the request fails with `400` and `[ERROR: No image model is available]` (`[ERROR: No image model that can edit images is available]` for edits).

Image generation or image editing turned off by the admin, or a non-admin without the image generation permission, returns `403` with `You do not have permission to access this resource. Please contact your administrator for assistance.`

```bash
curl -X POST http://localhost:3000/api/v1/images/generations \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-image-2", "prompt": "A lighthouse at dusk"}'
```

### `POST /api/v1/users/user/settings/update` patches, it does not replace

The `ui` object in this request is applied field by field. A field you leave out keeps its current value, and a field sent as `null` is cleared, which drops the user back to the instance default for it. Sending a partial object is therefore the normal way to change one setting.

A script that reads the settings, edits one key and posts the whole object back still works. A hand-written object changes only the fields it sends.

### Filter and Function Behavior with API Requests

When using the API endpoints directly, filters (Functions) behave differently than when requests come from the web interface.

:::info Authentication Note
Open WebUI accepts both **API keys** (prefixed with `sk-`) and **JWT tokens** for API authentication. This is intentional: the web interface uses JWT tokens internally for the same API endpoints. Both authentication methods provide equivalent API access.
:::

#### Filter Execution

| Filter Function | WebUI Request | Direct API |
|----------------|--------------|------------|
| `inlet()` | Runs | Runs |
| `stream()` | Runs | Runs |
| `outlet()` | Runs | Runs inline by default, gated by `ENABLE_API_OUTLET_FILTERS` (see below) |

The `inlet()` function always executes, making it ideal for:
- **Rate limiting**: Track and limit requests per user
- **Request logging**: Log all API usage for monitoring
- **Input validation**: Reject invalid requests before they reach the model

:::danger Outlet Behavior for Direct API Calls, Read Carefully
`outlet()` runs inline after `/api/chat/completions` **by default**, on **both** the streaming and non-streaming paths, gated by [`ENABLE_API_OUTLET_FILTERS`](/reference/env-configuration#enable_api_outlet_filters) (default `True`). A `chat_id` and a message `id` are **not** required: when neither is in the request body, the conversation is reconstructed from the `messages` you sent plus the assistant reply, and a message ID is generated for it. Set `ENABLE_API_OUTLET_FILTERS=False` to turn inline execution off for direct API traffic.

What `chat_id` and `id` decide is where the response goes. Send both and the request takes the path built for the WebUI: the server consumes the upstream stream itself and routes the content to the user's WebSocket, so the HTTP response to a streaming caller is effectively empty. Omit them and the upstream stream is relayed to you over HTTP as usual, with `outlet()` running once it has finished.

In every case, **`outlet()` changes only the stored chat**. It updates the persisted chat message and emits a `chat:outlet` WebSocket event, and the JSON your client receives is the pre-outlet content. To read the outlet-filtered text, read it back from the chat record, subscribe to the WebSocket, or use `/api/chat/completed`.

**Practical guidance:** if you are a pure API consumer (Continue.dev, Claude Code, custom scripts, etc.) and you need `outlet()`'s output back over HTTP, follow the completion with `/api/chat/completed`. Inline execution still runs your outlet filters and their side effects. The filtered payload comes back only from `/api/chat/completed`.
:::

#### Legacy / Supported-for-API Endpoint: `/api/chat/completed`

`POST /api/chat/completed` is the endpoint that reliably runs `outlet()` for direct API integrations. It is marked deprecated, but as described above, inline execution does not currently return the filtered payload to pure API callers, so in practice `/api/chat/completed` remains the right call for most API integrations today.

- **Endpoint**: `POST /api/chat/completed`
- **Description**: Runs `outlet()` filters (and pipeline outlet filters) unconditionally over a completed chat payload. Returns the filtered payload.

- **Curl Example**:

  ```bash
  curl -X POST http://localhost:3000/api/chat/completed \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
        "model": "qwen3.6:27b",
        "messages": [
          {"role": "user", "content": "Hello"},
          {"role": "assistant", "content": "Hi! How can I help you today?"}
        ],
        "chat_id": "optional-uuid",
        "session_id": "optional-session-id"
      }'
  ```

- **Python Example**:

  ```python
  import requests

  def complete_chat_with_outlet(token, model, messages, chat_id=None):
      """
      Second-step call that returns outlet()'s output to direct API callers over HTTP.
      Use it after /api/chat/completions, which runs outlet inline by default.
      """
      url = 'http://localhost:3000/api/chat/completed'
      headers = {
          'Authorization': f'Bearer {token}',
          'Content-Type': 'application/json'
      }
      payload = {
          'model': model,
          'messages': messages  # Include the full conversation with assistant response
      }
      if chat_id:
          payload['chat_id'] = chat_id
      
      response = requests.post(url, headers=headers, json=payload)
      return response.json()
  ```

:::tip
If you need `outlet()` output over HTTP today, call `/api/chat/completions` followed by `/api/chat/completed`. Inline execution runs your outlet filters, and their side effects (persisted message, `chat:outlet` WebSocket event, logging or tracing calls) all take place. The filtered text comes back from `/api/chat/completed`. For more details on filter behavior, see the [Filter Function documentation](/reference/plugins/filter#filter-behavior-with-api-requests).
:::

### OpenAI-compatible embeddings

Send `POST /api/embeddings` (also available at `/api/v1/embeddings`) with a model ID and the text to embed. Choose an embedding model available to your account through an Ollama or OpenAI-compatible connection. Use its ID from [`GET /api/models`](#retrieve-all-models), including the connection prefix if one is configured.

The endpoint routes by the request's `model` field. The embedding engine and model under **Settings > Documents** configure RAG separately. If you configured an embedding model only under **Documents**, make it available through a model connection before using it with this endpoint.

```bash
curl https://open-webui.example.com/api/v1/embeddings \
  -H "Authorization: Bearer $OPEN_WEBUI_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"model": "YOUR_EMBEDDING_MODEL_ID", "input": ["First text", "Second text"]}'
```

Read the vectors from `data[].embedding` in the JSON response. For the native Ollama request and response format, use [the Ollama embeddings proxy](#generate-embeddings).

### Ollama API Proxy Support

If you want to interact directly with Ollama models (including for embedding generation or raw prompt streaming) Open WebUI offers a transparent passthrough to the native Ollama API via a proxy route.

- **Base URL**: `/ollama/<api>`
- **Reference**: [Ollama API Documentation](https://github.com/ollama/ollama/blob/main/docs/api.md)

#### Generate Completion (Streaming)

```bash
curl http://localhost:3000/ollama/api/generate \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "qwen3.6:27b",
  "prompt": "Why is the sky blue?"
}'
```

#### List Available Models

```bash
curl http://localhost:3000/ollama/api/tags \
  -H "Authorization: Bearer YOUR_API_KEY"
```

#### Generate Embeddings

```bash
curl -X POST http://localhost:3000/ollama/api/embed \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "qwen3.6:27b",
  "input": ["Open WebUI is great!", "Let'\''s generate embeddings."]
}'
```

:::info
When using the Ollama Proxy endpoints, you **must** include the `Content-Type: application/json` header for POST requests, or the API may fail to parse the body. Authorization headers are also required if your instance is secured.
:::

#### Responses API (OpenAI-Compatible)

Ollama supports the OpenAI Responses API format. Open WebUI proxies this through the Ollama router with the same model resolution, access control, and prefix handling used by chat completions.

```bash
curl -X POST http://localhost:3000/ollama/v1/responses \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "qwen3.6:27b",
  "input": "Why is the sky blue?"
}'
```

This allows API consumers (Codex, Claude Code, etc.) to use the Responses API directly with Ollama-hosted models without configuring a separate OpenAI-compatible connection.


#### Embeddings (OpenAI-Compatible)

Alongside the native `/ollama/api/embed` route above, Open WebUI proxies an OpenAI-compatible embeddings endpoint, so clients that already speak the OpenAI embeddings format can use Ollama-hosted embedding models without configuring a separate connection. It applies the same model resolution, access control, and prefix handling as the other proxied routes.

```bash
curl -X POST http://localhost:3000/ollama/v1/embeddings \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "qwen3.6:27b",
  "input": "Open WebUI is great!"
}'
```

A specific backend can be targeted with `/ollama/v1/embeddings/{url_idx}`. The endpoint returns `503` if the Ollama integration is disabled.

#### Chat Completions, Completions, Messages and Models (OpenAI-Compatible)

Open WebUI also proxies Ollama's other `/v1` routes. Each one takes a `/{url_idx}` suffix to target one Ollama connection, for example `/ollama/v1/chat/completions/0`. On the `POST` routes, a non-admin needs read access to the workspace model they name, and the connection's **Prefix ID** is removed from the model ID before the request goes to Ollama.

| Route | What Open WebUI applies |
| :--- | :--- |
| `POST /ollama/v1/chat/completions` | Swaps a workspace model ID for its base model and applies the workspace model's system prompt and parameters. |
| `POST /ollama/v1/completions` | Swaps in the base model and applies the workspace model's parameters. The system prompt is not added. |
| `POST /ollama/v1/messages` | Takes the Anthropic Messages format. Swaps in the base model and forwards the rest of the request unchanged. Returns `503` if the Ollama integration is disabled. |
| `GET /ollama/v1/models` | Lists models in the OpenAI format, from every enabled Ollama connection. A user with the `user` role sees only models with a saved model record they can read, unless [`BYPASS_MODEL_ACCESS_CONTROL`](/reference/env-configuration#bypass_model_access_control) is on. With `/{url_idx}` it lists that connection's models and is admin-only. Other users get `401`. |

```bash
curl -X POST http://localhost:3000/ollama/v1/chat/completions \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "qwen3.6:27b",
  "messages": [{"role": "user", "content": "Why is the sky blue?"}]
}'
```

For filters, tools and knowledge, use [`/api/chat/completions`](#chat-completions).

### Retrieval Augmented Generation (RAG)

The Retrieval Augmented Generation (RAG) feature allows you to enhance responses by incorporating data from external sources. Manage files and knowledge bases through the API, and use them in chat completions.

#### Uploading Files

To use external data in RAG responses, you first need to upload the files. The content of the uploaded file is automatically extracted and stored in a vector database.

- **Endpoint**: `POST /api/v1/files/`
- **Query Parameters**:
  - `process` (boolean, default: `true`): Whether to extract content and compute embeddings
  - `process_in_background` (boolean, default: `true`): Whether to process asynchronously

With `process=true`, set `process_in_background=false` to wait for processing. The response includes the final `data.status` and, on failure, `data.error`. Check these before adding the file to a knowledge base. A true top-level `status` alone does not mean processing succeeded.

- **Curl Example**:

  ```bash
  curl -X POST -H "Authorization: Bearer YOUR_API_KEY" -H "Accept: application/json" \
  -F "file=@/path/to/your/file" http://localhost:3000/api/v1/files/
  ```

- **Python Example**:

  ```python
  import requests

  def upload_file(token, file_path):
      url = 'http://localhost:3000/api/v1/files/'
      headers = {
          'Authorization': f'Bearer {token}',
          'Accept': 'application/json'
      }
      files = {'file': open(file_path, 'rb')}
      response = requests.post(url, headers=headers, files=files)
      return response.json()
  ```

:::warning Async Processing and Race Conditions

By default, file uploads are processed **asynchronously**. The upload endpoint returns immediately with a file ID, but content extraction and embedding computation continue in the background. 

If you attempt to add the file to a knowledge base before processing completes, you will receive a `400` error:

```
The content provided is empty. Please ensure that there is text or data present before proceeding.
```

**You must wait for file processing to complete before adding files to knowledge bases.** See the [Checking File Processing Status](#checking-file-processing-status) section below.

:::

#### Checking File Processing Status

Before adding a file to a knowledge base, verify that processing has completed using the status endpoint.

- **Endpoint**: `GET /api/v1/files/{id}/process/status`
- **Query Parameters**:
  - `stream` (boolean, default: `false`): If `true`, returns a Server-Sent Events (SSE) stream

**Status Values:**
| Status | Description |
|--------|-------------|
| `pending` | File is still being processed |
| `completed` | Processing finished successfully |
| `failed` | Processing failed (check `error` field for details) |

- **Python Example** (Polling):

  ```python
  import requests
  import time

  def wait_for_file_processing(token, file_id, timeout=300, poll_interval=2):
      """
      Wait for a file to finish processing.
      
      Returns:
          dict: Final status with 'status' key ('completed' or 'failed')
      
      Raises:
          TimeoutError: If processing doesn't complete within timeout
      """
      url = f'http://localhost:3000/api/v1/files/{file_id}/process/status'
      headers = {'Authorization': f'Bearer {token}'}
      
      start_time = time.time()
      while time.time() - start_time < timeout:
          response = requests.get(url, headers=headers)
          result = response.json()
          status = result.get('status')
          
          if status == 'completed':
              return result
          elif status == 'failed':
              raise Exception(f"File processing failed: {result.get('error')}")
          
          time.sleep(poll_interval)
      
      raise TimeoutError(f"File processing did not complete within {timeout} seconds")
  ```

- **Python Example** (SSE Streaming):

  ```python
  import requests
  import json

  def wait_for_file_processing_stream(token, file_id):
      """
      Wait for file processing using Server-Sent Events stream.
      More efficient than polling for long-running operations.
      """
      url = f'http://localhost:3000/api/v1/files/{file_id}/process/status?stream=true'
      headers = {'Authorization': f'Bearer {token}'}
      
      with requests.get(url, headers=headers, stream=True) as response:
          for line in response.iter_lines():
              if line:
                  line = line.decode('utf-8')
                  if line.startswith('data: '):
                      data = json.loads(line[6:])
                      status = data.get('status')
                      
                      if status == 'completed':
                          return data
                      elif status == 'failed':
                          raise Exception(f"File processing failed: {data.get('error')}")
      
      raise Exception("Stream ended unexpectedly")
  ```

#### Adding Files to Knowledge Collections

After uploading, you can group files into a knowledge base or reference them individually in chats. Adding a file to an existing local knowledge base requires ownership of the knowledge base, a **Write** grant on it, or an administrator account. Non-admins also need read access to files they do not own.

- **Endpoint**: `POST /api/v1/knowledge/{id}/file/add`
- **Curl Example**:

  ```bash
  curl -X POST http://localhost:3000/api/v1/knowledge/{knowledge_id}/file/add \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"file_id": "your-file-id-here"}'
  ```

- **Python Example**:

  ```python
  import requests

  def add_file_to_knowledge(token, knowledge_id, file_id):
      url = f'http://localhost:3000/api/v1/knowledge/{knowledge_id}/file/add'
      headers = {
          'Authorization': f'Bearer {token}',
          'Content-Type': 'application/json'
      }
      data = {'file_id': file_id}
      response = requests.post(url, headers=headers, json=data)
      return response.json()
  ```

A file whose extracted text is already in the knowledge base is rejected with `400`, and the error detail reads `400: Duplicate content detected. Please provide unique content to proceed.` The same check runs on `POST /api/v1/knowledge/{id}/files/batch/add`, which takes a list of `{"file_id": ...}` objects: there a duplicate is reported as a failed file in the response warnings, and the other files of the batch are still added. Both calls are subject to the knowledge base [file limits](/features/knowledge/knowledge-bases#file-limits).


#### Processing Web URLs into Knowledge Collections

Use this endpoint to fetch a webpage, extract content, and store the resulting chunks in a vector collection.

- **Endpoint**: `POST /api/v1/retrieval/process/web`
- **Query Parameters**:
  - `process` (boolean, default: `true`): If `false`, only fetches and returns extracted content without saving vectors
  - `overwrite` (boolean, default: `true`): Whether to replace existing vectors in the target collection before saving new chunks, effectively emptying the given collection and replacing it with the content of the given URL
- **Request Body**:
  - `url` (string, required): Web URL to fetch and parse
  - `collection_name` (string, optional): Target collection name. If omitted, Open WebUI generates one from the URL
- **Errors**: A link that cannot be fetched or yields no content, such as a host refusing the connection, returns `400` with the detail `[ERROR: Could not read content from <url>]`, also when `process=false`.

- **Curl Example** (preserve existing vectors):

  ```bash
  curl -X POST 'http://localhost:3000/api/v1/retrieval/process/web?process=true&overwrite=false' \
  -H 'Authorization: Bearer YOUR_API_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
        "url": "https://example.com/docs",
        "collection_name": "testkb"
      }'
  ```

- **Python Example**:

  ```python
  import requests

  def process_web_url(token, url, collection_name="testkb", overwrite=False):
      response = requests.post(
          'http://localhost:3000/api/v1/retrieval/process/web',
          headers={
              'Authorization': f'Bearer {token}',
              'Content-Type': 'application/json'
          },
          params={
              'process': 'true',
              'overwrite': str(overwrite).lower()
          },
          json={
              'url': url,
              'collection_name': collection_name
          }
      )
      return response.json()
  ```

:::tip
If `ENV=dev` is enabled, this endpoint schema (including query params like `overwrite`) is also visible in Swagger at `/docs`.
:::

#### Complete Workflow Example

Here's a complete example that uploads a file, waits for processing, and adds it to a knowledge base:

```python
import requests
import time

WEBUI_URL = 'http://localhost:3000'
TOKEN = 'your-api-key-here'

def upload_and_add_to_knowledge(file_path, knowledge_id, timeout=300):
    """
    Upload a file and add it to a knowledge base.
    Properly waits for processing to complete before adding.
    """
    headers = {
        'Authorization': f'Bearer {TOKEN}',
        'Accept': 'application/json'
    }
    
    # Step 1: Upload the file
    with open(file_path, 'rb') as f:
        response = requests.post(
            f'{WEBUI_URL}/api/v1/files/',
            headers=headers,
            files={'file': f}
        )
    
    if response.status_code != 200:
        raise Exception(f"Upload failed: {response.text}")
    
    file_data = response.json()
    file_id = file_data['id']
    print(f"File uploaded with ID: {file_id}")
    
    # Step 2: Wait for processing to complete
    print("Waiting for file processing...")
    start_time = time.time()
    
    while time.time() - start_time < timeout:
        status_response = requests.get(
            f'{WEBUI_URL}/api/v1/files/{file_id}/process/status',
            headers=headers
        )
        status_data = status_response.json()
        status = status_data.get('status')
        
        if status == 'completed':
            print("File processing completed!")
            break
        elif status == 'failed':
            raise Exception(f"Processing failed: {status_data.get('error')}")
        
        time.sleep(2)  # Poll every 2 seconds
    else:
        raise TimeoutError("File processing timed out")
    
    # Step 3: Add to knowledge base
    add_response = requests.post(
        f'{WEBUI_URL}/api/v1/knowledge/{knowledge_id}/file/add',
        headers={**headers, 'Content-Type': 'application/json'},
        json={'file_id': file_id}
    )
    
    if add_response.status_code != 200:
        raise Exception(f"Failed to add to knowledge: {add_response.text}")
    
    print(f"File successfully added to knowledge base!")
    return add_response.json()

# Usage
result = upload_and_add_to_knowledge('/path/to/document.pdf', 'your-knowledge-id')
```

#### Using Files and Collections in Chat Completions

You can reference both individual files or entire knowledge bases in your RAG queries for enriched responses.

##### Using an Individual File in Chat Completions

- **Endpoint**: `POST /api/chat/completions`
- **Curl Example**:

  ```bash
  curl -X POST http://localhost:3000/api/chat/completions \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
        "model": "gpt-5.6-terra",
        "messages": [
          {"role": "user", "content": "Explain the concepts in this document."}
        ],
        "files": [
          {"type": "file", "id": "your-file-id-here"}
        ]
      }'
  ```

- **Python Example**:

  ```python
  import requests

  def chat_with_file(token, model, query, file_id):
      url = 'http://localhost:3000/api/chat/completions'
      headers = {
          'Authorization': f'Bearer {token}',
          'Content-Type': 'application/json'
      }
      payload = {
          'model': model,
          'messages': [{'role': 'user', 'content': query}],
          'files': [{'type': 'file', 'id': file_id}]
      }
      response = requests.post(url, headers=headers, json=payload)
      return response.json()
  ```

##### Using a Knowledge Collection in Chat Completions

- **Endpoint**: `POST /api/chat/completions`
- **Curl Example**:

  ```bash
  curl -X POST http://localhost:3000/api/chat/completions \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
        "model": "gpt-5.6-terra",
        "messages": [
          {"role": "user", "content": "Provide insights on the historical perspectives covered in the knowledge base."}
        ],
        "files": [
          {"type": "collection", "id": "your-collection-id-here"}
        ]
      }'
  ```

- **Python Example**:

  ```python
  import requests

  def chat_with_collection(token, model, query, collection_id):
      url = 'http://localhost:3000/api/chat/completions'
      headers = {
          'Authorization': f'Bearer {token}',
          'Content-Type': 'application/json'
      }
      payload = {
          'model': model,
          'messages': [{'role': 'user', 'content': query}],
          'files': [{'type': 'collection', 'id': collection_id}]
      }
      response = requests.post(url, headers=headers, json=payload)
      return response.json()
  ```

##### Reading the Citations in the Response

When retrieval finds content, the response carries the retrieved sources so you can show citations. This applies to a plain API request, sent without `session_id` and `chat_id`.

- **Non-streaming** (`"stream": false`): the JSON response has a top-level `sources` key next to `choices`.
- **Streaming** (`"stream": true`): the first event is `data: {"sources": [...]}`, sent before the model's first chunk. It has no `choices` key, so a client that reads `choices[0].delta.content` from every event must skip it.

Each entry in `sources` holds `source` (the file or collection it came from), `document` (the retrieved text chunks), `metadata` (one object per chunk) and, when the vector database returns them, `distances`. The key is left out when nothing was retrieved.

### Knowledge

These endpoints manage knowledge bases and their files, the same operations as [Workspace > Knowledge](/features/knowledge/knowledge-bases). File processing is asynchronous: poll [`GET /api/v1/files/{id}/process/status`](#checking-file-processing-status) until it reports `completed` before relying on a file in retrieval or adding it to a knowledge base.

#### Files

- `POST /api/v1/files/`: Upload a file. Pass `knowledge_id` (and optionally `directory_id`) in the upload metadata to have the server link and process the file into that knowledge base itself, equivalent to a follow-up `POST /api/v1/knowledge/{id}/file/add` but independent of the client staying connected. This is the recommended single-call path. The server hashes the uploaded bytes (SHA-256) into `file.meta.file_hash`. A client can compute it first and send `file_hash` in the metadata to skip server-side hashing, as the incremental sync below does.
- `GET /api/v1/files/{id}/process/status`: Processing status. `completed` means indexing, and any knowledge base link, is done.
- `POST /api/v1/files/{id}/rename`: Rename a file.
- `GET /api/v1/files/{id}/content`: Download the original file. Returns `404` with `Original file is unavailable.` for a file stored as text only.
- `GET /api/v1/files/{id}/content/{file_name}`: Download the file as an attachment. When the original upload is missing, returns the indexed text as plain text.
- `GET /api/v1/files/{id}/data/content`: Read the indexed text.
- `POST /api/v1/files/{id}/data/content/update`: Replace the indexed text (body: `content`) and process it again in every knowledge base that contains the file. Empty `content` is rejected with `400`.

#### Knowledge base files

- `POST /api/v1/knowledge/{id}/file/add`: Add a file. A file whose extracted text is already in the knowledge base is rejected with `Duplicate content detected. Please provide unique content to proceed.`
- `POST /api/v1/knowledge/{id}/files/batch/add`: Add several files at once. A duplicate is reported as a failed file and the others are still added.
- `POST /api/v1/knowledge/{id}/files/validate`: Check an upload against the [file limits](/features/knowledge/knowledge-bases#file-limits) before sending it (body: `count`, optional `file_size` in bytes and `removed_file_ids`). Returns `{"status": true}` or the error the upload would get.
- `GET /api/v1/knowledge/{id}/files`: List the files, paginated with `page`. Calls that add or update files return only those files in `files`, and removing a file, renaming the knowledge base or changing its access return an empty `files` list, so read the full list from here.
- `GET /api/v1/knowledge/{id}/files/pending`: List files still pending or processing.
- `POST /api/v1/knowledge/{id}/file/move`: Move a file to another directory of the same knowledge base (body: `file_id`, `directory_id`; `null` moves it to the root).

#### Directories

- `POST /api/v1/knowledge/{id}/dirs/create`: Create a directory (body: `name`, optional `parent_id`).
- `POST /api/v1/knowledge/{id}/dirs/{dir_id}/update`: Rename or move a directory (body: `name` and/or `parent_id`).
- `DELETE /api/v1/knowledge/{id}/dirs/{dir_id}/delete?move_files=true`: Delete a directory. With `move_files=true` (the default) the files inside move to its parent. With `move_files=false` they are deleted with it.

#### Incremental directory sync

1. `POST /api/v1/knowledge/{id}/sync/diff`: Send a manifest of the local folder (`manifest: [{path, filename, checksum}]`, where `checksum` is the SHA-256 of the file bytes). The response, `{added, modified, deleted, mkdir, rmdir, unmodified_count}`, says what to upload, replace and delete, and which directories to create and remove. It changes nothing. A file uploaded less than an hour ago that is still pending or processing counts as unmodified when its path, name and checksum match. After an hour it is offered for upload again.
2. Create the `mkdir` directories, then upload the `added` and `modified` files with their hashes through `POST /api/v1/files/`.
3. `POST /api/v1/knowledge/{id}/sync/cleanup`: Body `{file_ids: [...], dir_ids: [...]}`. Removes the stale files (from the knowledge base, the vector store and their own indexes) and the now-empty directories returned by `sync/diff`. Run it last, so deletions do not outrun uploads.

[Knowledge Base Sync (oikb)](/ecosystem/knowledge-base-sync) drives this flow for local folders and remote sources.

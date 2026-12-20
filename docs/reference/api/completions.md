---
sidebar_position: 2
title: "Completions"
---

# Completions

Send a prompt to any model in Open WebUI, or create embeddings. Use `/api/chat/completions` from OpenAI-compatible code, `/api/v1/messages` from Anthropic SDKs and Claude Code, and `/ollama` from native Ollama clients. Only `/api/chat/completions` applies workspace models, filters, tools and knowledge.

## `POST /api/chat/completions` {#chat-completions}

The OpenAI-compatible chat endpoint for every model in Open WebUI: Ollama, OpenAI-compatible connections, workspace models and Function models. `/api/v1/chat/completions` is an alias. Streaming works with `"stream": true`. A model on a Responses API connection also answers in Chat Completions format, with `finish_reason` set to `length` or `content_filter` when the reply was cut off.

Fields Open WebUI adds to the OpenAI request:

| Field | What it does |
| :--- | :--- |
| `files` | Files and knowledge bases to search: `[{"type": "file", "id": "..."}]` or `[{"type": "collection", "id": "..."}]`. See [Ask a model about files](#ask-a-model-about-files-and-knowledge). |
| `tool_ids` | Workspace tools and tool servers to run server-side. See [Tools & Runs](/reference/api/tools-and-runs). |
| `features` | Turns on `web_search`, `code_interpreter`, `image_generation` or `memory`. |
| `filter_ids` | Toggleable filters to run. Works for global filters and filters attached to the model. |
| `params` | Open WebUI parameters, such as `function_calling` and `model_controls`. |
| `chat_id`, `id`, `user_message`, `parent_id`, `session_id` | Write the reply into a saved chat instead of returning it. See [Chats](/reference/api/chats#completion-and-chat). |

**Which route applies a workspace model?** Only this endpoint applies a workspace model's base model, system prompt, parameters and filters. The proxy routes under `/openai` do less:

| Route | Workspace model handling |
| :--- | :--- |
| `POST /api/chat/completions` | Base model, system prompt, parameters and filters apply. Tools, knowledge and default features apply only when the request asks for them. |
| `POST /openai/chat/completions` | Swaps in the base model and applies the system prompt and parameters. |
| `POST /openai/responses` | Nothing applies. Send the provider's own model ID. Unlisted model IDs return `404`. |

On both `/openai` routes, a non-admin asking for a model that has no saved model record gets `403` with `Model not found`, unless [`BYPASS_MODEL_ACCESS_CONTROL`](/reference/env-configuration#bypass_model_access_control) is on.

## What does a plain API call leave out?

The web UI fills in some of a model's settings when it builds a request. An API caller sends them itself:

- **Tools.** Send the IDs from the model's **Tools** in `tool_ids`. `GET /api/v1/models/model?id=<model-id>` lists them under `meta.toolIds`.
- **Default features.** Send the model's **Default Features** in `features`.
- **Knowledge and web search.** In native function calling, the default, built-in tools such as knowledge search and web search are offered only to requests with a `session_id`. Without one, send `"params": {"function_calling": "legacy"}` and Open WebUI searches the model's knowledge, and runs the web search or image generation that `features` asks for, before the model answers. Files and knowledge bases listed in `files` are searched either way, unless the model has **Preload files** turned off.
- **Filters.** Global filters and filters attached to the model run. A toggleable filter runs only when its ID is in `filter_ids`, and filters marked **Start enabled in new chats** are added only by the web UI.

## Which parameters win?

Your request does. A workspace model's saved parameters and the instance-wide **Model Defaults** in **Settings > Models** only fill in what the request leaves out, so `temperature`, `max_tokens`, `top_p`, `seed`, `stop`, `reasoning_effort`, `response_format`, `logit_bias` and an Ollama model's `options` keep the values you sent. For an Ollama model, `max_tokens` or `max_completion_tokens` reaches Ollama as `num_predict`, `max_completion_tokens` wins when both are sent, and `reasoning_effort` and `logit_bias` are not passed on. The exception is the model's **Stream Chat Response** parameter, which decides whether the reply streams whatever `stream` says.

A model with [Model controls](/features/models#model-controls) applies each control's default option to API calls too. To pick another option, send the control and option IDs under `params.model_controls`, keyed by model ID. `GET /api/models` lists a model's controls under `info.params.model_controls`.

```json
{
  "model": "gpt-5",
  "messages": [{ "role": "user", "content": "Plan a three-day trip to Lisbon." }],
  "params": { "model_controls": { "gpt-5": { "thinking": "high" } } }
}
```

Any caller with access to the model can pick an option, whatever their chat control permissions say. A pick for a control the model no longer has is ignored, and an option the control no longer has returns `400`.

## How do I read `usage`?

Open WebUI asks the provider for usage on streamed replies when the model has the **Usage** capability on, by setting `stream_options.include_usage` itself. A reply that used tools spans several model calls: `input_tokens`, `output_tokens`, `total_tokens` and `cost` add up all of them, while `prompt_tokens` and `completion_tokens` hold the latest call only. The detail objects split the same way: `input_tokens_details` and `output_tokens_details` add up the whole reply, while `prompt_tokens_details` and `completion_tokens_details` describe the latest call.

When the provider rejects a request, the endpoint returns the provider's status code and error, such as `429` for a rate limit, and passes `Retry-After` and `retry-after-ms` through. The OpenAI, Ollama and Anthropic proxy routes forward those headers too.

## Do filters run on API calls?

`inlet()` and `stream()` always run. `outlet()` runs after `/api/chat/completions` by default, streaming or not, gated by [`ENABLE_API_OUTLET_FILTERS`](/reference/env-configuration#enable_api_outlet_filters). It changes only the stored chat and emits a `chat:outlet` event: the response your client receives is the pre-outlet content. To get the filtered text back over HTTP, follow the completion with `POST /api/chat/completed`, which runs `outlet()` over the payload you send and returns the result. It is marked deprecated but remains the way to do this.

```bash
curl -s -X POST "$OWUI_URL/api/chat/completed" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol",
       "messages": [{"role": "user", "content": "Hello"}, {"role": "assistant", "content": "Hi! How can I help?"}]}'
```

[Filter Function](/reference/plugins/functions#filter-api-requests) covers filter behavior in detail.

## Ask a model about files and knowledge

Put files or knowledge bases in `files`. Retrieval runs before the model answers.

```bash
curl -s "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol",
       "messages": [{"role": "user", "content": "What changed in the Q3 policy?"}],
       "files": [{"type": "collection", "id": "KNOWLEDGE_ID"}]}'
```

## How do I read the citations? {#reading-the-citations-in-the-response}

When retrieval finds content, a plain API request (no `session_id` and `chat_id`) carries the sources:

- **Non-streaming:** a top-level `sources` key next to `choices`.
- **Streaming:** the first event is `data: {"sources": [...]}`, before the first model chunk. It has no `choices`, so skip it if you read `choices[0].delta.content` from every event.

Each entry has `source` (the file or collection), `document` (the retrieved chunks), `metadata` (one object per chunk) and, when the vector database returns them, `distances`. The key is absent when nothing was retrieved.

## Create embeddings {#embeddings}

`POST /api/embeddings` takes an OpenAI-format body, `{"model": "...", "input": [...]}`, and returns the vectors in `data[].embedding`. `/api/v1/embeddings` is an alias. `model` must be a model from `GET /api/models`. The embedding model under **Settings > Documents** is separate and used only for retrieval. For Ollama's native embedding format, use the [Ollama API](#ollama).

## Use the Anthropic Messages API {#anthropic}


Open WebUI answers the Anthropic Messages API at `POST /api/v1/messages`, so the Anthropic SDKs and Claude Code can use any model in Open WebUI, local ones included.

### How do I point Claude Code at Open WebUI?

```bash
export ANTHROPIC_BASE_URL="http://localhost:3000/api"
export ANTHROPIC_API_KEY="YOUR_OPEN_WEBUI_API_KEY"
claude
```

Or set it once in `~/.claude/settings.json`:

```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:3000/api",
    "ANTHROPIC_AUTH_TOKEN": "YOUR_OPEN_WEBUI_API_KEY"
  }
}
```

The base URL ends in `/api`, not `/api/v1`: clients append `/v1/messages` themselves. Requests go through Open WebUI's authentication and model access control. [How do I get an API key?](/reference/api#authentication) covers the key.

### How do I use the Anthropic SDK?

```python
from anthropic import Anthropic

client = Anthropic(api_key="YOUR_OPEN_WEBUI_API_KEY", base_url="http://localhost:3000/api")

message = client.messages.create(
    model="gpt-5.6-sol",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Why is the sky blue?"}],
)
print(message.content[0].text)
```

`model` is the model ID as Open WebUI lists it in `GET /api/models`.

### What does the endpoint accept?

| | |
| :--- | :--- |
| Paths | `POST /api/v1/messages`, alias `POST /api/message` |
| Auth | `x-api-key: <key>` or `Authorization: Bearer <key>` |
| Streaming | `"stream": true` returns Anthropic server-sent events |
| Tools | `tools` and `tool_choice`. Tool calls come back as `tool_use` blocks |
| Thinking | The model's reasoning comes back as `thinking` blocks |
| Effort | `reasoning_effort` and `output_config.effort` map to the model's reasoning effort |
| Structured output | `output_config.format` (`json_schema` or `json_object`) maps to the response format |

```bash
curl -s http://localhost:3000/api/v1/messages \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol", "max_tokens": 1024,
       "messages": [{"role": "user", "content": "Why is the sky blue?"}]}'
```

### What happens to the request?

For most connections, Open WebUI converts the request to Chat Completions, runs it through [`/api/chat/completions`](/reference/api/completions#chat-completions) with the model's filters, and converts the reply back. Parameters your request sends, such as `max_tokens`, reach the provider unchanged. Parameters outside the standard conversion are dropped unless the connection lists them in **Passthrough params** (`passthrough_params`, comma separated, or `*` for all).

When the connection itself speaks the Anthropic Messages API, the request is forwarded as is, with nothing lost in conversion. That applies to an Anthropic base URL, or a connection whose **Provider** is **LiteLLM** under **Advanced**. On this path filters, tools and knowledge do not run. [The Provider Setting](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible#the-provider-setting) covers the other providers.

### How is usage reported?

The final `message_delta` carries usage when streaming, and `usage` carries it otherwise. Cache counters (`cache_creation_input_tokens`, `cache_read_input_tokens`), `output_tokens_details`, `server_tool_use` and `service_tier` pass through when the provider sends them. An OpenAI-style provider's `prompt_tokens_details.cached_tokens` becomes `cache_read_input_tokens`, and `input_tokens` counts only the uncached prompt.

Provider usage is requested only when the model has the **Usage** capability on in its editor. Without it, counts are what Open WebUI works out itself. Input tokens are counted up front on a best-effort basis: if counting fails, the request still succeeds.

### How do I count tokens before sending?

`POST /api/v1/messages/count_tokens` (alias `/api/message/count_tokens`) takes the same body and returns `{"input_tokens": <int>}` without running the model.

```bash
curl -s http://localhost:3000/api/v1/messages/count_tokens \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol", "messages": [{"role": "user", "content": "Why is the sky blue?"}]}'
```

The count comes from the provider behind the model. A provider without token counting makes the call fail with `502`.


## Use the Ollama API {#ollama}


Open WebUI forwards Ollama's own API under `/ollama`, behind its authentication and model access control. Point a native Ollama client at `http://localhost:3000/ollama` and send your [API key](/reference/api#authentication) as a bearer token.

```bash
curl http://localhost:3000/ollama/api/generate \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "qwen3.6:27b", "prompt": "Why is the sky blue?"}'
```

POST requests need `Content-Type: application/json`, or the body may not parse. The request formats are [Ollama's](https://github.com/ollama/ollama/blob/main/docs/api.md).

For filters, tools and knowledge, use [`/api/chat/completions`](/reference/api/completions#chat-completions) instead. The proxy skips them.

### Which native routes are proxied?

| Route | Who can call it |
| :--- | :--- |
| `GET /ollama/api/tags` | Any user. Lists models |
| `POST /ollama/api/generate`, `/api/chat` | Any user with access to the model |
| `POST /ollama/api/embed`, `/api/embeddings` | Any user with access to the model |
| `POST /ollama/api/show` | Any user |
| `GET /ollama/api/version` | Any user |
| `GET /ollama/api/ps`, `POST /api/pull`, `/api/create`, `/api/copy`, `/api/unload`, `DELETE /api/delete`, `/api/push` | Admins only |

Most routes take a `/{url_idx}` suffix to target one Ollama connection, for example `/ollama/api/tags/0`.

```bash
curl -X POST http://localhost:3000/ollama/api/embed \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "nomic-embed-text", "input": ["Open WebUI is great!", "Second text"]}'
```

### Which OpenAI-compatible routes does it proxy?

Ollama's `/v1` routes are proxied with Open WebUI's model resolution and access control. On the POST routes, a non-admin needs read access to the workspace model they name, and the connection's **Prefix ID** is removed from the model ID before the request reaches Ollama.

| Route | What Open WebUI applies |
| :--- | :--- |
| `POST /ollama/v1/chat/completions` | Swaps a workspace model for its base model and applies its system prompt and parameters. |
| `POST /ollama/v1/completions` | Swaps in the base model and applies its parameters, without the system prompt. |
| `POST /ollama/v1/responses` | The Responses API, for clients such as Codex, with the same model resolution as chat completions. |
| `POST /ollama/v1/messages` | The Anthropic Messages format. Swaps in the base model and forwards the rest unchanged. |
| `POST /ollama/v1/embeddings` | OpenAI-format embeddings for Ollama-hosted embedding models. |
| `GET /ollama/v1/models` | Models from every enabled Ollama connection, in OpenAI format. Users with the `user` role see only models with a saved model record they can read, unless [`BYPASS_MODEL_ACCESS_CONTROL`](/reference/env-configuration#bypass_model_access_control) is on. With `/{url_idx}` it is admin only. |

Each takes a `/{url_idx}` suffix, for example `/ollama/v1/chat/completions/0`. `/v1/messages` and `/v1/embeddings` return `503` when the Ollama integration is turned off.

```bash
curl -X POST http://localhost:3000/ollama/v1/responses \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "qwen3.6:27b", "input": "Why is the sky blue?"}'
```

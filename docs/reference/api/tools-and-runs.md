---
sidebar_position: 6
title: "Tools & Runs"
---

# Tools & Runs

Send a prompt, let Open WebUI run the tools, and read the finished answer. The model decides to call a tool, Open WebUI executes it with your user's permissions, feeds the result back and repeats until the model is done. That covers:

- **[Built-in tools](/features/tools/built-in-tools)**: web search, knowledge, code interpreter, memory and more.
- **[Workspace tools](/features/tools)**: your own Python tools.
- **[MCP servers](/features/tools/mcp)** and OpenAPI tool servers configured in Open WebUI.
- **[Open Terminal](/features/open-terminal)** machines.

## Which mode do I need? {#the-one-rule-that-decides-your-whole-integration}

`POST /api/chat/completions` handles tools in one of three ways, depending on the fields you send:

| What you send | Who runs the tools | Where the answer comes back | Built-in tools |
| :--- | :--- | :--- | :--- |
| A saved chat (`chat_id`, or `parent_id: null` to create one) + `id` + `stream: true` + `session_id` | **Open WebUI**, full multi-round loop | The **chat record** and the socket | Yes |
| `params.function_calling: "legacy"` + `tool_ids` | **Open WebUI**, one round before the model answers | The **HTTP response**, OpenAI shape | No |
| Neither | **Nobody**. Raw `tool_calls` come back to you | The HTTP response | No |

The native tool loop writes into a chat, so it runs only when the request names a chat and an assistant message. That gives two integrations:

- **[Full agentic loop](#path-a-full-agentic-loop)**: a few calls, everything works.
- **[One request](#path-b-one-request-answer-in-the-body)**: answer in the body, one round of tools, no built-in tools.

## What do I need first? {#before-you-start}

| You need | Where |
| :--- | :--- |
| An API key | [How do I get an API key?](/reference/api#authentication) |
| The permissions the tools use | The key acts as you. Web search, code interpreter, image generation, notes, channels, memory and file upload each need a [user permission](/features/authentication-access/rbac/permissions) and the instance-wide setting. If you cannot do it in the browser, the key cannot either. |
| A model with **Native** function calling | The default. The only mode with built-in tools and multi-round loops. See [Native or Legacy tool calling?](/features/tools#tool-calling-modes-default-vs-native) |
| Built-in tools left on for the model | The model's **Builtin Tools** categories. See [What turns a built-in tool on](/features/tools/built-in-tools#what-turns-a-built-in-tool-on). |

## Which tool IDs can I send? {#which-tool-ids-can-i-send}

```bash
# Workspace tools and tool servers you can use (.id goes in tool_ids)
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/tools/" | jq '.[] | {id, name}'

# Machines you can use (.id goes in machine_id)
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/machines/" | jq '.[] | {id, name, scope}'

# The tools one MCP server offers
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/tools/id/server:mcp:<server-id>/specs"
```

- **Workspace tools** use their tool ID. **MCP servers** use `server:mcp:<server-id>`. Configure the server in Open WebUI first, see [Model Context Protocol (MCP)](/features/tools/mcp).
- Open WebUI checks your access to each tool server before resolving it. For an OAuth-protected MCP server, the key's user must have finished the OAuth sign-in once in the browser.
- The specs call returns `{"specs": [{"name", "description"}]}`. Any other ID, or a server you cannot access, returns `404`. An OAuth server you have not signed in to returns `401`, one that does not answer within 15 seconds returns `504`, and other failures return `502`.

**The model's defaults apply only in the browser.** The web UI copies the model's **Tools** (`meta.toolIds`) into `tool_ids`, its **Default Features** into `features` and its machine (`meta.machineId`) into `machine_id`. Read them with `GET /api/v1/models/model?id=<model-id>` and send them yourself. Without `machine_id`, the model gets no machine tools.

**Do not send your own `tools` array.** A request with a `tools` key skips all server-side tool resolution and forwards your definitions to the model as is. `"tools": []` is the way to turn built-in tools off for a request. A `tools` custom parameter saved on the model is different: Open WebUI still resolves its own tools and sends both.

### Which machines need a saved chat? {#machine-scope}

A machine's `scope` decides what the request must carry:

| `scope` | What the request needs |
| :--- | :--- |
| `null` or `user` | Nothing extra |
| `chat` | A saved chat. Each chat gets its own instance |
| `model` | A model you have access to |

A `chat` machine works only in the [full agentic loop](#path-a-full-agentic-loop), because the one-request mode never saves a chat. [Creating Machines](/features/open-terminal/terminals/orchestration/creating-terminals#machine-scope) explains the scopes.

## Run the full agentic loop {#path-a-full-agentic-loop}

This is what the web UI does, minus the browser: start the reply, wait for its run to finish, read the chat.

### Start the reply {#a2-fire-the-completion}

`"parent_id": null` without a `chat_id` creates the chat. The server inserts your user message and an empty assistant message with the `id` you choose.

```bash
USER_MSG_ID=$(uuidgen); ASSISTANT_MSG_ID=$(uuidgen)
PROMPT="Search the web for the latest Open WebUI release and summarize it."

CHAT_ID=$(curl -s -X POST "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"model\": \"gpt-5.6-sol\",
    \"messages\": [{\"role\": \"user\", \"content\": \"$PROMPT\"}],
    \"stream\": true,
    \"parent_id\": null,
    \"user_message\": {\"id\": \"$USER_MSG_ID\", \"role\": \"user\", \"content\": \"$PROMPT\", \"parentId\": null},
    \"id\": \"$ASSISTANT_MSG_ID\",
    \"session_id\": \"api-$(uuidgen)\",
    \"features\": {\"web_search\": true, \"code_interpreter\": true},
    \"tool_ids\": [\"my_workspace_tool\", \"server:mcp:my_mcp_server\"],
    \"machine_id\": \"open-terminal\",
    \"background_tasks\": {\"title_generation\": false, \"tags_generation\": false, \"follow_up_generation\": false}
  }" | jq -r '.chat_id')
```

The response arrives at once: `{"status": true, "run_ids": ["..."], "chat_id": "..."}`.

| Field | Why |
| :--- | :--- |
| `stream: true` | The native tool loop runs only on the streaming path. |
| `parent_id: null` or `chat_id` | Creates a chat, or names the saved chat to write into. Without a chat, no tools run on the server. |
| `id` | The assistant message the reply goes into. |
| `user_message` | The user message this reply answers. In an existing chat, set its `parentId` to the previous assistant message. |
| `session_id` | Any non-empty string. Turns on built-in tools and runs the reply in the background. |
| `features` | Turns on `web_search`, `code_interpreter`, `image_generation` or `memory`. The other built-ins (knowledge, files, notes, channels, calendar, automations, chats, time, to-dos, tasks, sub-agents) need no flag and are offered when the instance setting, your permission and the model allow them. To-dos also need a saved chat. |
| `tool_ids` | Workspace tools and MCP servers. Optional. |
| `machine_id` | A machine. Optional. |
| `background_tasks` | Turn off title, tag and follow-up generation unless you want those extra model calls. |

[Chats](/reference/api/chats#completion-and-chat) documents these fields and the message tree they build.

### Wait for it to finish {#a3-wait-for-it-to-finish}

`GET /api/v1/chats/{id}` carries `run_ids`, the replies still generating. When it is empty, the answer is in the same response:

```bash
while :; do
  CHAT=$(curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/chats/$CHAT_ID")
  [ "$(echo "$CHAT" | jq '.run_ids | length')" = "0" ] && break
  sleep 2
done
echo "$CHAT" | jq -r ".chat.history.messages[\"$ASSISTANT_MSG_ID\"].content"
```

`content` is the plain answer. The same message carries `output` (reasoning, tool calls and their results), `usage` and `sources`. To follow the reply live instead of polling, listen on the [socket](/reference/api/chats#chat-output-events).

### Don't keep the chat {#a5-if-you-did-not-want-the-chat-saved}

The loop writes a real chat into the user's chat list. Delete it when you are done:

```bash
curl -s -X DELETE -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/chats/$CHAT_ID"
```

A `chat_id` of `temporary:<session_id>`, with the same value sent as `session_id`, runs the full loop and saves nothing. `<session_id>` must be the Socket.IO session ID of your own signed-in client, and the output goes only to that socket. Any other `temporary:` ID returns `404`.

### Without `session_id` {#blocking-variant-no-session_id}

Without `session_id` the call blocks until the loop has finished and returns `null`, and only `tool_ids`, `machine_id` and MCP tools run. Because the response carries no `chat_id`, use it with a chat you created through `POST /api/v1/chats/new`.

## Get the answer in one request {#path-b-one-request-answer-in-the-body}

Switch the request to legacy function calling to get a normal OpenAI completion with tool results already used:

```bash
curl -s -X POST "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-5.6-sol",
    "messages": [{"role": "user", "content": "What does my_workspace_tool say about order 4711?"}],
    "params": {"function_calling": "legacy"},
    "tool_ids": ["my_workspace_tool", "server:mcp:my_mcp_server"]
  }'
```

Open WebUI asks the system model which tools to call, runs them, adds the results to the prompt and then runs the completion. Nothing is saved. The response has a top-level `sources` array with each tool result. With `"stream": true` the `sources` frame comes first, after the tools have run.

In exchange you get one round of tool calls, no built-in tools, and no `chat`-scoped machines. Legacy mode depends on a system model that reliably returns JSON. See [Native or Legacy tool calling?](/features/tools#tool-calling-modes-default-vs-native)

## What comes back, by mode {#what-you-actually-get-back-by-mode}

| Request | HTTP response |
| :--- | :--- |
| Agentic loop with `session_id` | `{"status": true, "run_ids": [...], "chat_id": "..."}`, at once |
| Agentic loop without `session_id` | `null`, after the loop finishes |
| One request, `stream: false` | Chat completion object, plus `sources` |
| One request, `stream: true` | SSE: a `sources` frame, OpenAI deltas, then `[DONE]` |
| Native mode without a chat | OpenAI response with **unexecuted** `tool_calls` |

## Runs {#runs}

A run is a reply, or a sub-agent, still generating in the background. Runs live in Redis when it is configured, so any instance can list or stop them.

| Endpoint | What it does |
| :--- | :--- |
| `GET /api/v1/chats/{id}/runs` | `{"run_ids": [...]}` for your runs in a chat. Empty when nothing is generating or you lack write access. |
| `GET /api/v1/chats/{id}` | The chat, with the same `run_ids`. |
| `POST /api/v1/chats/{id}/runs/cancel` | Stop your runs in a chat. A reply waiting for tool approval is finished and its pending calls are marked rejected. |
| `POST /api/v1/chats/{id}/runs/resume` | For a `temporary:` chat, body `{"session_id": "..."}`: re-attach a new socket and get `run_ids` and the buffered `streams`. `404` once the chat has expired. |
| `GET /api/v1/runs` | Admin. Every active run on the instance, as `{"runs": [...]}`. |
| `POST /api/v1/runs/{run_id}/cancel` | Admin. Stop one run. `404` for an unknown run. |

## Approve or answer a tool call {#tool-approvals}

With [tool approval](/features/tools#tool-approval) on, a reply can stop at a tool call that needs a decision. The request's `params.tool_approval_mode` picks `full`, `ask` or `auto`, and the instance settings can downgrade it. A waiting call is a `function_call` item in the assistant message's `output` with `status` `pending` or `requires_approval`, and the `chat:active` event carries `pending_approval: true`.

```bash
curl -s -X POST "$OWUI_URL/api/v1/chats/$CHAT_ID/messages/$ASSISTANT_MSG_ID/resolve" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"call_id": "call_abc123", "action": "approve"}'
```

`action` is `approve`, `reject`, or `answer` for an `ask_user` question, with the replies in `answers` as an object. When the last pending call is resolved, the reply continues and the response carries its new `run_ids`.

## Reusable script

Set the constants and call `run()`.

```python
"""Run a prompt through Open WebUI with server-side tool calling."""

import time
import uuid

import requests

OWUI_URL = "http://localhost:3000"
OWUI_KEY = "sk-..."
MODEL = "gpt-5.6-sol"
DELETE_CHAT_WHEN_DONE = True  # False keeps the conversation in the user's chat list

HEADERS = {"Authorization": f"Bearer {OWUI_KEY}", "Content-Type": "application/json"}


def run(prompt, tool_ids=None, machine_id=None, features=None, system=None, timeout=600):
    """Return the finished assistant message (content, output, usage, sources)."""
    user_msg_id, assistant_msg_id = str(uuid.uuid4()), str(uuid.uuid4())
    body = {
        "model": MODEL,
        "messages": ([{"role": "system", "content": system}] if system else [])
        + [{"role": "user", "content": prompt}],
        "stream": True,
        "parent_id": None,  # create a new chat
        "user_message": {"id": user_msg_id, "role": "user", "content": prompt, "parentId": None},
        "id": assistant_msg_id,
        "session_id": f"api-{uuid.uuid4()}",  # built-in tools, background run
        "features": features or {"web_search": True, "code_interpreter": True},
        "background_tasks": {
            "title_generation": False,
            "tags_generation": False,
            "follow_up_generation": False,
        },
    }
    if tool_ids:
        body["tool_ids"] = tool_ids
    if machine_id:
        body["machine_id"] = machine_id

    started = requests.post(f"{OWUI_URL}/api/chat/completions", headers=HEADERS, json=body)
    started.raise_for_status()
    chat_id = started.json()["chat_id"]

    deadline = time.time() + timeout
    while True:
        chat = requests.get(f"{OWUI_URL}/api/v1/chats/{chat_id}", headers=HEADERS)
        chat.raise_for_status()
        chat = chat.json()
        if not chat.get("run_ids"):
            break
        if time.time() > deadline:
            raise TimeoutError(f"chat {chat_id} did not finish within {timeout}s")
        time.sleep(2)

    if DELETE_CHAT_WHEN_DONE:
        requests.delete(f"{OWUI_URL}/api/v1/chats/{chat_id}", headers=HEADERS)

    return chat["chat"]["history"]["messages"][assistant_msg_id]


def run_single_request(prompt, tool_ids=None, machine_id=None):
    """One call, completion in the body. One tool round, no built-in tools."""
    body = {
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "params": {"function_calling": "legacy"},
    }
    if tool_ids:
        body["tool_ids"] = tool_ids
    if machine_id:
        body["machine_id"] = machine_id
    response = requests.post(f"{OWUI_URL}/api/chat/completions", headers=HEADERS, json=body)
    response.raise_for_status()
    return response.json()


if __name__ == "__main__":
    print(run("Search the web for the newest Open WebUI release, then write a three-bullet summary.")["content"])
```

To continue the conversation, send the next turn with `chat_id`, a new `id`, and a `user_message` whose `parentId` is the previous assistant message. [Drive a chat from your backend](/tutorials/integrations/backend-driven-chat#send-a-follow-up) shows it.

## Why didn't my tools run? {#gotchas}

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| The response has `tool_calls` for you to run | Native mode without a chat | Use the agentic loop, or legacy mode |
| No tools called, `stream` was `false` | The native loop is streaming only | Send `stream: true` |
| `stream: true` sent but nothing streamed | The model's **Stream Chat Response** parameter overrides the request | Clear it on the model |
| Web search, code interpreter, memory or image generation never offered | Missing `session_id`, missing `features` flag, missing permission, turned off for the instance, or the model's **Builtin Tools** category is off | Check them in that order |
| `execute_code` returns "WebSocket connection required" | The code interpreter engine is `pyodide`, which runs in the browser | Switch the engine to **Jupyter** in **Settings > Code Execution**, or drop `code_interpreter` from `features` |
| File tools (`view_file`, `grep_chat_files`, ...) missing | They need `files` in the request, a `session_id`, the model's **File Upload** capability and **Preload files** off | See [Prompt Caching and Context Optimization](/features/models/prompt-caching) |
| `Machine unavailable: ...` | The machine is unreachable, disabled, or not shared with you. One-request mode returns `503`, the agentic loop shows it in the reply | Check that the ID is in `GET /api/v1/machines/` for that key |
| `Machine unavailable: 409: This machine requires a saved chat` | A `chat`-scoped machine without a saved chat | Use the agentic loop, or another machine |
| MCP tool connection fails | An OAuth MCP server the key's user has not signed in to | Complete the OAuth flow once in the browser as that user |
| The reply waits forever | A tool call is waiting for approval | [Resolve it](#tool-approvals), or cancel the runs |

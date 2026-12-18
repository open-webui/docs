---
sidebar_position: 60
title: "Drive a Chat from Your Backend"
---

# Drive a Chat from Your Backend

Start a conversation from a script, let the model answer, and have it appear in the user's sidebar exactly as if they had typed it. The user can open the chat later and carry on in the browser. The fields used here are documented in [Chats](/reference/api/chats).

You need your Open WebUI URL, an [API key](/reference/api#authentication), a model ID from `GET /api/models`, and `curl`, `jq` and `uuidgen`.

```bash
export OWUI_URL=http://localhost:3000
export OWUI_KEY=sk-...
export MODEL=gpt-5.6-sol
```

## 1. Start the chat {#start-the-chat}

One request creates the chat, saves the user message, adds an empty assistant message and starts the reply. You choose both message IDs.

```bash
USER_MSG_ID=$(uuidgen)
ASSISTANT_MSG_ID=$(uuidgen)

CHAT_ID=$(curl -s -X POST "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "'"$MODEL"'",
    "messages": [{"role": "user", "content": "What is the capital of France?"}],
    "stream": true,
    "parent_id": null,
    "user_message": {
      "id": "'"$USER_MSG_ID"'",
      "role": "user",
      "content": "What is the capital of France?",
      "parentId": null
    },
    "id": "'"$ASSISTANT_MSG_ID"'",
    "session_id": "'"$(uuidgen)"'",
    "background_tasks": {"title_generation": true}
  }' | jq -r '.chat_id')
echo "$CHAT_ID"
```

The response comes back at once with `{"status": true, "run_ids": [...], "chat_id": "..."}`. The reply keeps generating on the server, and the chat is already in the user's sidebar.

- `"parent_id": null` with no `chat_id` is what creates a new chat.
- `session_id` runs the reply in the background. Any unique string works.
- `title_generation` names the chat from the opening message. Leave it out to keep "New Chat" (agent models still take the start of the first user message as the title).

## 2. Wait for the reply {#wait-for-the-reply}

The chat lists its unfinished replies in `run_ids`. Poll until it is empty:

```bash
while [ "$(curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/chats/$CHAT_ID" \
  | jq '.run_ids | length')" != "0" ]; do
  sleep 2
done
```

To show the reply as it is written instead, see [Follow the reply live](#stream-the-reply).

## 3. Read the reply {#read-the-reply}

```bash
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/chats/$CHAT_ID" \
  | jq -r ".chat.history.messages[\"$ASSISTANT_MSG_ID\"] | .content, .error"
```

`content` is the answer. `error` is set if the reply failed. `output`, `usage` and `sources` on the same message carry tool calls, token counts and citations.

## Send a follow-up {#send-a-follow-up}

Send the next turn to the same chat. The new user message hangs under the previous assistant message, and the server rebuilds the conversation from the stored chat, so `messages` needs only the new question.

```bash
NEXT_USER_MSG_ID=$(uuidgen)
NEXT_ASSISTANT_MSG_ID=$(uuidgen)

curl -s -X POST "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "'"$MODEL"'",
    "messages": [{"role": "user", "content": "Tell me more about it."}],
    "stream": true,
    "chat_id": "'"$CHAT_ID"'",
    "parent_id": "'"$ASSISTANT_MSG_ID"'",
    "user_message": {
      "id": "'"$NEXT_USER_MSG_ID"'",
      "role": "user",
      "content": "Tell me more about it.",
      "parentId": "'"$ASSISTANT_MSG_ID"'"
    },
    "id": "'"$NEXT_ASSISTANT_MSG_ID"'",
    "session_id": "'"$(uuidgen)"'"
  }'
```

Then wait and read as in steps 2 and 3, using `NEXT_ASSISTANT_MSG_ID`.

## Ground the reply in a knowledge base {#use-a-knowledge-base}

Add `files` to the completion request. Use `"type": "collection"` with a knowledge base ID, or `"type": "file"` with a [processed file](/reference/api/files-and-knowledge#checking-file-processing-status):

```json
"files": [{"type": "collection", "id": "KNOWLEDGE_ID"}]
```

To show the attachment on the user's message in the chat, put the same entry in `user_message.files` too.

## Create the chat yourself first {#pre-create-the-chat}

Create the chat before the reply starts when you want to set its title or folder, or show the question before anything runs. `POST /api/v1/chats/new` takes the full chat, with both messages linked:

```bash
TS=$(date +%s)
CHAT_ID=$(curl -s -X POST "$OWUI_URL/api/v1/chats/new" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"chat": {
    "title": "Capital cities",
    "models": ["'"$MODEL"'"],
    "history": {
      "currentId": "'"$ASSISTANT_MSG_ID"'",
      "messages": {
        "'"$USER_MSG_ID"'": {"id": "'"$USER_MSG_ID"'", "parentId": null, "childrenIds": ["'"$ASSISTANT_MSG_ID"'"],
          "role": "user", "content": "What is the capital of France?", "timestamp": '"$TS"', "models": ["'"$MODEL"'"]},
        "'"$ASSISTANT_MSG_ID"'": {"id": "'"$ASSISTANT_MSG_ID"'", "parentId": "'"$USER_MSG_ID"'", "childrenIds": [],
          "role": "assistant", "content": "", "model": "'"$MODEL"'", "done": false, "timestamp": '"$TS"'}
      }
    }
  }}' | jq -r '.id')
```

Then start the reply as in step 1, with `"chat_id": "'"$CHAT_ID"'"` in place of `"parent_id": null`, and the same `user_message` and `id`. Sending `user_message` matters: the stored reply takes its parent from it, and without it the question disappears from the chat after a reload.

## Follow the reply live {#stream-the-reply}

While the reply is generated, Open WebUI pushes it over Socket.IO. The socket needs a session access token, so sign in first. Non-browser sign-in requires [`ENABLE_BEARER_SESSIONS`](/reference/env-configuration#enable_bearer_sessions) (enabled by default) and returns a short-lived session access token ([`ACCESS_TOKEN_MAX_AGE`](/reference/env-configuration#access_token_max_age), default `15m`). The server disconnects the socket shortly after the access token expires, so long-running scripts must sign in again and reconnect (and cannot use this password call directly when MFA is required). This sketch uses [python-socketio](https://pypi.org/project/python-socketio/):

```python
import requests
import socketio

URL = "http://localhost:3000"
token = requests.post(f"{URL}/api/v1/auths/signin",
                      json={"email": "you@example.com", "password": "..."}).json()["token"]

sio = socketio.Client()

@sio.on("events")
def on_event(message):
    event = message["data"]
    if event["type"] == "response:completion":
        data = event["data"]
        if data.get("type") == "response.output_text.delta":
            print(data.get("delta", ""), end="", flush=True)
    elif event["type"] == "chat:completion" and event["data"].get("done"):
        print()

sio.connect(URL, socketio_path="/ws/socket.io", auth={"token": token}, transports=["websocket"])
sio.wait()
```

Streaming text arrives as `response:completion` deltas, and `chat:completion` carries `output` snapshots and `done: true` when the reply finishes. Filter on `message["chat_id"]` and `message["message_id"]` when several replies run at once. [What does a reply look like on the socket?](/reference/api/chats#chat-output-events) lists every type.

## Why doesn't my chat show up right? {#troubleshooting}

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| The chat exists but is empty in the browser | A pre-created message is missing `parentId`, or its parent's `childrenIds` does not list it | Link every message both ways, or let the completion request create the messages |
| The chat shows the start screen | `current_id` instead of `currentId` | Use camelCase `currentId` |
| The question disappears after a reload | `user_message` was missing from the completion request | Send `user_message` with the user message's `id` |
| The reply only shows as a notification | The assistant message was not in the chat and no `user_message` was sent | Send `user_message` and `id` in the completion request |
| The response has no `chat_id` | `session_id` was missing, so the call ran synchronously and returned the completion stream or a completion JSON object with no `chat_id` | Send a `session_id` |

To have the model use tools, web search or a machine in the same flow, add the fields from [Tools & Runs](/reference/api/tools-and-runs).

---
sidebar_position: 61
title: "Chat Export Format"
---

# Chat Export Format

The JSON that **Export Chats** writes and **Import Chats** reads (both in **Settings > Data Controls**). Use it to back up chats, move them between instances, or convert conversations from another tool. For the import and export steps, see [Files, Import & Export](/features/chat/files-import-export).

The file is a **JSON array** of chat objects, in one of two accepted formats.

## Standard format

Used by Open WebUI exports. Each object has a `chat` key holding the conversation:

```json
[
  {
    "chat": {
      "title": "My Conversation",
      "models": ["qwen3.6:27b"],
      "history": {
        "currentId": "message-id-2",
        "messages": {
          "message-id-1": {
            "id": "message-id-1",
            "parentId": null,
            "childrenIds": ["message-id-2"],
            "role": "user",
            "content": "Hello, how are you?",
            "timestamp": 1700000000
          },
          "message-id-2": {
            "id": "message-id-2",
            "parentId": "message-id-1",
            "childrenIds": [],
            "role": "assistant",
            "content": "I'm doing well, thank you!",
            "model": "qwen3.6:27b",
            "done": true,
            "timestamp": 1700000005
          }
        }
      }
    },
    "meta": {
      "tags": ["greeting"]
    },
    "pinned": false,
    "folder_id": null,
    "created_at": 1700000000,
    "updated_at": 1700000005
  }
]
```

## Legacy format

If an object has **no** `chat` key, the whole object is treated as the chat data and wrapped in `{ "chat": <object> }` automatically. The smallest valid import file uses it:

```json
[
  {
    "title": "Quick Chat",
    "history": {
      "currentId": "msg-1",
      "messages": {
        "msg-1": {
          "id": "msg-1",
          "parentId": null,
          "childrenIds": [],
          "role": "user",
          "content": "Hello!"
        }
      }
    }
  }
]
```

## Fields

### Top-level chat object (standard format)

| Field | Type | Required | Description |
|---|---|---|---|
| `chat` | object | Yes | The conversation data (see below) |
| `meta` | object | No | Metadata such as `tags` (array of strings). Defaults to `{}` |
| `pinned` | boolean | No | Whether the chat is pinned. Defaults to `false` |
| `archived` | boolean | No | Whether the chat is archived. Defaults to `false`. An archived chat is imported into **Settings > Archived Chats** |
| `variables` | object | No | Values filled in for the chat's [chat variables](/features/models/system-prompts-and-parameters#chat-variables). Defaults to `{}` |
| `folder_id` | string \| null | No | Folder to place the chat in. Defaults to `null`. It has to name a folder you can write to, one you own or one shared with you with **Write** access. A folder that does not exist, or one shared with you read-only, is cleared and the chat is imported outside any folder |
| `created_at` | integer \| null | No | Unix timestamp (seconds) when the chat was created |
| `updated_at` | integer \| null | No | Unix timestamp (seconds) when the chat was last updated |

### Chat data object

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | string | No | The conversation title. Defaults to `"New Chat"` |
| `models` | string[] | No | Model identifiers used in the conversation |
| `history` | object | Yes | The message tree (see below) |
| `options` | object | No | Chat-level options and parameters |

### History object

| Field | Type | Required | Description |
|---|---|---|---|
| `currentId` | string | Yes | ID of the last message in the active branch |
| `messages` | object | Yes | A map of message ID to message object |

### Message object

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Unique identifier for the message |
| `parentId` | string \| null | Yes | ID of the parent message, or `null` for the first message |
| `childrenIds` | string[] | Yes | IDs of child messages. `[]` for the last message |
| `role` | string | Yes | `"user"` or `"assistant"`. System messages are set through model configuration instead |
| `content` | string | Yes | The message text (Markdown) |
| `model` | string | No | Model identifier, for assistant messages |
| `done` | boolean | No | Whether the reply is complete |
| `timestamp` | integer | No | Unix timestamp (seconds) |
| `context` | string \| null | No | Additional context for the message |

Messages form a **tree**: each message points to its parent with `parentId` and to its children with `childrenIds`, which is how branches from edited prompts and regenerated replies are stored. `history.currentId` points to the last message of the branch that is shown.

## Converting from other tools

ChatGPT exports are detected automatically when any object in the array has a `mapping` key, and converted on import. Entries without one (ChatGPT's folder and project records) are skipped. Exports from other platforms need to be transformed into the structure above first. The key part is building the message tree with correct `parentId` and `childrenIds` links.

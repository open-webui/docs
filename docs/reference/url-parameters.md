---
sidebar_position: 60
title: "URL Parameters"
---

# URL Parameters

Add these to the address of your instance to start a chat already set up, for example `https://your-instance/?model=llama3&web-search=true&q=Hello`. Values are URL-encoded, and parameters combine with `&`.

| Parameter | What it does | Example |
|---|---|---|
| `models` | Starts the chat with these models, comma-separated | `/?models=model1,model2` |
| `model` | Starts the chat with this one model | `/?model=model1` |
| `q` | Puts this text in the message box. The user decides when to send it | `/?q=Hello%20there` |
| `youtube` | Adds the transcript of this YouTube video ID, after the user confirms | `/?youtube=VIDEO_ID` |
| `load-url` | Fetches this web page and adds its content as a document, after the user confirms | `/?load-url=https://example.com` |
| `web-search` | `true` turns on [web search](/features/web-search/) | `/?web-search=true` |
| `tools` or `tool-ids` | Activates these tools, comma-separated IDs (see below) | `/?tools=tool1,tool2` |
| `call` or `voice` | `true` starts [Voice Mode](/features/voice/voice-mode), after the user confirms | `/?call=true` |
| `temporary-chat` | `true` starts a [temporary chat](/features/chat/#temporary-chat) | `/?temporary-chat=true` |
| `code-interpreter` | `true` turns on the code interpreter for the next prompt | `/?code-interpreter=true` |
| `image-generation` | `true` turns on image generation for the next prompt | `/?image-generation=true` |
| `settings` | Opens the Settings dialog on a tab, then removes itself from the URL (see below) | `/?settings=admin:documents` |

## Models

When nothing valid is selected, for instance because the model used last was removed or hidden, a new chat without `model` or `models` falls back to the [default models of the user's groups](/features/authentication-access/rbac/groups#default-models-per-group), or to the instance's [Selected Models](/features/models/model-settings#set-a-default-model-for-everyone) ([`DEFAULT_MODELS`](/reference/env-configuration#default_models)) when no group sets any. Passing either parameter suppresses that fallback, so the chat waits for the model you named.

## Links that load something or start a call

`youtube`, `load-url` and `call` never act on their own. An **Open link** dialog lists the URLs to load, and the microphone request for a call, and nothing happens until the user confirms. Canceling loads nothing and leaves the microphone off. With several of them in one link, one dialog lists everything and confirming does all of it.

A call from a link applies the same checks as the **Voice mode** button: the user needs the [**Allow Call**](/features/authentication-access/rbac/permissions#3-chat-permissions) permission, only one model may be selected, and in Standard call mode the speech-to-text engine must be something other than **Web API**.

## Tool IDs

The value must be the ID Open WebUI uses internally, which is not always the name shown in the **+** menu:

- A workspace tool uses its plain ID, for example `/?tools=my_workspace_tool`.
- An MCP tool server connection uses `server:mcp:<server-id>`, for example `/?tool-ids=server:mcp:my_mcp_server`.
- An OpenAPI tool server connection uses `server:<server-id>`. A connection with no ID set uses its position in the connections list, starting at `0`.

Only an ID that matches an available tool activates. The tools list endpoint returns the exact IDs, see [Using Open WebUI tools, including MCP, from the API](/reference/api-endpoints#using-open-webui-tools-including-mcp-from-the-api).

## Settings tabs

`settings` takes a personal tab ID or an admin tab as `admin:<tab>`:

- **Personal:** `general` (Preferences), `notifications`, `shortcuts`, `personalization`, `audio`, `data_controls`, `usage`, `archived_chats`, `account` (Profile), `about`.
- **Admin:** `general`, `authentication`, `users`, `groups`, `teams`, `functions`, `features`, `system-model`, `interface`, `connections`, `models`, `subagents`, `integrations`, `documents`, `web`, `audio`, `images`, `code-execution`, `pipelines`, `analytics`, `db`. Apps are a section of `admin:integrations`, and video settings a section of `admin:images`.

A tab ID that does not exist opens **Preferences**, and so does an `admin:` link followed by a non-admin. Each tab also has its own address, such as `/settings/keyboard` or `/settings/admin/documents`, which opens the app with that tab on top.

## New note

On `/notes/new`, `title` and `content` prefill a new [note](/features/notes#quick-creation), for example `/notes/new?title=Meeting&content=Agenda%3A`. A **Create a new note** dialog shows the title and body and asks before creating anything. Once confirmed, the note opens in the editor. The title defaults to today's date when only `content` is given. Canceling returns to the notes list.

## Example

```bash
/?models=model1&youtube=VIDEO_ID&web-search=true&tools=tool1,tool2&call=true&q=Hello%20there&temporary-chat=true
```

This starts a temporary chat with `model1`, web search and the two tools on, and "Hello there" in the message box. One **Open link** dialog lists the YouTube video and asks to start a voice call. Confirming loads the transcript and opens the call.

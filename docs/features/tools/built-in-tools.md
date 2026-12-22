---
title: "Built-in Tools"
sidebar_position: 4
---

# Built-in Tools

Every built-in tool Open WebUI can give a model, what turns each one on, and its parameters and output. Built-in tools only exist in [Native tool calling](/features/tools/#tool-calling-modes-default-vs-native), the default. For tools you install or connect, see [Tools](/features/tools/).

## What turns a built-in tool on {#what-turns-a-built-in-tool-on}

A built-in tool reaches the model only when every layer allows it:

1. **The chat runs Native mode** and the request comes from the chat interface. API requests without a `session_id` get no built-in tools.
2. **The model's Builtin Tools capability is on** (**Workspace > Models**, or **Settings > Models** (admin section), under **Capabilities**). Off, the model gets no built-in tools at all. Files you attach are still preloaded when **Preload files** is on, but the model cannot search for more.
3. **The tool's category is on** in the model's **Builtin Tools** row. All categories are on by default except **Visualizations**.
4. **The feature is on for the instance**, for example web search or notes. A category switch can only take away tools that are already available.
5. **The user holds the matching `features.*` permission** (admins always pass). Turning a feature off for a user stops the model from calling those tools on their behalf. `features.memories` also gates the [memory system context](/features/memory/#memory-system-context).
6. **For Web Search, Image Generation, Video Generation and Code Interpreter, the per-chat toggle is on** in the message input. To start every chat with them on, turn them on under **Default Features** in the model's editor. Users can still turn them off per chat.

![Builtin Tools categories in the Model Editor](/images/features/plugin/tools/builtin_tools.png)

| Category (model editor) | Tools | Instance feature | User permission |
| :--- | :--- | :--- | :--- |
| **Time & Calculation** | `get_current_timestamp` | | |
| **Ask User** | `ask_user` | | |
| **Memory** | `search_memories`, `list_memory_paths`, `read_memory_path`, `list_memories`, `update_memory` | Memory | `features.memories` |
| **Chat History** | `search_chats`, `view_chat` | | |
| **Users** | `search_users` | | |
| **Notes** | `search_notes`, `manage_note` | `ENABLE_NOTES` | `features.notes` |
| **Knowledge Base** | knowledge tools, or `kb_exec` | | |
| **Files** | `list_chat_files`, `query_chat_files`, `grep_chat_files`, `view_file`, `display_file` | | `chat.file_upload` |
| **Channels** | `search_channels`, `search_channel_messages`, `view_channel_message` | `ENABLE_CHANNELS` | `features.channels` |
| **Notifications** | `notify` | `ENABLE_USER_WEBHOOKS` | `features.webhooks` |
| **Web Search** | `search_web`, `fetch_url` | Web search | `features.web_search` |
| **Image Generation** | `generate_image` | Image generation or editing | `features.image_generation` |
| **Video Generation** | `generate_video` | Video generation | `features.video_generation` |
| **Code Interpreter** | `execute_code` | Code interpreter | `features.code_interpreter` |
| **To-dos** | `write_todos` | | |
| **Tasks** | `search_tasks`, `manage_task` | `ENABLE_TASKS` and folders | `features.folders` |
| **Canvas** | `search_canvases`, `manage_canvas` | `ENABLE_CANVAS` | `features.canvas` |
| **Artifacts** | `search_artifacts`, `manage_artifact` | `ENABLE_ARTIFACTS` | `features.artifacts` |
| **Automations** | `manage_automation`, `list_automations` | `ENABLE_AUTOMATIONS` | `features.automations` |
| **Calendar** | `list_calendars`, `search_calendar_events`, `manage_calendar_event` | `ENABLE_CALENDAR` | `features.calendar` |
| **Subagents** | `delegate_task`, `send_message`, `timer` | `ENABLE_SUBAGENTS` | `features.subagents` |
| **Skills** | `view_skill`, `read_skill_file`, `grep_skill_files`, `update_skill_files`, `create_skill` | | Skills workspace access for `create_skill` |
| **Tool Creation** | `manage_tool` | `ENABLE_TOOLS` | **Tools Access** |
| **Model Creation** | `manage_model` | | **Models Access** |
| **Visualizations** (off by default) | `render_visualization` | | |

Four tools have no category of their own, namely `run_program` ([Programmatic Tool Calling](#programmatic-tool-calling)), `search_tools` and `call_tool` ([Tool Search](#tool-search)) and `play_animation` ([voice avatars](#voice-avatar)).

**What it costs.** Every request from the chat interface carries the definitions of all enabled built-in tools, whether the model calls one or not, so they add to the input of every message. To send fewer, turn off categories the model does not need, turn on [Tool Search](/features/tools/#tool-search) with **Defer Built-in Tools**, or turn the **Builtin Tools** capability off. Typical reasons to turn it off: a model that mishandles the `tools` parameter, wanting the model to work only with preloaded context, keeping it away from memories, chats and knowledge, or saving context. A privacy-focused model might drop **Memory** and **Chat History**, and a knowledge bot might keep only **Knowledge Base** and **Time & Calculation**.

**Note chats are different.** The chat opened from a note is an internal chat of type `note`. There the note tools load even when the model's **Notes** category or **Builtin Tools** capability is off (the instance switch and `features.notes` still apply). While **Builtin Tools** is on, the rest of the enabled built-in tools also load without a UI session or with Function Calling set to Legacy. Each category's own gate still applies. `manage_note` skips the owner and grant check for admins. Every file on the note page the user has open is also added as retrieval context on every message in that chat.

Open WebUI detects and stores your timezone from the browser on every app load, so time tools give local times without setup.

## Web Search

On when web search is enabled for the instance, the model has the **Web Search** capability and the per-chat **Web Search** toggle is on. See [Web Search](/features/web-search/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_web`: search the public web, for current events and topics outside your documents | `query` (required), `count` (default: the admin's `WEB_SEARCH_RESULT_COUNT`, capped at the admin maximum) | Array of `{title, link, snippet}` |
| `fetch_url`: open a URL and extract its text with the web loader | `url` (required) | Plain text, untruncated unless the admin sets `WEB_FETCH_MAX_CONTENT_LENGTH` |

## Knowledge {#knowledge}

With knowledge to search, the model uses the **Knowledge Base** category's tools instead of having documents injected into the prompt. In Native mode, knowledge attached to a model or folder is never injected, so the model has to call these tools. Which tools appear depends on whether knowledge is attached:

| Tool | Knowledge attached | Nothing attached | What it does |
| :--- | :---: | :---: | :--- |
| `list_knowledge` | Yes | No | List attached knowledge bases (with file counts), single files and notes, or page one knowledge base's files |
| `search_knowledge_bases` | No | Yes | Find knowledge bases by name or description, or list them with an empty query |
| `query_knowledge_bases` | No | Yes | Search knowledge base names and descriptions by semantic similarity |
| `search_knowledge_files` | Attached only | All accessible | Search files by filename |
| `query_knowledge_files` | Attached only | All accessible | Search file contents through the retrieval pipeline. An attached note comes back as its full text |
| `grep_knowledge_files` | Attached only | All accessible | Exact text or regex search, returning matching lines with line numbers |
| `view_file` | When a knowledge base or file is attached | Yes | Read a file by character page or line range |
| `display_file` | When a knowledge base or file is attached | Yes | Show a file inline in the chat, optionally at a page or slide |
| `manage_note` | When a note is attached | No | Read a note (limited to `view` whenever the **Notes** tools are unavailable, such as when the **Notes** category, `ENABLE_NOTES` or `features.notes` is off). The full tool comes with the separate **Notes** category in every chat |

"Attached knowledge" pools three sources, de-duplicated: knowledge attached to the model in its editor, knowledge attached to the chat's [folder](/features/folders/), and knowledge bases and notes attached to the chat itself (counted only while the model's **Preload files** capability is off, since otherwise the content is already in the conversation). See [Which knowledge can the model search?](/features/knowledge/knowledge-bases#which-knowledge-can-the-model-search).

The model is told what is attached. While the category is on and something is attached, a hidden `list_attached_knowledge` tool result after the user's message holds an `<attached_knowledge>` block listing each model and folder item's type, ID, name and source. Chat attachments are not listed there, since each user message names its own. It is skipped when nothing is attached and when a reply is continued. The model uses the IDs to page one knowledge base with `list_knowledge` or limit `search_knowledge_files` to it. `query_knowledge_files` covers all attached knowledge in one ranked pass, so chunks from different knowledge bases compete for the same result slots.

**Access follows the chatting user.** Knowledge bases and notes attached to a model need owner, admin or a read grant for the user chatting. Items they cannot read are silently left out, so an admin's private knowledge base attached to a shared model returns empty results for everyone else until they get read access. A single file attached directly to a model is shared with everyone who can use the model, and is checked against the model's author when attached.

**Getting the model to use it.** Add an instruction to the system prompt, for example: "When users ask questions, first use list_knowledge to see what knowledge is available, then use query_knowledge_files to search the relevant knowledge base before answering. If no knowledge is attached, use search_knowledge_bases with an empty query first." With nothing attached, start with `search_knowledge_bases` and an empty query. If `query_knowledge_files` stays empty, the files may not be embedded yet, or **Always Use Full Text** or a file's **Full text** switch is on: full text skips embeddings, so semantic search finds nothing. For a small document, attaching it in the chat with **Full text** on and **Preload files** on injects it whole. Knowledge attached to a model or folder is never injected in Native mode.

### Semantic or exact search?

| | `query_knowledge_files` | `grep_knowledge_files` |
| :--- | :--- | :--- |
| **Matches** | By meaning, with BM25 and reranking when [`ENABLE_HYBRID_SEARCH`](/reference/env-configuration#enable_hybrid_search) is on, plain vector search otherwise | Exact text, with regex detected automatically (`error\|warn`, `version \d+`) |
| **Returns** | Relevant chunks | Matching lines with file ID, filename and 1-based line number |
| **Use for** | "What does the documentation say about X?" | "Find every place we mention `OPENAI_API_KEY`" |
| **Cap** | Its `count` argument (default 5) | 50 matches ([`KNOWLEDGE_GREP_MAX_MATCHES`](/reference/env-configuration#knowledge_grep_max_matches)) |

A typical flow is `query_knowledge_files` to find the document, `grep_knowledge_files` to pinpoint lines, then `view_file` in line mode to read around them.

`view_file` has two modes. Character paging uses `offset` and `max_chars` (default 10000, cap 100000, set by [`VIEW_FILE_DEFAULT_MAX_CHARS`](/reference/env-configuration#view_file_default_max_chars) and [`VIEW_FILE_MAX_CHARS`](/reference/env-configuration#view_file_max_chars)) and returns `next_offset` while more remains. With `line_numbers` on, following `next_offset` page after page reads every character exactly once. Line mode uses `start_line` and `end_line` (1-based, inclusive), overrides character paging and always numbers lines. `end_line` alone reads from line 1, `start_line` alone returns 100 lines, and a range stops at the last whole line that fits `VIEW_FILE_MAX_CHARS` counting the number prefixes. A first line over the limit is clipped, so read the rest with character paging. A cut response has `truncated: true` and, when lines remain, `next_start_line`.

### Shell-style access with `kb_exec` {#kb_exec}

With [`ENABLE_KB_EXEC`](/reference/env-configuration#enable_kb_exec) set to `True`, the model gets `kb_exec`, a filesystem-style interface over knowledge bases. It is off by default and experimental, and recommended for capable models in Native mode, especially frontier models that already "think in shell" and chain `ls`, `grep` and `cat` more reliably than many specialised tools. It has no effect in Legacy mode.

It replaces `list_knowledge` (`ls`), `search_knowledge_files` (`find`), `grep_knowledge_files` (`grep`) and `view_file` (`cat`, `head`, `tail`, `sed`). Still injected alongside it: `query_knowledge_files` and `display_file` always, `manage_note` when a note is attached because `kb_exec` covers files only (limited to `view` whenever the **Notes** tools are unavailable), and `query_knowledge_bases` and `search_knowledge_bases` when nothing is attached.

| Command | Purpose |
| :--- | :--- |
| `ls`, `ls <dir>/`, `ls -a` | The current level, a subdirectory, or every file flat with full paths |
| `ls -t`, `ls -S`, `ls -r` | Newest first, largest first, or reverse the order in effect |
| `tree`, `tree <dir>/` | Recursive directory tree |
| `cat -n <file>` | Read a file, optionally with line numbers |
| `head -N <file>` / `tail -N <file>` | First or last N lines |
| `sed -n '<a>,<b>p' <file>` | Lines `<a>` to `<b>` |
| `grep "<pattern>" [<dir>/\|<file>\|*.ext]` | Exact or regex search; `-i` case-insensitive, `-l` filenames only, `-c` counts |
| `find [<dir>/] "<glob>"` | Find files by glob; takes the same sort flags as `ls` |
| `wc <file>` | Line, word and character counts |
| `stat <file>` | File metadata |

One pipeline per call, so commands compose: `grep "auth" | head -5`, `grep -l "TODO" docs/`, `find docs/ "*.md" | head -10`. Files can be named by path relative to the knowledge base root (`docs/api/auth.md`), by filename (`auth.md`, which errors as ambiguous when the name exists in several places) or by the file ID returned by `ls`, `find` or `grep`. Listings are sorted by path unless `-t`, `-S` or `-r` is given, so `ls -tr` is oldest first, and `ls -a -t | head -20` answers "what changed lately".

With nothing attached, `ls` lists the knowledge bases the user can read. With knowledge attached, it lists only those, followed by attached single files under **Attached Files**. Notes never appear. An attached note is read with `manage_note` (`view`) or found with `query_knowledge_files`, and with only notes attached `ls` answers `No knowledge bases found.` Files the user cannot read are left out. One command returns at most 30,000 characters ([`KB_EXEC_MAX_OUTPUT_CHARS`](/reference/env-configuration#kb_exec_max_output_chars)) for the whole pipeline, and the model is told to narrow it. A `grep` across more than 200 files ([`KB_EXEC_MAX_GREP_FILES`](/reference/env-configuration#kb_exec_max_grep_files)) is refused with a prompt to scope it, and `grep` returns at most 50 lines. `kb_exec` is the only tool that fully reflects the directory structure created in the UI.

To steer the model per knowledge base, name the bases and the tool to favour in the system prompt. Prose and PDFs suit `query_knowledge_files`, which matches meaning even over imperfect extracted text. Code, configs and logs suit `kb_exec`, which pulls exact lines. For example: "Two knowledge bases are attached. Handbook is PDF documentation: use query_knowledge_files for questions about it. Codebase is source files: use kb_exec (grep, cat, ls) to find and read exact code." Without `kb_exec`, the same split applies between `query_knowledge_files` and `grep_knowledge_files`.

### Knowledge tool parameters

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `list_knowledge` | `knowledge_id` (optional, pages into one base's files), `skip` (default 0), `count` (default 50, at most 200) | `{knowledge_bases: [{id, name, description, file_count, files: [{id, filename}]}], files: [{id, filename, updated_at}], notes: [{id, title}]}`; with `knowledge_id`, the base also carries `files_skip`, `files_count`, `files_total` and `has_more` |
| `query_knowledge_bases` | `query` (required), `count` (default 5) | Array of `{id, name, description}` by similarity |
| `search_knowledge_bases` | `query` (default empty, which lists accessible bases), `count` (default 5), `skip` (default 0) | Array of `{id, name, description, file_count}` |
| `query_knowledge_files` | `query` (required), `knowledge_ids` (optional; picks the bases when nothing is attached, otherwise the attached set is searched), `count` (default 5) | Array of chunks like `{content, source, file_id, distance?}`; note hits include `{note_id, type: "note"}` |
| `search_knowledge_files` | `query` (default empty, which lists all files), `knowledge_id` (optional), `count` (default 5), `skip` (default 0) | Array of `{id, filename, knowledge_id, knowledge_name}` |
| `grep_knowledge_files` | `pattern` (required; regex detected automatically), `file_id` (optional, one file), `case_insensitive` (default false), `count_only` (default false) | Matching lines with file IDs, filenames and line numbers, capped at 50 by default |
| `view_file` | `file_id` (required), `offset` (default 0), `max_chars` (default 10000, cap 100000), `line_numbers` (default false), `start_line` / `end_line` (optional; override `offset`/`max_chars`) | `{id, filename, content, updated_at, created_at}`, plus `knowledge_id` and `knowledge_name` when an accessible base contains the file, `truncated`, `total_chars` and `next_offset` when paged, or `total_lines`, `showing_lines` and `next_start_line` in line mode |
| `display_file` | `path` (required; a file ID or `/api/v1/files/<file_id>/content`), `page` (optional; 1-based page or slide for PDF, DOCX and PPTX previews) | `{type, source, exists, displayed, path, name, content_type}`; the file shows inline in the chat |
| `kb_exec` | `command` (required): one of the commands above, optionally piped | Plain text output |

## Files attached to the chat {#files}

The **Files** category is the agentic alternative to putting an uploaded file's text into the prompt. It is injected only while the chat has attachments, the model's **File Upload** capability is on with **Preload files** off, and the user has the `chat.file_upload` permission. With **Preload files** on, the content is already in the conversation. Turning **Preload files** off also keeps the prompt prefix cacheable, see [Prompt caching](/features/models/prompt-caching). It covers files attached to the conversation, not knowledge bases.

The model works the files like a knowledge base: `list_chat_files` to see what is there, `query_chat_files` for meaning, `grep_chat_files` for literal strings, `view_file` to read a passage. Chunks from `query_chat_files` render as citations. Each file is re-checked against the user's access before it is read.

| Tool | What it does |
| :--- | :--- |
| `list_chat_files` | List the chat's files with ID, filename, content type and size |
| `query_chat_files` | Semantic search across the attached files, or one file by ID, returning cited chunks |
| `grep_chat_files` | Exact text or regex search, returning lines with file IDs and line numbers, or per-file counts. Capped at 50 matches ([`KNOWLEDGE_GREP_MAX_MATCHES`](/reference/env-configuration#knowledge_grep_max_matches)) |
| `view_file` | Read one attached file, same parameters and limits as for knowledge |
| `display_file` | Show an attached file inline in the chat |

## Images and video

`generate_image` needs image generation or image editing enabled, the model's **Image Generation** capability and category, the user's `features.image_generation` permission, and the per-chat **Image Generation** toggle. Generation needs `ENABLE_IMAGE_GENERATION` and editing `ENABLE_IMAGE_EDIT`. `generate_video` has the same gates under **Video Generation** and needs `ENABLE_VIDEO_GENERATION`. See [Images](/features/images/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `generate_image`: generate an image from a prompt, or edit source images | `prompt` (required), `size` (optional, `WIDTHxHEIGHT` such as `1536x1024`; omit for the default), `image_urls` (source image URLs, or absolute machine paths up to 50 MiB each). `image_urls` is offered when editing is enabled and required when generation is disabled | `{status, message, images}`, shown automatically. With a machine selected, each image also carries `machine_path` |
| `generate_video`: generate a video from a prompt, optionally from reference images, videos and audio | `prompt` (required), `seconds` (optional), `size` (optional), `image_urls` (optional list of URLs or absolute machine paths up to 50 MiB each), `video_urls` (optional list of reference video URLs or absolute machine paths up to 50 MiB each), `audio_urls` (optional list of reference audio URLs or absolute machine paths up to 50 MiB each) | `{status, message, videos}`, shown in the chat. With a machine selected, each video also carries `machine_path` |

## Code interpreter

On when the code interpreter is enabled ([`ENABLE_CODE_INTERPRETER`](/reference/env-configuration#enable_code_interpreter), on by default), the model has the capability, the user has `features.code_interpreter` and the per-chat **Code Interpreter** toggle is on. See [Code Execution & Artifacts](/features/chat/code-execution#code-interpreter).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `execute_code`: run code in a sandbox | `code` (required) | `{status, stdout, stderr, result}` |

## Programmatic tool calling {#programmatic-tool-calling}

Added for every model and user once an administrator turns on [Programmatic Tool Calling](/features/tools/#programmatic-tool-calling), in Native mode with **Builtin Tools** on. No category of its own. A program may make at most 500 tool calls one after another.

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `run_program`: run a short Python program that calls the chat's other tools | `code` (required), Python where each tool is called as `await tools["name"](argument=value)` | `{status, stdout, stderr, result}` |

## Memory

Needs Memory turned on for the instance and in **Settings > Personalization > Memory**, the model's **Memory** capability and category and the user's `features.memories` permission. Subagents and internal runs do not get `update_memory`. See [Memory](/features/memory/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_memories`: search the user's memories | `query` (default `""`), `count` (default 5), `type` (default `all`), `path`, `memory_id` | Array of `{id, type, path, content, created_at, updated_at}` |
| `list_memory_paths`: list the paths memories are filed under | `query` (default `""`), `count` (default 100), `type` (default `all`) | The paths |
| `read_memory_path`: read the memories under one path | `path` (required), `count` (default 50), `type` (default `all`), `include_children` (default `true`) | The memories under that path |
| `list_memories`: the memories the chat can use, the user's plus the folder's in a folder chat | None | Array of `{id, type, path, content, created_at, updated_at}` |
| `update_memory`: apply a batch of changes | `operations` (required; `add`, `replace`, `move` or `remove` entries). Omitting `path` on `replace` keeps the saved path, and an empty `path` clears it | Per-operation results |

## Notes {#notes}

Needs `ENABLE_NOTES`, the model's **Notes** category (skipped in a note chat) and the user's `features.notes` permission. The tools are offered in every chat, attached knowledge or not. Reading reaches notes the user can read, and `manage_note` also needs write access for updates. When a note is attached as knowledge while the **Notes** tools are unavailable (for example when the **Notes** category, `ENABLE_NOTES` or `features.notes` is off), `manage_note` is limited to `view` and other methods return a `read_only` error. See [Notes](/features/notes/#agentic-note-management).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_notes`: search the user's notes by title and content | `query` (required), `count` (default 5), `start_timestamp`, `end_timestamp` (Unix seconds, on `updated_at`) | Array of `{id, title, snippet, page_id, page_title, url, updated_at}`, with snippet and link from the best matching page |
| `manage_note`: view a note, create a standalone note or update one existing page | See below | See below |

Parameters for `manage_note`:

- `method` (required): `view`, `create` or `update`.
- `note_id`: required on `view` and `update`.
- `page_id`: optional on `view` to read one page, required on `update` for notes with several pages.
- `title`: required on `create`, optional on `update`.
- `content`: required with `title` on `create`, or the full replacement Markdown on `update`.
- `operations`: optional partial edits on `update`.
- `folder`: for `create`, defaults to `true` to place the note in a saved chat's writable folder where folder members can read it. Set `false` to keep it private outside the folder.
- `open`: optional boolean to open the note beside the chat. `create` and `update` open it unless `false`, and `view` opens it only when `true`.

`manage_note` creates standalone notes and updates existing pages only. Use the note editor to add, rename or delete pages. The model must read the target page with `manage_note` (`method` set to `view`) earlier in the same reply before updating it. An edit to a page that changed since that read is refused. Passing whole `content` replaces the entire page, so anything left out is gone. Passing `replace_text` operations changes only part of the page. Each operation names the text to change in one of two ways:

- **By text:** `{"action": "replace_text", "find", "content", "occurrence", "replace_all"}`. `find` is literal and case sensitive. With several matches, `occurrence` picks one (0-based) and `replace_all: true` replaces all. With neither, nothing changes and the error lists every match.
- **By position:** `{"action": "replace_text", "start", "end", "content", "expected"}`. `start` and `end` are zero-based character offsets into the original Markdown from `manage_note` (`view`), end exclusive. Ranges in one request must not overlap, and every operation uses the original offsets even if an earlier one changes the length. The optional `expected` holds the current text of that range, and a mismatch rejects the edit. `replace_range` is a deprecated alias of this form.

`{"action": "replace", "content": ...}` replaces the whole page. To change `red blue` to `green navy`:

```json
[
  {"action": "replace_text", "start": 0, "end": 3, "expected": "red", "content": "green"},
  {"action": "replace_text", "start": 4, "end": 8, "expected": "blue", "content": "navy"}
]
```

On `view`, `manage_note` returns `{id, title, content, page_id, page_title, pages: [{id, title, parent_id}], properties, links, backlinks, updated_at, created_at}`. On a multi-page note without `page_id`, `content` holds every page under its own heading. On `create`, it returns `{status: "success", id, title, folder_id, created_at}`. On `update`, it returns `{status: "success", id, page_id, title, updated_at, applied_operation_count, applied_ranges}`. Errors carry a machine-readable `code`, including `not_found`, `page_not_found` (on `update`), `read_only`, `write_access_denied`, `read_required` (the page was not read with `manage_note` earlier in the same reply), `page_conflict` (no `page_id` on a note with several pages, the page is gone, or it changed since it was read), `text_not_found`, `ambiguous_match`, `invalid_find`, `invalid_occurrence`, `invalid_range`, `range_out_of_bounds`, `expected_mismatch`, `overlapping_operations` and `content_required`. An `ambiguous_match` error carries `matches`, each with `start`, `end` and `context` (the match with up to 50 characters either side).

## Chat history

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_chats`: text search across chat titles and messages, skipping the current chat. All words must match, in any order, with exact phrases ranked first | `query` (default `""`, lists recent chats), `count` (default 5), `start_timestamp`, `end_timestamp` (Unix seconds, on `updated_at`) | Array of `{id, title, snippet, updated_at}`. `snippet` is `Title match: <title>` when only the title matched |
| `view_chat`: read a chat's messages by ID | `chat_id` (required) | `{id, title, messages: [{role, content}], updated_at, created_at}`. With [`VIEW_CHAT_MAX_CHARS`](/reference/env-configuration#view_chat_max_chars) set, the newest messages up to that size, plus `truncated: true`, `total_messages` and `returned_messages` |

## Users

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_users`: look up users by name or email. The model can mention a found user, and each mentioned user who can see the chat gets an [inbox](/features/chat/#inbox) notification that opens the chat at that reply | `query` (required), `count` (default 5, at most 20) | Array of `{id, name, email, mention}`. The model copies `mention` into its reply |

## Channels

Needs `ENABLE_CHANNELS` and `features.channels`. See [Channels](/features/channels/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_channels`: find accessible channels by name or description | `query` (required), `count` (default 5) | Array of `{id, name, description, type}` |
| `search_channel_messages`: search messages in accessible channels | `query` (required), `count` (default 10), `start_timestamp`, `end_timestamp` | Array of `{channel_id, channel_name, message_id, content_snippet, is_thread_reply, parent_id, created_at}` |
| `view_channel_message`: view a message; a thread's first message includes its replies in order | `message_id` (required) | `{id, channel_id, channel_name, content, user_id, is_thread_reply, parent_id, reply_count, created_at, updated_at}`, plus `user_name` when available and `replies` |

## To-dos

Needs a saved chat, since the checklist is stored on it. Not available in a temporary chat.

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `write_todos`: create or update the chat's checklist; each call replaces the whole list | `todos` (required): every item, each with `content`, optional `id` and `status` (`pending`, `in_progress`, `completed` or `cancelled`; default `pending`) | `{todos: [...], summary: {total, pending, in_progress, completed, cancelled}}` |

## Tasks

Needs [`ENABLE_TASKS`](/reference/env-configuration#enable_tasks), folders enabled and `features.folders`. See [folder tasks](/features/folders/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_tasks`: search tasks the user can open by title or number such as `#12` | `query` (optional), `folder` (optional name; empty searches the chat's folder, or every folder outside one), `status` (`backlog`, `todo`, `in_progress`, `waiting`, `done` or `canceled`), `assignee` (`me`, `none` for unassigned or the name or email of an active editor or an archived user with tasks in that folder, which needs `folder` outside a folder chat), `tag`, `count` (default 10, at most 50) | Array of `{number, folder, title, status, priority, assignee, due_date, tags, url}` |
| `manage_task`: view, create or update a task; without a number, view and update use the task the chat was started from | `method` (required: `view`, `create` or `update`), `number` (optional), `folder` (optional name; empty means the chat's folder), `task` (`title`, `description`, `status`, `priority` (`urgent`, `high`, `medium` or `low`), `assignee` (an active editor's name or email, or `me`), `due_date` (`YYYY-MM-DD`), comma-separated `tags`). Create needs a title and a writable folder. Updates change only given fields, and an empty value clears description, priority, assignee, due date or tags | The task summary; view adds `description` |

## Canvas

Needs `ENABLE_CANVAS` (on by default), the model's **Canvas** category and `features.canvas`. Reading (`view` and `screenshot`) needs read access, updating needs write access and deleting needs owner or admin access. See [Canvas](/features/canvas/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_canvases`: find accessible canvases by title or text | `query` (default `""`, lists most recently changed), `count` (default 10, at most 50) | Array of `{id, title, url, updated_at}` |
| `manage_canvas`: view, screenshot, create, update or delete a canvas | `method` (required, `view`, `screenshot`, `create`, `update` or `delete`), `id` (required except on `create`), `title` (required on `create`, renames on `update`), `operations` (optional element list for `create` or `update`, applied all or none, with `mermaid`, `add_node`, `add_edge`, `draw`, `update`, `remove`, `clear` and `layout`), `ids` (optional element IDs: for `screenshot`, the area to show close up; for `view`, also the page of each listed HTML node), `folder` (for `create`, default `true`, places it in a saved chat's writable folder where members can see it, `false` keeps it private), `open` (optional boolean to open beside the chat, where `create` and `update` open unless `false` and `view` opens only when `true`) | `view` returns nodes, edges, changes since the last view, selected IDs and comments. `screenshot` returns an image, exact while open in the browser or drawn from saved data with a note otherwise. `create` and `update` return `{status, id, title, applied}`. `delete` returns `{status, id}` |

## Artifacts

Needs `ENABLE_ARTIFACTS` (on by default), the model's **Artifacts** category and `features.artifacts`. Viewing needs read access, updating needs write access and deleting needs owner or admin access. Every change to the title, files or tools saves a version and returns a conflict error if another save finishes while the update is running. State updates replace keys without creating a version. See [Artifacts](/features/artifacts/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_artifacts`: find accessible artifacts (saved pages and small apps) by title | `query` (default `""`, lists most recently changed), `count` (default 10, at most 50) | Array of `{id, title, url, updated_at}` |
| `manage_artifact`: view, create, update or delete an artifact | `method` (required, `view`, `create`, `update` or `delete`), `id` (required except on `create`), `title` (required on `create`, renames on `update`), `operations` (file list for `create` or `update`, must include `index.html` on `create`, optional on `update`, applied all or none, with `put`, `edit` and `delete`), `tools` (optional list of `connector.tool` names the page may call, replaces the previous list), `state` (optional key-value data saved with the artifact, where `null` removes a key), `path` (for `view`, returns one UTF-8 text file), `commit_message` (optional history note), `folder` (for `create`, default `true`, places it in a saved chat's writable folder where members can see it, `false` keeps it private), `open` (optional boolean to open beside the chat, where `create` and `update` open unless `false` and `view` opens only when `true`) | `view` returns `{status, id, title, files, tools, state}`, or the file text when `path` is set. `create` and `update` return `{status, id, title, files, tools}`. `delete` returns `{status, id}` |

## Automations

Needs `ENABLE_AUTOMATIONS` and `features.automations`. See [Automations](/features/automations/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `manage_automation`: view, create, update, pause, resume or delete an automation. A new code action runs once as a preview, and nothing is saved if it fails. Deleting removes its run history | `method` (required: `view`, `create`, `update` or `delete`), `id` (required for `delete`, and for `view` or `update` outside an automation run), `automation` (`name`, `action`, `triggers`, `folder`, `expires_at`, `next_run_at`, `is_active`). Create needs `name` and `action`: a prompt `{type: "prompt", prompt, new_chat}` or code `{type: "code", code, args, new_chat}`. `triggers` holds `{rrule}` schedules in the user's local time; omit it for manual runs. `folder` is a boolean (defaults to `true` on `create` to file the automation and its runs in a saved chat's writable folder where members can read them, `false` keeps it outside any folder, omit on `update` to keep it in place). `expires_at` takes a duration such as `8h` or an RFC 3339 time with a timezone. On update, `is_active` pauses or resumes, an empty `expires_at` removes expiry, and `triggers: []` removes schedules while keeping a webhook | `view` returns the automation with its full action (prompt or code) and schedule triggers. `create` and `update` return the automation and its next runs, and a new code action also returns its preview. `delete` returns a status and message |
| `list_automations`: list the user's automations | `status` (optional, `active` or `paused`), `folder_id` (optional, one of the user's folders; empty lists all), `count` (default 10) | `{automations: [{id, name, folder_id, action_type, snippet, model_id, target, schedules, webhook, is_active, last_run_at, next_runs}], total}` |

## Calendar

Needs `ENABLE_CALENDAR` and `features.calendar`. See [Calendar](/features/calendar/).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `list_calendars`: the calendars the user can see, including shared ones | None | `{calendars: [{id, name, color, is_default, writable}]}` |
| `search_calendar_events`: search events by text and date range. With `start` or `end`, a repeating event is listed once per occurrence in the range, and a text-only search lists the series once | `query` (optional), `start` and `end` (optional datetime strings such as `"2026-04-20 00:00"`), `count` (default 10) | `{events: [{id, calendar_id, title, description, start, end, rrule, all_day, location, color, is_cancelled}], total}` |
| `manage_calendar_event`: create, update or delete an event or reminder. A change to a repeating event applies to the whole series. Deletion is permanent | `method` (required: `create`, `update` or `delete`), `id` (for update or delete), `event` (`title`, `start`, `end`, `description`, `calendar_id`, `all_day`, `location`, `reminder_minutes`, `rrule`, `is_cancelled`). Create needs `title` and `start`; `calendar_id` defaults to the user's default calendar, and setting it on `update` moves the event to another calendar the user can write to. `all_day` defaults to false, a timed event without `end` lasts one hour, and `reminder_minutes` defaults to 10 (`0` at the event time, `-1` none). Use an RFC 5545 `rrule` such as `FREQ=WEEKLY;BYDAY=MO,WE`; an empty value stops a repeat | Event details, or a status and message on deletion |

## Skills

The model sees the skills the user can read and loads one on demand. Selected skills load before it answers. `update_skill_files` is offered when workspace skills are in play, and `create_skill` needs the user's workspace skills permission. Without the skill tools, selected skills are injected up to their first 100,000 characters. See [Skills](/features/skills/#skill-tools).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `view_skill`: load a skill's `SKILL.md` and file list | `id` (required) | `{id, name, content, next_offset, files: [{path, size, encoding}]}`, plus `notice` when the file list was shortened. `content` holds the whole `SKILL.md` up to the **Skill Read Limit** (20,000 characters by default); a longer one returns its first **Skill Preview Length** characters (5,000 by default) with `next_offset`. A terminal skill returns `{name, description, directory, content, next_offset, resources}` |
| `read_skill_file`: read one file, paging through long text | `id` (required), `path` (required), `offset` (default 0), `max_chars` (default 10000, at most the **Skill Read Limit**) | `{path, content, next_offset}`; for a binary file `{path, size, encoding, url}`. A terminal skill supports `path: "SKILL.md"` only |
| `grep_skill_files`: search a skill's text files and return excerpts | `id` (required), `pattern` (required; literal or RE2 regex, detected automatically, up to 4,096 characters), `path` (optional, one file), `case_insensitive` (default true), `max_results` (default 10, 1 to 30) | `{matches: [{path, offset, match_length, section, section_offset, excerpt}], total_matches, truncated}`, at most 6,000 characters, plus `notice`, `omitted_matches` and `omitted_matches_truncated` when excerpts were left out. Never creates a version |
| `update_skill_files`: save writes, moves and deletes to a skill the user can edit, as a new version (text only) | `id` (required), `operations` (required; `{op: "put", path, content}`, `{op: "move", path, destination}` or `{op: "delete", path}`), `commit_message` (optional) | `{id}`, or `{error: {code: "version_conflict", message}}` when the skill changed since it was read |
| `create_skill`: create a private skill | `id`, `name`, `content` (all required; `content` is the full `SKILL.md` with `name` and `description` frontmatter), `files` (optional `{path, content}` text files), `commit_message` (optional) | `{id, url}` |

## Tool creation {#tool-creation}

Needs [`ENABLE_TOOLS`](/reference/env-configuration#enable_tools) and the user's **Tools Access** permission. Saving runs the module on the server like any [workspace tool](/features/tools/#install-a-tool), unless the [Tool Sandbox](/features/tools/#tool-sandbox) is on.

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `manage_tool`: create a private Python workspace tool, or view and update one you can edit | `method` (required, `view`, `create` or `update`), `id` (required toolkit ID, lowercase Python identifier on `create`, workspace tools only), `tool` (object with `name` and `content`, required on `create`, and optional `description`, where only given fields change on `update`), `commit_message` (optional note on `update`) | `view` returns `{id, tool: {name, description, content}}`. `create` and `update` return `{id, url}`, or `{error}` |

Viewing or updating needs write access to the tool. If the tool changes after `view`, the update is rejected until it is viewed again.

## Model creation

Needs the user's **Models Access** permission.

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `manage_model`: view, create or update a workspace model | `method` (`view`, `create` or `update`), `id` (omit on view or update for the current model), `model` (fields to set), `commit_message` (optional on update) | View returns the model's fields. Create and update return its ID and editor URL, and create also a chat URL |

`manage_model` can create a private model with an ID, name and system prompt, and update the fields given, including tools, skills and knowledge. Lists replace the previous lists. Viewing or updating needs write access, and a model that changed after it was viewed must be viewed again before updating.

## Time

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `get_current_timestamp`: current UTC time and ISO date, optionally shifted | `days_ago`, `weeks_ago`, `months_ago`, `years_ago` (all default 0) | `{current_timestamp, current_iso, calculated_timestamp, calculated_iso}`; with a valid profile timezone also `user_local_iso`, `calculated_local_iso` and `user_timezone` |

## Ask user

Not given to sub-agents, and not available in channels, which have no browser tab to ask in. In a saved chat the pending question is stored on the message and survives a reload. In a [temporary chat](/features/chat/#temporary-chat) it opens as a live dialog. Questions never need [tool approval](/features/tools/#tool-approval).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `ask_user`: pause the reply and put a question card above the message box. It must be the only tool call in its turn, once per turn | `questions` (required, 1 to 3 `{id, header, question, options}` with 2 to 3 `{label, description}` options and an optional per-question `allow_other`), `allow_other` (default `true`), `timeout_ms` (default `120000`, accepts 60000 to 240000 and falls back to `120000` outside that range) | `{status: "answered", answers}` keyed by question ID, or `{status: "cancelled", answers: {}}` on timeout. Dismissing the card returns a rejection error |

## Sub-agents

Needs [`ENABLE_SUBAGENTS`](/reference/env-configuration#enable_subagents) (off by default) and `features.subagents`. This category also gates `timer`. Sub-agents themselves get neither `delegate_task` nor `timer`, and temporary chats get none of these tools. See [Sub-agents](/features/chat/agent-tools#sub-agents) and [Timers](/features/chat/agent-tools#timers).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `delegate_task`: hand a focused task to a parallel sub-agent with the same tools | `task` (required), `context` (optional decisions, findings or paths), `file_ids` (optional attachments from the parent chat; the sub-agent otherwise gets no files, and an ID not attached to the parent fails the call), `background` (default `true`, set `false` to wait for the result before finishing this reply), `model_id` (optional; one of the model's sub-agent models, offered only when some are set), `title` (optional, 3 to 6 words) | In a saved chat with `background` set to `true`, `{status: "dispatched", delegation_id, subagent_chat_id, mode, task}`, with the result posted into the chat later. With `background` set to `false`, or in a channel or automation run, the final answer as text, cut at [`SUBAGENTS_MAX_OUTPUT`](/reference/env-configuration#subagents_max_output). Errors come back as `Error: ...` |
| `send_message`: send a message to another of the user's chats, such as a sub-agent or the parent (saved chats only) | `chat_id` (required), `message` (required) | `Sent.`, or `Error: ...` when the chat is missing, is the current chat or is waiting for the user |
| `timer`: set a one-shot timer that sends a prompt back into this chat | `prompt` (required), `at` (required; `10s`, `5m`, `1h`, `2d`, `+10s`, `in 10 seconds`, or an RFC 3339 time that must carry a timezone; in the future), `cancel_on` (optional: `chat.read`, `chat.user_message`) | `{"status": "set", "at": "<RFC 3339 UTC>", "cancel_on": [...]}` as a JSON string, or a plain `Error: ...` |

## Notifications

Needs [`ENABLE_USER_WEBHOOKS`](/reference/env-configuration#enable_user_webhooks) (off by default) and `features.webhooks`. See [Notifications](/features/chat/#notifications).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `notify`: send a notification to one of the user's webhook targets | `message` (required), `target` (optional target ID; empty uses the default), `title` (optional) | `Notification sent to {target_id}.` or `Notification failed: {reason}` |

## Visualizations

Off by default per model. See [Visualizations](/features/chat/code-execution#visualizations).

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `render_visualization`: draw an interactive chart, diagram, calculator or explainer inline | `title` (required, 1 to 160 characters), `html` (required; HTML, SVG, CSS and JavaScript up to 256 KiB), `libraries` (optional; `["chartjs"]` for Chart.js) | `{status: "accepted"}`, or `{error}` |

## Voice avatar {#voice-avatar}

Only during a [voice call](/features/voice/voice-mode#animations-and-gestures) with a model whose [voice avatar](/features/voice/voice-mode#voice-avatars) has named gestures, for users with the **Allow Call** permission. No category of its own.

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `play_animation`: play one of the avatar's gestures on the call screen | `name` (required) | In a Realtime call the voice model plays gestures, so the chat model gets `unavailable` |

## Tool Search {#tool-search}

Added when [Tool Search](/features/tools/#tool-search) is on and at least one tool is deferred in the request, even with the model's **Builtin Tools** capability off. No category of its own.

| Tool | Parameters | Returns |
| :--- | :--- | :--- |
| `search_tools`: find deferred tools and return their full definitions | `query` (required; keywords or an exact name), `count` (default 5, at most 20) | `{"tools": [...]}`, `{"tools": [], "message": ...}` when nothing matches, or `{"error": ...}` when the engine fails |
| `call_tool`: run one or more tools found with `search_tools` | `calls` (required; `{tool_name, params}` entries, `params` being the arguments as a JSON-encoded object string, `"{}"` for none) | `{"results": [{tool_name, status, output}]}` in order, or `Error: ...` when malformed. An unavailable tool gets an `Error: ...` in its entry |

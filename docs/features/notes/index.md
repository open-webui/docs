---
sidebar_position: 2
title: "Notes"
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

# Notes

<ThemedImage
  alt="Notes: a notepad with its top sheet lifted"
  sources={{
    light: useBaseUrl('/images/banners/notes-light.svg'),
    dark: useBaseUrl('/images/banners/notes-dark.svg'),
  }}
  style={{ width: '100%', margin: '0.25rem 0 1.75rem' }}
/>

**Write, think, and refine with AI by your side.**

You search, you discover, you synthesize. Notes is where that becomes lasting knowledge. It's a dedicated workspace for content that lives outside of any single conversation: drafts, cheat sheets, research findings, project briefs. Things you build up over time, refine with AI, and inject into future chats as context.

Unlike standard chats, which are linear and ephemeral, Notes are persistent documents you can return to, edit, and share. Unlike [knowledge bases](/features/workspace/knowledge), which use vector search to find relevant chunks, a note reaches the model as its full text, giving you precise control over what the AI sees.

---

## Why Notes?

![The notes list](/images/features/notes/notes-list.png)

### AI-assisted writing, built in

Use the chat docked at the bottom of the note to brainstorm, critique, expand or rewrite your content without leaving the editor. It is the full chat interface, so you keep the model picker, tools and attachments, and you can hold several separate conversations per note. Highlight a passage first and the model rewrites just that part, in place.

### Precise context injection

When you attach a Note to a chat, the AI reads the entire document, word for word. No chunking, no vector search, no guessing. You control exactly what the model sees.

### Persistent, not disposable

Notes exist outside of chats. Write a coding reference, refine it over weeks, and attach it to any conversation whenever you need it.

### AI can read and write your notes

With [native function calling](/features/extensibility/plugin/tools#tool-calling-modes-default-vs-native) enabled, models can search, read, create, and update your notes autonomously, turning Notes into a dynamic long-term memory.

---

## Key Features

| | |
| :--- | :--- |
| **Rich editor** | Markdown and Rich Text with a floating formatting toolbar |
| **AI Enhance** | Ask the note's chat to rewrite or improve selected text in place |
| **Docked chat** | The full chat interface at the bottom of the note, with as many conversations per note as you want |
| **Context injection** | Attach notes to any chat for full-fidelity context |
| **Pages** | Split a note into pages and subpages |
| **Attachments** | Files sit as blocks inside the page where you added them |
| **Tags** | Tag notes in the notes list with the same tags as your chats, then filter the list by tag or show untagged notes |
| **Folders** | Keep notes in a [folder](/features/chat-conversations/chat-features/conversation-organization#notes) next to that project's chats |
| **Pin to sidebar** | Pin frequently used notes for quick access from the sidebar |
| **Agentic access** | Models can search, read, and update notes autonomously |
| **Export** | Download as `.txt`, `.md`, or `.pdf` |

---

## The Editor

Notes uses a context-aware **floating toolbar** for formatting:

* **Click on empty space** to start new headers, lists, or task lists
* **Double-click text** to apply bold, italic, underline, strikethrough, or inline code
* **Drag-and-drop** list items to reorder
* **Drag the handle** (⋮⋮) beside any top-level block to move it, or click it for **Move up** and **Move down**

The top bar shows real-time **word and character counts**. The note's chat input records audio like the [chat input](/features/chat-conversations/chat-features). If you can edit the note, the recording is saved to it as soon as it is uploaded, and its transcription finishes on the server.

:::info Rich Text in Chats
This editor can also be enabled for standard chats: **Settings > Preferences > Rich Text Input for Chat** and **Show Formatting Toolbar**.
:::

---

## Pages

A note holds pages, and each page can hold subpages. Click the open page's title at the top of the editor to show the **Pages** panel. On screens at least 768 px wide it opens beside the note, and on narrower ones over it.

* **Add page** adds a top-level page, and the **+** next to a page adds a subpage
* Drag a page to reorder it or to nest it inside another page
* Each page's **⋯** menu offers **Add subpage**, **Rename page**, **Move up**, **Move down**, **Move page…** (pick a parent page or **Top level**; its subpages move along), **Copy page link**, **Download page** and **Delete page**

Deleting a page moves its subpages up one level. The first page cannot be moved or deleted. A page link opens the note on that page, and search results and note links open the page that matches.

---

## AI Integration

The note's chat is docked at the bottom of the note, and its input is always there. Everything the AI does to a note runs through that chat, and it works on the page you have open.

### Enhance

Rewriting happens in the chat, there is no separate **Enhance** button. Select the passage you want reworked, then either say what you want in the chat input or expand the chat and use the **Rewrite the selected text.** suggestion. The model rewrites the note in place through `replace_note_content`, and the change appears in the editor as it happens. Leave nothing selected to talk about the whole note.

### Docked Chat

The chat sits at the bottom center of the note on every screen size. Collapsed, it shows only the chat input, with a small arrow and the conversation's title above it (**Chat** while the note has no conversation yet). Click that title to expand the conversation. It opens above the input and covers the lower part of the note, up to 60% of the window's height. Sending a message expands it too. The **Collapse** arrow at the top right of the conversation shrinks it back to the input. A note always opens with its chat collapsed.

It is the same component as a normal chat, so you get the model picker, tool and skill selection, file attachments, web search and the rest of the chat input. Ask the AI to summarize, extract data, critique or rewrite specific sections.

**Voice mode** is the exception. Its button is not offered in a note's chat, so use a normal chat for a hands-free voice conversation. Dictation still works, from the microphone button in the chat input.

**Insert a response into the note.** With write access on the note, every assistant response carries an **Insert into note** button that drops that response into the note at the cursor. A read-only collaborator does not get the button. Insertion creates a note version first, so **Undo/Redo** (top right) reverts it.

**Several conversations per note.** The title at the top left of the expanded conversation is a dropdown listing every chat attached to this note. Use it to switch between them, start a new one or delete one. A new conversation is only stored once you send its first message, so opening one and walking away leaves nothing behind. Deleting the last remaining chat leaves a new, empty conversation in its place.

**Suggested prompts.** While an expanded conversation is still empty, four prompts are offered: enhance the note and update it, summarize it, extract action items, rewrite the selected text. They disappear as soon as the conversation has messages.

**Selected text is passed along.** If you have text selected in the note, that selection is appended to whatever you send as the target for a rewrite. Selecting nothing sends the message on its own.

:::info How the model actually sees the note

The note is not pasted into the conversation. The chat carries a system prompt with the note's id, each message names the page you have open, and the model reads the page with `view_note` and edits it with `replace_note_content`. Edits land in the editor as the model makes them, without a reload.

Two consequences. A model that cannot call tools will not see the note content at all. And builtin tools behave differently in this chat than anywhere else: the note tools are always injected, and the whole builtin-tool surface is force-enabled even for models an administrator configured without it. See [Builtin tools in a note-attached chat](/features/extensibility/plugin/tools#tool-reference).


:::

:::info Note chats are separate from your chat history

Chats opened from a note are internal chats. They do not appear in the sidebar chat list or in search, and they are per user: on a shared note, each collaborator has their own set of conversations and cannot see anyone else's. Read access on the note is enough to open one.

:::

All AI changes are tracked by **Undo/Redo** (top right), so you can always revert.

---

## Using Notes in Chat

1. Go to the **Chat Input** bar
2. Click the **+ (More)** button
3. Open **Attachments** and select **Attach Notes**
4. Choose the note(s) to attach

**Attach Notes** needs Notes enabled and the **Notes** permission.

With the model's **Preload files** capability on, the full content of the note is injected into the conversation. With it off (the default with native function calling), the model reads the note with its knowledge tools, which then search only the attached knowledge. [Scoped access](/features/workspace/knowledge#scoped-access-keeps-things-organized) explains this.

You can also **drag a note straight from the sidebar into the chat** to attach it as a context reference, without opening the menu. The same drag-and-drop works for **chats**, **folders** and **models** from the sidebar.

A note can also go in the **Knowledge** field of a model or a folder, next to knowledge bases and files. See [Attaching knowledge and notes](/features/workspace/knowledge#attaching-knowledge-and-notes).

---

## Agentic Note Management

With [**native function calling**](/features/extensibility/plugin/tools#tool-calling-modes-default-vs-native) enabled, models can work with your notes autonomously. When Notes is enabled for you, these tools come with the model's **Notes** builtin tool category. They are offered in every chat whatever knowledge is attached, and reach every note you can read:

| Tool | What it does |
|------|-------------|
| `search_notes` | Search your notes by title and content |
| `view_note` | Read one page, or the whole note with its list of pages |
| `write_note` | Create a new note |
| `replace_note_content` | Update one page of a note, either replacing it whole or editing part of it in place |

> **You:** Search my "Project X" notes and find the database schema.
>
> **You:** Add a new task to my "Weekly Todo" note to review the PR.

---

## Pinning Notes

Pin important notes to the sidebar for quick access. Pinned notes appear in a dedicated **Notes** folder in the sidebar, just like pinned chats.

### How to pin

* From the **Notes list**: click the **⋯** menu on any note and select **Pin to Sidebar**
* From the **Note editor**: click the **⋯** menu in the top right and select **Pin to Sidebar**

### How to unpin

* From the **sidebar**: hover over the pinned note and click the **✕** button
* From the **Notes list** or **editor**: click the **⋯** menu and select **Unpin**

The sidebar Notes folder only appears when at least one note is pinned and the Notes feature is enabled.

:::info Pins are personal

Pinning a note only affects **your** sidebar: collaborators with access to the same note can pin or unpin it independently without changing what you see. Pinned notes are listed in pin-time order (newest first), and toggling a pin no longer counts as an edit, so it does not bump the note's "Updated" timestamp. Pre-existing pins from before this change are kept for the note's owner only; other users will need to re-pin shared notes they want in their own sidebar.

:::

---

## Management and Sharing

Access management options via the **More (...)** menu in the top right corner.

### Export

* **Plain text (.txt)** or **Plain text (.md)** for raw content
* **PDF document (.pdf)** with the note's text as plain body text and the images pasted into the note (dark mode detected automatically). The `.md` file keeps the formatting as Markdown

**Download** in the **More (...)** menu exports the whole note, with each page under its own heading. **Download page** in a page's **⋯** menu exports that page alone.

### Sharing

**Share** in the **More (...)** menu offers **Copy link** and **Copy to clipboard**. A copied link opens the note only for someone who can already reach it.

Granting that reach is the **Access** button, at the top right beside the **More (...)** menu. It opens the **Access Control** panel, where you set the note's visibility and share it with people and groups at either **Read**, which opens the note and lets them start chats from it while the editor stays read-only, or **Write**, which also allows editing the body and its files. The button needs write access and the **Notes Sharing** permission, and only the owner or an admin can change sharing. The list works the same as [anywhere else in Open WebUI](/features/authentication-access/rbac/groups#resource-access-rbac).

The same panel opens from the **⋯** menu of a note in the Notes list.

Saving a note never changes who it is shared with.

A note in a [shared folder](/features/chat-conversations/chat-features/conversation-organization#sharing-folders) is also open to everyone the folder is shared with, at their folder access. **Read** on the folder lets them read the note, and **Write** lets them edit it.

People with access can work on a note at the same time and see each other's edits as they type, with each person's name shown above their cursor. The top bar shows the avatars of others who have the note open. Click one to jump to their page and cursor. Each user can have up to 20 note pages open for live editing at once, counted across all their browser tabs and devices. With [comments](/features/chat-conversations/chat-features/comments) on, anyone with access can discuss the note or a passage in it.

Pages you open with read access count toward the 20 as well. A page you can edit, opened past the limit, shows an empty editor, and anything you type in it is ignored, so none of it is saved. Switching pages, downloading the note or leaving the page shows `Tab is not connected. Reconnect before leaving this tab.` Close notes you have open in other tabs or on other devices, then reload the page. The server log records `is at the open-document limit. Rejecting join.` for each refused page.

Live editing on one page holds at most 16 MiB of edit history. Past that, your edits still save to the note, but other people with the page open stop receiving them as you type. The server log shows `is invalid or over the size limit. Rejecting update.` To start over, have everyone close the page. The history is cleared when the last person leaves, and the page reopens from the saved note.

Administrators can control sharing via environment variables or the Admin Panel:

* [`USER_PERMISSIONS_NOTES_ALLOW_SHARING`](/reference/env-configuration#user_permissions_notes_allow_sharing) shows the **Access** button and menu entry, and the access list in the **Access Control** panel (default `False`)
* [`USER_PERMISSIONS_NOTES_ALLOW_PUBLIC_SHARING`](/reference/env-configuration#user_permissions_notes_allow_public_sharing) for public links (default `False`)

These can also be configured in **Admin Panel > Users > Groups**, as **Notes Sharing** and **Notes Public Sharing**. Both start off, and the public toggle is only shown once **Notes Sharing** is on. Admins can share notes publicly regardless. See [Permissions](/features/authentication-access/rbac/permissions#2-sharing-permissions).

### Attachments

Files live inside the page where you add them. Drop or paste a file into the editor, or pick **Upload files** in the **More (...)** menu, and it lands at the cursor. Images show inline. Other files become a file block that you can drag, click to open or remove with its **✕**. Adding and removing files needs write access on the note. Anyone with read access to a shared note can open the files attached to it, and the note's chat uses them too. This applies to files the note's owner uploaded, and those files stay read-only for them.

The non-image files on the open page are added as retrieval context on every message you send in a chat opened from this note.

### Formatting

**Formatting** in the **More (...)** menu decides whether the editor formats as you type and paste. It is on, and needs write access to change.

Turn it off and Markdown characters stay as characters, a pasted URL stays text rather than becoming a link, and pasting brings the plain text without the source's styling. Anything already formatted in the note stays formatted, so this changes what happens next instead of stripping what is there.

### Quick creation

* Navigate to `/notes/new` to create a note titled with today's date
* Add [query parameters](/features/chat-conversations/chat-features/url-params#12-new-note): `/notes/new?title=My%20Title&content=Initial%20text`
* Create from the [search window](/features/chat-conversations/chat-features/history-search#searching-your-history) (`Cmd+K` / `Ctrl+K`): open its **Actions** menu (`Cmd+K` / `Ctrl+K` again) and select **Create a new note**, which uses the search text as the note's content
* Import `.md` files by dragging them onto the Notes list

The first three open a **Create a new note** dialog showing the title and content, and the note is created once you confirm.

### View options

**Search Notes** at the top of the list, or the `/` key, searches note titles and text. A match in the text shows the words around it next to the title.

The **Filter** menu, or the `f` key, narrows the list. **Show** picks **All**, **Created by you** or **Shared with you**, **Access** picks **Write** or **Read Only**, and **Tags** filters by tag. Active filters appear as chips above the list, with **Clear filters** to remove them. **Display options** switches the **Layout** between **List** and **Grid** and sets the **Ordering** by **Updated** or **Title**.

**Rename** in a note's **⋯** menu renames it in the list when you can edit it.

The [search window](/features/chat-conversations/chat-features/history-search#searching-your-history) also finds your notes and the notes shared with you, by title and content.

### Quick delete

Hold **Shift** while the Notes list is open and every note's **⋯** menu button turns into a delete button. Clicking it deletes that note straight away, with no menu and no confirmation prompt. It works in both **List** and **Grid** layouts, and holding Shift closes any note menu that is already open. Release Shift, or click away from the window, and the menu button comes back. Without Shift nothing changes: delete still goes through the menu and asks you to confirm. While a button or link you reached with `Tab` has focus, holding Shift does not turn the menu buttons into delete buttons, so `Shift+Tab` moves back through the list as usual.

:::info Admin Visibility
Notes are workspace items. By default (`BYPASS_ADMIN_ACCESS_CONTROL=True`), administrators can see all users' notes. Set `BYPASS_ADMIN_ACCESS_CONTROL` to `False` to restrict this. See [Environment Configuration](/reference/env-configuration#bypass_admin_access_control) for details. To turn Notes off for the whole instance, see [`ENABLE_NOTES`](/reference/env-configuration#enable_notes).
:::

---

## Use Cases

### Living drafts

Draft something in Notes, select the bullet points and ask the note's chat to expand them into paragraphs, then keep a second conversation open for brainstorming titles. The Note is the final product, not just a reference.

### High-fidelity code context

RAG uses vector search, which is probabilistic and might miss a crucial line. Paste specific functions into a Note and attach it so the model sees 100% of your code, exactly as arranged.

### Data sanitization

Paste server logs containing sensitive data into a Note, redact the keys (or ask the note's chat to anonymize the text), then attach the sanitized Note to a chat. This prevents leaking sensitive data into your chat history.

---

## Limitations

### Context window usage

A note reaches the model as its full text. A very large note attached to a model with a small context window may cause the model to lose earlier conversation context.

### Write access

When manually attached, notes are **read-only**. In **Native Mode** with the `replace_note_content` tool enabled, models can modify your notes. Review changes and use **Undo/Redo** if needed.

The tool edits one page. The model must read the page with `view_note` first, and an edit to a page that changed since that read is refused.

The tool has two modes. Passing whole `content` replaces the entire page, so anything the model leaves out is gone. Passing `replace_text` operations changes only part of the page and leaves the rest untouched. Each operation names the text to change in one of two ways:

- **By text.** `find` holds the exact text to replace. The match is literal and case sensitive. If the text appears more than once, `occurrence` picks one match (counting from 0) and `replace_all: true` replaces every match. With neither set, nothing changes and the model gets the positions of all matches to choose from.
- **By position.** `start` and `end` are zero-based character offsets into the original Markdown returned by `view_note`. The end is exclusive and the ranges in one request must not overlap. Use the original offsets for every operation, even if an earlier replacement changes the text length. An optional `expected` field holds the current text of that range, and a mismatch rejects the edit.

For example, to change `red blue` to `green navy`, send these two operations in one request:

```json
[
  {"action": "replace_text", "start": 0, "end": 3, "expected": "red", "content": "green"},
  {"action": "replace_text", "start": 4, "end": 8, "expected": "blue", "content": "navy"}
]
```

The older `replace_range` action still works as an alias of the position form, but it is deprecated. Ask for partial edits explicitly (add a section, change these lines) so the model reaches for these operations.

Notes keep no server-side history. **Undo/Redo** only walks the versions the editor recorded, which happens when you insert a chat response into the note or step through versions, so a tool edit on a note without such versions cannot be undone there. The previous text is still in the chat: the model reads the note with `view_note` before editing, and that tool result stays in the chat message. Expand the tool call in that message to copy the old content back. If the model edits a page you have open, or someone deletes it, a banner also offers your previous text as a download.

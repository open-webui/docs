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

A note is a document that lives outside any chat, such as a draft, a cheat sheet or a project brief. Open **Library > Notes** from the sidebar or the **User Menu** (`/library/notes`). **Library** groups Notes, [Canvas](/features/canvas/) and [Artifacts](/features/artifacts/) on one page. Each note can hold several pages, has its own chat docked at the bottom for AI help and can be attached to any other chat where the model reads its full text when **Preload files** is on.

Notes needs the **Notes** switch in **Settings > Features** (admin section), which is on by default, and for non-admins the **Notes** permission under **Features**. See [Turn Notes on or off](#turn-notes-on-or-off).

![The notes list](/images/features/notes/notes-list.png)

## Create a note {#quick-creation}

- **+** (**New Note**) at the top of the Notes list, or **New Note** in the chat **+** tab menu (with a configurable shortcut).
- **Import txt/md** in the **⋯** (**Actions**) menu next to **New Note**, or drag one or more `.md` and `.txt` files onto the Notes list. Each file becomes a note named after it, and any other file type is skipped with an error.
- Go to `/notes/new` for a note titled with today's date. Add [query parameters](/features/chat/url-parameters#new-note) to prefill it: `/notes/new?title=My%20Title&content=Initial%20text`.
- In the search window (`Cmd+K` / `Ctrl+K`), open its **Actions** menu (`Cmd+K` / `Ctrl+K` again) and select **Create a new note**. The search text becomes the note's content.

The last two open a **Create a new note** dialog showing the title and content, and the note is created once you confirm.

To have a model name the note, click the title, then the sparkle **Generate** button next to it. Only the owner or an admin can change the title in the editor.

## Write and format

The editor formats Markdown as you type, with a floating toolbar:

- Click on empty space to start a heading, a list or a task list.
- Double-click text for bold, italic, underline, strikethrough or inline code.
- Drag list items to reorder them. Drag the handle (⋮⋮) beside a top-level block to move it, or click it for **Move up** and **Move down**.

The top bar shows the word and character counts and **Undo**/**Redo**. In the **⋯** menu (**Note Menu**) at the top right:

- **Formatting** decides whether the editor formats as you type and paste. It is on, and needs write access to change. Turned off, Markdown characters stay as characters, a pasted URL stays plain text, and pasting brings plain text without the source's styling. What is already formatted stays formatted.
- **Markdown** switches the page to its Markdown source for editing as plain text.

The editor also supports collapsible callouts (for example `> [!note]`), inline and block KaTeX math (`$` and `$$`), footnotes (`[^1]`) and inline `#tags` (including nested tags separated by `/`). A `mermaid` code block shows its diagram below the code as you edit. To add structured metadata to a note, select **Add property** in the **⋯** menu, enter a name and click the property name to change its type (needs write access).

**Files.** Drop or paste a file into the editor, or pick **Upload files** in the **⋯** menu, and it lands at the cursor. Images show inline. Other files become a file block that you can drag, click to open or remove with its **✕**. Adding and removing files needs write access. Anyone with read access to a shared note can open the files attached to it, and those files stay read-only for them.

**Audio.** The microphone in the note's chat input records audio as it does in the [chat input](/features/chat/). With write access, the recording is saved to the note as soon as it is uploaded, and its transcription finishes on the server.

The same editor is used for the chat message box while **Rich Text Input for Chat** is on in **Settings > Preferences** (the default), and **Show Formatting Toolbar** there adds the toolbar.

## Split a note into pages

A note holds pages, and each page can hold subpages. Click the open page's title at the top of the editor to show the side panel, which switches between **Pages**, **Outline** and **Links** (**Backlinks** and **Outgoing links**). On screens at least 768 px wide it opens beside the note, and on narrower ones over it.

- **Add page** adds a top-level page, and the **+** next to a page adds a subpage.
- Drag a page to reorder it or to nest it inside another page.
- Each page's **⋯** menu holds **Add subpage**, **Rename page**, **Move up**, **Move down**, **Move page…**, **Copy page link**, **Download page** and **Delete page**.

Deleting a page moves its subpages up one level. The first page cannot be moved or deleted. A page link opens the note on that page, and search results and note links open the page that matches.

### Link notes and explore the graph

Type `[[` to link to a note, page, heading or block. Links track the target's ID, so they keep working if you rename the note or page. Type `![[` to embed a note, page, heading section or block inline.

Open **Graph view** from the **⋯** (**Actions**) menu in the Notes list to browse and search connected pages. Its filter menu shows **Tags**, **Orphans** (on by default) and **Unresolved links**. Inside a note, press `Ctrl+O` (`Cmd+O` on macOS) to open or switch pages, and `Ctrl+P` (`Cmd+P` on macOS) to open the commands palette.

## Get AI help inside a note

The note's chat is docked at the bottom of the note. Everything the AI does to the note runs through that chat, on the page you have open.

The docked chat bar starts compact at the bottom of the note and opens when you hover over it, click or focus it or have a draft. Click the title above the input (**Chat** until the note has a conversation), or send a message, to expand the conversation over the lower part of the note, up to 60% of the window's height. The **Collapse** arrow at its top right shrinks it back. A note always opens with its chat collapsed.

It is the same chat as anywhere else, with the model picker, tools, skills, file attachments and web search. **Voice mode** and forking are not available here: a note's chat has no `/fork` command or **Fork chat** action. Dictation still works from the microphone button.

### Rewrite or enhance part of a note

There is no separate **Enhance** button. Select the passage you want reworked and say what you want in the chat input, or expand an empty conversation and pick one of its four suggestions: **Enhance this note and update it.**, **Summarize this note.**, **Extract action items from this note.** and **Rewrite the selected text.**

Whatever you have selected is appended to your message as the target of the rewrite. With nothing selected the model works on the whole page. The model edits the note in place and the change appears in the editor as it happens. **Undo**/**Redo** (top right) reverts it.

### Put a reply into the note

With write access, every assistant reply carries an **Insert into note** button that drops it into the note at the cursor. Only users with write access see the button.

### Keep several conversations on one note

The title at the top left of the expanded conversation is a dropdown listing every chat on this note. Use it to switch, start a new one or delete one. A new conversation is only stored once you send its first message. Deleting the last one leaves a new, empty conversation in its place.

These chats are kept apart from your chat history. They are per user: on a shared note each collaborator has their own conversations and cannot see anyone else's. Read access on the note is enough to open one. The non-image files on the open page are added as context to every message you send from this chat.

:::info The model reaches the note through tools
The note's chat carries the note's id, each message names the open page, and the model reads and edits the page with `manage_note` (`view`, `create` and `update`). A model that cannot call tools cannot see the note's content at all. In this chat the note tools load even when the model's **Notes** tool category is off (Notes must still be on and you need the **Notes** permission). When a model's **Builtin Tools** capability is off, a note's chat loads only the permitted built-in note tools (`search_notes` and `manage_note`). See [Built-in tools](/features/tools/built-in-tools#notes).
:::

## Use a note in another chat

In the chat input, click **+**, open **Attachments** and select **Attach from Library**, then choose one or more notes (the picker also searches [Canvas](/features/canvas/) and [Artifacts](/features/artifacts/)). Clicking an attached item opens it beside the conversation. You can also drag a note from the sidebar into the chat. **Attach from Library** needs the feature on and its matching permission (such as **Notes** for notes).

What the model gets depends on the model's **Preload files** capability:

- **On**: the full Markdown of every page of the note is added to the conversation, word for word, with no chunking or vector search. It is read from the note when the message is sent.
- **Off** (the default with native function calling): the model reads the note with its knowledge tools, which then search only the attached knowledge. See [Which knowledge can the model search?](/features/knowledge/knowledge-bases#which-knowledge-can-the-model-search).

Attaching a note does not let the model change it. Only the [note tools](#agentic-note-management) can edit notes. A very large note on a model with a small context window can push earlier messages out of the context.

A note can also go in the **Knowledge** field of a model or a folder, next to knowledge bases and files. See [Use a knowledge base in a chat or a model](/features/knowledge/knowledge-bases#use-a-knowledge-base).

## Let models search and edit your notes {#agentic-note-management}

With [native function calling](/features/tools#tool-calling-modes-default-vs-native), the model's **Notes** built-in tool category (on by default) gives it two tools in every chat, whatever is attached.

| Tool | What it does |
|------|-------------|
| `search_notes` | Searches your notes by title and content |
| `manage_note` | Views a note (including pages, properties, links and backlinks), creates a note or replaces or edits part of one page |

They reach every note you can read, and editing needs write access. Ask for partial edits explicitly ("add a section", "change these lines") so the model edits in place. In a saved chat inside a folder you can edit, new notes go into that folder by default unless you ask the model to keep a note private, while notes created in a temporary chat always stay private. Creating or updating a note opens it beside the chat by default, while viewing a note opens it only when asked. Parameters, edit modes and error codes are in the [built-in tools reference](/features/tools/built-in-tools#notes). Turn the **Notes** category off under the model's **Builtin Tools** to limit it to the notes you attach.

**Version history and getting text back.** **Undo**/**Redo** covers your own edits and insertions in the editor. Open **Version history** in the **⋯** menu to preview earlier snapshots and click **Restore** to bring one page back without changing other pages (needs write access, and your current text is saved to history first). Versions save automatically when everyone stops editing a page and before a page is replaced. If the model edits a page you have open, or someone deletes it, a banner also offers your previous text as a download.

## How is a note different from a knowledge base?

| | Note | [Knowledge base](/features/knowledge/knowledge-bases) |
|---|---|---|
| What it holds | Text you write and edit, in pages | Uploaded files, webpages and text, extracted and indexed |
| How the model reads it | The full text, word for word (with **Preload files** on), or through the note tools | Searched with its knowledge tools, returning the matching passages |
| Best for | Context that must arrive complete: a brief, a spec, a few functions of code | Large document collections where only some passages matter |
| Editing | In the editor, by you, collaborators or the model | Files are replaced or corrected, not written in place |

Use a note when the model must see every line, and a knowledge base when there is too much to send whole.

## Organize, find and pin notes

- **Folders.** Keep notes in a [folder](/features/folders/#notes) next to that project's chats. The owner moves a note with **Move** in its **⋯** menu (**Move > No folder** takes it out).
- **Tags.** Tag notes in the Notes list with the same tags as your chats, or write inline `#tags` inside a note, then filter by tag or show untagged notes.
- **Search.** **Search Notes** at the top of the list, or the `/` key, searches titles and text, showing the words around a match. Narrow searches with `[property:value]` (or `[property]`), `tag:x` (which also matches nested tags such as `project/alpha` for `tag:project`) and `folder:"..."`. The search window finds your notes and the notes shared with you as well.
- **Filter and display.** The **Filter** menu, or the `f` key, narrows the list by owner, access, tag and whether a note is in no folder you can open (**No folder**), which includes notes shared with you from someone else's private folder. Searching always covers every accessible folder. **Display options** sets the layout (**List** or **Grid**) and the ordering.
- **Rename.** **Rename** in a note's **⋯** menu renames it when you can edit it.
- **Pin to Sidebar.** In the **⋯** menu of a note in the list or the editor. Pinned notes appear in the shared **Pinned** sidebar section alongside pinned chats, folders, canvases and artifacts, added at the end and reorderable by dragging. The section appears while at least one item is pinned. Unpin with the **✕** on hover in the sidebar or **Unpin** in the menu. Pins are personal. Collaborators pin and unpin independently, and pinning leaves the note's "Updated" time unchanged.

## Share a note and edit it together

**Access** in a note's **⋯** menu (in the editor or in the list) opens the **Access Control** panel. Set the note's visibility and share it with people, groups and teams at **Read** or **Write**.

- **Read**: they can open the note and start chats from it, while the editor stays read-only.
- **Write**: they can also edit the pages and their files, and delete the note.

Only the owner or an admin can change sharing, and non-admins need the **Notes Sharing** permission (with **Notes Public Sharing** for public access). The list works as it does [everywhere else](/features/authentication-access/rbac/groups#resource-access-rbac). Saving a note never changes who it is shared with.

A note in a [shared folder](/features/folders/#sharing-folders) is also open to everyone the folder is shared with, at their folder access.

**Share** in the **⋯** menu offers **Copy link** and **Copy to clipboard** (the open page's content). A copied link opens the note only for someone who already has access.

People with access edit at the same time and see each other's changes as they type, with each person's name above their cursor. The avatars in the top bar show who else has the note open; click one to jump to their page and cursor. With [comments](/features/chat/sharing#comments) on, anyone with access can discuss the note or a passage in it.

### Why did my typing stop being saved or shared?

- **Too many open pages.** Each user can have up to 20 note pages open for live editing at once, counted across all browser tabs and devices, read-only pages included. A page you can edit, opened past the limit, shows an empty editor and ignores what you type. Switching pages, downloading or leaving shows `Tab is not connected. Reconnect before leaving this tab.` Close notes in other tabs or devices, then reload. The server log records `is at the open-document limit. Rejecting join.`
- **Too much edit history.** Live editing on one page holds at most 16 MiB of edit history. Past that your edits still save, but others with the page open stop receiving them as you type, and the server log shows `is invalid or over the size limit. Rejecting update.` Have everyone close the page: the history is cleared when the last person leaves, and the page reopens from the saved note.

## Export, back up or delete notes

**Download** in the **⋯** menu exports the whole note, each page under its own heading, as **Plain text (.txt)**, **Plain text (.md)** (keeps the formatting as Markdown) or **PDF document (.pdf)** (the text as plain body text plus the images pasted into the note, dark mode detected automatically). **Download page** in a page's **⋯** menu exports that page alone.

**Where notes are stored.** Notes live in the Open WebUI database (the `note` table), including images pasted into them, which are stored inline in the note. Other attached files are uploaded to Open WebUI's file storage like any chat upload. There is no bulk export of notes: download them one at a time, or back up the database. On SQLite, an admin can download the whole database with **Database** in **Settings > Database** (admin section), available while [`ENABLE_ADMIN_EXPORT`](/reference/env-configuration#enable_admin_export) is on.

**Deleting a note** is permanent. It also deletes every chat opened from it (every collaborator's), its comments, tags and pins. The owner, an admin or anyone with write access can delete it, from the **⋯** menu after a confirmation. In the Notes list, holding **Shift** turns each note's **⋯** button into a delete button that deletes straight away, with no confirmation, in both layouts. Release **Shift** and the menu button comes back.

## Turn Notes on or off {#turn-notes-on-or-off}

- **For the instance:** **Notes** in **Settings > Features** (admin section), or [`ENABLE_NOTES`](/reference/env-configuration#enable_notes).
- **Per user or group:** the **Notes** permission under **Features** in **Settings > Groups** (default on, [`USER_PERMISSIONS_FEATURES_NOTES`](/reference/env-configuration#user_permissions_features_notes)). It decides who can use the Notes feature, including the notes in **Attach from Library** and the note tools. See [Permissions](/features/authentication-access/rbac/permissions#4-features-permissions).
- **Reading a note through a chat:** this follows the note's [access list](#share-a-note-and-edit-it-together). A model can read an attached note for everyone who has read access to it, also while Notes or their **Notes** permission is off.
- **Sharing:** **Notes Sharing** and **Notes Public Sharing** in **Settings > Groups**, both off by default ([`USER_PERMISSIONS_NOTES_ALLOW_SHARING`](/reference/env-configuration#user_permissions_notes_allow_sharing), [`USER_PERMISSIONS_NOTES_ALLOW_PUBLIC_SHARING`](/reference/env-configuration#user_permissions_notes_allow_public_sharing)). The public toggle appears only once **Notes Sharing** is on, and admins can always share. See [Sharing permissions](/features/authentication-access/rbac/permissions#2-sharing-permissions).
- **Admin visibility:** with [`BYPASS_ADMIN_ACCESS_CONTROL`](/reference/env-configuration#bypass_admin_access_control) at its default `True`, admins see every user's notes in the Notes list. With `False`, the list shows them only the notes they own or were given.

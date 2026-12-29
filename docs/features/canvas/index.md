---
sidebar_position: 1
title: "Canvas"
---

# Canvas

Canvas is a live collaborative whiteboard for sketching flows, mapping ideas and reviewing work with teammates or an assistant. Open **Library > Canvas** from the sidebar or **User Menu** (`/library/canvases`), or create one in a new tab of the active tab group from **New Canvas** in the tab bar's **+** menu.

Canvas is on by default for the instance and for non-admins. See [Turn Canvas on or off](#turn-canvas-on-or-off).

## Draw and organize a board

Use the bottom toolbar to add shapes, sticky notes, text, groups, arrows, lines and freehand drawings with **Pen** and **Highlighter**, or remove freehand strokes with **Eraser**. You can set colors, adjust **Pen width** for freehand drawings and apply **Dashed** to arrows, lines and freehand drawings.

Drop, paste or upload files onto the canvas. Use the **File** button in the bottom toolbar, then **Upload Files**. Images are drawn as they are. Other files, such as PDFs, Word, Excel and PowerPoint files, CSV, Markdown, code, notebooks, audio, video and 3D models, appear as previews. Freehand drawings drawn inside an image move and resize with that image.

Paste a link to a task, note, chat or artifact from the same Open WebUI instance to place a reference card showing its live state and a link back to it. Pasting any other text creates a sticky note.

A file taken from an Open Terminal machine stays linked to its place on the machine. When you edit a file you linked, the change is saved to the machine too. If the file changed on the machine in the meantime, or someone else makes the edit, the change is saved on the canvas only and the file is no longer linked. To add one, open **File** and choose the machine's name to browse its files, or drag a file from the Files panel onto the canvas. Files from a machine can be up to 50 MiB.

In the Canvas list, switch to **Grid** under **Display options** to browse with previews. You can pin canvases to the sidebar and move canvases you own into a [folder](/features/folders/). In **Filter > Folder**, choose **No folder** to show only unfiled canvases. Searching always covers every accessible folder.

## Draw with an assistant

Attach a canvas to a chat by clicking **+** in the chat input, opening **Attachments** and selecting **Attach from Library**. Clicking an attached canvas, note or artifact opens it beside the conversation.

With [native function calling](/features/tools#tool-calling-modes-default-vs-native) and the model's **Canvas** built-in tool category on, the assistant gets `search_canvases` and [`manage_canvas`](/features/tools/built-in-tools#canvas). See [Built-in tools](/features/tools/built-in-tools) for how built-in tools are controlled. You can ask the assistant to turn a Mermaid flowchart or sequence diagram into editable shapes and arrows, arrange shapes automatically or tidy an existing layout, circle or sketch freehand on the canvas and take a screenshot to inspect the canvas or a specific area. Select elements before sending a message so the assistant knows which part to revise. Canvas screenshots read PNG, JPEG, WebP, GIF, BMP, TIFF, AVIF and ICO images and show a placeholder for other formats. The assistant can also place a live page on the canvas with no artifact. It is a self-contained HTML page of up to 256 KiB with inline CSS and classic inline scripts, and it has no network access. It also shows an existing artifact as a live card. Live pages and artifacts run only while the canvas is open.

When the assistant creates or updates a canvas, it opens beside the chat by default. When the assistant creates a canvas from a saved chat inside a folder you can edit, the canvas goes into that folder unless the assistant keeps it private. Canvases created from a temporary chat stay private.

## Collaborate and share

Everyone with access sees live cursors, selections and edits as they happen. With [comments](/features/chat/sharing#comments) turned on, pick the **Comment** tool to pin a comment thread to a spot on the canvas or to an element.

Owners with the **Canvas Sharing** permission, and admins, can open **Share** in the tab's **⋯** menu or top bar to grant **Read** or **Write** access to people, groups and teams, or to everyone when **Canvas Public Sharing** is on (admins can share publicly even when it is off). A canvas inside a [shared folder](/features/folders/#sharing-folders) is also open to everyone who can access that folder, at their folder access level. Only the owner or an admin can delete a canvas.

## Import and export

Open the **⋯** (**More**) menu on the canvas tab or in the top bar to save or load canvas files.

- **Export PNG** downloads an image of the whole canvas.
- **Export JSON Canvas** downloads the canvas's nodes and connected edges as a `.canvas` file.
- **Import JSON Canvas** adds nodes and edges from a `.canvas` or `.json` file to the open canvas. This needs write access.

## Turn Canvas on or off

- **For the instance.** Toggle **Canvas** in **Settings > Features** (admin section), or set [`ENABLE_CANVAS`](/reference/env-configuration#enable_canvas) (default `True`).
- **Default and per group.** Toggle **Canvas** under **Features Permissions** in **Settings > Groups** (default on).
- **Sharing.** Toggle **Canvas Sharing** under **Sharing Permissions** in **Settings > Groups** (off by default). **Canvas Public Sharing** appears once **Canvas Sharing** is on (off by default).

See [Permissions](/features/authentication-access/rbac/permissions) and [Environment configuration](/reference/env-configuration) for full details.

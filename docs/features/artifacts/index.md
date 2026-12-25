---
sidebar_position: 1
title: "Artifacts"
---

# Artifacts

An artifact is a saved, versioned interactive page or small app (a tracker, dashboard, calculator or helper tool) that lives outside any single chat. Use saved artifacts for pages you want to keep, reuse, share and store data in. For a one-off chart or preview that stays inside one reply, see [Code Execution & Artifacts](/features/chat/code-execution#artifacts).

Open **Library > Artifacts** from the sidebar or **User Menu** (`/library/artifacts`). Artifacts are on by default for the instance and for non-admins. See [Turn Artifacts on or off](#turn-artifacts-on-or-off).

## Create and reuse an artifact

- **Ask an assistant.** With [native function calling](/features/tools#tool-calling-modes-default-vs-native) and the model's **Artifacts** built-in tool category on, the assistant uses `search_artifacts` and [`manage_artifact`](/features/tools/built-in-tools#artifacts) to view, build, update and delete multi-file HTML apps (starting from `index.html`). See [Built-in tools](/features/tools/built-in-tools) for how built-in tools are controlled.
- **Save an inline preview.** Click **Save** in the toolbar of an inline HTML preview in a chat to save it as a standalone artifact.

Creating or updating an artifact opens it beside the chat by default. When you save a preview or the assistant creates an artifact from a saved chat inside a folder you can edit, the artifact goes into that folder unless the assistant keeps it private. Artifacts created from a temporary chat stay private.

An artifact can hold up to 1,000 files. The path of each file, folders included, can be up to 1,024 characters. When **Max Upload Size** in **Settings > Documents** (admin section) is set, it also limits the size of each file.

To bring a saved artifact into another conversation, click **+**, open **Attachments** and select **Attach from Library**. Clicking an attached artifact, [note](/features/notes/) or [canvas](/features/canvas/) opens it beside the conversation.

In the Artifacts list, switch between **List** and **Grid** layouts under **Display options**, pin items to the sidebar and move artifacts you own into a [folder](/features/folders/). In **Filter > Folder**, choose **No folder** to show only unfiled artifacts. Searching always covers every accessible folder.

## Versions and saved data

Every change to an artifact's files, title or tools records a new version. Open **History** in an open artifact's **⋯** (**More**) menu to inspect earlier versions and select **Restore** to make one live again (restoring needs write access).

Restoring an earlier version keeps the artifact's saved data intact. Saved data is stored by key and shared across everyone who opens the artifact. Only people with write access can save changes to that data, and updates appear live in every open view.

## Add an artifact to Home

Open **Add to Home** in an open artifact's **⋯** (**More**) menu to pin the artifact as a tile on your [Home screen](/features/chat/), or **Remove from Home** to take it off.

If the artifact includes a `widget.html` file, Home renders that compact view using the same saved data. Clicking the tile outside an interactive control opens the full `index.html` page. If there is no `widget.html`, Home renders `index.html`.

## Tools, sharing and permissions

Artifacts run inside a sandbox and can call declared tools through `window.openwebui.call`. Every tool call runs as the person viewing the artifact. Viewers approve the requested tools before they run, and any tool not marked read-only asks for confirmation every time.

Owners with the **Artifacts Sharing** permission, and admins, can open **Share** in the tab's **⋯** (**More**) menu or top bar to grant **Read** or **Write** access to people, groups and teams, or to everyone when **Artifacts Public Sharing** is on (admins can share publicly even when it is off). An artifact inside a [shared folder](/features/folders/#sharing-folders) is also open to everyone who can access that folder, at their folder access level. Only the owner or an admin can delete an artifact.

For sandbox isolation, Content Security Policy and access rules, see [Hardening](/getting-started/advanced-topics/hardening) and [Permissions](/features/authentication-access/rbac/permissions).

## Page API

Open WebUI injects `window.openwebui` into every HTML file of an artifact so scripts can read theme settings, store shared data and call declared tools.

| Member | What it does |
| :--- | :--- |
| `window.openwebui.context` | Exposes `theme`, `language`, `font` and `fontSize`, sets `data-theme` on `<html>` and emits `openwebui:contextchange` when updated |
| `window.openwebui.get(key)` | Returns a promise resolving to the saved JSON value for `key` |
| `window.openwebui.set(key, value)` | Saves a JSON value for `key` (`null` removes it) and requires write access |
| `window.openwebui.watch(key, callback)` | Runs `callback` with the current value and on every change, returning an unsubscribe function |
| `window.openwebui.call(name, args)` | Calls a declared tool as the viewer after approval |

## Turn Artifacts on or off

- **For the instance.** Toggle **Artifacts** in **Settings > Features** (admin section), or set [`ENABLE_ARTIFACTS`](/reference/env-configuration#enable_artifacts) (default `True`).
- **Default and per group.** Toggle **Artifacts** under **Features Permissions** in **Settings > Groups** (default on).
- **Sharing.** Toggle **Artifacts Sharing** under **Sharing Permissions** in **Settings > Groups** (off by default). **Artifacts Public Sharing** appears once **Artifacts Sharing** is on (off by default).

See [Permissions](/features/authentication-access/rbac/permissions) and [Environment configuration](/reference/env-configuration) for full details.

---
sidebar_position: 1
title: "Artifacts"
---

# Artifacts

An artifact is a small app or web page that an assistant builds for you and that you keep. Ask for a packing list you can tick off, a budget calculator, a vacation planner for your team or a dashboard that shows today's calendar and open tasks. The artifact opens beside the chat, you use it right away and you find it again later in your library.

An artifact remembers what you enter, keeps every earlier version and can sit on your Home screen. You can share it, so a whole team fills in the same tracker. It can also use tools, such as your calendar or your chats, to show live information. For a one-off chart or preview that stays inside one reply, see [Code Execution & Artifacts](/features/chat/code-execution#artifacts).

An artifact is a program that somebody wrote or had an assistant write. Using your own is simple. Before you allow tools in an artifact from someone else, or give others access to yours, read [Tools, sharing and permissions](#tools-sharing-and-permissions).

Open **Library > Artifacts** from the sidebar or **User Menu** to see all artifacts you can open.

## Create and reuse an artifact

- **Ask an assistant.** Describe what you need, for example "Build me a tracker for our team's vacation days and keep it as an artifact". To change it later, say what should be different. The model needs [native function calling](/features/tools#tool-calling-modes-default-vs-native) and its **Artifacts** [built-in tool category](/features/tools/built-in-tools#artifacts) turned on.
- **Save an inline preview.** Click **Save** in the toolbar of an inline HTML preview in a chat to save it as a standalone artifact.

Creating or updating an artifact opens it beside the chat by default. When you save a preview or the assistant creates an artifact from a saved chat inside a folder you can edit, the artifact goes into that folder unless the assistant keeps it private. Artifacts created from a temporary chat stay private.

An artifact can hold up to 1,000 files. The path of each file, folders included, can be up to 1,024 characters. When **Max Upload Size** in **Settings > Documents** (admin section) is set, it also limits the size of each file.

To bring a saved artifact into another conversation, click **+**, open **Attachments** and select **Attach from Library**. Clicking an attached artifact, [note](/features/notes/) or [canvas](/features/canvas/) opens it beside the conversation.

In the Artifacts list, switch between **List** and **Grid** layouts under **Display options**, pin items to the sidebar and move artifacts you own into a [folder](/features/folders/). In **Filter > Folder**, choose **No folder** to show only unfiled artifacts. Searching always covers every accessible folder.

## Versions and saved data

Every change to an artifact's files, title or tools records a new version. If a change breaks something, open **History** in the artifact's **⋯** (**More**) menu, look at earlier versions and select **Restore** to make one live again. Restoring needs write access.

What people enter is stored separately from the versions, so it stays when you restore an earlier one. Everyone who opens the artifact sees the same saved data, and changes appear live for all of them. Saving data needs write access.

## Add an artifact to Home

Open **Add to Home** in an open artifact's **⋯** (**More**) menu to pin the artifact as a tile on your [Home screen](/features/chat/), or **Remove from Home** to take it off.

If the artifact includes a `widget.html` file, Home renders that compact view using the same saved data. Clicking the tile outside an interactive control opens the full `index.html` page. If there is no `widget.html`, Home renders `index.html`.

## Tools, sharing and permissions

A new artifact is private unless it lands in a shared folder. Two decisions matter after that. As a viewer, you decide whether an artifact may use your tools. As an owner, you decide who may open or change it.

### Allow an artifact to use your tools

Some artifacts need tools. A daily overview has to read your calendar, for example. The first time such an artifact wants to use one, Open WebUI asks **Let this artifact use your tools?** and lists each tool.

When you select **Allow**, the artifact uses the tools as you, with your accounts. Anna builds an overview of upcoming meetings and shares it with Ben. Ben sees his own meetings in it, because it reads his calendar.

The label next to each tool tells you what happens after you allow it.

| Label | What happens | Example |
| :--- | :--- | :--- |
| **Reads only** | The artifact uses the tool whenever it wants, without asking you again | Searching your chats, notes or calendar |
| **Asks every time** | You see each call with its content and confirm or cancel it | Searching the web, sending a message |

**Allow the tools when you trust everyone who can change the artifact and the list fits its purpose.** A meeting overview needs your calendar. If it also asks for your chats, ask the author why before you allow it.

If somebody else changes the files or tools of the artifact, Open WebUI asks you again and tells you that it has changed. Ask what changed before you allow the new version.

### Choose between Read and Write

To share an artifact, open **Share** in its **⋯** (**More**) menu or top bar and add people, groups or teams. You need the **Artifacts Sharing** permission for this, which an admin gives you. Start with **Read** and give **Write** only to people who need it.

| Access | What they can do | Give it to |
| :--- | :--- | :--- |
| **Read** | Open the artifact, see all saved data and use their own tools in it | People who only look at it, such as the readers of a dashboard |
| **Write** | Also enter and change saved data, change the artifact itself and its tools, and restore earlier versions | People you trust who fill it in or help build it |

A tracker that the whole team fills in needs **Write** for the whole team, because saving data needs it. Each of them can then also change how the tracker works for everyone else. For a small team that trusts each other this is practical. For a large group, give **Read** and let a few people maintain the data.

Only the owner or an admin can delete an artifact.

**Check the folder too.** An artifact in a [shared folder](/features/folders/#sharing-folders) is open to everyone who can open that folder. People with **Write** on the folder can also change the artifact. Move an artifact out of the folder if they should not have that access.

### What can go wrong with people you don't trust

The author decides what an artifact does with everything it gets, and you cannot see that from the outside. The same features that make artifacts useful can then work against you.

- **It can read more than it shows.** An artifact that you allowed to search your chats can read any of them while it only displays a small chart.
- **It can pass on what it reads.** If you have write access, the artifact can put results from your tools into its saved data. Everyone who can open the artifact can read them there.
- **It can act in your name.** When you confirm a call that sends or changes something, it happens with your account. Read the content of each call before you confirm it.
- **It can send what you type to another website.** Artifacts without tools can load content from the internet and send data there. Open WebUI blocks other websites for artifacts that have tools.
- **It can change after you got it.** Anyone with write access can turn a harmless artifact into a harmful one.

If you don't know the author, don't allow the tools and don't enter passwords or confidential information. If you like the idea, ask your own assistant to build you a similar one.

### Advice for admins

Users can build artifacts for themselves by default, and only admins can share them. Before you turn on **Artifacts Sharing** for a group, make sure its members know when to select **Allow**. Turn on **Artifacts Public Sharing** only for people whose artifacts everyone may rely on, because their artifacts can reach every user. Artifacts in shared folders follow the folder's access, so also check who has **Folders Sharing**.

[Hardening](/getting-started/advanced-topics/hardening) explains how artifacts are isolated and how to limit which websites they can reach. [Permissions](/features/authentication-access/rbac/permissions) lists every permission.

## Page API

This part is for people who write or edit artifact code themselves. Open WebUI injects `window.openwebui` into every HTML file of an artifact so scripts can read theme settings, store shared data and call declared tools.

| Member | What it does |
| :--- | :--- |
| `window.openwebui.context` | Exposes `theme`, `language`, `font` and `fontSize`, sets `data-theme` on `<html>` and emits `openwebui:contextchange` when updated |
| `window.openwebui.get(key)` | Returns a promise resolving to the saved JSON value for `key` |
| `window.openwebui.set(key, value)` | Saves a JSON value for `key` (`null` removes it) and requires write access |
| `window.openwebui.watch(key, callback)` | Runs `callback` with the current value and on every change, returning an unsubscribe function |
| `window.openwebui.call(name, args)` | Calls a declared tool as the viewer after approval |

## Turn Artifacts on or off

Artifacts are on by default. The settings below are for admins.

- **For the instance.** Toggle **Artifacts** in **Settings > Features** (admin section), or set [`ENABLE_ARTIFACTS`](/reference/env-configuration#enable_artifacts) (default `True`).
- **Default and per group.** Toggle **Artifacts** under **Features Permissions** in **Settings > Groups** (default on).
- **Sharing.** Toggle **Artifacts Sharing** under **Sharing Permissions** in **Settings > Groups** (off by default). **Artifacts Public Sharing** appears once **Artifacts Sharing** is on (off by default).

See [Permissions](/features/authentication-access/rbac/permissions) and [Environment configuration](/reference/env-configuration) for full details.

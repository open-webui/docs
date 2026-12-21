---
title: "Skills"
sidebar_position: 1
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

# Skills

<ThemedImage
  alt="Workspace Skills: four blocks with a fifth set on top"
  sources={{
    light: useBaseUrl('/images/banners/workspace-skills-light.svg'),
    dark: useBaseUrl('/images/banners/workspace-skills-dark.svg'),
  }}
  style={{ width: '100%', margin: '0.25rem 0 1.75rem' }}
/>

A skill is a set of plain-text instructions, written in Markdown, that teaches a model how to approach a task: code review guidelines, writing style rules, troubleshooting playbooks, data analysis workflows. The model reads it and follows it. Unlike [Tools](/features/tools/), which run code, a skill only instructs, so it pairs well with one: the skill teaches the model *how* to use [Open Terminal](/features/open-terminal) or a tool server (check exit codes, handle errors), and the tool provides the capability.

Create skills in **Workspace > Skills**. Mention one with `$` in a chat, switch it on for a chat from the **+** menu, or bind it to a model so every new chat starts with it selected. Every other skill you can read stays available, and the model loads it when it needs it. Update a skill once and every model that uses it gets the new version.

![Skills in the workspace](/images/workspace/skills-list.png)

## Use a skill in a chat

- **Mention it**: type `$` in the chat input, or use the `/` menu, and pick a skill. A message that is only a `$` mention is sent with the skill names as its text.
- **Switch it on for the chat**: **+** menu > **Skills**. The list is grouped into **Workspace** and the selected machine, named after it, see [Skills from a machine](#skills-from-a-machine). A badge shows how many are on.
- **Bind it to the model**: a new chat with a single model starts with the model's skills selected, see [Bind skills to a model](#bind-skills-to-a-model).

## How a skill reaches the model {#model-attached-skills}

That depends on whether the model has the [skill tools](#skill-tools): native function calling, the **Builtin Tools** capability and the model's **Skills** category on.

**With the skill tools**, every active skill you can read is listed by name and description in a hidden `list_available_skills` result after your message, and the model loads one with `view_skill` when it needs it, so many skills cost little context. Selected skills (mentioned, switched on or bound to the model) load the same way before the model answers, as a hidden `view_skill` result, once per chat. A skill you switch off in the chat stays in the list. A `SKILL.md` longer than the [read limit](#read-limits) arrives as a preview, and the model reads on with `read_skill_file`.

**Without the skill tools** there is no list. Selected, mentioned and model skills are injected into the system prompt with every message, up to the first 100,000 characters of `SKILL.md`, and model skills are injected even when switched off in the chat. A very long skill on a model with a small context window can crowd out the conversation.

### Load selected skills on demand

**Load selected skills on demand** in **Settings > Features** (admin section) ([`ENABLE_SKILL_LAZY_LOADING`](/reference/env-configuration#enable_skill_lazy_loading), off by default) stops selected and model skills from loading before the model answers, so they load only when the model asks for them. A skill mentioned with `$` still loads with the message. The setting needs the skill tools. Since the model already sees every skill in the list, picking skills changes nothing for such a model: the chat's **Skills** picker is hidden when every selected model has **Builtin Tools** and the **Skills** category on and function calling is not **Legacy**, and the model editor hides the **Skills** row for a model that meets the same conditions.

### Skill tools

With native function calling, the **Builtin Tools** capability and the model's **Skills** category on, the model gets these tools. The first three are offered while at least one skill is listed and `update_skill_files` while a workspace skill is listed. `/skills:create` needs them too.

| Tool | What it does |
| :--- | :--- |
| `view_skill` | Loads a skill's `SKILL.md` and the list of its files, up to the read limit. |
| `read_skill_file` | Reads one file of a skill from a given offset, up to the read limit per call. For a binary file it returns the size and a link to the skill editor. |
| `grep_skill_files` | Searches a skill's text files for a word, phrase or regular expression and returns excerpts, 10 by default and up to 30. |
| `update_skill_files` | Saves file changes as a new version of a skill the user can edit. Refused with a conflict when someone saved the skill in the meantime. |
| `create_skill` | Creates a new private skill in the workspace from the `SKILL.md` text and optional text files. Offered to admins and to users with the **Skills Access** permission. |

The tools that read a skill check the user's access to it. A user with write access to an inactive skill can still have the model load and read it.

### Read limits

Two settings in **Settings > Features** (admin section) set how much of a skill the model gets at once:

| Setting | Default | What it sets |
| :--- | :--- | :--- |
| **Skill Read Limit** | 20,000 | Most characters the model gets in one read |
| **Skill Preview Length** | 5,000 | Characters the model gets first when `SKILL.md` is longer than the read limit |

Leave a field empty for the default, or set [`SKILL_CONTENT_MAX_CHARS`](/reference/env-configuration#skill_content_max_chars) and [`SKILL_PREVIEW_MAX_CHARS`](/reference/env-configuration#skill_preview_max_chars).

### Skills from a machine

A connected [Open Terminal](/features/open-terminal) machine can carry its own skills, kept on the machine next to the files they describe. Open WebUI reads them from the machine and offers them in the `$` picker beside your workspace skills, under ids of the form `terminal:<url-encoded name>`.

They work like workspace skills: a `$` mention loads the content, and otherwise they sit in the same list and load through `view_skill`. What the model receives includes the skill's directory and the files it ships with, so the model knows where to find them. `read_skill_file` pages through a machine skill's `SKILL.md` and `grep_skill_files` searches it. Its other files stay on the machine, and the model opens them with the machine's own file tools. The skill editor, version history and `update_skill_files` only work on workspace skills.

On a machine an admin configured, Open WebUI sends the user's identity with each request, so a server that keeps different skills per user or per chat can return the right ones. Redirects are not followed. A machine a user added in the [Tether app](/ecosystem/tether#bring-your-own-models-and-tools) is reached through Tether on the user's computer, so it works even when Open WebUI is hosted elsewhere, as long as Tether is connected.

## Create a skill

Navigate to **Workspace > Skills** and click the **+** button (**Create**) at the right of the search row. Use the filter button next to the search box, or press `f`, to narrow the list by **Show** (**Created by you** or **Shared with you**), **Access** or **Owner**. **Access** and **Owner** are hidden while **Show** is set to **Created by you**.

| Field | Description |
| :--- | :--- |
| **Name** | Human-readable display name (e.g., "Code Review Guidelines") |
| **Skill ID** | Unique slug, auto-generated from the name. Editable during creation, read-only afterwards |
| **Description** | Short summary shown in the skills list the model sees. For model-attached skills, the model uses this to decide whether to load the full instructions |
| **Files** | `SKILL.md` with the full skill instructions in Markdown, plus any supporting files |

The globe selector beside the name translates the **Name** and **Description** per language, so a skill reads in the user's own language wherever it is listed. See [Translations](/features/administration/translations).

While you create a skill, YAML frontmatter typed or pasted into `SKILL.md` fills in an empty **Name** and **Description**: `name: code-review-guidelines` becomes the name "Code Review Guidelines".

Add a short note in **Describe this change** beside **Save** to label the version the save creates (see [Version History](#version-history)).

### Supporting files

A skill is a small folder: `SKILL.md` at its root, plus any files the instructions refer to, such as scripts in `scripts/`, detailed docs in `references/`, reusable outputs in `templates/` and images or other assets in `assets/`. The file panel in the editor lists them as a tree and lets you add, upload, rename, move and delete files. To compare a text file with a revised version, open **Compare revision**, paste the new text into **Proposed revision**, click **Compare**, then **Apply to draft**. Save the skill afterwards. Markdown files have a **Preview**, images and PDFs open in place and other binary files are offered for download.

| Limit | Value |
| :--- | :--- |
| Size of one file | 10 MiB |
| Size of all files in one skill | 50 MiB |
| Files per skill | 1,000 |

Text files are stored as text and any other file as binary. `SKILL.md` stays at the root and must be UTF-8 text. All file changes land together when you click **Save**.

Open WebUI stores a skill's scripts for the model to read, not to run. Running one takes a tool that executes code, such as [Open Terminal](/features/open-terminal) or the [code interpreter](/features/chat/code-execution). For computation, API calls or system access, use [Tools](/features/tools/).

### Import skills {#importing-skills}

The chevron menu beside **Create** has three import entries:

- **Import** takes one or more `.zip`, `.skill`, `.json` or `.md` files, up to 200 MiB per import. A `.skill` file is a ZIP and is read the same way. A ZIP holds a single skill with `SKILL.md` at its root, or several skill folders that each contain a `SKILL.md`. A `.md` file becomes a skill with that file as its `SKILL.md`. A JSON file is a skill export from Open WebUI, older exports with a single `content` field included. A ZIP or `.skill` file that contains a symbolic link or another special file is refused with `Archives cannot contain links or special files`. Needs the **Skills Access** and **Import Skills** permissions.
- **Import from URL** (admins only) downloads skills from a link. See [Importing from a URL](#importing-from-a-url).
- **Import folder** takes a skill folder from your computer, or a folder holding several skill folders, each with its own `SKILL.md`. Needs the **Skills Access** and **Import Skills** permissions.

Every import opens a preview listing each skill with its name, ID and files. For each one, choose **Create**, **Create copy**, **Replace** or **Skip**. A skill whose ID or name already exists starts on **Skip**. Give it a unique ID and name to create it as a copy. **Replace** appears for existing skills you can edit, and saves the import as a new version of that skill with its sharing unchanged. New skills and copies start private.

### Where an imported skill gets its name {#importing-from-markdown}

Skills imported from a ZIP, a folder or a `.md` file take their name and description from the `SKILL.md` frontmatter, and the ID from the name. A JSON export carries its own:

```yaml
---
name: code-review-guidelines
description: Step-by-step instructions for thorough code reviews
---

# Code Review Guidelines

1. Check for correctness...
```

### Import from a URL {#importing-from-a-url}

**Import from URL** in the chevron menu beside **Create** loads skills straight from the web. It is available to administrators. Paste one of these links:

| Link | What gets imported |
| :--- | :--- |
| A GitHub repository, such as `https://github.com/owner/repo` | Every skill in the repository: each folder that holds a `SKILL.md`, or the whole repository when `SKILL.md` sits at its root |
| A GitHub folder, `https://github.com/owner/repo/tree/<branch>/<folder>` | The skills in that folder |
| A GitHub `SKILL.md`, `https://github.com/owner/repo/blob/<branch>/<folder>/SKILL.md` | The skill in that `SKILL.md`'s folder, with all its files |
| A direct link to a `.zip`, `.skill`, `.json` or `.md` file | The skills in that file, read the same way as an upload |

GitHub links are downloaded as a ZIP of the repository at that branch, tag or commit, so a skill arrives with its supporting files. A branch name containing `/` has to be URL-encoded (`%2F`), or use a commit link. A symbolic link or special file inside a skill folder refuses the import with `Archives cannot contain links or special files`. The skills found open in the same import preview as an upload, where you choose what to create.

The link is checked against the same address rules as web fetching before the download starts and again at every redirect, so with [`ENABLE_LOCAL_WEB_FETCH`](/reference/env-configuration#enable_local_web_fetch) off a link that leads into your private network is refused. It follows up to 5 redirects, gives up after 60 seconds and stops at 200 MiB. A link that returns a web page is refused with a hint to use a raw file or a ZIP download link. On GitHub, the repository, folder and `SKILL.md` links above work as they are.

### Turn a chat into a skill with `/skills:create` {#from-a-chat-with-skillscreate}

A workflow you just worked through in a chat can be turned into a skill without writing it out yourself. Type `/skills:create` in that chat, optionally followed by what the skill should cover, and the model gathers the material, authors one `SKILL.md` to the standard below and saves it to your **Workspace > Skills** with the `create_skill` tool, along with any supporting text files under `scripts/`, `references/`, `templates/` or `assets/`. The new skill is private. The model reports the name, the location and a one-line summary when it is done, and can revise an existing skill you can edit with `update_skill_files`.

Anything you write after the command is treated as authoring guidance, all of it. Sources to pull from (paths, URLs, "what we just did", pasted notes) and requirements that shape the result (focus, exclusions, naming, style) can be mixed freely in one request.

The command needs:

- the **Skills Access** workspace permission (admins always have it),
- a model with built-in tools active and its **Skills** category switched on under **Builtin Tools**,
- a chat that **already has content**, since the chat is the raw material.

The server checks all three before the model may save anything. The `/` menu offers the command once the chat has content and you hold the permission.

## Write a good skill {#skill-authoring-standard}

This is the standard Open WebUI itself follows when it writes a skill through `/skills:create`, and the one to hold your own skills to.

**Frontmatter**

| Key | Rule |
| :--- | :--- |
| `name` | Lowercase and hyphenated, no spaces, 64 characters at most. |
| `description` | A clear description, **1024 characters at most**, ending in a period. Name the capability, skip the implementation, do not repeat the skill name and leave out words like powerful, comprehensive, seamless, advanced or robust. Count the characters before saving. |
| `platforms` | `[macos]`, `[linux]` or `[windows]`, and only when the skill uses something OS-bound. Omit it for portable skills. |

**Body sections, in this order**

1. `# <Human Title>` and a short intro: what it does, what it does not do, what it assumes is installed.
2. `## When to Use`, with concrete trigger phrases.
3. `## Prerequisites`: exact environment variables, credentials and install steps, or `None`.
4. `## How to Run`: the canonical workflow, framed through the tools the model actually has.
5. `## Quick Reference`: flat list of commands, routes, files or APIs.
6. `## Procedure`: numbered steps, copy-paste exact.
7. `## Pitfalls`: known limits and failure modes.
8. `## Verification`: one focused check that proves the skill works.

**Framing the tools.** Name tools in backticks, `run_command`, `write_file` and `view_skill` among them, and describe shell work as run through `run_command`. Prefer the read and search tools over raw shell utilities where one exists. Third-party CLIs are fine inside a procedure as long as it is clear the agent invokes them through `run_command`.

**Quality bar.** Use commands, routes, paths, function names, config keys and error text exactly as they appear in the source. Invented flags or APIs are the main way a skill goes wrong. Keep `SKILL.md` scannable, roughly 100 lines for a simple workflow and 200 for a complex one, and put the bulk elsewhere: larger scripts in `scripts/`, detailed docs in `references/`, reusable outputs in `templates/`, binary or visual assets in `assets/`. A skill that only points at other skills is worth nothing. Write the one that does the work.

## Bind skills to a model

1. Go to **Workspace > Models**.
2. Edit a model and open the **Skills** row. The row is hidden while [skills load on demand](#load-selected-skills-on-demand) for that model.
3. Pick the skills you want this model to always have access to.
4. Click **Save & Update**.

Every new chat with the model starts with these skills selected. With the skill tools, the model already sees every skill the user can read, so bind a skill only when the model should follow it in every chat.

## Manage skills {#skill-management}

From the Skills workspace list, use the ellipsis menu (**...**) on a skill you can edit:

| Action | Description |
| :--- | :--- |
| **Edit** | Open the skill in the editor |
| **Access** | Open the skill's access settings straight from the list. Changes save as you make them. Shown to non-admins only with the **Skills Sharing** permission |
| **Clone** | Create a private copy of the current version, with all its files, and open it in the editor. The copy's name and ID get a short random suffix |
| **Export .skill** | Download the skill with all its files as one `.skill` file, a ZIP holding the skill's folder. On import, the name and description come from the `SKILL.md` frontmatter and the ID from that name. Tags stay behind. Use **Export JSON** to keep the ID, name, description and tags. Needs the **Skills Access** and **Export Skills** permissions |
| **Export JSON** / **Export ZIP** | Download the skill with all its files. Needs the **Skills Access** and **Export Skills** permissions |
| **Share** | Publish the skill with all its files on openwebui.com. Needs **Community Sharing** on and the **Export Skills** permission. See [Community skills](#community-skills) |
| **Delete** | Permanently remove the skill and its whole version history (Shift+Click for quick deletion) |

**Bulk export**: Click **Export ZIP** or **Export JSON** in the chevron menu beside **Create** to export all accessible skills as one file. The ZIP holds one folder per skill. Both need the **Skills Access** and **Export Skills** permissions.

**Enabled switch**: A skill switched off shows an **Inactive** badge and is left out of the skills list and `$` mentions, even when bound to a model. Users with write access can still have the model load them (see [Skill tools](#skill-tools)).

### Community skills

With **Community Sharing** switched on (see [Open WebUI Community](/ecosystem/community#turn-it-off)), the Skills workspace connects to openwebui.com:

- **Discover a skill**, at the bottom of the skill list, opens the skills published on openwebui.com.
- A skill imported from its page on openwebui.com opens in a new skill editor on your instance, with its name, description and all its files filled in. Review it and click **Save & Create** to add it. This needs the **Skills Access** and **Import Skills** permissions.
- **Share** in a skill's **...** menu opens openwebui.com in a new tab with a new post holding the skill and all its files. Nothing is published until you finish the post there. This needs the **Export Skills** permission, and a skill can be shared up to 15 MiB in total.

## Roll back to an earlier version {#version-history}

Every save that changes a skill's name, description, translations or files stores a complete snapshot of the skill as a new version. Switching a skill on or off and changing its access leave the history as it is.

The version menu at the top of the editor's file panel lists **Current** and every earlier version, newest first and 20 per page, each with its author and the note from **Describe this change** (or a short version ID when there is none). Picking an earlier version opens it read-only with two actions:

- **Compare to current** shows what differs between that version and the current one: name, description and translations, plus every added, deleted or modified file with a line-by-line diff for text files. A file longer than 5000 lines in either version gets no line diff (`Diff is limited to 5000 lines per version`).
- **Set as Production** makes that version the current one again. It needs write access. If someone saved the skill after you opened the version, the switch is refused and the editor offers to reload the latest state.

The **...** beside each earlier version holds **Delete**, for users with write access. Versions that were based on a deleted one are linked to its parent, so the chain stays intact. With the **Export Skills** permission, the file panel's **...** menu also exports the version you are viewing as `.skill`, JSON or ZIP.

If someone else saves the skill while you edit it, your save is refused and your draft stays in the editor. A banner offers **Reload latest**, **Save draft as copy** or **Keep editing**.

## Share a skill {#access-control}

Skills use the same [Access Control](/features/authentication-access/rbac) system as other workspace resources:

- **Private by default**: Only the creator can see and edit a new skill.
- **Share with users or groups**: Grant `read` or `write` access via the **Access** button in the editor or the **Access** entry in the list menu. Non-admins see both only with the [**Skills Sharing**](/features/authentication-access/rbac/permissions#2-sharing-permissions) permission.
- **Read-only access**: Users with read access can view but not edit. The editor shows a "Read Only" badge.

:::caution Attached skills still require user access
When a user chats with a model, Open WebUI checks the user's read access to each skill bound to it, and silently leaves out the ones the user cannot read. If an admin binds a private skill to a shared model, regular users get the model without the skill. Give everyone who needs the model's skills read access to each one, through access grants, groups or by making the skill public.
:::

### Required permissions

| Permission | What it controls |
| :--- | :--- |
| **Workspace > Skills Access** | Access the Skills workspace and create/manage skills |
| **Workspace > Import Skills** | Import skills from ZIP, `.skill`, folder, JSON or Markdown, and open skills from openwebui.com |
| **Workspace > Export Skills** | Export skills and their versions as `.skill`, ZIP or JSON, and share skills to openwebui.com |
| **Sharing > Skills Sharing** | Share skills with individual users or groups |
| **Sharing > Skills Public Sharing** | Make skills publicly accessible |

See [Permissions](/features/authentication-access/rbac/permissions) for configuration details.

---

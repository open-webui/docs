---
sidebar_position: 3
title: "Prompts"
description: "Create reusable slash-command prompt templates with dynamic variables and share them in Open WebUI."
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

# Prompts

<ThemedImage
  alt="Workspace Prompts: a template block above a row of identical copies"
  sources={{
    light: useBaseUrl('/images/banners/workspace-prompts-light.svg'),
    dark: useBaseUrl('/images/banners/workspace-prompts-dark.svg'),
  }}
  style={{ width: '100%', margin: '0.25rem 0 1.75rem' }}
/>

**Reusable slash commands that turn complex instructions into one-click forms.**

Prompts let you save frequently used instructions as slash commands. Type `/summarize` in any chat and the full prompt fires instantly. Add custom input variables and users get a popup form with dropdowns, date pickers and text fields before the prompt is sent. No one needs to remember the exact wording or structure.

Every content change is tracked with full version history. Roll back to a previous version, compare changes and share prompts across your team with access controls.

---

## Why Prompts?

![Saved prompts in the workspace](/images/workspace/prompts-list.png)

### Stop retyping the same instructions

Save the prompt once, use it with `/command`. Bug report templates, meeting minutes, code reviews, content briefs and anything else you type more than twice make good prompts.

### Turn prompts into interactive forms

Add typed input variables (dropdowns, date pickers, number fields, checkboxes) and users get a clean form to fill in. Non-technical users can run complex prompts without understanding the syntax.

### Version history with rollback

Every content change creates a new version. Browse the history, preview a version, compare it with the live one, edit it into a new version, set it live or delete it. Each version records who changed what. Untick **Set as Production** to save a version without making it live. Renaming, re-tagging or changing the command creates no version.

### Controlled sharing

Share prompts with specific users or groups. Public prompts appear in everyone's `/` suggestions. Private prompts stay in your own workspace. With the **Prompts Sharing** permission, **Access** in the **⋯** menu of the **Workspace > Prompts** list opens the [sharing settings](/features/authentication-access/rbac/groups#resource-access-rbac) without opening the editor. Changes there save right away.

---

## Creating a Prompt

Navigate to **Workspace > Prompts** and click the **+** button (**Create**) at the right of the search row.

| Field | Description |
| :--- | :--- |
| **Name** | Descriptive title for identification |
| **Tags** | Categorize for filtering |
| **Access** | Control who can view and use the prompt. Needs the [**Prompts Sharing**](/features/authentication-access/rbac/permissions#2-sharing-permissions) permission |
| **Command** | The slash command trigger (e.g., `/summarize`) |
| **Prompt Content** | The actual text sent to the model, with variables |
| **Commit Message** | Optional description of changes for version tracking |

**Compare revision**, above the prompt content, opens the content next to an empty **Proposed revision** pane. Paste a revised version there, for example one a model wrote, and click **Compare** to mark the changes, then step through them with the arrows. **Apply to draft** puts the right-hand pane into the editor. Save the prompt afterwards.

Use clear variable names such as `{{your_name}}`, add descriptive `placeholder` text, provide `default` values where sensible and mark only truly essential fields as `:required`. Use the enable/disable toggle to shelve prompts you're not actively using.

---

## Variables

### System variables

Automatically replaced with their value at runtime:

| Variable | Description |
| :--- | :--- |
| `{{CLIPBOARD}}` | Content from your clipboard. Reading the clipboard needs HTTPS or `localhost`. When the browser blocks it, for example over `http://` on a LAN address, Open WebUI shows `Failed to read clipboard contents` and leaves `{{CLIPBOARD}}` in the prompt unchanged. |
| `{{CURRENT_DATE}}` | Current date |
| `{{CURRENT_DATETIME}}` | Current date and time |
| `{{CURRENT_TIME}}` | Current time |
| `{{CURRENT_TIMEZONE}}` | Current timezone |
| `{{CURRENT_WEEKDAY}}` | Current day of the week |
| `{{USER_NAME}}` | Your display name |
| `{{USER_EMAIL}}` | Your email address |
| `{{USER_ROLE}}` | Your role, such as `admin` or `user` |
| `{{USER_BIO}}` | Bio from Settings > Profile (unreplaced if not set) |
| `{{USER_GENDER}}` | Gender from Settings > Profile (unreplaced if not set) |
| `{{USER_BIRTH_DATE}}` | Birth date from Settings > Profile (unreplaced if not set) |
| `{{USER_AGE}}` | Age calculated from birth date (unreplaced if not set) |
| `{{USER_LANGUAGE}}` | Your selected language |
| `{{USER_LOCATION}}` | Your location. Needs HTTPS or `localhost`. When no location is available, Open WebUI shows `Location access not allowed` and inserts `LOCATION_UNKNOWN`. The **Allow User Location** toggle in **Settings > Preferences** only controls the location sent with chat requests |
| `{{USER_GROUPS}}` | Comma-separated list of the groups the user belongs to, including groups inherited through parent groups (empty if none). Filled only in model system prompts and task templates. In a prompt inserted with `/` it stays literal. |

### Custom input variables

Add variables to your prompt content and users get a popup form when they use the slash command.

:::info This syntax only works in prompt content

The syntax on this page applies to the content of a saved prompt. In a model's system prompt, `{{name | text:required}}` reaches the model as literal text.

System prompts use [chat variables](/features/chat-conversations/chat-features/chat-params#chat-variables) instead, which are the same field types written with a `chat.variables.` prefix, so the example above becomes `{{chat.variables.name | text:required}}`.

:::

**Simple input** creates a single-line text field:
```
{{variable_name}}
```

**Typed input** creates a specific field type with configured properties:
```
{{variable_name | type:property="value"}}
```

All custom variables are **optional by default**. Add `:required` to make a field mandatory:
```
{{title | text:required}}
{{notes | textarea:placeholder="Additional context (optional)"}}
```

### Available input types

| Type | Description | Example |
| :--- | :--- | :--- |
| **text** | Single-line text (default) | `{{name \| text:placeholder="Enter name":required}}` |
| **textarea** | Multi-line text | `{{description \| textarea:required}}` |
| **select** | Dropdown menu | `{{priority \| select:options=["High","Medium","Low"]:required}}` |
| **number** | Numeric input | `{{count \| number:min=1:max=100:default=5}}` |
| **checkbox** | Boolean toggle | `{{include_details \| checkbox:label="Include analysis"}}` |
| **date** | Date picker | `{{start_date \| date:required}}` |
| **datetime-local** | Date and time picker | `{{appointment \| datetime-local}}` |
| **color** | Color picker | `{{brand_color \| color:default="#FFFFFF"}}` |
| **email** | Email field with validation | `{{email \| email:required}}` |
| **range** | Slider | `{{rating \| range:min=1:max=10}}` |
| **tel** | Phone number | `{{phone \| tel}}` |
| **time** | Time picker | `{{meeting_time \| time}}` |
| **url** | URL with validation | `{{website \| url:required}}` |
| **month** | Month and year (Chrome/Edge only, falls back to text in Firefox/Safari) | `{{billing_month \| month}}` |
| **map** | Interactive map for coordinates (experimental) | `{{location \| map}}` |

---

## Message and Prompt Modifiers

These modifiers are especially useful for system model prompts (title generation, tag generation, follow-up suggestions) where conversations contain long messages like pasted documents or code.

### Prompt truncation

The `{{prompt}}` variable supports character-based truncation:

| Modifier | What it does |
| :--- | :--- |
| `{{prompt:start:N}}` | First N characters |
| `{{prompt:end:N}}` | Last N characters |
| `{{prompt:middletruncate:N}}` | First half + last half, N characters total |

### Message selectors vs pipe filters

The `{{MESSAGES}}` variable has two distinct modifier types that work at different levels:

**Message selectors** (colon `:`) control **how many messages** to include:

| Selector | What it does | Example |
| :--- | :--- | :--- |
| `START:N` | First N messages | `{{MESSAGES:START:5}}` |
| `END:N` | Last N messages | `{{MESSAGES:END:5}}` |
| `MIDDLETRUNCATE:N` | First N/2 + last N/2 messages | `{{MESSAGES:MIDDLETRUNCATE:6}}` |

With 20 messages, `{{MESSAGES:MIDDLETRUNCATE:6}}` keeps messages 1-3 and 18-20, skipping the 14 in the middle.

**Pipe filters** (pipe `|`) truncate the **content of each individual message** to a character limit:

| Filter | What it does | Example |
| :--- | :--- | :--- |
| `\|start:N` | First N characters of each message | `\{\{MESSAGES\|start:300\}\}` |
| `\|end:N` | Last N characters of each message | `\{\{MESSAGES\|end:300\}\}` |
| `\|middletruncate:N` | First + last half of each message | `\{\{MESSAGES\|middletruncate:500\}\}` |

**Combine both** to control which messages are included and how long each one is:

| Syntax | What it does |
| :--- | :--- |
| `\{\{MESSAGES:END:2\|middletruncate:500\}\}` | Last 2 messages, each capped at 500 characters |
| `\{\{MESSAGES:START:5\|start:200\}\}` | First 5 messages, each capped at 200 characters |
| `\{\{MESSAGES:MIDDLETRUNCATE:10\|middletruncate:50\}\}` | First 5 + last 5 messages, each capped at 50 characters |

:::warning Selectors count messages
`{{MESSAGES:MIDDLETRUNCATE:500}}` selects **500 messages**. To limit characters per message, use a pipe filter: `\{\{MESSAGES\|middletruncate:500\}\}`. Without pipe filters, a single pasted document can consume the entire context window.
:::

---

## Version History

Every save that changes the prompt's content creates a new version. When editing a prompt, the history menu above the prompt content starts on **Live**, the active production version. Open it to list the versions newest first, each with its commit message and author (hover for the date), and **Load more** for older ones.

- **Preview** any version by clicking it. Its content opens read-only.
- **Compare to current** shows what differs between that version and the live one. It shows the name and tags side by side, then the prompt content as a diff. The layout menu switches between **Split** and **Unified**, and the browser remembers the choice. A change that touches only line endings is reported as **Only line endings changed**. Content longer than 5000 lines in either version cannot be compared (`Diff is limited to 5000 lines per version`).
- **Edit as new version** makes the previewed content editable. Saving creates a new version from it. The **Set as Production** checkbox beside **Save** starts unticked here, so the live prompt stays as it is until you tick it.
- **Set as Production** restores that version as the active one.
- **Delete** in a version's **⋯** menu removes it after you confirm in the **Delete Version** dialog. The live version cannot be deleted.

![Compare to current in the prompt editor, with an older version on the left and the production version on the right in the Split layout](/images/workspace/prompt-version-compare.webp)

Switching to another version or leaving the editor while you have unsaved changes asks whether to discard them first. Anyone who can view a prompt can open and compare its versions. Editing, setting a version live and deleting need write access.

---

## Import and Export

**Export JSON**, in the menu beside the **+** button in **Workspace > Prompts**, saves every prompt you can read to one JSON file. **Export** in a prompt's **⋯** menu saves only that prompt. Both need the [**Export Prompts**](/features/authentication-access/rbac/permissions) permission, and **Import JSON** needs **Import Prompts**. Admins always see all three.

The export file holds each prompt's command, name, content and tags, along with its other settings and access grants.

**Import JSON** reads only the `command`, `name`, `content` and `tags` of each prompt in the file and ignores everything else. An imported prompt is enabled and is private to you. Add the sharing again after the import. A file that is not valid JSON shows **Invalid JSON file** and imports nothing.

A prompt whose command already exists on the instance, for any user, is skipped with `Uh-oh! This command is already registered. Please choose another command string.`, and the rest of the file is still imported.

---

## Examples

### Bug report generator (`/bug_report`)

A structured form with required summary, priority dropdown and reproduction steps, plus optional context fields:

```txt
Generate a bug report with the following details:

**Summary:** {{summary | text:placeholder="A brief summary of the issue":required}}
**Priority:** {{priority | select:options=["Critical","High","Medium","Low"]:default="Medium":required}}
**Steps to Reproduce:**
{{steps | textarea:placeholder="1. Go to...\n2. Click on...\n3. See error...":required}}

**Additional Context:** {{additional_context | textarea:placeholder="Browser version, OS, screenshots, etc."}}
**Workaround:** {{workaround | textarea:placeholder="Any temporary solutions found"}}

Please format this into a clear and complete bug report document.
```

### Meeting minutes (`/meeting_minutes`)

Date and time pickers, required attendees and agenda, optional decisions and action items:

```txt
# Meeting Minutes

**Date:** {{meeting_date | date:required}}
**Time:** {{meeting_time | time:required}}
**Title:** {{title | text:placeholder="e.g., Weekly Team Sync":required}}
**Attendees:** {{attendees | text:placeholder="Comma-separated list of names":required}}

## Agenda / Key Discussion Points
{{agenda_items | textarea:placeholder="Paste the agenda or list the key topics discussed.":required}}

## Decisions Made
{{decisions | textarea:placeholder="Key decisions and outcomes"}}

## Action Items
{{action_items | textarea:placeholder="Action item, assignee, and deadline for each."}}

## Next Meeting
**Date:** {{next_meeting | date}}
**Topics:** {{next_topics | text:placeholder="Items to discuss next time"}}

Please format this into a clean and professional meeting summary.
```

### Title generation (system model template)

Uses message selectors + pipe filters to keep context small:

```txt
Chat history:
<chat_history>
{{MESSAGES:END:2|middletruncate:500}}
</chat_history>

Generate a short title for this conversation.
```

Sends only the last 2 messages, each capped at 500 characters.

---

## Limitations

### Slash command namespace

Too many public prompts clutter the menu. Use the enable/disable toggle to keep inactive prompts out of suggestions.

The names of the [built-in slash commands](/features/chat-conversations/chat-features/) are effectively reserved. A prompt with one of those names still shows in the menu and still works when picked from it, but a user who types the name out and sends it runs the built-in command. Pick a different command name.

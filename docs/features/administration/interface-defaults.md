---
sidebar_position: 12
title: "Default Interface Settings"
---

## Overview

Every account has its own **Settings > Preferences** page, and out of the box everyone starts on the values Open WebUI ships with. **Default Interface Settings** let an administrator choose those starting values for the whole instance, so a new account opens on the interface you choose.

They are starting values. Anyone can still change any of them for themselves.

You can configure them in two ways:

1. **Settings** (recommended for quick edits and experimentation)
2. **Environment variable (`DEFAULT_INTERFACE_SETTINGS`)** (recommended for automated / GitOps-style deployments)

---

:::tip Renaming what the interface says
These settings decide the starting values of the options users see. To change the wording of the interface itself, a label or a button, use **UI Translations** on the same admin page. See [Translations](/features/administration/translations#interface-text).
:::

## How a value is decided

1. If the person has set that option themselves, their value is used.
2. Otherwise your instance default is used.
3. If you have set no default for it, the built-in value is used.

When you set a default for an on/off option, everyone who has never touched it sees a small **Default** label beside its switch in **Settings > Preferences**. The options that are not switches carry no label, but they inherit the same way.

Untouched options keep tracking your default, so changing a default later moves everyone who has not overridden that option. Saving **Preferences** keeps them inherited, **Font Family** and the **Image Compression** size included.

A setting someone has changed keeps its own value, even when that value equals your default.

---

## Configuring the defaults

### Option 1: Using Settings

1. Log in to your Open WebUI instance as an administrator.
2. Navigate to **Settings** → **Interface** (admin section).
3. Locate the **Customization** section and click **Default Interface Settings** to expand it.
4. Set the options you want. The list is the same one users see in **Settings > Preferences**.
5. Click **Save** at the bottom of the page.

A line above the list counts how many settings you have configured. Every control you touch joins that set, including one you move and then move straight back, so use **Clear** to empty the set and put everything back on the built-in values.

---

### Option 2: Using environment variables (`DEFAULT_INTERFACE_SETTINGS`)

For automated deployments, configure the defaults using the `DEFAULT_INTERFACE_SETTINGS` environment variable. The value must be a **JSON string** representing a **JSON object**, keyed by the setting names in the [table below](#setting-keys).

**Environment variable:**

- `DEFAULT_INTERFACE_SETTINGS`
  - **Type:** `string` (containing a JSON object)
  - **Default:** `{}`
  - **Description:** The starting values every account uses for the options in **Settings > Preferences**

#### Example (Docker Compose)

```yaml
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    environment:
      - 'DEFAULT_INTERFACE_SETTINGS={"chatBubble":false,"widescreenMode":true,"chatHoverPreview":false,"title":{"auto":false}}'
```

If the value is not valid JSON, or parses to something that is not an object, it is ignored and no defaults are applied.

:::tip Reach beyond the Preferences page
The defaults apply to a person's whole settings record, which is wider than the **Preferences** page. The environment variable therefore accepts keys written by the other personal settings pages as well, such as `system` (a personal system prompt), `params` (personal advanced parameters), `notificationSound` and `keyboardShortcuts`, even though the editor in Settings only offers the interface controls. They inherit just like the keys in the table.
:::

---

## Setting keys

Every option on the **Settings > Preferences** page, in the order it appears there, with the name to use in `DEFAULT_INTERFACE_SETTINGS` and the value Open WebUI uses when you set no default.

### UI

This section is labeled **Display** in **Settings > Preferences**.

| Key | Label in Settings > Preferences | Built-in default |
| --- | --- | --- |
| `textScale` | UI Scale | `null` (shown as **Default**), otherwise a number from `1` to `1.5` |
| `fontFamily` | Font Family | `null` (shown as **Default**), otherwise the name of a font |
| `highContrastMode` | Accessibility Mode | `false` |
| `showChatTitleInTab` | Display Chat Title in Tab | `true` |
| `userLocation` | Allow User Location | `false` |
| `hapticFeedback` | Haptic Feedback (Android) | `false` |
| `copyFormatted` | Copy Formatted Text | `false` |
| `showUpdateToast` | Toast Notifications for New Updates | `true` |
| `showChangelog` | Show "What's New" Modal on Login | `true` |

`textScale` is the **UI Scale** slider and `highContrastMode` is **Accessibility Mode**. Accessibility Mode raises the contrast of off switches, empty checkboxes, slider tracks and the outline on your own channel reactions, and underlines the Admin Panel tab you are on. It also enlarges small buttons, such as those in the sidebar, the note tabs, the model picker and the canvas and artifact tab menus. In notes, checked task items keep full contrast, task checkboxes get a larger click area and list drag handles stay visible at a larger size. In light mode, green and yellow text is darker. Tooltips also stay open while the pointer is on them, so you can move onto one to read it. With Accessibility Mode on, phones allow pinch zoom up to 5x. With it off, zoom stays locked, so phones do not zoom into small text fields on their own.

With **Copy Formatted Text** enabled, the assistant response's **Copy** action tries to put both HTML and plain text on the clipboard. The app you paste into chooses the format, so a plain-text editor still pastes plain text. If the browser's rich clipboard write fails, Open WebUI tries to copy plain text instead.

`fontFamily` names a font that has to be installed on each person's own machine. Nothing is downloaded, so a default naming a font your users do not have simply falls back to the standard one, and everybody sees the usual interface. Set it only where you know what is installed, such as a managed fleet with a corporate typeface.

### Chat

| Key | Label in Settings > Preferences | Built-in default |
| --- | --- | --- |
| `enableMessageQueue` | Enable Message Queue | `true` |
| `chatDirection` | Chat Direction | `"auto"`, or `"LTR"` / `"RTL"` |
| `landingPageMode` | Landing Page Mode | `""` (shown as **Default**), or `"chat"` |
| `backgroundImageUrl` | Chat Background Image | `null` |
| `chatBubble` | Chat Bubble UI | `true` |
| `showUsername` | Display the Username Instead of You in the Chat | `false` |
| `widescreenMode` | Widescreen Mode | `false` |
| `temporaryChatByDefault` | Temporary Chat by Default | `false` |
| `chatFadeStreamingText` | Fade Effect for Streaming Text | `true` |
| `renderMarkdownInUserMessages` | Render Markdown in User Messages | `true` |
| `renderMarkdownInAssistantMessages` | Render Markdown in Assistant Messages | `true` |
| `renderMarkdownInPreviews` | Render Markdown in Previews | `true` |
| `title.auto` | Title Auto-Generation | `true` |
| `autoFollowUps` | Follow-Up Auto-Generation | `true` |
| `autoTags` | Chat Tags Auto-Generation | `true` |
| `responseAutoCopy` | Auto-Copy Response to Clipboard | `false` |
| `scrollOnResponseGeneration` | Response Auto-Scroll | `true` |
| `scrollOnBranchChange` | Scroll On Branch Change | `true` |
| `insertSuggestionPrompt` | Insert Suggestion Prompt to Input | `false` |
| `keepFollowUpPrompts` | Keep Follow-Up Prompts in Chat | `false` |
| `insertFollowUpPrompt` | Insert Follow-Up Prompt to Input | `false` |
| `regenerateMenu` | Regenerate Menu | `true` |
| `collapseCodeBlocks` | Always Collapse Code Blocks | `false` |
| `expandDetails` | Always Expand Details | `false` |
| `collapseIntermediateSteps` | Collapse Intermediate Steps | `false` |
| `chatHoverPreview` | Chat Hover Previews | `true` |
| `displayMultiModelResponsesInTabs` | Display Multi-model Responses in Tabs | `false` |
| `machineFileDisplay` | Machine File Display | `"sidebar"` (**Sidebar**), or `"inline"` (**Inline**) |
| `stylizedPdfExport` | Stylized PDF Export | `true` |
| `showFloatingActionButtons` | Floating Quick Actions | `true` |
| `floatingActionButtons` | Floating Quick Actions > **Manage** | `null` |
| `webSearch` | Web Search in Chat | `null` (shown as **Default**), or `"always"` |

`title.auto` is nested, so in the environment variable it is written `{"title": {"auto": false}}`.

With **Collapse Intermediate Steps** on, a finished reply that used tools folds its thinking and tool calls into one row above the final answer. The row reads **Worked for** and the time the reply took. While the reply is still being written, the row reads **Working for** and the time so far. A reply still waiting on a tool approval is not folded.

### Input

| Key | Label in Settings > Preferences | Built-in default |
| --- | --- | --- |
| `ctrlEnterToSend` | Enter Key Behavior | `false` (**Enter to Send**); `true` is **Ctrl+Enter to Send**, in chats, channel messages and thread replies |
| `showInputSelections` | Show Input Selections | `false` |
| `richTextInput` | Rich Text Input for Chat | `true` |
| `promptAutocomplete` | Prompt Autocompletion | `false` |
| `showFormattingToolbar` | Show Formatting Toolbar | `false` |
| `insertPromptAsRichText` | Insert Prompt as Rich Text | `false` |
| `largeTextAsFile` | Paste Large Text as File | `false` |

**Show Input Selections** displays indicators beside the chat input's **+** menu for tools, skills and filters already selected in the chat and for eligible capabilities that are on. Check the effective switch in the user's **Settings > Preferences** first. If it is on and a selected tool still has no indicator for a non-admin, check **Selected Tools** under **Visible controls** in the admin **Settings > Interface**. The other indicators have their own visibility switches.

### Artifacts

This section is labeled **Previews** in **Settings > Preferences**.

| Key | Label in Settings > Preferences | Built-in default |
| --- | --- | --- |
| `detectArtifacts` | Open Previews Automatically | `true` |
| `iframeSandboxAllowScripts` | iframe Sandbox Allow Scripts | `true` |
| `iframeSandboxAllowSameOrigin` | iframe Sandbox Allow Same Origin | `false` |
| `iframeSandboxAllowForms` | iframe Sandbox Allow Forms | `true` |
| `iframeSandboxAllowDownloads` | iframe Sandbox Allow Downloads | `true` |

In **Visible controls**, the chat preview tab is labeled **Previews**. **iframe Sandbox Allow Scripts** and **iframe Sandbox Allow Downloads** also apply to interactive [visualizations](/features/chat/code-execution#visualizations).

### Voice

| Key | Label in Settings > Preferences | Built-in default |
| --- | --- | --- |
| `voiceInterruption` | Allow Voice Interruption in Call | `false` |
| `showEmojiInCall` | Display Emoji in Call | `false` |

### File

| Key | Label in Settings > Preferences | Built-in default |
| --- | --- | --- |
| `defaultUploadContext` | Default Upload Mode | `"focused"` (**Relevant passages**); `"full"` is **Full text** |
| `imageCompression` | Image Compression | `false` |
| `imageCompressionSize` | Image Compression > **Manage** | `{"width": "", "height": ""}` |
| `imageCompressionInChannels` | Compress Images in Channels | `true` |

:::note Rows that are not always on screen
A few controls only appear when they can apply, for example **Machine File Display** once a machine is available, or **Web Search in Chat** while web search is on and allowed. Setting a default for them still works, and it takes effect for the people who see the control.
:::

---

## What this does not do

- **It only sets starting values.** Everyone can still change every option in **Settings > Preferences**. To hold people to your values, take **Interface Settings Access** away from them (see [Locking the defaults](#locking-the-defaults)) or hide single options with [Visible controls](#hiding-controls).
- **It only changes options nobody has set.** Whatever someone already set for themselves keeps its value, and the options they never set move from the built-in value to yours.
- **Theme and Language stay in the browser.** Use [`DEFAULT_LOCALE`](/reference/env-configuration#default_locale) to choose the starting language.

---

## Locking the defaults

If a set of accounts should stay exactly on your values, remove the **Interface Settings Access** permission from them (see [Permissions](/features/authentication-access/rbac/permissions)). Doing so hides the interface options in **Settings > Preferences** and drops any interface change those accounts try to save, so their interface keeps whatever you have configured. Admins are exempt from the permission and can always change their own settings.

---

## Hiding controls

**Visible controls** in **Settings > Interface** (admin section) hides single controls from everyone except admins. Hiding only removes the control from view. Its value and the feature behind it stay in effect, so use a [permission](/features/authentication-access/rbac/permissions) to stop people using a feature. Hiding **Archive** also hides unarchiving and **Archive All Chats**. A section or menu entry whose controls are all hidden disappears with them, such as **Attachments** in the chat input menu or the **Features** section of the model editor. The same list can be set with [`UI_VISIBILITY`](/reference/env-configuration#ui_visibility).

---

## Related

- [`DEFAULT_INTERFACE_SETTINGS`](/reference/env-configuration#default_interface_settings) in the environment variable reference
- [Understanding Settings](/getting-started/quick-start/settings), on how admin and user settings relate
- [Permissions](/features/authentication-access/rbac/permissions), for **Interface Settings Access**

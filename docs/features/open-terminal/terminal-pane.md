---
sidebar_position: 11
title: "Terminal Pane"
---

# The Terminal Pane

Under the [file browser](./file-browser.md) sits a live view of what the AI is running. Every command the AI starts gets its own tab. For your own interactive shell, pick **New Terminal** from the **+** menu of the **Tabs**. You can open several side by side.

It appears once the AI has run a command, collapsed as a single strip labelled **Sessions**. When commands are running, the strip carries a count of how many. Click the strip, or the chevron at its right, to open it. Drag the top edge of the open pane to resize it.

---

## A tab per command

Every command the AI runs appears as its own tab, labelled with the command itself. The dot in front of the label is the status:

| Dot | Meaning |
| :--- | :--- |
| Green | Still running |
| Grey | Finished, whatever the exit code, or the terminal no longer knows about it |

Hovering a tab spells the same thing out in words, including the exit code. Select a tab to watch that command's output as it arrives. A command that has produced more output than the pane keeps starts with a line saying earlier output was omitted.

Tabs for commands that have finished carry a **✕** that dismisses them. Only finished commands can be dismissed. A tab you dismiss stays gone, even though the command itself is still listed by the terminal.

A command still running when the model's call returns also streams live output inside its chat card. Click the terminal icon (**View session**) on the card to open a read-only view of the session's output.

## Naming of shell tabs

A **New Terminal** tab is named after the title the running program sets, so a tab with an editor, a dev server or an agent in it says so, and an idle shell shows its own title. Next to the name, an icon shows what the tab is running. Well-known programs such as Claude Code or Python get their own icon, and any other program gets the plain terminal icon. The icon follows the program that Open Terminal reports as running in the foreground, which it does on Unix-like systems. Keep Open Terminal up to date, see [Updating](/features/open-terminal/setup/updating).

## Running commands from chat

With a machine selected, `bash`, `sh`, `shell` and `zsh` code blocks in chat show a **Run** button. Click it to open a new terminal tab and run the block there.

## Shared tabs

A model or coding agent can open a **Browser**, **Terminal** or **Desktop** tab beside your chat so you can watch and interact with the same session. New browser and terminal sessions open beside the chat by default, and the model can open an existing session or the desktop when you ask. Shared tabs require Open Terminal 0.19.3 or newer.

**Browser** tabs require Chrome or Chromium on the connected machine. See [The Browser tab](./use-cases/web-development.md#the-browser-tab).

---

## Good to know

:::tip Dismissing only hides a view
Dismissing a tab or collapsing the pane leaves the AI's commands running. These controls only change what you see.
:::

:::info Only the tab you are looking at sends output
The command list streams live, and so does the output of the tab on screen while the pane is open. A command in a background tab sends no output to your browser until you switch to it.
:::

:::info Extra keys on touch screens
On a phone or tablet, a row below the terminal in a **New Terminal** tab adds **Tab**, **Esc**, **Ctrl**, **^C**, **Paste** (on HTTPS when the browser supports reading the clipboard), the arrow keys and `| ~ / - _`, the keys a touch keyboard lacks. **Ctrl** applies to the next key you type or tap.
:::

:::info One terminal at a time
The pane follows the terminal selected in the chat, the same as the file browser. Switching terminals switches which instance you are looking at.
:::

---

## For self-hosted terminal servers

Open WebUI proxies the interactive terminal over a websocket, and that connection carries `X-User-Id` and `X-Session-Id` headers naming the signed-in user and the chat the terminal belongs to, the same as the HTTP proxy. A terminal server that scopes sessions per user sees the same identity on both.

Open WebUI sets `X-User-Id` from the authenticated session, so a browser cannot choose it. `X-Session-Id` is the chat ID the browser reports.

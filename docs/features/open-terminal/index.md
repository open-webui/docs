---
sidebar_position: 3
title: "Open Terminal"
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

# Open Terminal

<ThemedImage
  alt="Terminal: a screen block with a cursor"
  sources={{
    light: useBaseUrl('/images/banners/terminal-light.svg'),
    dark: useBaseUrl('/images/banners/terminal-dark.svg'),
  }}
  style={{ width: '100%', margin: '0.25rem 0 1.75rem' }}
/>

**Turn Open WebUI into a full agent harness.**

[View on GitHub →](https://github.com/open-webui/open-terminal)

An agent harness is the system around a model that lets it do real work: instructions, context, tools, state, permissions, feedback loops, observability and an execution environment. Open WebUI already gives you the control side of that harness: models, chats, knowledge, prompts, tools, MCP connections, memory, users, permissions, automations and shared workflow controls. Open Terminal completes it with the part most chat products are still missing: a real computer substrate where actions run and evidence comes back.

That means the agent does the work itself. It can plan, create files, run code, inspect output, install dependencies, start servers, render previews, recover from errors and continue until there is an artifact you can use: a script, report, patch, chart, website, migration or organized folder.

Open Terminal is the computer-like workspace that makes Open WebUI's agent loop capable of acting on files, code, packages, servers, documents and generated artifacts. Run it in Docker for isolation or bare metal when the agent should work directly on the host.

![Open WebUI with Open Terminal selected and the Files tab open beside a new chat](/images/open-terminal-file-browser.png)

## The Right Mental Model

Modern agentic workflows are stateful loops:

1. Understand the goal.
2. Inspect the workspace.
3. Choose an action.
4. Run the action.
5. Observe the result.
6. Repair, continue or verify.

Open WebUI coordinates that loop. Open Terminal gives the loop a real place to happen: files to inspect, code to run, outputs to verify and artifacts to hand back. Together, they form the full harness: model, context, tools, state, action, observation and verification.

---

## How the Harness Fits Together

| | Open WebUI | Open Terminal |
| :--- | :--- | :--- |
| Harness role | Control layer: prompts, context, tools, state, permissions, users and workflow UI | Action layer: a computer-like workspace the model can act inside |
| Context | Conversations, uploaded files, knowledge bases, memories, notes, channels | Files, folders, terminal output, logs, previews, documents and generated artifacts |
| Action | Builtin tools, MCP/OpenAPI tools, automations, sub-agents | Create files, run commands, install packages, execute code, start servers, use Git, process documents |
| Feedback loop | Tool calls, conversation state, model routing and workflow progression | Observe the workspace, change it, run it, inspect the result, fix, retry, verify |
| Boundary | Open WebUI permissions and configuration | Docker sandbox or direct host access |

---

## Agent Workloads

### Data analysis and reporting

Upload spreadsheets, CSVs, databases or exported logs. The agent can inspect the files, write analysis code, install libraries, generate charts and return a finished report.

![AI analyzing data from a spreadsheet](/images/open-terminal-ai-csv-analysis.png)

### Document search and extraction

Point the agent at a folder of PDFs, Word docs, spreadsheets or emails. It can search, extract, convert, summarize, cross-reference and produce structured output.

![The AI reading a folder of contract files and summarising the renewal](/images/open-terminal-document-search.png)

### Web development with live preview

Describe a site or app. The agent can create the files, install dependencies, start a dev server and render the result inside a Browser tab (requires Chrome or Chromium on the machine). Iterate by describing changes in chat.

![A chat beside a live preview of the event site the AI is serving](/images/open-terminal-live-site-preview.png)

### Software development

Clone repos, inspect architecture, run test suites, debug failures, refactor code and work with Git. The agent runs and verifies the code it writes.

### File and system automation

Bulk rename, sort, deduplicate, convert, compress and organize files. Manage disk usage, process logs, prepare exports and automate repeatable operations.

![The AI renaming 43 photos to prefix each filename with its date](/images/open-terminal-bulk-rename.png)

### Long-running commands

A command still running when the model's call returns keeps running. When it exits, its result appears in the chat and starts the model's next reply, so the model can start a build or a server and carry on with other work. This works in saved chats only. Very long output is cut to the end, and the model can read the log for the rest. You can follow live output inside the command's chat card and click the terminal icon (**View session**) for a read-only view. See [Terminal Pane](/features/open-terminal/terminal-pane#a-tab-per-command).

### Shared tabs

Models and coding agents can open a browser, terminal or desktop tab beside your chat so you can watch and interact with the same session. This requires Open Terminal 0.19.3 or newer. See [Shared tabs](/features/open-terminal/terminal-pane#shared-tabs).

### Open WebUI from the machine

Commands the model runs and coding agents on the machine can call Open WebUI back with the `owui` command, as your user. Terminal tabs you open yourself can run it too. It lists and downloads your files, searches knowledge bases, calls tools and connectors, reads skills and updates tasks. Open WebUI opens the connection to the machine itself, and the machine reaches Open WebUI back through that same connection. This needs Open Terminal 0.19.0 or later. Admin connections have **Open WebUI Access** off by default, and [Tether](/ecosystem/tether) connections have it on. See [What `owui` can reach](/features/open-terminal/advanced/security#what-owui-can-reach) for details and restrictions.

---

## Get Started

**[Installation →](/features/open-terminal/setup/installation)** · **[Connect to Open WebUI →](/features/open-terminal/setup/connecting)**

To run Open Terminal on your own server or laptop without Docker, [add it as an SSH machine](/features/open-terminal/setup/ssh-machines). To run it on the Open WebUI server itself, [add a local machine](/features/open-terminal/setup/local-machine), which also works when Open WebUI runs in Docker.

:::info Model requirements
Open Terminal needs a model that performs tool calling at agentic quality. Working inside a computer substrate is a multi-step loop: choose an action, observe files or output, decide what changed, recover from errors and repeat across many turns. Small models often fail at that loop even when they can emit a valid tool call. Use a capable frontier model for complex software, data and automation work. Native tool calling is the default. [Check the model's tool-calling mode](/features/open-terminal/setup/connecting#8-enable-native-function-calling) if tools are not firing.
:::

---

## Use Cases

- **[Code execution](/features/open-terminal/use-cases/code-execution)**: write, run and debug scripts
- **[Software development](/features/open-terminal/use-cases/software-development)**: repos, tests, debugging, refactoring, Git
- **[Document & data analysis](/features/open-terminal/use-cases/file-analysis)**: spreadsheets, PDFs, Word docs, emails
- **[Web development](/features/open-terminal/use-cases/web-development)**: build and preview websites in the Browser tab
- **[System automation](/features/open-terminal/use-cases/system-automation)**: file management, backups, batch operations
- **[Advanced workflows](/features/open-terminal/use-cases/advanced-workflows)**: skills for data reports, research, code review and more
- **[Agents](/features/open-terminal/agents)**: agents such as Claude Code, Codex or Goose in the model picker
- **[File browser](/features/open-terminal/file-browser)**: uploading, previewing, editing files, Git

---

## Enterprise Multi-User

Need separate agent workspaces for your team? **[Terminals](/features/open-terminal/terminals/)** is the orchestrator for Open Terminal. It starts a separate instance per user, chat or model, with automatic lifecycle management, resource limits, custom images, persistent storage and shareable terminals with their own environments.

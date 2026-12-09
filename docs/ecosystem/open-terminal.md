---
title: "Open Terminal & Terminals"
description: "Build apps, produce reports and run agents in Open WebUI. Open Terminal gives your AI a computer. Terminals gives each person or project a workspace."
sidebar_position: 2
---

# Open Terminal & Terminals

**Give your AI a computer. Get work done in chat.**

Ask for a dashboard and open a working app beside your conversation. Give your AI a spreadsheet and get back a report you can send. Bring a codebase and have it make changes, run tests and fix what fails.

**Open Terminal** gives your AI a real environment with files, software, a browser and a command line, connected directly to Open WebUI. **Terminals** runs those environments on demand, giving each person, chat or team an isolated workspace.

![Open WebUI with an Open Terminal workspace and its file browser beside the chat](/images/open-terminal-file-browser.png)

## Open Terminal

[Open Terminal](/features/open-terminal) turns Open WebUI into a full agent workspace where models can install packages, write code, start local servers and preview deliverables beside the chat. Run it in Docker for an isolated container or directly on a host machine.

Open Terminal works with capable local or cloud models using native tool calling, and it also hosts coding agents such as Claude Code, Codex, Cursor and Gemini CLI in Open WebUI's model picker. See the [Open Terminal guide](/features/open-terminal) for workloads and capabilities, [Installation](/features/open-terminal/setup/installation) to deploy it, [Connecting to Open WebUI](/features/open-terminal/setup/connecting) to add it and [Agents](/features/open-terminal/agents) for supported CLI agents.

## Terminals

[Terminals](/features/open-terminal/terminals) is the orchestrator for running Open Terminal across people, chats and teams on Docker or Kubernetes. Admins define reusable templates with set images, startup scripts, storage and resource limits, and Terminals starts and stops containers on demand while keeping user files intact.

See [Terminals (Orchestrator)](/features/open-terminal/terminals) for deployment and [Creating Machines](/features/open-terminal/terminals/orchestration/creating-terminals) for sharing workspace templates with groups.

## Desktop and licensing

For a desktop app that connects your own computer to Open WebUI, see [Open WebUI Tether](/ecosystem/tether).

Open Terminal is [MIT licensed](https://github.com/open-webui/open-terminal/blob/main/LICENSE) and also works with external applications through its REST API. [Terminals](https://github.com/open-webui/terminals/blob/main/LICENSE) is free for development and testing, and production use requires an [Open WebUI Enterprise License](/enterprise) with Terminals access.

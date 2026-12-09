---
sidebar_position: 3
title: "Open Terminal"
description: "Give AI models a real computer workspace in Docker or on your host to run code, browse files, preview apps and run coding agents."
hide_title: true
---

<BannerFrame
  slug="terminal"
  alt="Terminal: a screen block with a cursor"
/>

Turn Open WebUI into a full agent harness. Open WebUI provides the control layer (models, prompts, knowledge, tools, permissions and automations), and [Open Terminal](https://github.com/open-webui/open-terminal) adds the real computer workspace where models act on files, run commands, install packages, start servers, preview websites, recover from errors and hand back finished artifacts. Run it inside Docker for isolation or directly on your host.

<MediaFrame
  src="/images/open-terminal-file-browser.png"
  alt="Open WebUI with Open Terminal selected and the Files tab open beside a new chat"
  caption="Open Terminal connected with the Files tab open beside chat"
/>

## The Right Mental Model

Agentic workflows run as stateful loops.

1. Understand the goal.
2. Inspect the workspace.
3. Choose an action.
4. Run the action.
5. Observe the result.
6. Repair, continue or verify.

Open WebUI coordinates the loop, and Open Terminal gives it a real filesystem and shell where every action produces verifiable output.

## How the Harness Fits Together

<ConfigTable>

| | Open WebUI | Open Terminal |
| :--- | :--- | :--- |
| **Harness role** | Control layer (prompts, context, tools, state, permissions, users and workflow UI) | Action layer (a computer workspace the model acts inside) |
| **Context** | Conversations, uploaded files, knowledge bases, memories, notes and channels | Files, folders, terminal output, logs, previews, documents and generated artifacts |
| **Action** | Builtin tools, MCP and OpenAPI tools, automations and sub-agents | Create files, run commands, install packages, execute code, start servers, use Git and process documents |
| **Feedback loop** | Tool calls, conversation state, model routing and workflow progression | Observe the workspace, change it, run it, inspect output, fix, retry and verify |
| **Boundary** | Open WebUI permissions and configuration | Docker sandbox or direct host access |

</ConfigTable>

## Agent Workloads

### Data analysis and reporting

Upload spreadsheets, CSVs, databases or exported logs. The agent inspects the data, writes analysis scripts, installs libraries, generates charts and returns a finished report.

<MediaFrame
  src="/images/open-terminal-ai-csv-analysis.png"
  alt="AI analyzing data from a spreadsheet"
  caption="Analyzing uploaded spreadsheet data and producing charts"
/>

### Document search and extraction

Point the agent at a folder of PDFs, Word documents, spreadsheets or emails to search, extract, convert, summarize, cross-reference and export structured results.

<MediaFrame
  src="/images/open-terminal-document-search.png"
  alt="The AI reading a folder of contract files and summarising the renewal"
  caption="Searching and summarizing a folder of contract documents"
/>

### Web development with live preview

Describe a site or web app. The agent writes the code, installs dependencies, starts a dev server and previews the running app inside Open WebUI as you iterate in chat.

<MediaFrame
  src="/images/open-terminal-live-site-preview.png"
  alt="A chat beside a live preview of the event site the AI is serving"
  caption="Live website preview side by side with the chat"
/>

### Software development

Clone repositories, inspect project structure, run test suites, debug failures, refactor code and commit with Git while verifying every change against real output.

### File and system automation

Bulk rename, sort, deduplicate, convert, compress and organize files, inspect disk usage, process logs and automate repeatable shell tasks.

<MediaFrame
  src="/images/open-terminal-bulk-rename.png"
  alt="The AI renaming 43 photos to prefix each filename with its date"
  caption="Bulk-renaming photos with date prefixes"
/>

### Long-running commands

Commands still running when a tool call returns stay active in the background. Once a command exits, its result arrives in chat and starts the model's next reply so the agent can kick off a build or server and continue working. This applies to saved chats only. Very long output trims to the end while leaving the full log available for the model to read.

### Open WebUI from the machine

Commands and coding agents running on the machine can call Open WebUI back with the `owui` CLI as your user to list and download files, search knowledge bases, invoke tools and connectors, read skills and update tasks. Traffic returns through the same connection Open WebUI opened to the machine. This requires Open Terminal 0.19.0 or newer. Administrators can limit what the machine may reach in [What `owui` can reach](/features/open-terminal/advanced/security#what-owui-can-reach).

## Get Started

<CardGrid cols={4}>
  <FeatureCard
    title="Installation"
    description="Run Open Terminal inside Docker for isolation or install it directly on bare metal."
    href="/features/open-terminal/setup/installation"
    icon="terminal"
  />
  <FeatureCard
    title="Connect to Open WebUI"
    description="Register your Open Terminal URL and bearer token inside Open WebUI."
    href="/features/open-terminal/setup/connecting"
    icon="plug"
  />
  <FeatureCard
    title="SSH Machines"
    description="Connect Open Terminal on your own server or laptop over SSH without Docker."
    href="/features/open-terminal/setup/ssh-machines"
    icon="wrench"
  />
  <FeatureCard
    title="Local Machine"
    description="Run Open Terminal directly on the Open WebUI server, including Docker deployments."
    href="/features/open-terminal/setup/local-machine"
    icon="sliders"
  />
</CardGrid>

:::info Model requirements
Open Terminal requires a model with strong multi-step tool calling. Complex coding, data and automation loops involve inspecting files, interpreting output, recovering from errors and iterating across many turns, where small models often stall. Use a capable frontier model for multi-step work. Native tool calling is enabled by default. Check [tool-calling mode](/features/open-terminal/setup/connecting#8-enable-native-function-calling) if tools are not invoked.
:::

## Use Cases

<CardGrid cols={3}>
  <FeatureCard
    title="Code Execution"
    description="Write, run and debug scripts in Python, Node, Bash and other runtimes."
    href="/features/open-terminal/use-cases/code-execution"
    icon="code"
  />
  <FeatureCard
    title="Software Development"
    description="Clone repositories, run tests, debug failures, refactor code and manage Git workflows."
    href="/features/open-terminal/use-cases/software-development"
    icon="terminal"
  />
  <FeatureCard
    title="Document & Data Analysis"
    description="Analyze spreadsheets, PDFs, Word documents and emails to produce reports and charts."
    href="/features/open-terminal/use-cases/file-analysis"
    icon="file"
  />
  <FeatureCard
    title="Web Development"
    description="Build web apps, run dev servers and inspect live previews in the Browser tab."
    href="/features/open-terminal/use-cases/web-development"
    icon="globe"
  />
  <FeatureCard
    title="System Automation"
    description="Automate file organization, batch conversions, backups and log processing."
    href="/features/open-terminal/use-cases/system-automation"
    icon="wrench"
  />
  <FeatureCard
    title="Advanced Workflows"
    description="Ready-made skills for data reports, competitive research, code reviews and more."
    href="/features/open-terminal/use-cases/advanced-workflows"
    icon="spark"
  />
  <FeatureCard
    title="Agents"
    description="Run coding agents such as Claude Code, Codex or Goose directly from the model picker."
    href="/features/open-terminal/agents"
    icon="layers"
  />
  <FeatureCard
    title="File Browser"
    description="Upload, download, preview, edit files and inspect Git repositories in the sidebar."
    href="/features/open-terminal/file-browser"
    icon="folder"
  />
  <FeatureCard
    title="Terminal Pane"
    description="Open interactive shell tabs beside the chat and share sessions with the model."
    href="/features/open-terminal/terminal-pane"
    icon="terminal"
  />
</CardGrid>

## Enterprise Multi-User

Deploy dedicated, isolated agent workspaces for every user, chat or model with automatic lifecycle management, resource limits, custom container images, persistent storage and shareable environments.

<CardGrid cols={2}>
  <FeatureCard
    title="Terminals (Orchestrator)"
    description="Provision per-user, per-chat or per-model Open Terminal containers automatically on Docker or Kubernetes."
    href="/features/open-terminal/terminals"
    icon="shield"
  />
  <FeatureCard
    title="Orchestration Guides"
    description="Configure custom images, environment variables, home boundaries, OpenShift and system prompts."
    href="/features/open-terminal/terminals/orchestration"
    icon="sliders"
  />
</CardGrid>

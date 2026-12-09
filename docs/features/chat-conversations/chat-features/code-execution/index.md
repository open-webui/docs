---
sidebar_position: 1
title: "Code Execution"
description: "Run Python code, render Mermaid diagrams, preview interactive artifacts and choose the right code execution backend in Open WebUI."
---

# Code Execution

Open WebUI runs code inside chat using your choice of execution backend, and also renders diagrams and interactive previews inline.

## Key Features

- **Code Interpreter** Lets models write and run Python code through the `execute_code` tool in Native mode (the default).
- **Python Execution** Runs Python in your browser with Pyodide or on a server with Jupyter for quick, self-contained tasks. Both are legacy engines, while [Open Terminal](/features/open-terminal) handles full native Python, arbitrary packages and shell workloads.
- **MermaidJS Rendering** Turns Mermaid syntax into flowcharts and diagrams directly inside replies. See [MermaidJS](/features/chat-conversations/chat-features/code-execution/mermaid).
- **Interactive Artifacts** Previews HTML pages, SVG graphics and JavaScript apps inside the conversation. See [Artifacts](/features/chat-conversations/chat-features/code-execution/artifacts).
- **Open Terminal** Connects a containerized shell execution API for full OS access, any language and package installation. See [Open Terminal](/features/open-terminal).

## Choosing a Code Execution Backend

Open WebUI supports in-chat legacy Python engines alongside containerized shell backends. Pick the option that matches your isolation, package and multi-user needs.

:::tip Recommended backend
Use [Open Terminal](/features/open-terminal) for real code execution, arbitrary packages, multiple languages and shell access. Use [Terminals](/features/open-terminal/terminals) when you need separate managed instances across an organization. Pyodide and Jupyter are legacy engines for lightweight, in-chat Python.
:::

### Pyodide (Legacy)

Pyodide is a legacy code-execution engine that runs Python inside your browser through WebAssembly. It is the zero-setup default for the in-chat Code Interpreter and works well for quick calculations, text processing and charts (matplotlib output is captured and displayed inline automatically).

- **Session file storage** The virtual filesystem at `/mnt/uploads/` persists across runs within a session via IndexedDB. Keeping files across page reloads requires [`ENABLE_PYODIDE_FILE_PERSISTENCE=true`](/reference/env-configuration#enable_pyodide_file_persistence) (off by default).
- **Built-in file browser** Turning on Code Interpreter adds a **Files** tab in the chat [tabs](/features/chat-conversations/chat-features/#tabs-side-panel) to inspect, upload and download files in `/mnt/uploads/`.
- **User file access** Files attached to messages are placed in `/mnt/uploads/` automatically so your code can read them.
- **Fixed package set and no shell** Pyodide runs slower than native Python, has no shell access and can use only its bundled libraries (`micropip`, `requests`, `beautifulsoup4`, `numpy`, `pandas`, `matplotlib`, `seaborn`, `scikit-learn`, `scipy`, `regex`, `sympy`, `tiktoken`, `pytz`, `openpyxl`, `python-pptx`, `python-docx` and the Python standard library). Additional packages cannot be installed at runtime.

:::note Mutually exclusive with Open Terminal
The Code Interpreter toggle and the Open Terminal toggle cannot be active at the same time. Turning one on turns the other off.
:::

### Jupyter (Legacy)

Jupyter is a legacy server-side Python engine that supports the full Python ecosystem, package installation and file generation.

:::warning Single-user or trusted setups only
Open WebUI connects to a single shared Jupyter instance with no per-user filesystem or process isolation. For shared or multi-user deployments, use [Open Terminal](/features/open-terminal) or [Terminals](/features/open-terminal/terminals).
:::

### Open Terminal

[Open Terminal](/features/open-terminal) is the recommended backend for real code execution. It runs shell commands, any programming language and package installations inside a Docker container, paired with Open WebUI's built-in file browser. See the [Open Terminal documentation](/features/open-terminal) for setup, capabilities and multi-user guidance.

### Terminals (Multi-Tenant Orchestrator)

[Terminals](/features/open-terminal/terminals) orchestrates separate Open Terminal instances per user, chat or model across Docker or Kubernetes with automatic provisioning and idle cleanup. See the [Terminals documentation](/features/open-terminal/terminals) for architecture, deployment and licensing details.

### Comparison

<ConfigTable>

| Consideration | Pyodide (Legacy) | Jupyter (Legacy) | Open Terminal | Terminals |
| :--- | :--- | :--- | :--- | :--- |
| **Runs in** | Browser (WebAssembly) | Server (Python kernel) | Server (Docker container) | Server (orchestrated containers) |
| **Library support** | Fixed subset | Full Python ecosystem | Full OS (any language, any tool) | Full OS (any language, any tool) |
| **Shell access** | None | Limited | Full shell | Full shell |
| **File persistence** | Session IDBFS (reload needs `ENABLE_PYODIDE_FILE_PERSISTENCE`) | Shared filesystem | Container filesystem | Persistent storage per instance |
| **File browser** | Built-in sidebar panel | None | Built-in sidebar panel | Built-in sidebar panel |
| **Isolation** | Browser sandbox | Shared environment | Container isolation | Separate instances per user, chat or model |
| **Setup** | Built-in | Global admin config | Settings → Integrations | Separate orchestrator service |
| **Best for** | Basic in-chat Python | Single-user dev setups | Individuals and small teams | Multi-tenant organizations |

</ConfigTable>

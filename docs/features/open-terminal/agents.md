---
sidebar_position: 9
title: "Agents"
---

# Agents

When the selected Open Terminal lists agents, they show up in the model picker next to your regular models. Pick one and the agent works in the machine's workspace, using the files and tools of that environment.

Which agents and models appear depends on the Open Terminal you select. The picker lists only the agents the machine reports as available.

Ask an agent to summarize project files, prepare a report or fix a bug and run the tests. You can follow its work, answer questions and review tool requests in chat.

For installation, login and connection steps, start with [Connect an Agent](/getting-started/quick-start/connect-an-agent#quick-start-with-open-terminal).

## Supported Agents

Open Terminal starts the installed CLI through the interface below. Install and authenticate the CLI as the user running the terminal. The `:agents` Docker image includes Codex and Claude Code.

| Agent | Interface | Executable |
| :--- | :--- | :--- |
| [Codex](/getting-started/quick-start/connect-an-agent/codex-cli) | Native app-server protocol | `codex` |
| [Claude Code](/getting-started/quick-start/connect-an-agent/claude-code) | Native streaming JSON protocol | `claude` |
| [Pi](/getting-started/quick-start/connect-an-agent/pi) | Native RPC protocol | `pi` |
| [Cursor](/getting-started/quick-start/connect-an-agent/cursor-cli) | ACP | `agent` |
| [Grok](/getting-started/quick-start/connect-an-agent/grok-build) | ACP | `grok` |
| [OpenCode](/getting-started/quick-start/connect-an-agent/opencode) | ACP | `opencode` |
| [Cline](/getting-started/quick-start/connect-an-agent/cline) | ACP | `cline` |
| [Gemini CLI](/getting-started/quick-start/connect-an-agent/gemini-cli) | ACP | `gemini` |
| [Hermes](/getting-started/quick-start/connect-an-agent/hermes-agent) | ACP | `hermes` |
| [Antigravity](/getting-started/quick-start/connect-an-agent/antigravity) | ACP | `agy` |
| [GitHub Copilot](/getting-started/quick-start/connect-an-agent/github-copilot) | ACP | `copilot` |
| [Goose](/getting-started/quick-start/connect-an-agent/goose) | ACP | `goose` |
| [Qwen Code](/getting-started/quick-start/connect-an-agent/qwen-code) | ACP | `qwen` |

[Agent Client Protocol (ACP)](https://agentclientprotocol.com/get-started/introduction) standardizes communication between an agent and its client. These integrations use ACP v1. Open Terminal launches the agent process, while Open WebUI handles its protocol messages for chat output, tool approvals and session continuation. The other three agents have dedicated protocol adapters.

The available models come from each CLI's discovery response. Features such as reasoning controls and session restoration depend on the agent and its version. Use versions of Open WebUI, Open Terminal and the CLI that support the desired integration. The [Open Terminal agent reference](https://github.com/open-webui/open-terminal#coding-agents-in-chat) lists launch commands and executable overrides.

## Add Another ACP Agent

Install and configure the agent in the terminal environment first. Then set `OPEN_TERMINAL_ACP_AGENTS` on the **Open Terminal server** to a JSON object containing an ID, display name and launch command. For example, for an installed Kiro CLI:

```bash
export OPEN_TERMINAL_ACP_AGENTS='{"kiro":{"name":"Kiro","command":"kiro-cli acp"}}'
```

Pass the same variable through your container environment if using Docker. Restart Open Terminal to load it, then select the machine in Open WebUI. Discovered models appear as `acp-kiro/<model>`.

The command must start an ACP v1 agent over standard input/output. It runs with the terminal user's files, environment and credentials. The agent must successfully report models during discovery to appear in the picker.

## Picking an Agent

Select a machine in the chat, then open the model picker. Each agent model is named `<agent>/<model>`.

- **One agent per conversation.** Add only one agent model to a chat. Agents cannot be combined with other models in a multi-model chat.
- **Regenerate, edit or fork.** You can regenerate a reply, edit an earlier message and fork or clone an agent chat. Codex can resume at the selected turn with an up-to-date Codex CLI. Claude Code needs an up-to-date [Open Terminal](/features/open-terminal/setup/updating) to do the same. Other agents start a new session with the chat history up to that point. File changes stay in the workspace.
- **Missing agents.** When the machine or its agent model is unavailable, the agent is removed from the selection and the default model is used.
- **Saved chats only.** Agent conversations need a saved chat.

## Chat Tools for the Agent

Claude Code and Codex get the chat's tools as an MCP server named `open-webui`, and so do ACP agents that support HTTP MCP. It carries the chat's workspace tools, OpenAPI tool servers and MCP connectors, and the built-in tools except those the agent already has or that only work inside a chat's own turn: `ask_user`, `execute_code`, `run_program`, `display_file`, `write_todos`, `timer` and the skill tools. With [API key endpoint restrictions](/features/authentication-access/api-keys#endpoint-restrictions) on, allow `/api/v1/mcp` so the agent can reach them. The requirements and the `owui` command are covered in [Open WebUI from the machine](/features/open-terminal#open-webui-from-the-machine). That server also includes the machine's browser, terminal and desktop tab tools so the agent can open a shared session beside the chat (see [Shared tabs](./terminal-pane.md#shared-tabs)).

## Reading the Steps

Agent steps and the terminal tool calls of regular models show as readable cards, such as a command with its output or a diff per edited file.

## Model IDs

The model part of an agent model ID uses only letters, digits, dashes and underscores. A model name with other characters, such as dots, has them replaced by dashes plus a short suffix. Pins, default models and [automations](/features/automations/#running-a-coding-agent) store this ID.

## Options

If the agent offers them for the selected model, **Reasoning effort** and **Service tier** appear in the model controls menu of the message input. Your choice is saved to your settings.

The **Reasoning Effort** advanced parameter, set in the chat controls or the model's advanced parameters, also reaches the agent when you set it yourself. A value from a custom parameter named `reasoningEffort` or `reasoning_effort` is read the same way. For ACP agents, when the agent does not offer the chosen level for the selected model, the reply fails with **Agent does not support the selected reasoning effort for this model**. Pick another level or clear the parameter.

## Working With an Agent

- **Attachments.** Files you attach are uploaded to the machine, and the agent is told their paths. Images (PNG, JPEG, GIF and WebP) are also sent to the agent itself, up to 10 MB per message in total.
- **Workspace.** A new conversation starts in the folder selected under **Choose working directory** in the message input. An existing agent conversation keeps its workspace, even if you browse to other folders in the [file browser](./file-browser.md).
- **Shared chats.** Only the machine owner or people they shared the chat with can reuse a chat's agent machine. To share it, the owner shares the chat with **Allow replies**, or shares the chat's folder with **Allow replies** and grants **Write** access. Each turn resumes the earlier agent conversation only when it runs as that same machine user.
- **Tool requests.** When the agent wants to run a tool, the request appears in the chat and follows the [tool permission mode](/features/tools#tool-approval). In **Auto** (offered when [`ENABLE_TOOL_PERMISSIONS`](/reference/env-configuration#enable_tool_permissions) and [`ENABLE_TOOL_PERMISSIONS_AUTO`](/reference/env-configuration#enable_tool_permissions_auto) are on), Codex uses its own reviewer and passes on only what it escalates. Claude Code and Grok do the same in agent versions that support it. Escalated actions still go through Open WebUI's approval checks. Other ACP agents keep asking for approval in **Auto** unless an administrator sets the **Engine** under [Auto permissions](/features/tools#auto).
- **Messages while it works.** With the [message queue](/features/chat/#send-while-a-reply-is-still-running) on, a message you send while Claude Code or Codex is working reaches the agent at its next tool step, and what it does next becomes the reply to that message. A message with attachments waits until the agent's turn ends. Other agents and older Claude Code versions answer queued messages after their turn.
- **Questions.** When the agent asks you a question, it appears in the chat and the agent waits for your answer. Questions are always shown, whichever permission mode is set.
- **Voice.** Agents work in [realtime voice calls](/features/voice/realtime-voice) when a machine is selected.
- **Chat titles.** A new chat is titled with the first 50 characters of your first message. When a [system model](/features/models/model-settings#system-model) is set and automatic title generation is on, the generated title replaces it. The system model also writes the chat's tags and follow-up suggestions when those are on.

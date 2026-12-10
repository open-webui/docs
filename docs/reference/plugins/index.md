---
title: "Plugin Development"
sidebar_position: 0
---

# Plugin Development

How to write the Python plugins Open WebUI runs: [tools](/features/tools/) the model calls, and [functions](/features/functions/) that change Open WebUI itself. Plugins run in the server process with full access, so read [Is it safe to install tools and functions?](/features/tools/#security) before giving anyone the right to create them.

| Page | What it covers |
| :--- | :--- |
| [Reserved Arguments](/reference/plugins/reserved-args) | `__user__`, `__event_emitter__`, `__metadata__` and the other injected arguments, and which plugin types get each |
| [Writing Tools](/reference/plugins/writing-tools) | The `Tools` class, docstrings, type hints, return values, the Tool Sandbox and external packages |
| [Pipe](/reference/plugins/pipe) | Add a model, a provider or an agent |
| [Filter](/reference/plugins/filter) | `inlet`, `request`, `stream` and `outlet` hooks, toggleable filters |
| [Action](/reference/plugins/action) | Buttons under a reply |
| [Event](/reference/plugins/event) | React to system events and register endpoints |
| [Events](/reference/plugins/events) | Send status, messages, citations and prompts to the chat with `__event_emitter__` and `__event_call__` |
| [Valves](/reference/plugins/valves) | Admin and user settings, input types, encryption |
| [Rich UI](/reference/plugins/rich-ui) | Embed interactive HTML in replies |
| [Under the Hood](/reference/plugins/under-the-hood) | What a plugin can reach inside the process, concurrency and workers |
| [Migrating to 0.9.0](/reference/plugins/migrating-to-0-9-0) | Moving plugins to the async backend |

For the tools Open WebUI ships itself, see [Built-in Tools](/reference/built-in-tools).

## The file header (frontmatter)

A triple-quoted docstring at the very top of the file holds the plugin's metadata. The first line of the file must be the opening `"""` on its own. Open WebUI reads it line by line as `key: value` pairs, not as YAML: each value is the rest of its line as plain text, so lists and multi-line values are not supported.

```python
"""
title: My Custom Function
author: your_name
author_url: https://github.com/your_name
description: One line about what the function does
funding_url: https://github.com/sponsors/your_name
version: 1.0.0
icon_url: https://example.com/icon.svg
required_open_webui_version: 0.4.0
requirements: requests, beautifulsoup4
"""
```

| Field | Purpose |
| :--- | :--- |
| `title` | Fills the **Name** and **ID** fields on creation when they are still empty |
| `description` | Fills the **Description** field when it is still empty |
| `author` / `author_url` | Attribution |
| `funding_url` | Adds a **Support** button with a heart to the row in **Settings > Functions** or **Workspace > Tools** |
| `version` | Shown as a version badge next to the name |
| `icon_url` | Icon on an action's button under replies and on a filter's toggle in the message input (a URL, not base64) |
| `required_open_webui_version` | The editor refuses to save on an older Open WebUI and says which version is needed |
| `requirements` | Comma-separated pip packages installed when the plugin loads, while [`ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS`](/reference/env-configuration#enable_pip_install_frontmatter_requirements) is on (the default). See [External packages](/reference/plugins/writing-tools#external-packages) |

## How the plugin type is detected

A function's type comes from the first top-level class found, in this order: `Pipe`, `Filter`, `Action`, `Event`. A file that defines both `Pipe` and `Filter` is a pipe, and a class with any other name, such as `ContentModerationFilter`, is not detected at all. A tool must define a class named `Tools`.

```python
# Detected as a Pipe function
class Pipe:
    async def pipe(self, body: dict) -> str:
        return "Hello from my custom model!"

# Detected as a Filter function
class Filter:
    async def inlet(self, body: dict) -> dict:
        return body
```

## When a plugin fails to load {#when-a-plugin-fails-to-load}

Loading executes the file. It fails on a syntax error, a failing `import`, an exception while the class is constructed, a file with no recognised class, or a hook (`pipe`, `inlet`, `action` and the like) written with plain `def` that Open WebUI could not rewrite as `async def` because it has a decorator or the class calls it as `self.<name>`.

- **Saving in the editor** runs the new code before storing it. Code that fails to load, or a failed `requirements` install, is refused: the Python error shows in the editor, nothing is written and the saved version keeps running.
- **Outside the editor**, the code runs again every time the module loads, for example after a restart. If that fails, Open WebUI switches the plugin off so it does not fail on every request and logs `Error loading module: <id>: <the error>`. A package installed into the container by hand instead of through `requirements` is the usual cause, since it is gone after a restart. Fix the code and switch the plugin back on.

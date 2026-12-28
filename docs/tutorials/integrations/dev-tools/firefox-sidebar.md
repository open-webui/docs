---
sidebar_position: 40
title: "Firefox Sidebar"
---

## Firefox AI Chatbot Sidebar

# Integrating Open WebUI as a Local AI Chatbot Browser Assistant in Mozilla Firefox

You can enable the AI Chatbox in the Firefox settings, but using your Open WebUI requires you to edit about:config as outlined below.

## Configuring Firefox

1. Type `about:config` in the Firefox address bar
2. Click `Accept the Risk and Continue`
3. Search for `browser.ml.chat.enabled` and toggle it to `true` if it's not already enabled
4. Search for `browser.ml.chat.hideLocalhost` and toggle it to `false`
5. Search for `browser.ml.chat.provider` and set it as your Open WebUI instance URL

Selecting a built-in cloud provider from the AI chatbox will overwrite these settings.

### Custom prompts

To add custom prompts to the context menu (i.e. when you right click on a web page), follow these steps:

1. Search for `browser.ml.chat.prompts.{#}` (replace `{#}` with a number, e.g., `0`, `1`, `2`, etc.)
2. Click the `+` button to add a new prompt
3. Enter the prompt label, value, and ID (e.g., `{"id":"My Prompt", "value": "This is my custom prompt.", "label": "My Prompt"}`)
4. Repeat the process to add more prompts as desired

### Custom Open WebUI parameters

Optional parameters can be appended to the Open WebUI instance URL in about:config

1. Search for `browser.ml.chat.provider`
2. Enter your Open WebUI instance URL, including any optional parameters (e.g., `https://my-open-webui-instance.com/?model=browser-productivity-assistant&temporary-chat=true&tools=jina_web_scrape`)

Open WebUI reads URL parameters such as `model`, `tools` and `q` to set up a chat. The full list is on the [URL parameters](/features/chat/url-parameters) page. The [document attachments in temporary chats](/features/knowledge/document-extraction#document-attachments-in-temporary-chats) section explains what the browser extracts and what goes to the backend when you use `temporary-chat`.

## Accessing the AI Chatbot Sidebar

To access the AI chatbot sidebar, use one of the following methods:

- Open the sidebar (usually on the top left of the window, under your tabs)
- Right click anywhere on a web page and use the AI sub menu
- Press `CTRL+Alt+X` to open the AI chatbot sidebar directly

---
sidebar_position: 0
title: "Connect Local and Cloud Models"
sidebar_label: "Connect a Provider"
description: "Connect local model servers and hosted APIs to Open WebUI, switch between their models, and compare responses in one interface."
---

# Connect Local and Cloud Models {#connect-a-provider}

Connect local model servers and cloud APIs to the same Open WebUI instance. Add a connection for each provider, then choose which model to use for a conversation.

Open WebUI supports multiple connection protocols, including **Ollama**, **OpenAI-compatible APIs** and **Open Responses**. Any cloud API or local server that speaks one of these protocols works out of the box. Just add a URL and API key, and your models appear in the dropdown.

---

## How It Works

```mermaid
flowchart LR
    A["Open WebUI<br/>(frontend)"]
    B["Provider API<br/>(cloud / local)"]
    C["Model<br/>(LLM / VLM)"]

    A -- HTTP --> B
    B -- Inference --> C
    C -- Tokens --> B
    B -- Stream --> A
```

![Provider connections in admin settings](/images/admin/admin-connections.png)

1. **You type a message** in Open WebUI
2. Open WebUI sends it to your provider's API endpoint
3. The provider runs inference on the selected model
4. Tokens **stream back** to Open WebUI in real time
5. You see the response in the chat interface

:::tip
Adding a provider is as simple as entering a URL and API key in **Settings > Connections** (admin section). Open WebUI auto-detects available models from most providers.
:::

---

## Use local and cloud models together

You need a running Open WebUI instance, administrator access, a reachable local model server, and an API key for the hosted provider you choose.

1. [Connect Ollama](/getting-started/quick-start/connect-a-provider/starting-with-ollama) and make sure a downloaded local model appears in the model selector.
2. Add a hosted connection using the [OpenAI](/getting-started/quick-start/connect-a-provider/starting-with-openai), [Anthropic](/getting-started/quick-start/connect-a-provider/starting-with-anthropic), or [OpenAI-compatible provider](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible) guide.
3. Start a conversation, select the local model, and send a short test message. Start another conversation with the hosted model and confirm that it also responds.
4. To send the same prompt to both models, use [Multi-Model Chats](/features/chat/#compare-models).

The selected endpoint determines where inference happens. Selecting a cloud model sends the prompt and included context to that provider. Comparing models sends the prompt to each selected endpoint. Separately configured cloud tools, extraction and embedding services keep using their own endpoints, whichever model runs locally. See [Chat Data Privacy & Encryption](/security/chat-data-privacy-and-encryption) when choosing providers for sensitive content.

## Choose the Right Connection Settings

Most providers work with a URL and an API key. A few need one extra choice in the connection dialog so Open WebUI knows what sits on the other end. In **Settings > Connections** (admin section), click **+** and choose **Ollama** for Ollama servers and **OpenAI-Compatible (Chat Completions)** for everything else, then use the table to see which settings your provider needs. **Search providers** at the top of the menu lists known providers and fills in the URL and API type for the one you pick. It is hidden in [offline mode](/tutorials/maintenance/offline-mode).

![Add Connection dialog with a URL and an API key filled in](/images/getting-started/quick-start/connection-dialog.png)

| You connect | Add it under | Settings to change |
|---|---|---|
| **Ollama** | Ollama | URL only. Open WebUI recognises Ollama on its own. See [Starting with Ollama](/getting-started/quick-start/connect-a-provider/starting-with-ollama). |
| **OpenAI, Anthropic, Gemini, Mistral, Groq, xAI and other OpenAI-format servers** | OpenAI-Compatible | URL and API key. Leave **Provider** on **Default**. |
| **OpenRouter and vLLM** | OpenAI-Compatible | URL and API key, then **Advanced > Provider > OpenRouter** or **vLLM**, which sends stored reasoning back to the model. |
| **DeepSeek (hosted API)** | OpenAI-Compatible | URL and API key, then **Advanced > Provider > llama.cpp**. DeepSeek's thinking mode needs its earlier reasoning sent back with every tool turn, and the llama.cpp setting is the one that sends it. |
| **Azure OpenAI** | OpenAI-Compatible | **Advanced > Provider > Azure OpenAI**, an **API Version** and your deployment names under **Model IDs**. Open WebUI also switches to Azure mode on its own for Azure-looking URLs. |
| **llama.cpp server** | OpenAI-Compatible | **Advanced > Provider > llama.cpp** to manage models from Open WebUI. See [Starting with llama.cpp](/getting-started/quick-start/connect-a-provider/starting-with-llama-cpp). |
| **LM Studio** | OpenAI-Compatible | **Advanced > Provider > LM Studio** to manage models from Open WebUI. |
| **LiteLLM proxy** | OpenAI-Compatible | **Advanced > Provider > LiteLLM**. |
| **A provider that offers the Responses API** | OpenAI-Compatible (Responses) | **API Type > Responses**. See [Open Responses](/getting-started/quick-start/connect-a-provider/starting-with-open-responses). |

The **Provider** setting names the format of the requests Open WebUI sends. Any server that speaks the llama.cpp format can use that option, including DeepSeek's hosted API. **Default** sends plain OpenAI format, which every OpenAI-compatible server accepts. The [Provider Setting](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible#the-provider-setting) section lists everything each option switches on, and [How Reasoning Is Sent Back](/features/models/reasoning-models#how-reasoning-is-sent-back) shows which provider sends reasoning back in which field.

To change it, open **Settings > Connections** (admin section), click the gear icon next to the connection (or **+**, then **OpenAI-Compatible (Chat Completions)**, for a new one), expand **Advanced** and pick the option from **Provider**. Save the dialog, then save the connection list. The dropdown shows on OpenAI-Compatible connections only. In the connection list, each OpenAI-compatible connection shows **OpenAI-Compatible**, its provider when one is set, and **Chat Completions** or **Responses** next to its URL.

![The Advanced section of a connection with Provider set to llama.cpp](/images/getting-started/quick-start/connection-provider-setting.png)

The other settings in the dialog:

| Setting | What it does |
|---|---|
| **Connection Type** | Labels the connection **Local** or **External**. The model selector uses the label for its Local and External filters. |
| **Auth** | **Bearer** sends your API key. **None** calls the server without a key. **Session**, **OAuth** and **Entra ID** forward the signed-in user's credentials or an Azure identity. **AWS SigV4** signs each request for Amazon Bedrock with the server's AWS credentials. |
| **API Type** | **Chat Completions** is the default. **Responses** switches the connection to the Responses API, and is picked for you when you enter an `api.openai.com` URL. |
| **Forward cookies** | Sends the cookies of the Open WebUI request on to this server. |
| **Headers** | Extra request headers in JSON format. Values can include [user variables](/features/models/system-prompts-and-parameters#user-variables) such as `{{user.variables.gateway_token}}`, filled from each user's **Settings > Profile > Advanced > User Variables**. An unset variable becomes an empty string. |
| **Prefix ID** | Adds a prefix and a dot to the ID and the display name of every model of this connection, for example `work.gpt-5.6`, so two connections that offer the same model stay apart. A name saved for the model in **Settings > Models** (admin section) replaces the prefixed name. |
| **Model IDs** | A list of the models to show, entered as chips. Leave it empty to show every model the server reports. When you edit a non-Azure OpenAI-Compatible connection, or after verifying a new one, the field suggests the provider's model IDs as you type. |
| **Upload** (image) | Sets a picture for the connection. Models from it that have no picture of their own show this one, and so do workspace models built on them. |

---

## Cloud Providers

Hosted APIs that require an account and API key. No hardware needed.

| Provider | Models | Guide |
|----------|--------|-------|
| **OpenAI** | GPT-5.6 Sol, GPT-5.6 Terra, GPT-5.6 Luna | [Starting with OpenAI →](/getting-started/quick-start/connect-a-provider/starting-with-openai) |
| **Anthropic** | Claude Opus 5, Sonnet 5, Haiku 4.5 | [Starting with Anthropic →](/getting-started/quick-start/connect-a-provider/starting-with-anthropic) |
| **OpenAI-Compatible** | DeepSeek, Mistral, Groq, OpenRouter, Vercel AI Gateway, Amazon Bedrock, Azure, and more | [OpenAI-Compatible Providers →](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible) |

---

## Local Servers

Run downloaded models on your own hardware. Authentication depends on how you configure the local server. If you want Open WebUI to install and manage **Ollama** or **llama.cpp** for you on this server or over SSH, use [Runtimes](/getting-started/quick-start/connect-a-provider/runtimes).

| Server | Description | Guide |
|--------|-------------|-------|
| **Ollama** | Run and manage downloaded models locally | [Starting with Ollama →](/getting-started/quick-start/connect-a-provider/starting-with-ollama) |
| **llama.cpp** | Efficient GGUF model inference with OpenAI-compatible API | [Starting with llama.cpp →](/getting-started/quick-start/connect-a-provider/starting-with-llama-cpp) |
| **vLLM** | High-throughput inference engine for production workloads | [Starting with vLLM →](/getting-started/quick-start/connect-a-provider/starting-with-vllm) |

More local servers (LM Studio, LocalAI, Docker Model Runner, Lemonade) are covered in the [OpenAI-Compatible Providers](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible#local-servers) guide.

---

## Other Connection Methods

| Feature | Description | Guide |
|---------|-------------|-------|
| **Open Responses** | Connect providers using the Open Responses specification | [Starting with Open Responses →](/getting-started/quick-start/connect-a-provider/starting-with-open-responses) |
| **Functions** | Extend Open WebUI with custom pipe functions for any backend | [Starting with Functions →](/getting-started/quick-start/connect-a-provider/starting-with-functions) |

---

## Looking for Agents?

If you want to connect an autonomous AI agent (with terminal access, file operations, web search, and more) instead of a plain model provider, see [**Connect an Agent**](/getting-started/quick-start/connect-an-agent).

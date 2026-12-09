---
sidebar_position: 5
title: "Autocomplete"
description: "Enable inline AI ghost-text completions as you type prompts in the Open WebUI chat input."
---

# Autocomplete

Open WebUI offers an **AI-powered Autocomplete** feature that suggests text completions in real-time as you type your prompt. It acts like a "Copilot" for your chat input, helping you craft prompts faster using your configured system model.

## How It Works

When enabled, Open WebUI monitors your input in the chat box. When you pause typing, it sends your current text to a lightweight **System Model**. This model predicts the likely next words or sentences, which appear as "ghost text" overlaying your input.

- **Accept Suggestion**: Press `Tab` to accept the suggestion.
- **Accept on a Touch Screen**: Swipe right across the chat input by more than 50 pixels. Only a swipe that moves farther sideways than up or down counts.
- **Reject/Ignore**: Simply keep typing to overwrite the suggestion.

:::info
**Performance Recommendation**

Autocomplete functionality relies heavily on the response speed of your **System Model**. We recommend using a small, fast, **non-reasoning** model to ensure suggestions appear instantly.

**Recommended Models:**
- **Qwen 3.5** (`qwen3.5:0.8b` or `qwen3.5:2b`)
- **GPT-5.6 Luna** (optimized for low latency and cost)
- **Gemini 3.5 Flash-Lite**

Avoid reasoning models and heavy Chain-of-Thought models for this feature. Their latency makes autocomplete sluggish.
:::

## Configuration

The Autocomplete feature has two layers. **Global** availability is set by an admin, and **User** preference is set by each user.

### 1. Configuring Autocomplete (Global)

**Admin settings:**
Go to **Settings > System Model** (admin section) and toggle **Autocomplete Generation** under **Input**.

### 2. User Configuration (Personal)

Even if enabled globally, individual users can turn it off for themselves if they find it distracting.

- Go to **Settings > Preferences**.
- Toggle **Prompt Autocompletion**.

The admin switch is called **Autocomplete Generation**. Both switches control the same feature.

:::note
If the Admin has disabled Autocomplete globally, the **Prompt Autocompletion** switch is hidden in personal settings.
:::

## Performance & Troubleshooting

### Why aren't suggestions appearing?
1. **Check Settings**: Ensure it is enabled in **both** Admin and User settings.
2. **System Model**: Go to **Settings > System Model** (admin section) and check which **System Model** is selected. When none is set, the chat's current model generates the suggestions, so a chat with no model selected gets no suggestions.
3. **Latency**: If your System Model is large or running on slow hardware, predictions might arrive too late to be useful. Switch to a smaller model.
4. **Reasoning Models**: Ensure you are **not** using a "Reasoning" model (like o1 or o3), as their internal thought process creates excessive latency that breaks real-time autocomplete. If you are stuck with one, you can turn its `reasoning_effort` down under **System Model Parameters** in **Settings > System Model** (admin section). That setting is shared by every background task, so read [System Model](/features/administration/task-models#system-model-parameters) first.

### Performance Impact
Autocomplete sends a request to your LLM essentially every time you pause typing (debounced).
- **Local Models**: This can consume significant GPU/CPU resources on the host machine.
- **API Providers**: This will generate a high volume of API calls (though usually with very short token counts). Be mindful of your provider's **Rate Limits** (Requests Per Minute/RPM and Tokens Per Minute/TPM) to avoid interruptions.

:::warning
For multi-user instances running on limited local hardware, we recommend **disabling** Autocomplete to prioritize resources for actual chat generation.
:::

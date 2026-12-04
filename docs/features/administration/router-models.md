---
sidebar_position: 11
title: "Router Models"
---

A router model looks like any other model in the model selector, and each message it receives goes to one of your real models, which answers. You decide how it picks.

Typical uses:

- Send coding questions to a code model and everything else to a cheaper general model.
- Keep sensitive content on a local model, based on words in the conversation.
- Compare models blind. A router model with two or more default models that picks one at random and hides which one it picked gives you unbiased ratings for the [evaluation leaderboard](/features/administration/evaluation).

## Create a router model

Open **Settings > Models** (admin section), find **Router Models** and click **+**. Give it a name and ID like any model, then add rules. The model shows up in the model selector once you save it.

People also need access to the models a router model uses. Set the router model's access control for who can pick it, and make sure the same people can use the models it routes to.

### Rules

A router model checks its rules in this order, and the first rule that applies decides the model.

| Rule | How it matches |
| :--- | :--- |
| **Patterns** | Regular expressions (not case-sensitive) checked against the conversation. The first pattern that matches wins, without a scoring call. |
| **Conditions** | Plain-language conditions such as "the user asks about programming". One [Condition Scoring](#condition-scoring) call scores all of them, and the most likely condition wins if it reaches the **Threshold**. |
| **Default** | Used when no pattern or condition applies. |

Patterns are checked before conditions, each in list order.

Add at least one default model. A request that matches nothing and has no default model fails.

### Default models

Add one or more default models and pick a **Strategy**.

- **First** always uses the top model in the list.
- **Random** needs at least two default models. It picks one per message at random when no pattern or condition applies and hides which one it picked until you open the rating for the response. This is the blind comparison used in [Evaluation](/features/administration/evaluation#1-blind-comparison-with-a-router-model).

### Condition Scoring

Conditions need something that scores them. Under **Condition Scoring**, pick an **Engine**:

- **Decisions API** sends the conditions to a Decisions API service. Set its **API Base URL**, **API Key** and **Model**. The service is the same kind used by [Tool Search](/features/extensibility/plugin/tools#tool-search).
- **Structured Outputs** asks one of your connected models instead. Pick it under **Select a model**. The person chatting needs access to that model, or scoring fails.

Both engines use the **Threshold** (a probability from 0 to 1, default 0.5). Scoring runs at most once per request and only when no pattern matches. If it fails, the router model falls back to its default models.

- **Decisions API** calls a Decisions API service, the same kind [Tool Search](/features/extensibility/plugin/tools#search-engines) can use. Set its **API Base URL**, **API Key** and **Model**.
- **Structured Outputs** asks one of your connected models instead, which suits providers that have no Decisions API. Pick one of your connected models from the list. Its connection must support structured (JSON schema) responses.

Scoring runs at most once per request and only when no pattern matches. If it fails, the router model falls back to its default models.

The box below the **Threshold** has the placeholder "Leave empty to use the default prompt, or enter a custom prompt". Its text sets the input sent to the scoring engine, and the conditions are sent alongside it as separate questions, so the prompt does not need to repeat them. It accepts the [message and prompt modifiers](/features/workspace/prompts#message-and-prompt-modifiers) such as `{{MESSAGES:END:6|middletruncate:2000}}` and `{{prompt}}`. The default includes the recent chat history. A custom prompt without `{{MESSAGES}}` sends no chat history.

In a saved chat, the patterns and conditions see the current branch of the conversation up to the new message.

## Set them up from the environment

[`ROUTER_MODELS`](/reference/env-configuration#router_models) takes the same rules as a JSON list, which suits automated deployments.

```json
[
  {
    "id": "smart-router",
    "name": "Smart Router",
    "meta": {
      "routes": [
        { "model_id": "code-model", "pattern": "```|def |function " },
        { "model_id": "legal-model", "condition": "The user asks about contracts or legal questions" },
        { "model_id": "general-model" }
      ],
      "strategy": "first"
    },
    "config": {
      "decisions": {
        "api_base_url": "https://decisions.example.com/v1",
        "api_key": "<your key>",
        "model": "example-decisions-model",
        "threshold": 0.5,
        "prompt": ""
      }
    }
  }
]
```

To score conditions with a connected model instead, set `"engine": "structured_outputs"` and `"model_id"` to that model's ID in `decisions`. `engine` defaults to `decisions`, which uses `api_base_url`, `api_key` and `model`.

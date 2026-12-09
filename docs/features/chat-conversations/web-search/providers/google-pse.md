---
sidebar_position: 6
title: "Google PSE"
description: "Configure Google Programmable Search Engine for existing projects in Open WebUI before the legacy JSON API sunset."
---

:::warning

**New Google PSE projects are no longer supported.** Google has restricted the legacy JSON API to existing customers only. New users attempting to use Google PSE will receive a `403 Forbidden` error.

Existing projects have an end date too. Google's [Custom Search JSON API overview](https://developers.google.com/custom-search/v1/overview) gives existing customers until January 1, 2027 to transition to an alternative solution. The `google_pse` engine in Open WebUI sends its searches to this API, so if you use it, choose another engine from the [Web Search](/features/chat-conversations/web-search) page before that date.

:::

See [Web Search environment variables](/reference/env-configuration#web-search) for shared settings and [Web Search troubleshooting](/troubleshooting/web-search) for common issues.

## Google PSE API

### Setup

1. Go to Google Developers, use [Programmable Search Engine](https://developers.google.com/custom-search), and log on or create account.
2. Go to [control panel](https://programmablesearchengine.google.com/controlpanel/all) and click `Add` button
3. Enter a search engine name, set the other properties to suit your needs, verify you're not a robot and click `Create` button.
4. Generate `API key` and get the `Search engine ID`. (Available after the engine is created)
5. With `API key` and `Search engine ID`, open **Settings** and click **Web Search**
6. Enable `Web Search` and Set `Web Search Engine` to `google_pse`
7. Fill `Google PSE API Key` with the `API key` and `Google PSE Engine Id` (# 4)
8. Click `Save`

![Open WebUI Web Search settings](/images/tutorial_google_pse1.png)

#### Note

To search the web in a chat, open the **+** menu in the message input and turn on **Web Search**.

![enable Web search](/images/tutorial_google_pse2.png)

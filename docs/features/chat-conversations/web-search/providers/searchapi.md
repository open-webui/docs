---
sidebar_position: 11
title: "SearchApi"
description: "Connect SearchApi to Open WebUI for web search across Google and other engines."
---

:::note
This is a contributed guide. See [Web Search environment variables](/reference/env-configuration#web-search) for shared settings and [Web Search troubleshooting](/troubleshooting/web-search) for common issues.
:::

## SearchApi API

[SearchApi](https://searchapi.io) is a collection of real-time SERP APIs. Any existing or upcoming SERP engine that returns `organic_results` is supported. The default web search engine is `google`, but it can be changed to `bing`, `baidu`, `google_news`, `bing_news`, `google_scholar`, `google_patents`, and others.

### Setup

1. Go to [SearchApi](https://searchapi.io), and log on or create a new account.
2. Go to `Dashboard` and copy the API key.
3. Open **Settings** from the user menu and click **Web Search**.
4. Enable `Web Search` and set `Web Search Engine` to `searchapi`.
5. Fill `SearchApi API Key` with the `API key` that you copied in step 2 from [SearchApi](https://www.searchapi.io/) dashboard.
6. [Optional] Enter the `SearchApi Engine` name you want to query. Example, `google`, `bing`, `baidu`, `google_news`, `bing_news`, `google_videos`, `google_scholar` and `google_patents`. By default, it is set to `google`.
7. Click `Save`.

![Open WebUI Web Search settings](/images/tutorial_searchapi_search.png)

#### Note

To search the web in a chat, open the **+** menu in the message input and turn on **Web Search**. Searches then use [SearchApi](https://www.searchapi.io/) engines.

![enable Web search](/images/enable_web_search.png)

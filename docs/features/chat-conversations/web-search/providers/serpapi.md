---
sidebar_position: 13
title: "SerpApi"
description: "Configure SerpApi as a web search engine in Open WebUI."
---

:::note
This is a contributed guide. See [Web Search environment variables](/reference/env-configuration#web-search) for shared settings and [Web Search troubleshooting](/troubleshooting/web-search) for common issues.
:::

## SerpApi API

[SerpApi](https://serpapi.com/) Scrape Google and other search engines from our fast, easy, and complete API. Any existing or upcoming SERP engine that returns `organic_results` is supported. The default web search engine is `google`, but it can be changed to `bing`, `baidu`, `google_news`, `google_scholar`, `google_patents`, and others.

### Setup

1. Go to [SerpApi](https://serpapi.com/), and log on or create a new account.
2. Go to `Dashboard` and copy the API key.
3. With `API key`, open **Settings > Web Search** (admin section).
4. Enable `Web Search` and set `Web Search Engine` to `serpapi`.
5. Fill `SerpApi API Key` with the `API key` that you copied in step 2 from [SerpApi](https://serpapi.com/) dashboard.
6. [Optional] Enter the `SerpApi Engine` name you want to query. Example, `google`, `bing`, `baidu`, `google_news`, `google_videos`, `google_scholar` and `google_patents`. By default, it is set to `google`. Find more options at [SerpApi documentation](https://serpapi.com/dashboard).
7. Click `Save`.

![Settings > Web Search with serpapi selected as the engine, the SerpApi API Key masked and the SerpApi Engine set to google](/images/tutorial_serpapi_search.png)

#### Note

To search the web in a chat, open the **+** menu in the message input and turn on **Web Search**. Searches then use [SerpApi](https://serpapi.com/) engines.

![enable Web search](/images/enable_web_search.png)

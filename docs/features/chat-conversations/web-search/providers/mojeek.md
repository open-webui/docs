---
sidebar_position: 9
title: "Mojeek"
description: "Connect the independent Mojeek Search API as a web search engine in Open WebUI."
---

:::note
This is a contributed guide. See [Web Search environment variables](/reference/env-configuration#web-search) for shared settings and [Web Search troubleshooting](/troubleshooting/web-search) for common issues.
:::

## Mojeek Search API

### Setup

1. Please visit [Mojeek Search API page](https://www.mojeek.com/services/search/web-search-api/) to obtain an `API key`
2. With `API key`, open **Settings** and click **Web Search**
3. Turn on `Web Search` and set `Web Search Engine` to `mojeek`
4. Fill `Mojeek Search API Key` with the `API key`
5. Click `Save`

### Docker Compose Setup

Add the following environment variables to your Open WebUI `docker-compose.yaml` file:

```yaml
services:
  open-webui:
    environment:
      ENABLE_WEB_SEARCH: True
      WEB_SEARCH_ENGINE: "mojeek"
      MOJEEK_SEARCH_API_KEY: "YOUR_MOJEEK_API_KEY"
      WEB_SEARCH_RESULT_COUNT: 3
      WEB_SEARCH_CONCURRENT_REQUESTS: 1
```

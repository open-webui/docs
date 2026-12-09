---
sidebar_position: 22
title: "You.com"
description: "Connect the You.com YDC Index API to Open WebUI for structured web search results."
---

:::note
This is a contributed guide. See [Web Search environment variables](/reference/env-configuration#web-search) for shared settings and [Web Search troubleshooting](/troubleshooting/web-search) for common issues.
:::

## You.com YDC Index API

[You.com](https://you.com/) provides the YDC Index API, a web search API that returns structured search results including titles, URLs, descriptions, and snippets.

### Prerequisites

- A You.com API key from [You.com API](https://you.com/api)

### Docker Compose Setup

Add the following environment variables to your Open WebUI `docker-compose.yaml` file:

```yaml
services:
  open-webui:
    environment:
      ENABLE_WEB_SEARCH: True
      WEB_SEARCH_ENGINE: "youcom"
      YOUCOM_API_KEY: "YOUR_API_KEY" # YDC_API_KEY is accepted as a fallback name
      WEB_SEARCH_RESULT_COUNT: 3
      WEB_SEARCH_CONCURRENT_REQUESTS: 10
```

### Settings Setup

1. Log in to Open WebUI with an admin account.
2. Navigate to **Settings** → **Web Search** (admin section).
3. Enable **Web Search** by toggling it **On**.
4. Select **youcom** from the **Web Search Engine** dropdown.
5. Paste your You.com API key into the **You.com API Key** field.
6. (Optional) Adjust the result count and concurrency settings as needed.

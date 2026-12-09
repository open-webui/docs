---
sidebar_position: 2
title: "Bing"
description: "Reference for the retired Bing Search v7 integration in Open WebUI."
---

:::warning

Microsoft retired the Bing Search APIs on 11 August 2025, and new deployments are not supported.

:::

See [Web Search environment variables](/reference/env-configuration#web-search) for shared settings and [Web Search troubleshooting](/troubleshooting/web-search) for common issues.

## Bing API

### Setup

1. Navigate to the [AzurePortal](https://portal.azure.com/#create/Microsoft.BingSearch) and create a new resource. After creation, you’ll be redirected to the resource overview page. From there, select "manage keys." ![manage keys](https://github.com/user-attachments/assets/dd2a3c67-d6a7-4198-ba54-67a3c8acff6d)
2. On the key management page, locate Key1 or Key2 and copy your desired key.
3. Open **Settings > Web Search** (admin section).
4. Enable the Web search option and set the Web Search Engine to bing.
5. Fill **Bing Search V7 Subscription Key** (`BING_SEARCH_V7_SUBSCRIPTION_KEY`) with the key that you copied in step 2 from the [Azure Portal](https://portal.azure.com/#create/Microsoft.BingSearch) dashboard. **Bing Search V7 Endpoint** (`BING_SEARCH_V7_ENDPOINT`) defaults to `https://api.bing.microsoft.com/v7.0/search` and only needs changing for a custom endpoint. Open WebUI sends the key to Bing as entered, so an empty key fails on Bing's side.
6. Click `Save`.

---
sidebar_position: 30
title: "LibreTranslate"
---

:::warning

This tutorial is a contributed guide and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case. Want to contribute? Check out the [contributing tutorial](/tutorials/contributing-tutorial).

:::

## Overview

LibreTranslate is a free and open-source machine translation API that supports a wide range of languages. It is self-hosted, works offline and is easy to set up. Its translation engine is the open source [Argos Translate](https://github.com/argosopentech/argos-translate) library, so translation runs on your own server. You can integrate LibreTranslate with Open WebUI to leverage its machine translation capabilities. This documentation provides a step-by-step guide to setting up LibreTranslate in Docker and configuring the integration within Open WebUI.

## Setting up LibreTranslate in Docker

To set up LibreTranslate in Docker, follow these steps:

### Step 1: Create a Docker Compose File

Create a new file named `docker-compose.yml` in a directory of your choice. Add the following configuration to the file:

```yml
services:
  libretranslate:
    container_name: libretranslate
    image: libretranslate/libretranslate:v1.6.0
    restart: unless-stopped
    ports:
      - "5000:5000"
    env_file:
      - stack.env
    volumes:
      - libretranslate_api_keys:/app/db
      - libretranslate_models:/home/libretranslate/.local:rw
    tty: true
    stdin_open: true
    healthcheck:
      test: ['CMD-SHELL', './venv/bin/python scripts/healthcheck.py']

volumes:
  libretranslate_models:
  libretranslate_api_keys:
```

### Step 2: Create a `stack.env` File

Create a new file named `stack.env` in the same directory as your `docker-compose.yml` file. Add the following configuration to the file:

```bash

# LibreTranslate
LT_DEBUG="false"
LT_UPDATE_MODELS="true"
LT_SSL="false"
LT_SUGGESTIONS="false"
LT_METRICS="false"
LT_HOST="0.0.0.0"

LT_API_KEYS="false"

LT_THREADS="12"
LT_FRONTEND_TIMEOUT="2000"
```

### Step 3: Run the Docker Compose File

Run the following command to start the LibreTranslate service:

```bash
docker compose up -d
```

## Configuring the Integration in Open WebUI

Once you have LibreTranslate up and running in Docker, you can configure the integration within Open WebUI. There are several independently maintained integrations available, including:

- [LibreTranslate Filter Function](https://openwebui.com/posts/4993ae7e-bd2a-41dc-9e88-9941854495cc)
- [LibreTranslate Action Function](https://openwebui.com/posts/103a14c1-174a-4445-bb9b-d48640e43b07)
- [MultiLanguage LibreTranslate Action Function](https://openwebui.com/posts/f250971e-8163-4a0b-a30c-45fdfb2ba4f8)
- [LibreTranslate Filter Pipeline](https://github.com/open-webui/pipelines/blob/main/examples/filters/libretranslate_filter_pipeline.py)

Choose the integration that best suits your needs and follow the instructions to configure it within Open WebUI.

Any language that your LibreTranslate server supports works with the pipeline and the function.

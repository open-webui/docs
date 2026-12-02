---
sidebar_position: 2
title: "Apache Tika Extraction"
---

:::warning

This tutorial is a contributed guide and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case. Want to contribute? Check out the [contributing tutorial](/tutorials/contributing-tutorial).

:::

## Apache Tika Extraction

This documentation provides a step-by-step guide to integrating Apache Tika with Open WebUI. Apache Tika is a content analysis toolkit that can be used to detect and extract metadata and text content from over a thousand different file types.

## Prerequisites

- Open WebUI instance
- Docker installed on your system
- Docker network set up for Open WebUI

# Integration Steps

### Step 1: Create a Docker Compose File or Run the Docker Command for Apache Tika

You have two options to run Apache Tika:

**Option 1: Using Docker Compose**

Create a new file named `docker-compose.yml` in the same directory as your Open WebUI instance. Add the following configuration to the file:

```yml
services:
  tika:
    image: apache/tika:latest-full
    container_name: tika
    ports:
      - "9998:9998"
    restart: unless-stopped
```

Run the Docker Compose file using the following command:

```bash
docker compose up -d
```

**Option 2: Using Docker Run Command**

Alternatively, you can run Apache Tika using the following Docker command:

```bash
docker run -d --name tika \
  -p 9998:9998 \
  --restart unless-stopped \
  apache/tika:latest-full
```

Note that if you choose to use the Docker run command, you'll need to specify the `--network` flag if you want to run the container in the same network as your Open WebUI instance.

### Step 2: Configure Open WebUI to Use Apache Tika

To use Apache Tika as the context extraction engine in Open WebUI, follow these steps:

- Log in to your Open WebUI instance.
- Navigate to the `Admin Panel` settings menu.
- Click on `Settings`.
- Click on the `Documents` tab.
- Set **Content Extraction Engine** to **Tika**.
- Set **Tika Server URL** to `http://tika:9998`.
- Set **Tika Server Version** to match the server you are running, **Tika 3.x** or **Tika 4.x**. The two major versions expose different endpoints, so a mismatch makes extraction fail against a server that is otherwise running correctly. The default is **Tika 3.x**, and the same choice is available as [`TIKA_SERVER_VERSION`](/reference/env-configuration#tika_server_version). **Tika 4.x** also extracts to Markdown, so headings, lists and tables reach the model with their structure intact.
- Save the changes.

## Verifying Apache Tika in Docker

To verify that Apache Tika is working correctly in a Docker environment, you can follow these steps:

### 1. Verify the Server is Running

You can verify that the Apache Tika server is running by sending a GET request:

```bash
curl -X GET http://localhost:9998/tika
```

This command should return the following response:

```txt
This is Tika Server. Please PUT
```

### 2. Verify the Integration

Upload a small PDF with selectable text to a knowledge base. Open the file's **Indexed text** tab and look for a sentence you recognize from the PDF. Open WebUI reads plain text files locally even when Tika is selected, so use a PDF to exercise the Tika extraction path.

If selectable text comes through but a scanned PDF is missing text, check the Tika server logs and its OCR setup. The PDF preview shows the original file. Use **Indexed text** to see what came back from extraction.

## Troubleshooting

- Make sure the Apache Tika service is running and accessible from the Open WebUI instance.
- Check the Docker logs for any errors or issues related to the Apache Tika service.
- Verify that **Tika Server URL** is correctly configured in Open WebUI.

### Connection refused during upload

Open WebUI sends documents to Tika from the backend. If a test from the Docker host succeeds but an upload fails with `Connection refused`, check the URL from the Open WebUI container.

- On a shared Compose network, use the Tika service name and container port, for example `http://tika:9998`.
- On Docker Desktop, when Tika is published on the host, use `http://host.docker.internal:9998` and replace `9998` with the published host port. [Docker Desktop networking](https://docs.docker.com/desktop/features/networking/#i-want-to-connect-from-a-container-to-a-service-on-the-host)

Set **Tika Server URL** to the address the container can reach, then upload a PDF to a knowledge base to verify extraction.

---
sidebar_position: 33
title: "Xberg Document Extraction"
---

# Xberg Document Extraction

:::warning

This tutorial is a community contribution and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case. Want to contribute? Check out the contributing tutorial.

:::

## What is Xberg?

[Xberg](https://xberg.io/) ([source on GitHub](https://github.com/xberg-io/xberg)) is an MIT-licensed document extraction engine, and the successor to Kreuzberg. It reads PDFs, Office documents, spreadsheets, images and many other formats, with OCR for scanned pages. Its server answers the same requests as Open WebUI's [External extraction engine](/features/knowledge/external-extraction) and, from Xberg 2.0.0, its [Docling](/features/knowledge/docling) engine, so Open WebUI can send uploads to it directly, with no adapter in between.

The External steps below were tested with Xberg 1.5.5. The Docling engine needs Xberg 2.0.0 or later.

## Step 1: Run Xberg

Since version 1.5.0, Xberg refuses to listen on `0.0.0.0` without a token, and its Docker image listens there. Generate one, and save it to a `.env` file next to your `docker-compose.yml`:

```bash
export XBERG_API_TOKEN="$(openssl rand -hex 32)"
echo "XBERG_API_TOKEN=$XBERG_API_TOKEN" > .env
```

Keep the token at hand, since Open WebUI needs the same value later. Then add Xberg to the compose file:

```yml
services:
  xberg:
    image: ghcr.io/xberg-io/xberg:core
    container_name: xberg
    command: serve --host 0.0.0.0 --port 8000
    environment:
      - XBERG_API_TOKEN=${XBERG_API_TOKEN}
    ports:
      - "127.0.0.1:8000:8000"
    restart: unless-stopped
    networks:
      - openwebui-network

networks:
  openwebui-network:
    external: true
```

The `core` tag is the smaller image. Xberg's [Docker guide](https://docs.xberg.io/guides/docker/) lists the other tags. The `ports` line is only there so you can test Xberg from your machine in the next step. Open WebUI reaches it over the shared network and does not need it.

Open WebUI has to be on the same network. Create it if you do not have one yet, and add `openwebui-network` to the Open WebUI service as well:

```bash
docker network create openwebui-network
```

Start Xberg with `docker compose up -d`.

## Step 2: Check that Xberg answers

The health check works without a token:

```bash
curl http://localhost:8000/health
```

It returns `{"status":"healthy","version":"1.5.5",...}`. Next, send a text file the way Open WebUI will. Run this in the same shell, so `$XBERG_API_TOKEN` is still set:

```bash
printf 'Invoice\n\nTotal: 42 EUR\n' > test.txt
curl -X PUT http://localhost:8000/process \
  -H "Authorization: Bearer $XBERG_API_TOKEN" \
  -H "Content-Type: text/plain" \
  -H "X-Filename: test.txt" \
  --data-binary @test.txt
```

Xberg answers with the extracted text:

```json
{"page_content":"Invoice\n\nTotal: 42 EUR\n","metadata":{"source":"test.txt"}}
```

A missing or wrong token gets `401` instead.

## Step 3: Point Open WebUI at Xberg

In **Settings > Documents** (admin section), set **Content Extraction Engine** to **External** and fill in:

- **Document Loader URL**: `http://xberg:8000`. Leave off `/process`, since Open WebUI adds it.
- **API Key**: the same token as `XBERG_API_TOKEN`.

Click **Save**. To set this up through environment variables instead, use [`CONTENT_EXTRACTION_ENGINE=external`](/reference/env-configuration#content_extraction_engine), [`EXTERNAL_DOCUMENT_LOADER_URL`](/reference/env-configuration#external_document_loader_url) and [`EXTERNAL_DOCUMENT_LOADER_API_KEY`](/reference/env-configuration#external_document_loader_api_key).

From now on, files uploaded to a chat or a knowledge base go to Xberg, and Open WebUI indexes the text it returns.

### Or use the Docling engine

With Xberg 2.0.0 or later, Open WebUI's Docling engine works with Xberg too. Xberg answers the asynchronous Docling requests that engine sends, and accepts the token in the `X-Api-Key` header the engine uses. Set **Content Extraction Engine** to **Docling** and fill in:

- **Docling Server URL**: `http://xberg:8000`.
- **API Key**: the same token as `XBERG_API_TOKEN`.

Through environment variables, that's [`CONTENT_EXTRACTION_ENGINE=docling`](/reference/env-configuration#content_extraction_engine), [`DOCLING_SERVER_URL`](/reference/env-configuration#docling_server_url) and [`DOCLING_API_KEY`](/reference/env-configuration#docling_api_key). Both engines return the same text, so pick one. External is the simpler setup.

## Optional settings

Add these under `environment` in the compose file:

| Variable | What it does |
| --- | --- |
| `XBERG_OCR_LANGUAGE` | The language OCR reads, such as `eng` or `deu`. It takes one code. A list like `eng,deu` stops Xberg at startup with `Invalid language code`. |
| `XBERG_MAX_REQUEST_BODY_BYTES` | The largest upload Xberg accepts, in bytes. `52428800` is 50 MB. Larger files get `413`, and the upload fails in Open WebUI. |

## Troubleshooting

**Xberg exits right after starting** with `Refusing to bind 0.0.0.0 without authentication`. `XBERG_API_TOKEN` is not set. Check that the `.env` file sits next to `docker-compose.yml`, or set the variable in the compose file itself.

**Uploads work, but Xberg never sees them.** The **API Key** field is empty. Open WebUI then quietly uses its built-in loaders instead of calling the External engine, as described in [External Extraction API](/features/knowledge/external-extraction#configure-it).

**Uploads fail with `Error loading document: 401`.** The **API Key** in Open WebUI does not match `XBERG_API_TOKEN`.

**Uploads fail with `Error connecting to endpoint`.** Open WebUI cannot reach the URL. Inside the Open WebUI container, `localhost` is Open WebUI itself. Use the service name, `http://xberg:8000`, and check that both containers are on `openwebui-network`.

**Running Xberg without a token.** On a private network you trust, you can start Xberg with `XBERG_ALLOW_UNAUTHENTICATED=true` instead of a token. Open WebUI still needs something in **API Key**, or it skips the External engine as described above. Any value works, because Xberg ignores the header when it has no token.

**With the Docling engine, every upload fails with `404` or `401`.** Xberg is older than 2.0.0. Since Open WebUI v0.13.5, the Docling engine calls Docling's asynchronous API, starting with `POST /v1/convert/file/async`, and sends its key as `X-Api-Key`. Xberg 1.5.5 and earlier have neither, so uploads fail with `404`, or `401` when a token is set. Update Xberg to 2.0.0 or later, or use the External engine.

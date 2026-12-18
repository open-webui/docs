---
sidebar_position: 34
title: "Nace Document Extraction"
---

# Nace Document Extraction

:::warning

This tutorial is a community contribution and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case. Want to contribute? Check out the contributing tutorial.

:::

## What is open-webui-nace?

[open-webui-nace](https://github.com/nace-ai/open-webui-nace) is a small, MIT-licensed container that answers Open WebUI's [External extraction engine](/features/knowledge/external-extraction) request. It sends each upload to [Nace](https://console.nace.ai/docs/perception/parse), a hosted document parsing API, and returns **one entry per page**, with the page number in each entry's metadata. Clicking a citation then opens the file on the page the answer came from.

It reads scanned and digital PDFs with OCR, Word, PowerPoint, spreadsheets, images, HTML and email. Plain text and source code files are returned as they are, without a call to Nace.

Nace is a paid service, billed per page, and your uploads leave your server to be parsed. The adapter deletes each upload and its parse job from Nace before it answers Open WebUI. Prices are on Nace's [pricing page](https://console.nace.ai/docs/perception/pricing), and what Nace keeps is on its [data retention page](https://console.nace.ai/docs/perception/data-retention).

The steps below were tested with open-webui-nace 0.2.3 and Open WebUI v0.14.2.

## Step 1: Run the adapter

You need two keys:

- A **Nace API key**, from **API Keys** on [console.nace.ai](https://console.nace.ai). It stays inside the adapter and never goes into Open WebUI.
- An **adapter key**: a long random string that Open WebUI sends to the adapter. Generate one and save both keys to a `.env` file next to your `docker-compose.yml`:

```bash
export ADAPTER_API_KEY="$(openssl rand -hex 32)"
echo "ADAPTER_API_KEY=$ADAPTER_API_KEY" > .env
echo "NACE_API_KEY=<your Nace API key>" >> .env
```

Then add the adapter to the compose file:

```yml
services:
  open-webui-nace:
    image: ghcr.io/nace-ai/open-webui-nace:0.2.3
    container_name: open-webui-nace
    environment:
      - NACE_API_KEY=${NACE_API_KEY}
      - ADAPTER_API_KEY=${ADAPTER_API_KEY}
    ports:
      - "127.0.0.1:8000:8000"
    restart: unless-stopped
    networks:
      - openwebui-network

networks:
  openwebui-network:
    external: true
```

The `ports` line is only there so you can check the adapter from your machine in the next step. Open WebUI reaches it over the shared network and does not need it.

Open WebUI has to be on the same network. Create it if you do not have one yet, and add `openwebui-network` to the Open WebUI service as well:

```bash
docker network create openwebui-network
```

Start the adapter with `docker compose up -d`. At startup it checks the Nace API key and exits if Nace refuses it, so `docker compose logs open-webui-nace` shows a refused key right away.

The repository's [`examples/docker-compose.yml`](https://github.com/nace-ai/open-webui-nace/blob/v0.2.3/examples/docker-compose.yml) runs Open WebUI and the adapter together, with Steps 3 and 4 already applied.

## Step 2: Check that the adapter answers

```bash
curl http://localhost:8000/health
```

The health check repeats the startup check of the Nace API key without parsing anything.

## Step 3: Point Open WebUI at the adapter

In **Settings > Documents** (admin section), set **Content Extraction Engine** to **External** and fill in:

- **Document Loader URL**: `http://open-webui-nace:8000`. Leave off `/process`, since Open WebUI adds it.
- **API Key**: the same value as `ADAPTER_API_KEY`.

Click **Save**. To set this up through environment variables instead, use [`CONTENT_EXTRACTION_ENGINE=external`](/reference/env-configuration#content_extraction_engine), [`EXTERNAL_DOCUMENT_LOADER_URL`](/reference/env-configuration#external_document_loader_url) and [`EXTERNAL_DOCUMENT_LOADER_API_KEY`](/reference/env-configuration#external_document_loader_api_key).

From now on, every file any user uploads to a chat or a knowledge base goes to Nace. To parse only some types, set [`ALLOWED_FILE_EXTENSIONS`](/reference/env-configuration#allowed_file_extensions), for example `pdf,docx,pptx,xlsx`.

## Step 4: Get page citations

The adapter sets the page on every entry, but two Open WebUI settings decide whether a citation keeps it:

- **Full Text Threshold.** A file whose text fits within it (50,000 characters by default) is put into the prompt whole and cited by file name only. To get page citations for short files too, set **Full Text Threshold** to `0` in **Settings > Documents** (admin section), or set [`FULL_TEXT_THRESHOLD=0`](/reference/env-configuration#full_text_threshold).
- **Preload files.** With **Preload files** off, a model with Default or Native function calling reads attachments with the [Files tools](/features/tools/built-in-tools#files). Its answer then has no page citation: `grep_chat_files` makes no citation at all, and a citation from `view_file`, or by default from `query_chat_files`, opens the file on its first page. In **Settings > Models** (admin section), open **Model Defaults > Model Capabilities > Features**, turn on **Preload files**, then click **Save**. A model whose own capabilities were saved keeps its own value, so turn it on there too. On a new instance, [`DEFAULT_MODEL_METADATA`](/reference/env-configuration#default_model_metadata) set to `{"capabilities": {"file_context": true}}` does the same.

To check it, upload a PDF of a few pages, a scanned one if you have it, and ask about something on its second page. Click the citation next to the answer: the file opens on page 2. The citation's label shows the file name, not the page.

## Optional settings

Add these under `environment` in the compose file:

| Variable | What it does |
| --- | --- |
| `NACE_PARSE_MODE` | Parse effort: `low` (the default), `medium` or `high`. Higher effort costs more per page. |
| `PARSE_TIMEOUT_SECONDS` | The deadline for one document, `300` by default. Past it, the parse job is cancelled without charge and the upload fails with `504`. |
| `MAX_FILE_SIZE_MB` | The largest upload sent to Nace, `64` by default. Larger files get `413`. |
| `NACE_WORKSPACE_ID` | Upload into this Nace workspace. Required on a zero-retention Nace account. |

The [README](https://github.com/nace-ai/open-webui-nace/tree/v0.2.3#settings) lists every setting.

## Troubleshooting

**The adapter never logs an upload.** The **API Key** field is empty. Open WebUI then quietly uses its built-in loaders instead of calling the External engine, as described in [External Extraction API](/features/knowledge/external-extraction#configure-it). A scanned PDF then fails with `The content provided is empty`, because the built-in loader has no OCR. The adapter logs one line per upload, so no line means Open WebUI did not call it.

**Uploads fail with `Error loading document: 401`.** The **API Key** in Open WebUI does not match `ADAPTER_API_KEY`, or Nace refused the Nace API key.

**Uploads fail with `Error connecting to endpoint`.** Open WebUI cannot reach the URL. Inside the Open WebUI container, `localhost` is Open WebUI itself. Use the service name, `http://open-webui-nace:8000`, and check that both containers are on `openwebui-network`.

**The citation opens the file on page 1.** Check that **Preload files** is on for the model you chat with and, for a short file, that **Full Text Threshold** is `0`, as in Step 4.

**Long documents fail behind a reverse proxy.** Open WebUI sets no timeout on the extraction request, but a proxy between Open WebUI and the adapter usually has one: nginx's `proxy_read_timeout` is 60 seconds by default. Set it to at least `PARSE_TIMEOUT_SECONDS`.

**Uploads fail with `Error loading document: 402`.** The Nace account is out of credit.

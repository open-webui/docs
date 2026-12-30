---
sidebar_position: 7
title: "Performance Tuning"
---

What to change depends on the deployment. On weak hardware kept fully local (a Raspberry Pi), keep resource use down with lightweight local models and heavy features off. For one user wanting the best quality, offload embeddings and system models to external APIs. For many users, run PostgreSQL, a dedicated vector database, a larger thread pool and caching. If something is already slow or crashing, start at [Slow or Cut Off](/troubleshooting/slow-or-cut-off).

## Start from a profile {#recommended-configuration-profiles}

**Maximum privacy on weak hardware** (fully local, Raspberry Pi or under 4 GB RAM):

1. **Embeddings**: default SentenceTransformers. Runs on CPU, lightweight.
2. **Audio**: `AUDIO_STT_ENGINE=web`. No server load.
3. **System model**: off, or a tiny model (`qwen3.5:0.8b`).
4. **Thread pool**: keep the default `THREAD_POOL_SIZE` (40).
5. **Disable**: follow-ups, local reranking and local text-to-speech. Keep autocomplete off (the default).
6. **Database**: SQLite with its memory capped: `DATABASE_POOL_SIZE=8`, `DATABASE_SQLITE_PRAGMA_CACHE_SIZE=-2000`, `DATABASE_SQLITE_PRAGMA_MMAP_SIZE=0`. See [The container is OOM-killed](/troubleshooting/slow-or-cut-off#sqlite-memory-footprint-on-constrained-containers).

**Single user, best quality** (local plus external APIs):

1. **Embeddings**: `EMBEDDING_ENGINE=openai`, or `ollama` with `nomic-embed-text` on a fast server.
2. **System model**: `gpt-5.6-luna` or `gemini-3.5-flash-lite`.
3. **Caching**: `MODELS_CACHE_TTL=300`.
4. **Vector DB**: PGVector or ChromaDB; either is fine short of massive data.

**Many concurrent users:**

1. **Database**: PostgreSQL.
2. **Content extraction**: Tika, Docling or another external loader. The default pypdf extractor leaks memory. See [Move content extraction out of the process](#content-extraction-engine).
3. **Embeddings**: `EMBEDDING_ENGINE=openai`, `azure_openai` or `ollama`. See [Offload embeddings](#embedding-engine).
4. **Tool calling**: Native mode on every model (the default). Legacy mode is unsupported and breaks the KV cache. See [Tool Calling Modes](/features/tools#tool-calling-modes-default-vs-native).
5. **Thread pool**: `THREAD_POOL_SIZE=500`.
6. **Streaming**: `CHAT_RESPONSE_STREAM_DELTA_CHUNK_SIZE=7`.
7. **Image**: `:slim` when the vector DB is PGVector, since everything runs as an external service. See [Use the slim image](#use-the-slim-image).
8. **Vector DB**: Milvus, Qdrant or PGVector. Not ChromaDB's default local mode, which crashes under multi-replica access.
9. **System model**: external or hosted.
10. **Caching**: `ENABLE_BASE_MODELS_CACHE=True`, `MODELS_CACHE_TTL=300`, `ENABLE_QUERIES_CACHE=True`.
11. **Redis**: a single instance with `timeout 1800` and `maxclients 10000` or more. See [Tune Redis](#redis-tuning).
12. **Compression**: `ENABLE_COMPRESSION_MIDDLEWARE=False` if your load balancer, ingress or CDN compresses. See [Turn off app-side compression](#http-response-compression).
13. **WebSocket heartbeats**: `WEBSOCKET_HEARTBEAT_INTERVAL=60`. See [Lengthen WebSocket heartbeats](#websocket-heartbeats).
14. **WebSocket compression**: `UVICORN_WS_PER_MESSAGE_DEFLATE=False`, the default. See [Leave WebSocket frame compression off](#websocket-frame-compression).
15. **JSON parser**: `ENABLE_JITER=True`, the default. See [Keep the fast JSON encoder](#json-encoder).

## Give background tasks a small model {#dedicated-system-models}

Title, tag and autocomplete generation run in the background and can slow your chat model if they share its resources. Use a fast, small, cheap non-reasoning model. A large reasoning model spends seconds thinking, and charges for it, before writing a three-word title.

- **Cloud**: `gpt-5.6-luna`, `gemini-3.5-flash-lite`, `claude-haiku-4-5-20251001` (directly or through OpenRouter).
- **Local**: `qwen3.5:2b`, `gemma4:e2b`, `llama3.2:3b`.

![System model settings in Settings > System Model](/images/admin/admin-interface.png)

The model pickers, the parameters for background requests and the switches to turn tasks off are in **Settings > System Model**. See [System Models](/features/models/model-settings#system-model).

## Cache the model list {#cache-the-model-list}

With OpenRouter or any provider listing hundreds of models, an uncached page load can take 10 to 15 seconds or more while every model is queried. Turn on **Cache Base Model List** in **Settings > Models > Advanced**, or set [`ENABLE_BASE_MODELS_CACHE=True`](/reference/env-configuration#enable_base_models_cache).

The list is cached in Redis when Redis is configured (shared by all replicas), otherwise in each replica's memory. It refreshes when you click **Save** in **Settings > Connections** or **Refresh** above the model list in **Settings > Models**, and without Redis also on restart. While it is on, the model selector shows the cached list: models added or removed at the provider don't appear or disappear, and the **Loaded** label on llama.cpp and LM Studio models keeps its cached state. Loading, unloading, downloading or deleting a model from Open WebUI refreshes the list; otherwise click **Refresh**.

[`MODELS_CACHE_TTL=300`](/reference/env-configuration#models_cache_ttl) caches each OpenAI and Ollama connection's model list response for 5 minutes. The default is `1` second.

[`ENABLE_QUERIES_CACHE=True`](/reference/env-configuration#enable_queries_cache) reuses the search queries generated for web search for RAG in the same chat turn, saving an LLM call.

## Use PostgreSQL {#postgresql}

For any multi-user or high-concurrency setup, use PostgreSQL. SQLite, the default, is not built for concurrency and becomes a bottleneck with locking errors. Set [`DATABASE_URL`](/reference/env-configuration#database_url), for example `postgres://user:password@localhost:5432/webui`, and see [Database Migration](/getting-started/advanced-topics/database-migration). SQLite is only supported on a directly attached local SSD or NVMe; see [SQLite on network storage](/troubleshooting/slow-or-cut-off#disk-io-latency-sqlite--storage).

## Throttle active-status writes {#user-active-status-write-throttling}

Open WebUI records presence by writing each user's `last_active_at`. Unthrottled, nearly every authenticated request would issue its own `UPDATE` and `COMMIT`. [`DATABASE_USER_ACTIVE_STATUS_UPDATE_INTERVAL`](/reference/env-configuration#database_user_active_status_update_interval) defaults to `60` seconds; `120` halves the writes again. Keep it below `180`, since active presence counts users seen in the last 180 seconds and a longer interval makes the count oscillate. `0` disables throttling.

## Size the connection pool {#connection-pool-sizing}

With [`DATABASE_POOL_SIZE`](/reference/env-configuration#database_pool_size) unset, PostgreSQL uses SQLAlchemy's default of 5 connections plus 10 overflow. If you see `QueuePool limit reached` or connection timeouts, raise it:

- `DATABASE_POOL_SIZE=15`
- `DATABASE_POOL_MAX_OVERFLOW=20` (applies once `DATABASE_POOL_SIZE` is set; default `0`, `-1` for no limit)
- `DATABASE_POOL_TIMEOUT` (seconds to wait for a free connection; default `30`)

Count the synchronous pool, the asynchronous pool and any pgvector pool on the same server, multiply by workers across replicas, and leave room for other clients. SQLite sizes its pool differently; see [The container is OOM-killed](/troubleshooting/slow-or-cut-off#sqlite-memory-footprint-on-constrained-containers).

## Decide on database session sharing {#database-session-sharing}

[`DATABASE_ENABLE_SESSION_SHARING`](/reference/env-configuration#database_enable_session_sharing) (default `False`) sets how long a request keeps its database connection. Leave it off.

With it off, each database call in a request takes a connection from the pool and returns it as soon as the call finishes. Calls nested inside that call reuse its connection, so they need no extra connection.

With it on, a request runs all its calls on one connection and keeps it until the request ends or saves its changes. The request skips a few round trips to the database per call. It also keeps the connection while it does other work, so fewer requests fit in the same pool. Behind a connection pooler in transaction mode, such as PgBouncer, the request holds one of the pooler's PostgreSQL connections for that whole time.

Turn it on only when Open WebUI reaches the database over a high-latency connection, for example a database in another region. Keep it off on SQLite and on small hardware such as a Raspberry Pi or a container capped at about 250m CPU. On those, it makes admin pages slow and the UI unresponsive.

## Choose a vector database {#vector-database}

A knowledge base search doesn't block the worker, and several collections are searched at once, so a slow vector database holds up only the chat that is searching. The choice matters for multiple replicas:

- **ChromaDB (default)**: not safe with several replicas. Local ChromaDB keeps data in SQLite files only one process may write. See [Multiple Replicas](/troubleshooting/broken-page-or-replies#several-replicas).
- **Milvus or Qdrant as servers**: best for scale, and safe for multiple replicas. Turn on multitenancy, or larger instances hit scaling problems: `ENABLE_MILVUS_MULTITENANCY_MODE=True` (default `False`), `ENABLE_QDRANT_MULTITENANCY_MODE=True` (the default). See [Step 4 of the scaling guide](/getting-started/advanced-topics/scaling#step-4-switch-to-an-external-vector-database).
- **PGVector**: a natural choice if you already run PostgreSQL; multi-process safe.
- **ChromaDB HTTP mode**: run ChromaDB as a [separate server](/reference/env-configuration#chroma_http_host).
- **Milvus Lite**: small single-instance deployments only; see below.

## Swap ChromaDB for Milvus Lite on small deployments {#swap-chromadb-for-milvus-lite}

On a Raspberry Pi or small VPS, local ChromaDB is usually the largest thing in the process after the models. Milvus Lite is embedded like ChromaDB, needs no server, and holds the same content in noticeably less disk and memory. The saving comes from multitenancy, so enable both:

```
VECTOR_DB=milvus
ENABLE_MILVUS_MULTITENANCY_MODE=True
```

Leave `MILVUS_URI` unset. The default already points at the embedded database in your data directory, and setting it to that path stops startup; see [`MILVUS_URI`](/reference/env-configuration#milvus_uri). With multitenancy, users share one set of collections partitioned per user; without it, every user and knowledge base gets its own collection. Milvus Lite is a file held by one process, so adding replicas requires a Milvus server.

:::danger Not for bulk document ingestion

Before storing a file, Open WebUI looks up its content hash to avoid indexing it twice. Milvus Lite has no index on metadata, so each lookup reads the whole collection, and ingesting a corpus takes time that grows with the square of its size. Measured on Open WebUI's own schema:

| Rows in the collection | Time for one lookup |
| --- | --- |
| 500 | 0.72s |
| 1,000 | 1.43s |
| 2,000 | 2.94s |
| 3,000 | 4.51s |
| 4,000 | 7.94s |

ChromaDB stays flat (0.024s at 500 rows, 0.002s at 4,000). End to end, markdown ingestion ran at 8 files per minute on Milvus Lite, falling below 5 as the collection grew, against 200 to 368 on ChromaDB; a 28,000-file corpus would take roughly 170 hours. Search speed and Milvus server were not measured. For a large or growing corpus, stay on ChromaDB or use a Milvus server.

:::

## Move content extraction out of the process {#content-extraction-engine}

The default extractor uses Python libraries including pypdf that leak memory during ingestion, the most common cause of unexplained memory growth in production. Any deployment that processes documents regularly should use an external engine via [`CONTENT_EXTRACTION_ENGINE`](/reference/env-configuration#content_extraction_engine):

| Engine | Best for | Configuration |
|---|---|---|
| **Apache Tika** | General purpose, most document types | `CONTENT_EXTRACTION_ENGINE=tika` + `TIKA_SERVER_URL=http://tika:9998` |
| **Docling** | Layout-aware extraction | `CONTENT_EXTRACTION_ENGINE=docling` + `DOCLING_SERVER_URL=http://docling:5001` |
| **PaddleOCR-vl** | Scanned PDFs, images, mixed layouts (self-hosted vision-language OCR) | `CONTENT_EXTRACTION_ENGINE=paddleocr_vl` + `PADDLEOCR_VL_BASE_URL=http://paddleocr-vl:8080` + `PADDLEOCR_VL_TOKEN=...` |
| **Any other external loader** | Custom extraction pipelines | `CONTENT_EXTRACTION_ENGINE=external` + `EXTERNAL_DOCUMENT_LOADER_URL=...` |

## Offload embeddings {#embedding-engine}

The default SentenceTransformers engine (all-MiniLM-L6-v2) loads PyTorch and the model into each replica the first time it is needed, such as for an upload or a document search, and keeps them in memory. Fine for personal use; for multi-user deployments set [`EMBEDDING_ENGINE`](/reference/env-configuration#embedding_engine) to `openai`, `azure_openai` or `ollama` (for example with `nomic-embed-text`), and no embedding model is loaded in Open WebUI. On a Raspberry Pi, the default is still lighter than running a full Ollama on the same device. This is set in **Settings > Documents** under **Embedding Model Engine**.

If you keep the local engine, raise **Embedding Batch Size** in **Settings > Documents** or [`EMBEDDING_BATCH_SIZE`](/reference/env-configuration#embedding_batch_size). The default `1` embeds one chunk at a time, which makes large CSV, XLSX and multi-file uploads slow. Larger batches use more memory.

## Chunk documents well {#document-chunking}

Use the markdown header splitter to keep document structure, and set [`CHUNK_MIN_SIZE_TARGET`](/reference/env-configuration#chunk_min_size_target) (for example `1000`) so tiny chunks such as a lone sub-header merge with their neighbors. That cuts the vector count and improves retrieval.

## Run several replicas {#scaling-infrastructure}

For hundreds of users, run several replicas behind a load balancer with Docker Compose, Docker Swarm or Kubernetes, one worker each. Follow [Scaling Open WebUI](/getting-started/advanced-topics/scaling) for the full path (PostgreSQL, Redis, vector DB, storage, observability) and [Multiple Replicas](/troubleshooting/broken-page-or-replies#several-replicas) for Kubernetes problems.

- **Redis** is required with multiple replicas for WebSockets and session sync. See [Redis Integration](/tutorials/integrations/redis).
- **Load balancing**: plain round-robin works.
- **Cache static assets** at the proxy (nginx, Caddy, Cloudflare). See [nginx](/getting-started/advanced-topics/https/nginx) or [Caddy](/getting-started/advanced-topics/https/caddy).
- **Turn off proxy buffering** for streaming (`proxy_buffering off;` and `proxy_cache off;` in nginx), or replies come back garbled and slow. See [Replies come back garbled](/troubleshooting/broken-page-or-replies#garbled-markdown--streaming-response-corruption).

## Tune for many simultaneous users {#high-concurrency--network-optimization}

### Batch streamed tokens {#batch-streaming-tokens}

By default (`1`) every token from the model is sent on, which costs network I/O and CPU under load. [`CHAT_RESPONSE_STREAM_DELTA_CHUNK_SIZE=7`](/reference/env-configuration#chat_response_stream_delta_chunk_size) (5 to 10 for high-concurrency instances) sends them in groups, at the cost of slightly choppier streaming.

### Turn off app-side compression {#http-response-compression}

Open WebUI compresses HTTP responses larger than 500 bytes (JSON API responses and static JS/CSS) with gzip in-process, which takes a few percent of worker CPU. [`COMPRESSION_MIDDLEWARE_ENCODINGS`](/reference/env-configuration#compression_middleware_encodings) can add Brotli and Zstandard, which need more memory for each open download. WebSocket and streaming chat responses are not compressed either way. Set [`ENABLE_COMPRESSION_MIDDLEWARE=false`](/reference/env-configuration#enable_compression_middleware) when your proxy, load balancer or CDN compresses instead, or users are on a fast local network. Keep it on when the backend faces the internet directly and users are on slow links: uncompressed, the first page load is several megabytes larger and long chats or big model lists grow 5 to 10 times.

When you move compression to the proxy, also cache static assets there. The bundles under `/_app/immutable/` have content-hashed names and can be served with `Cache-Control: public, max-age=31536000, immutable`. See [Pair It with Static Asset Caching at the Proxy](/getting-started/advanced-topics/scaling#pair-it-with-static-asset-caching-at-the-proxy).

### Append streamed text in place {#streamed-response-assembly}

By default the text of a streamed answer grows in place, which keeps CPU use and peak memory low when long answers (agent transcripts, code dumps, long tool output) stream concurrently. Leave [`ENABLE_CHAT_RESPONSE_STREAM_INPLACE_APPEND`](/reference/env-configuration#enable_chat_response_stream_inplace_append) on. With `False`, the whole answer is copied on every chunk, so one very long answer slows every other stream on the worker.

### Leave WebSocket frame compression off {#websocket-frame-compression}

WebSocket frames are not compressed by default. Streaming sends one tiny frame per token per subscriber, so compressing each one costs CPU with almost nothing to gain. If your environment sets [`UVICORN_WS_PER_MESSAGE_DEFLATE=true`](/reference/env-configuration#uvicorn_ws_per_message_deflate), remove it. Even a very long reply is only a few hundred kilobytes uncompressed.

### Lengthen WebSocket heartbeats {#websocket-heartbeats}

Every open tab pings the server every 30 seconds by default. [`WEBSOCKET_HEARTBEAT_INTERVAL=60`](/reference/env-configuration#websocket_heartbeat_interval) halves that traffic. The server keeps a presence entry for four times the interval or 120 seconds, whichever is larger, so a departed user stays in the active count longer. Values are held between `5` and `90`, and the setting reaches the browser without rebuilding the frontend.

### Keep the fast JSON encoder {#json-encoder}

Incoming JSON (HTTP request bodies, upstream responses, streamed chunks, database JSON columns and Socket.IO events including those over Redis) is parsed with [Jiter](https://pypi.org/project/jiter/), while serializing stays on Python's standard `json` module. This helps most in clustered deployments, when parsing streamed chunks and for long chats. Leave [`ENABLE_JITER=True`](/reference/env-configuration#enable_jiter) on.

### Raise the log level {#log-level}

Filtered-out log messages are never built, so [`GLOBAL_LOG_LEVEL=WARNING`](/reference/env-configuration#global_log_level) saves CPU on busy servers and chats with large knowledge bases. It drops the `INFO` lines for startup, key events and requests, so keep `INFO` if your log aggregator uses them. Never leave `DEBUG` on in production: it is the most expensive level and writes whole chat payloads to your logs. Requires a restart. See [What the Log Level Costs](/getting-started/advanced-topics/logging#what-the-log-level-costs).

### Raise the thread pool {#thread-pool-size}

[`THREAD_POOL_SIZE`](/reference/env-configuration#thread_pool_size) caps concurrent blocking operations. Unset, the AnyIO limit of 40 applies, far too low for a server: use `500` or more. On weak hardware keep the default or about `100`. See [The whole app hangs](/troubleshooting/slow-or-cut-off#thread-pool-size).

### Set client timeouts {#aiohttp-client-timeouts}

- [`AIOHTTP_CLIENT_TIMEOUT`](/reference/env-configuration#aiohttp_client_timeout): unset by default, so provider requests have no total timeout. Set it (for example `1800`) to bound a hung provider.
- [`AIOHTTP_CLIENT_STREAM_IDLE_TIMEOUT`](/reference/env-configuration#aiohttp_client_stream_idle_timeout): unset by default; ends a request after that many seconds with no new data.
- [`AIOHTTP_CLIENT_TIMEOUT_MODEL_LIST`](/reference/env-configuration#aiohttp_client_timeout_model_list): default `10`. Raise it for slow providers listing hundreds of models.

### Use the c-ares DNS resolver {#use-the-c-ares-dns-resolver}

By default hostnames are resolved by the operating system, and under load those lookups queue behind each other. With [`AIOHTTP_CLIENT_ASYNC_DNS_RESOLVER=True`](/reference/env-configuration#aiohttp_client_async_dns_resolver), many lookups take about as long as one. It helps instances making many outbound requests at once. c-ares reads fewer name sources than the OS, so test your models, web search and internal services afterward and switch it off if lookups fail; see [`Model not found` for a model that worked a moment ago](/troubleshooting/models-unreachable#intermittent-name-lookup-failures-often-reported-as-model-not-found). Requires a restart.

### Give the container enough resources {#container-resource-limits}

```yaml
deploy:
  resources:
    limits:
      memory: 8G      # Adjust based on usage
      cpus: '4.0'
    reservations:
      memory: 4G
      cpus: '2.0'

# Increase file descriptor limits
ulimits:
  nofile:
    soft: 65536
    hard: 65536
```

To check:

```bash
# Container resource usage
docker stats openwebui --no-stream

# Connection states
docker exec openwebui netstat -an | grep -E "ESTABLISHED|TIME_WAIT|CLOSE_WAIT" | sort | uniq -c

# Open file descriptors
docker exec openwebui ls -la /proc/1/fd | wc -l
```

## Cut memory use {#cut-memory-use}

### Use the slim image {#use-the-slim-image}

If models, embeddings, document extraction and speech run as external services, use `ghcr.io/open-webui/open-webui:slim` (also `:main-slim`, or `:<version>-slim`). It is the standard image built with `USE_SLIM=true`, which installs no PyTorch, SentenceTransformers, Transformers or faster-whisper, no vector database client besides pgvector, no Playwright, no local PDF and Office parsers and no Azure or Google Cloud storage SDKs; skips ffmpeg, git and compilers; bakes in no models (the standard image ships the embedding model, the auxiliary embedding model, Whisper `base` and the tiktoken encoding); and ships the code interpreter's Pyodide runtime without its Python packages.

The amd64 download is about 200 MB against about 1.6 GB, memory stays at the app's baseline whatever you enable, and extra replicas add no model copies. See [RAM usage](/getting-started/quick-start#slim-memory-usage). On slim:

| Feature | Setting |
|---|---|
| Embeddings | `EMBEDDING_ENGINE=openai`, `azure_openai` or `ollama`. The local engine is unavailable |
| Vector database | `VECTOR_DB` defaults to `pgvector`. Set `PGVECTOR_DB_URL`, or use a PostgreSQL `DATABASE_URL` with the pgvector extension. Other stores fail on first use |
| Documents | `CONTENT_EXTRACTION_ENGINE` for PDFs and Office files. Text, Markdown, CSV, HTML and XML are read in-process |
| Reranking | `RERANKING_ENGINE=external` or `decisions`, or leave the reranking model empty for cosine scoring |
| Speech | An external `AUDIO_STT_ENGINE`, or `web` for browser recognition. An external `AUDIO_TTS_ENGINE`, or the default browser voice. `BYPASS_PYDUB_PREPROCESSING` is always on |
| Database and files | `DATABASE_URL` on SQLite or PostgreSQL, `STORAGE_PROVIDER=local` or `s3`. Anything else stops startup |

The tiktoken encoding downloads on first use of the `token` text splitter (cached in `TIKTOKEN_CACHE_DIR`), and the browser fetches the code interpreter's Python packages from `cdn.jsdelivr.net`. See [Why choose slim?](/getting-started/quick-start#what-slim-leaves-out).

### Keep models out of the process on the standard image {#offload-auxiliary-models}

- **Speech-to-text**: local Whisper, the default, loads on first transcription and stays. Use the browser with **Settings > Audio > Speech-to-Text Engine** or [`AUDIO_STT_ENGINE=web`](/reference/env-configuration#audio_stt_engine). With an external STT engine (OpenAI, Deepgram, Azure, Mistral) that accepts raw audio, [`BYPASS_PYDUB_PREPROCESSING=true`](/reference/env-configuration#bypass_pydub_preprocessing) skips the CPU-heavy ffmpeg conversion, compression and splitting. Only use it if the provider handles unprocessed audio.
- **Reranking**: with hybrid search on (`ENABLE_HYBRID_SEARCH=True`) and a local `RERANKING_MODEL`, every worker loads the reranker at startup. Use [`RERANKING_ENGINE=external`](/reference/env-configuration#reranking_engine) or `decisions`, or leave the model empty.
- **Text-to-speech**: `AUDIO_TTS_ENGINE=transformers` loads a speech model on first use. Pick an external engine.

Image generation and the code interpreter run externally or in the browser and hold no model in server memory.

### Turn off background tasks {#disable-background-tasks}

Highest impact first, all in **Settings > System Model**:

1. **Autocomplete Generation**: [`ENABLE_AUTOCOMPLETE_GENERATION=False`](/reference/env-configuration#enable_autocomplete_generation), the default. Keep it off; it triggers on every keystroke.
2. **Follow Up Generation**: `ENABLE_FOLLOW_UP_GENERATION=False`.
3. **Title Generation**: `ENABLE_TITLE_GENERATION=False`.
4. **Tags Generation**: `ENABLE_TAGS_GENERATION=False`.

## Tune Redis {#redis-tuning}

A single Redis instance suffices for nearly every deployment, including thousands of users; you almost certainly don't need Redis Cluster or Sentinel without specific HA requirements. Each worker keeps the parsed model list from Redis, about 3 MB per 1000 models. A streaming response is held in Redis so a reconnecting browser can resume it; entries left by a worker killed mid-stream expire after [`REDIS_RESPONSE_STREAM_TTL`](/reference/env-configuration#redis_response_stream_ttl) seconds (default `3600`, `0` keeps them forever).

| Issue | Symptom | Fix |
|---|---|---|
| **Stale connections** | Redis runs out of connections or memory grows indefinitely | `timeout 1800` in redis.conf |
| **Low maxclients** | `max number of clients reached` | `maxclients 10000` or higher |
| **No connection limits** | Pods accumulate connections that never close | Combine `timeout` with connection pool limits in your Redis client config |
| **Low Pub/Sub output buffer limits** | WebSocket streams stall, `Cannot publish to redis... giving up`, or Redis logs output buffer disconnections | Raise `client-output-buffer-limit ... pubsub ...`. See [WebSocket Pub/Sub Buffer Limits](/tutorials/integrations/redis#websocket-pubsub-buffer-limits) |

## Avoid over-provisioning {#common-anti-patterns}

| Anti-pattern | What happens | Fix |
|---|---|---|
| **Default content extractor in production** | pypdf leaks memory, containers restart, you add replicas to compensate | `CONTENT_EXTRACTION_ENGINE=tika` or Docling |
| **SentenceTransformers at scale** | Every worker loads PyTorch and its own model copy | External embeddings, or the [slim image](#use-the-slim-image) |
| **Redis Cluster when one Redis suffices** | Too many replicas and connections, so you deploy a cluster | Fewer replicas, `timeout 1800`, `maxclients 10000` |
| **Scaling replicas to mask memory leaks** | OOM kills, autoscaler adds pods, Redis overwhelmed | Fix extraction and embeddings first, then right-size |
| **Legacy (prompt-based) tool calling** | Unsupported; injected prompts break the KV cache, raising latency; no built-in tools | Native mode on every model |
| **No Redis idle timeout** | Connections accumulate until Redis runs out of memory | `timeout 1800` |
| **Base64 icons in actions and filters** | Embedded in `/api/models` for every model on every page load | Host icons and reference them by URL in `icon_url` / `self.icon` |
| **SQLite's default pool on a tiny container** | 512 connections, each with up to ~64 MB page cache and a 256 MB mmap window, OOM-kill a 1 GB container | Cap the pool and caches; see [The container is OOM-killed](/troubleshooting/slow-or-cut-off#sqlite-memory-footprint-on-constrained-containers) |
| **`GLOBAL_LOG_LEVEL=DEBUG` left on** | Every message built and written, chat payloads included, wasting CPU and logging user content | `INFO` (default), or `WARNING` on a busy instance |

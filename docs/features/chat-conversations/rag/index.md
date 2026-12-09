---
sidebar_position: 1
title: "Retrieval Augmented Generation (RAG)"
description: "Ground model responses in uploaded files, knowledge bases, URLs, YouTube transcripts, Google Drive and external vector databases."
hide_title: true
---

<BannerFrame
  slug="chat-conversations-documents"
  alt="Documents: a stack of sheets with one slid out"
/>

Retrieval Augmented Generation (RAG) grounds model responses in your own documents, web pages, YouTube transcripts and external vector databases. Open WebUI extracts text from uploaded sources, splits and indexes it, retrieves the most relevant passages at chat time and injects them with citations into the model's prompt.

:::warning Ollama default context length
Ollama picks a model's default context length from GPU VRAM, and on GPUs with less than 24 GiB that default is 4096 tokens (see [Ollama's context length documentation](https://docs.ollama.com/context-length)). Small context windows truncate or drop retrieved passages during RAG and web search. Increase context length in **Settings > Models** under **Advanced Params**.
:::

<SectionHeader
  title="Document Extraction & Knowledge"
  subtitle="Choose how Open WebUI reads files and organizes knowledge bases"
/>

<CardGrid cols={3}>
  <FeatureCard
    title="Document Extraction"
    description="Default document loaders, PDF Loader Mode, temporary chat parsing and allowed file extensions."
    href="/features/chat-conversations/rag/document-extraction"
    icon="file"
  />
  <FeatureCard
    title="Apache Tika"
    description="Extract text and metadata from hundreds of office, PDF and legacy document formats."
    href="/features/chat-conversations/rag/document-extraction/apachetika"
    icon="wrench"
  />
  <FeatureCard
    title="Docling"
    description="Layout-aware PDF and document parsing that preserves tables and document structure."
    href="/features/chat-conversations/rag/document-extraction/docling"
    icon="book"
  />
  <FeatureCard
    title="Mistral OCR"
    description="Cloud OCR for scanned PDFs, complex page layouts and image-heavy documents."
    href="/features/chat-conversations/rag/document-extraction/mistral-ocr"
    icon="spark"
  />
  <FeatureCard
    title="External Extractor"
    description="Connect your own extraction service for custom parsers or per-file-type routing."
    href="/features/chat-conversations/rag/document-extraction/external"
    icon="plug"
  />
  <FeatureCard
    title="Knowledge Bases"
    description="Organize shared document collections, pick retrieval modes and attach sources to models."
    href="/features/workspace/knowledge"
    icon="database"
  />
</CardGrid>

## Local and Remote RAG Integration

Add local documents to a knowledge base in **Workspace > Knowledge** or upload them directly inside a chat. Type `#` in the message box and select a document or knowledge base from the suggestion menu.

Click a citation inside an answer, or a source listed underneath it, to open the uploaded file beside the chat. Citations jump straight to the cited page when known, while entries in the source list open the file from the beginning. Rest the pointer on a citation marker to preview the source title, address or page number and opening passage, and use the left and right arrow keys when a marker cites multiple sources.

<MediaFrame
  src="/images/admin/admin-documents.png"
  alt="Document and retrieval settings"
  caption="Admin Settings > Documents configuration"
/>

:::tip Bulk File Management
Clean up uploaded documents and audit storage from the centralized [File Manager](/features/chat-conversations/data-controls/files) in **Settings > Data Controls > Manage Files**. Deleting a file removes its stored RAG embeddings automatically.
:::

## External Knowledge Sources (External Vector Databases)

:::warning Experimental
This feature is experimental, and its configuration may change between releases.
:::

Point a knowledge base directly at an external vector database you already maintain so Open WebUI queries it at chat time without re-ingesting or duplicating your documents.

Supported providers include **OpenAI-compatible** (OpenAI vector stores, Azure OpenAI v1 and LiteLLM), **Qdrant**, **Milvus** and **pgvector**. Qdrant, Milvus and pgvector require the matching Python client in your Open WebUI image (such as `qdrant-client` or `pymilvus`). Supported Qdrant versions are listed in the [Qdrant settings](/reference/env-configuration#qdrant).

### Using OpenAI-compatible vector stores

The remote server runs search using the embedding model its vector store was built with. Enter the **Endpoint** (for Azure OpenAI, use the `/openai/v1` URL) and an **API Key / Token**, then click **Verify Connection** to load available stores. A knowledge base can query one or more loaded stores.

Turn on **List stores as knowledge bases** when adding the connection to expose every store automatically without creating knowledge bases one by one. Stores listed in **Store IDs** (leave empty for all stores) appear in **Workspace > Knowledge** as read-only knowledge bases queried live from the endpoint, inheriting access control from the connection. With this option off, creating a knowledge base requires a passing **Test Query** that returns documents.

### Adding an external knowledge source

Configure Qdrant, Milvus and pgvector connections under **Settings > Integrations > External Knowledge Sources** (admin section).

1. **Create a connection** by setting **Provider** (Qdrant, Milvus or pgvector), **Endpoint**, **API Key / Token** (if required), **Database** / **Table** / **Collection** and **Timeout**.
2. **Map the result fields** so Open WebUI reads your schema accurately. Dotted paths work for nested fields such as `payload.text`.

<ConfigTable>

| Open WebUI field | Mapping setting | Default field |
| :--- | :--- | :--- |
| Chunk text | **Content Field** | `payload.text` (Qdrant), `data.text` (Milvus), `text` (pgvector) |
| Extra metadata | **Metadata Field** | `payload.metadata` (Qdrant), `metadata` (Milvus), `vmetadata` (pgvector) |
| Document ID | **Document ID Field** | `id` |

</ConfigTable>

3. **Test the query** with a sample question. Open WebUI runs a live retrieval test and requires a passing result before saving.

Once saved, the external source appears in **Workspace > Knowledge** like any other knowledge base. At chat time, Open WebUI embeds the query using its RAG embedding model, runs vector search against the external database and passes top matches to the prompt without copying documents into Open WebUI.

When [Retrieval Query Generation](/reference/env-configuration#enable_retrieval_query_generation) is on, generated queries run in parallel, merge by rank, drop duplicates and trim to the configured result count. Turn on **Rerank results** under **Advanced** to rescore matches with the reranking model from **Settings > Documents**, drop entries below the relevance threshold and keep at most **Top K Reranker** results per query.

In the source list under an answer, Qdrant, Milvus and pgvector entries link to their URL when `source` contains a web address and render as plain text otherwise.

:::info Embedding model must match
For Qdrant, Milvus and pgvector, Open WebUI embeds queries itself, so vectors stored in your external database must use the exact same embedding model and dimensions. Mismatched embeddings produce poor results.
:::

## Web Search for RAG

:::warning Context length for Ollama users
Web pages commonly exceed 4,000 to 8,000 tokens after extraction, so a 4096-token limit cuts off much of the page. Open **Settings > Models** (admin section), edit your Ollama model, expand **Advanced Params** and raise the context length above 16000 tokens. For hosted models, pick a model with a large built-in context window.
:::

To attach a web page directly in chat, type `#` followed by the URL and pick the formatted entry above the input box. Open WebUI fetches and extracts the page (or runs document extraction on a PDF URL). When a URL cannot be read, an error names the failing link. See [Attaching a link or a YouTube video fails](/troubleshooting/rag#14-attaching-a-link-or-a-youtube-video-fails).

:::tip
Web pages often include menus and footers that add noise. Link to a raw or reader-friendly page when one is available.
:::

## RAG Template Customization

Customize the RAG prompt template in **Settings > Documents** (admin section). The template wraps retrieved context before your message reaches the model. Include the `{{CONTEXT}}` placeholder (or legacy `[context]`) so retrieved passages have a target slot.

:::warning Do not include a query placeholder
Open WebUI always appends your message after the rendered template. Adding `{{QUERY}}` or `[query]` duplicates your prompt inside the final request. Keep only the context placeholder in the template.
:::

## Markdown Header Splitting

When enabled, Open WebUI splits documents along Markdown headers (H1 through H6) before applying the character or token splitter. Sections under the same heading stay grouped whenever possible.

:::tip
Set **Chunk Min Size Target** in **Settings > Documents** (admin section) to merge tiny header sections back together for better retrieval coherence and fewer vectors.
:::

## Chunking Configuration

Fine-tune document splitting in **Settings > Documents** (admin section).

- **Text Splitter** ([`RAG_TEXT_SPLITTER`](/reference/env-configuration#rag_text_splitter)) selects `character` (default RecursiveCharacterTextSplitter), `token` (Tiktoken) or `token_transformers`. The `token_transformers` splitter counts tokens using the HuggingFace tokenizer set in [`RAG_TOKENIZER_MODEL`](/reference/env-configuration#rag_tokenizer_model) (such as `bert-base-uncased`) so chunk boundaries match your embedding model. It is unavailable on the slim image.
- **Chunk Size** sets the maximum number of characters or tokens per chunk.
- **Chunk Overlap** sets how much text adjacent chunks share to preserve continuity.
- **Chunk Min Size Target** merges short fragments created by [Markdown Header Splitting](#markdown-header-splitting) (such as lone headings or short list items) into neighboring chunks.

## RAG Embedding Support

Select the embedding engine in **Settings > Documents** (admin section) using the built-in SentenceTransformers default, Ollama, OpenAI or Azure OpenAI.

If your embedding model expects distinct prefixes for search queries and indexed passages, set **Query Prefix** ([`RAG_EMBEDDING_QUERY_PREFIX`](/reference/env-configuration#rag_embedding_query_prefix)) and **Content Prefix** ([`RAG_EMBEDDING_CONTENT_PREFIX`](/reference/env-configuration#rag_embedding_content_prefix)) under **Embedding > Advanced**, including any trailing space required. Ollama, OpenAI and Azure OpenAI prepend the prefix directly unless [`RAG_EMBEDDING_PREFIX_FIELD_NAME`](/reference/env-configuration#rag_embedding_prefix_field_name) sends it in a separate request field, while SentenceTransformers passes it as `prompt`. Reindex existing documents after changing **Content Prefix**.

## Changing RAG Settings After Initial Setup

### Changing Chunk Size and Overlap

Newly uploaded files automatically use your updated chunk size and overlap. Existing documents keep their original chunks until you reindex. Vector search still works across mixed chunk sizes, though reindexing keeps retrieval consistency uniform across all files.

### Changing the Embedding Model

Changing the embedding model requires a full reindex because vectors from different models live in incompatible vector spaces. Click **Reindex** next to **Reindex Vectors** in **Settings > Documents** (admin section) to rebuild stored embeddings with the new model.

### What Does Re-Indexing Do?

**Reindex Vectors** launches one background job that rebuilds every stored vector using the active embedding model. It covers user memories, the knowledge base search index, every file inside a knowledge base and standalone indexed files such as chat uploads, applying extraction, chunking and embedding changes together.

:::note Re-indexing parses the file again
Files with a stored original pass through the content extraction engine again, so allow time for extraction as well as embedding. Manual text edits made in the knowledge base file viewer are overwritten by fresh extraction. Audio, image and video files keep their stored text, as does any file whose original is missing or fails to extract.
:::

### Monitoring re-index progress

While reindexing runs, the description under **Reindex Vectors** displays the current stage and file count, and the button changes to **Stop**. A toast announces completion, cancellation or failure. Only one reindex job runs at a time, search results may be incomplete until it finishes and stopping leaves remaining vectors unbuilt until you run it again. Check the server logs even after a success toast because the job continues past per-file errors.

### Danger Zone Reset Buttons

The **Danger Zone** at the bottom of **Settings > Documents** (admin section) contains two irreversible instance-wide reset actions.

<ConfigTable>

| Button | What it deletes | What stays |
| :--- | :--- | :--- |
| **Reset Upload Directory** | Every file record, every stored file (local upload folder or S3, GCS and Azure storage) and vector storage | Empty knowledge bases and memory text (without vectors) |
| **Reset Vector Storage/Knowledge** | Vector storage and every knowledge base | Uploaded files and memory text (without vectors) |

</ConfigTable>

With the default Chroma vector store, resetting vector storage removes every collection including knowledge bases, standalone files, cached web search results and user memory vectors. Run **Reindex Vectors** afterward to rebuild vectors for kept memories.

## Citations in RAG Feature

Citations let users verify which document passages informed an answer. Set [`RAG_SOURCE_METADATA_KEYS`](/reference/env-configuration#rag_source_metadata_keys) to expose chunk metadata such as page numbers to the model.

In saved chats, each source keeps the same citation number throughout the conversation so `[3]` always refers to the same document. When a source contains multiple paragraphs, Open WebUI numbers each paragraph (such as `[1#4]`) so the model can cite exact passages, and clicking the citation highlights the matching sentences in the file viewer. Keep the paragraph-citation instruction in any custom [`RAG_TEMPLATE`](/reference/env-configuration#rag_template).

## Preload files vs Builtin Tools

Open WebUI exposes two separate model capabilities that control how attached files reach the model.

### Preload files Capability

**Preload files** decides whether Open WebUI runs RAG automatically on attached files. It defaults to off with Native function calling and on with Legacy. The model editor and **Model Defaults** show the effective value. For non-UI API requests, it stays on unless overridden on the model so files passed in the `files` field reach the model.

<ConfigTable>

| Preload files | Behavior |
| :--- | :--- |
| **Enabled** | Attached files go through RAG and retrieved passages are injected into the prompt |
| **Disabled** | File content is never pre-injected. With Default or Native function calling, the model sees an attachment list and reads files on demand using the builtin **Files** tools (`list_chat_files`, `query_chat_files`, `grep_chat_files`, `view_file`, `display_file`), provided the **Files** tool category, **File Upload** capability and user upload permission are enabled |

</ConfigTable>

Disable **Preload files** when you want to bypass upfront RAG, rely exclusively on [builtin **Files** tools](/features/extensibility/plugin/tools#built-in-system-tools-nativeagentic-mode) or isolate RAG behavior while debugging.

:::warning Preload files Disabled means no pre-injected content
When **Preload files** is off, models can read attachments only through [builtin tools](/features/extensibility/plugin/tools#built-in-system-tools-nativeagentic-mode) on Default or Native function calling.
:::

:::tip Per-File Retrieval Mode
Click any attached file or knowledge base in chat to toggle **Full text** and bypass RAG chunking for that item. Set **Default Upload Mode** in **Settings > Preferences > File** to choose the starting mode for every upload. See [Retrieval Modes](/features/workspace/knowledge#retrieval-modes).
:::

:::info
The **Preload files** toggle appears only while **File Upload** is enabled on the model.
:::

### Builtin Tools Capability

The **[Builtin Tools](/features/extensibility/plugin/tools#built-in-system-tools-nativeagentic-mode)** capability controls whether Open WebUI provides native function-calling tools for autonomous retrieval.

<ConfigTable>

| Builtin Tools | Behavior |
| :--- | :--- |
| **Enabled** (default) | Models not on Legacy receive native tools such as `query_knowledge_bases`, `view_file` and `search_chats` |
| **Disabled** | No builtin tools are injected, so the model sees only pre-injected context |

</ConfigTable>

Disable **Builtin Tools** for smaller models that lack reliable function calling or when you want the model restricted strictly to upfront context.

### Combining the Two Capabilities

The table below describes files and knowledge bases attached **inside a chat** on a model using Default or Native function calling. On Legacy function calling, **Builtin Tools** has no effect on attachments, so **Preload files** alone determines whether content is injected upfront or skipped entirely.

<ConfigTable>

| Preload files | Builtin Tools | Result |
| :--- | :--- | :--- |
| Enabled | Enabled | **Full Agentic Mode.** RAG content is injected upfront and the model can also query knowledge bases autonomously |
| Enabled | Disabled | **Traditional RAG.** Content is injected upfront with no autonomous retrieval tools |
| Disabled | Enabled | **Tools-Only Mode.** Nothing is pre-injected. The model queries knowledge bases and uses builtin **Files** tools (`list_chat_files`, `query_chat_files`, `grep_chat_files`, `view_file`, `display_file`) on demand, scoped to [attached knowledge bases and notes](/features/workspace/knowledge#scoped-access-keeps-things-organized). Optimal for [prompt caching](/features/chat-conversations/prompt-caching) |
| Disabled | Disabled | **No File Processing.** Attached files are ignored and no file content reaches the model |

</ConfigTable>

:::warning Knowledge attached to a model or a folder behaves differently
Knowledge attached in the Workspace to a model or to a folder follows the Function Calling mode directly. On **Legacy**, Open WebUI retrieves and injects passages upfront when **Preload files** is on (and injects nothing when it is off). On **Default** and **Native**, nothing is pre-injected regardless of **Preload files**, and the model reaches that knowledge solely through [builtin knowledge tools](/features/extensibility/plugin/tools#built-in-system-tools-nativeagentic-mode).

Leaving Function Calling on Default while disabling **Builtin Tools** means model-bound and folder-bound knowledge is never reached. Fix this by keeping **Builtin Tools** enabled, switching that model to Legacy function calling or attaching the knowledge base directly in the chat.
:::

:::tip Choosing the Right Configuration
Keep both capabilities enabled on most modern models. Turn off **Builtin Tools** for small local models without function calling. For on-demand retrieval with prompt caching, disable **Preload files**, keep **Builtin Tools** on and use Default or Native function calling.
:::

## Enhanced RAG Pipeline

Hybrid search combines `BM25` keyword matching with vector search, rescores matches with a `CrossEncoder` and filters results below a configurable relevance threshold. Enable **Hybrid Search** in **Settings > Documents** (admin section) with no reindexing required because it reuses your existing embeddings and stored chunk text.

:::tip Filesystem-style knowledge access (`kb_exec`)
Set `ENABLE_KB_EXEC=True` to give models a shell-style interface (`ls`, `tree`, `grep`, `cat`, `head`, `tail`, line reads and pipes) across your knowledge bases. Capable models chain these commands reliably to locate exact passages. It requires native function calling (off by default, ignored on Legacy). See [Filesystem-style access](/features/workspace/knowledge#filesystem-style-access-kb_exec).
:::

## YouTube RAG Pipeline

Attach a YouTube URL with `#` to index its transcript for chat. Videos without usable transcripts cannot be attached, and errors identify disabled captions, age restrictions, unavailable videos, IP blocks or verification prompts. Configure preferred transcript languages with [`YOUTUBE_LOADER_LANGUAGE`](/reference/env-configuration#youtube_loader_language) and route blocked requests through **Settings > Web Search > Youtube Proxy URL** ([`YOUTUBE_LOADER_PROXY_URL`](/reference/env-configuration#youtube_loader_proxy_url)). See [Attaching a link or a YouTube video fails](/troubleshooting/rag#14-attaching-a-link-or-a-youtube-video-fails).

## Document Parsing

Choose from built-in loaders, Apache Tika, Docling, Mistral OCR or your own service via the [external engine](/features/chat-conversations/rag/document-extraction/external) for per-file-type routing. See [Document Extraction](/features/chat-conversations/rag/document-extraction) for setup details.

:::warning Temporary Chat Limitations
In a **Temporary Chat**, the browser extracts text from local attachments directly without invoking server-side extraction engines. Use a standard chat when you need Tika, Docling, OCR or external extractors. See [Document attachments in temporary chats](/features/chat-conversations/rag/document-extraction#document-attachments-in-temporary-chats).
:::

### CSV Table Summary

Because RAG retrieves only individual rows from a parsed CSV, models asked for row counts or column schemas can miss the big picture. Setting [`ENABLE_RAG_CSV_SUMMARY=true`](/reference/env-configuration#enable_rag_csv_summary) (off by default, restart required) prepends a one-line summary naming total rows, data rows and column headers to each `.csv` file.

The `external`, `tika` and `docling` extraction engines parse `.csv` files themselves and skip this summary. Only CSVs parsed after enabling the setting receive the header, so reindex existing knowledge bases to add it.

## Google Drive Integration

Connect a Google Cloud project with the Google Picker API and Google Drive API enabled so users can pick Docs, Slides and Sheets directly inside chat. Enable Google Drive in **Settings > Documents** (admin section) after setting [`GOOGLE_DRIVE_API_KEY`](/reference/env-configuration#google_drive_api_key) and [`GOOGLE_DRIVE_CLIENT_ID`](/reference/env-configuration#google_drive_client_id).

Users can pick multiple files at once up to [`RAG_FILE_MAX_COUNT`](/reference/env-configuration#rag_file_max_count). If one file fails to download, the remaining files still attach and an error identifies the failed file.

### Detailed Instructions

1. Create an OAuth 2.0 client in Google Cloud and set both **Authorized JavaScript origins** and **Authorized redirect URI** to your Open WebUI instance URL (including port if any).
2. Copy the OAuth Client ID exactly as shown (`<project number>-....apps.googleusercontent.com`), because Google Picker reads your Cloud project number from its leading digits.
3. Enable both **Google Drive API** and **Google Picker API** in your project.
4. Set the OAuth consent screen to **In production**, or keep it in **Testing** and add your users as test users.
5. Add the `https://www.googleapis.com/auth/drive.file` scope. Because Open WebUI requests only this non-sensitive per-file scope, self-hosted deployments avoid restricted-scope verification and users see no unverified-app warning.
6. Create an API key on the Google Picker API credentials page, restrict it by **Websites** to your Open WebUI URL and limit API restrictions to **Google Drive API** and **Google Picker API**.
7. Set `GOOGLE_DRIVE_CLIENT_ID` to the OAuth Client ID, `GOOGLE_DRIVE_API_KEY` to the API key (never the OAuth client secret) and `GOOGLE_REDIRECT_URI` to your Open WebUI instance URL.
8. Restart Open WebUI and enable Google Drive under **Settings > Documents > Google Drive** (admin section).

The picker displays files in list view because the `drive.file` scope does not grant thumbnail access.

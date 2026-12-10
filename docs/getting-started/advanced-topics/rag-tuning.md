---
sidebar_position: 8
title: "RAG Tuning"
description: "Choose chunk size, Top K and an embedding model for document retrieval to match your models' context windows."
---

The retrieval defaults are conservative so they work everywhere. Tune them to your models in **Settings > Documents**. If something is broken rather than slow or imprecise, see [Documents & Knowledge](/troubleshooting/feature-not-working#documents).

If your models use native function calling, also set [`ENABLE_KB_EXEC=True`](/reference/env-configuration#enable_kb_exec). It gives the model a filesystem-style interface (`ls`, `tree`, `grep`, `cat`, read by line) over your knowledge that capable models chain more reliably than the individual search tools. It applies only in Native mode. See [Filesystem-style access](/features/tools/built-in-tools#knowledge).

## Tune for local models with small context (8K tokens or less)

Typical for Ollama models on consumer hardware (Qwen 3.5 4B, Gemma 4 12B, Muse Glimmer 30B and similar).

| Setting | Value | Why |
|---------|-------|-----|
| **Text Splitter** | `token` | Chunk sizes match real token counts |
| **Markdown Header Text Splitter** | On | Preserves document structure |
| **Chunk Size** | `1000` | Each result fits comfortably |
| **Chunk Overlap** | `100` | Standard overlap |
| **Top K** | `3` to `5` | Leaves room in a small context |
| **Always Use Full Text** | Off | Full documents do not fit |

Do the budget math: 1000-token chunks with Top K `5` inject about 5,000 tokens. With hybrid search on, **Top K Reranker** sets how many chunks reach the model, so use it instead. Add the system prompt and conversation history; an 8K window leaves about 2 to 3K tokens for the conversation. Lower Top K if follow-up questions get cut off.

## Tune for hosted models with large context (32K tokens or more)

Typical for OpenAI (GPT-5.6), Anthropic (Claude), Google (Gemini), DeepSeek and other providers with 32K to 1M+ token windows.

| Setting | Value | Why |
|---------|-------|-----|
| **Text Splitter** | `token` | Consistent chunk sizes |
| **Markdown Header Text Splitter** | On | Preserves document structure |
| **Chunk Size** | `2000` | More surrounding context per hit |
| **Chunk Overlap** | `200` | Fewer split sentences |
| **Top K** | `15` to `25` | The context budget allows a wide net |
| **Always Use Full Text** | Consider for small documents | Under about 20K tokens, full text can beat retrieval |

**Full Text Threshold** (in characters or tokens) sets which files are sent in full without turning on **Always Use Full Text**. For a single small-to-medium document (under about 50 pages) and a large-context model, full text often wins because the model sees everything. Turn on an attachment's **Full text** switch for one file, or **Always Use Full Text** for all of them.

## Tune for a mix of local and hosted models

Configure for the smallest context, then override per model or per chat.

| Setting | Value | Why |
|---------|-------|-----|
| **Text Splitter** | `token` | Works for both |
| **Markdown Header Text Splitter** | On | Works for both |
| **Chunk Size** | `1500` | A compromise between the two |
| **Chunk Overlap** | `200` | Safe default |
| **Top K** | `10` | A middle ground |

## Choose an embedding model {#choose-an-embedding-model}

The embedding model decides what retrieval can find.

| Scenario | Model | Why |
|----------|-------|-----|
| Single user, getting started | `all-MiniLM-L6-v2` (default) | Runs locally, no setup |
| Several users, Ollama available | `nomic-embed-text` via Ollama | Moves the work to Ollama and frees Open WebUI memory |
| Production with an API budget | `text-embedding-3-small` via OpenAI | Best retrieval quality per dollar |
| Air-gapped or self-hosted | `nomic-embed-text` or `mxbai-embed-large` via Ollama | No external calls |

After changing the embedding model, reindex all existing documents in **Settings > Documents** so the new embeddings take effect.

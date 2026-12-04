---
sidebar_position: 1
title: "Document Extraction"
---

## Document Extraction in Open WebUI

Open WebUI provides powerful document extraction capabilities that allow you to process and analyze various types of documents within your RAG (Retrieval Augmented Generation) workflows.

## What is Document Extraction?

Document extraction refers to the process of automatically identifying and extracting text and data from various file formats, including:

- PDFs (both text-based and scanned)
- Images containing text
- Handwritten documents
- And more

### Document attachments in temporary chats

When you attach a local document in **Temporary Chat**, the browser extracts its text without uploading the original as an Open WebUI file. When you send the message, the extracted text goes to the Open WebUI backend as part of the chat request.

The browser uses built-in parsers for this step. PDF extraction reads the text layer without OCR and joins text items with spaces, so scanned pages may yield no text and table layout may be lost. DOCX extraction returns plain text. Use a standard chat if you need the server's configured extraction engine.

:::info Sending images and video to your extraction engine

Uploaded images and videos are stored as-is for vision models to look at. The [`external` engine](/features/chat-conversations/rag/document-extraction/external) receives media by default.

[`CONTENT_EXTRACTION_SUPPORTED_MEDIA_MIME_TYPES`](/reference/env-configuration#content_extraction_supported_media_mime_types), or **Supported Media MIME Types** in **Settings > Documents** (admin section), sets the MIME types your engine can read, for instance `image/*` for an OCR engine. Matching uploads are extracted by any engine other than **Default**. Saving the field empty from the admin panel, or setting the variable to an empty string, stores an empty list, which turns media extraction off for every engine, the external one included.

:::

## PDF Loader Mode

With the default **Content Extraction Engine**, **PDF Loader Mode** in **Settings > Documents** (admin section), or [`PDF_LOADER_MODE`](/reference/env-configuration#pdf_loader_mode), decides how a PDF's pages are turned into text before chunking. Other engines ignore it.

| | **Page** (default) | **Single** |
| --- | --- | --- |
| Text | One document per page | All pages joined into one document |
| Chunks | Never span a page break | Can run across page breaks |
| Citations | Show `(page N)` and open the PDF at that page | Show no page number |

Pick **Single** when sentences or tables often continue onto the next page and you can do without page numbers in citations. The mode applies when a file is extracted. Files already in a knowledge base change only after **Reindex Knowledge and Memory Vectors** in the same settings page, which extracts them again.

## Dependencies for ODT, MSG, and PowerPoint

With the default **Content Extraction Engine**, these formats use the following parsers. The standard Docker image and a plain `pip install open-webui` do not include `unstructured`. Install it, for example with `pip install "open-webui[unstructured]"`, to read these formats.

| Format | Extraction dependencies |
| --- | --- |
| OpenDocument Text (`.odt`) | Requires `unstructured`, `pypandoc`, and a Pandoc executable. The parser converts the file to DOCX before extracting its text. The standard Docker image includes neither `pypandoc` nor Pandoc. |
| Outlook messages (`.msg`) | Requires `unstructured` and `python-oxmsg` for Outlook MSG content. Open WebUI skips message attachments. |
| PowerPoint (`.ppt`, `.pptx`) | Uses `unstructured` when it can be imported. If that import fails, Open WebUI tries `python-pptx`, which reads `.pptx` files. Legacy binary `.ppt` files need an extractor that supports that format. |

Without `unstructured`, PowerPoint files use `python-pptx` and Excel files are read with pandas. Word 97-2003 (`.doc`) and EPUB files also require `unstructured`, and their upload fails without it.

**Allowed File Extensions** controls which uploads are accepted for processing. For RAG indexing, the selected extractor must also be able to read the file. Preview support depends on the file viewer.

## Files Without a Dedicated Loader

With the default **Content Extraction Engine**, a file whose extension has no loader of its own is read as plain text. Source code and configuration files, such as `.py`, `.js`, `.ts`, `.go`, `.sql`, `.json`, `.yaml` or `.toml`, work in RAG this way. A binary format with no loader, such as `.ods` or `.odp`, is read the same way and produces unreadable text, so retrieval returns noise from it. On the slim image such a file fails with `This file type requires an external document extractor in slim. Configure one that supports it.` instead.

To accept only the formats you know extract well, list them without the leading dot in **Allowed File Extensions** in **Settings > Documents** (admin section), or in [`RAG_ALLOWED_FILE_EXTENSIONS`](/reference/env-configuration#rag_allowed_file_extensions). Uploads with any other extension then fail with `File type <extension> is not allowed`.

## Available Extraction Methods

The engines with a page of their own are [Apache Tika](/features/chat-conversations/rag/document-extraction/apachetika), [Docling](/features/chat-conversations/rag/document-extraction/docling), [External](/features/chat-conversations/rag/document-extraction/external) and [Mistral OCR](/features/chat-conversations/rag/document-extraction/mistral-ocr). Four engines have no page of their own yet: Datalab Marker, MinerU, Azure Document Intelligence and PaddleOCR-VL. Their settings are listed in the [environment variable reference](/reference/env-configuration#rag-content-extraction-engine).

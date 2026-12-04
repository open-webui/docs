---
sidebar_position: 4
title: "Mistral OCR"
---

:::warning

This tutorial is a contributed guide and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case. Want to contribute? Check out the [contributing tutorial](/tutorials/contributing-tutorial).

:::

## Mistral OCR

This documentation provides a step-by-step guide to integrating Mistral OCR with Open WebUI. Mistral OCR is a hosted optical character recognition service that extracts text from scanned and image-based PDFs into structured data such as JSON or plain text.

## Prerequisites

- Open WebUI instance
- Mistral AI account

# Integration Steps

### Step 1: Sign Up or Login to Mistral AI console

- Go to `https://console.mistral.ai`
- Follow the sign-up steps
- After successful authorization, you should be welcomed to the Console Home

### Step 2: Generate an API key

- Go to `API Keys` or `https://console.mistral.ai/api-keys`
- Create a new key and make sure to copy it

### Step 3: Configure Open WebUI to use Mistral OCR

- Log in to your Open WebUI instance.
- Navigate to the `Admin Panel` settings menu.
- Click on `Settings`.
- Click on the `Documents` tab.
- Set **Content Extraction Engine** to **Mistral OCR**.
- Paste the key into **API Key**.
- Leave **API Base URL** (`MISTRAL_OCR_API_BASE_URL`, default `https://api.mistral.ai/v1`) as it is unless you route through a proxy or a regional endpoint
- Save the Admin Panel.

### Optional: Send PDFs as Base64

By default, Open WebUI uploads a PDF to Mistral's file store and then runs OCR on it. Enabling **Use Base64** in **Settings → Documents** (admin section) (or [`MISTRAL_OCR_USE_BASE64=true`](/reference/env-configuration#mistral_ocr_use_base64)) instead sends the PDF **inline as a base64 data URL** in a single request, skipping the separate upload step. This helps in proxy or air-gapped setups, or when the upload step fails. The trade-off is a larger single request.

### Optional: Choose the OCR Model

The **Parameters** field in **Settings → Documents** (admin section) (or [`MISTRAL_OCR_PARAMS`](/reference/env-configuration#mistral_ocr_params)) takes a JSON object that is merged into every OCR request. For example, `{"model": "mistral-ocr-2512"}` replaces the default `mistral-ocr-latest` model.

### What Is Sent and What Happens on Failure

Open WebUI sends only `.pdf` uploads to Mistral OCR. Every other file type, images included, goes through the built-in loaders. A failed OCR call still lets the upload finish. The file is indexed with a single chunk that reads `Error during processing: ...`, so check the file's extracted content when a document looks processed but returns nothing useful.

## Verifying Mistral OCR

To test Mistral OCR from a script, see the [Mistral OCR guide](https://docs.mistral.ai/capabilities/document_ai/basic_ocr/).

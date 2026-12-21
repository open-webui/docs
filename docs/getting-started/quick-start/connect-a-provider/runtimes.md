---
sidebar_position: 1
title: "Runtimes"
description: "Install and manage Ollama or llama.cpp directly from Open WebUI on this server or a remote machine over SSH."
---

# Runtimes

Open WebUI can install, start, update and remove **Ollama** and **llama.cpp** for you from **Settings > Connections** (admin section). Use a managed runtime when you want to run local models without setting up a separate server or container by hand. Runtimes is an experimental feature and appears under **Runtimes** with an **Experimental** badge.

You can run a runtime in two places. Choose **This server** when you run a single Open WebUI instance and want the model server beside it on the same machine. Choose **Remote** when the GPU or model server lives on another machine reachable over SSH, including setups with more than one Open WebUI instance.

## Prerequisites

The target machine needs `curl` and `tar`, plus any archive tool the selected build requires (such as `zstd`). The Open WebUI Docker image already includes them.

Open WebUI needs outbound access to its runtime catalog and the Hugging Face search API. The target machine needs outbound access to GitHub release downloads and, for **llama.cpp** models, Hugging Face. Set `ENABLE_RUNTIMES=false` to hide the **Runtimes** section ([`ENABLE_RUNTIMES`](/reference/env-configuration#enable_runtimes) defaults to `True`, and `False` when `OFFLINE_MODE=true`).

## Add a runtime

1. Go to **Settings > Connections** (admin section).
2. Under **Runtimes**, click **+** (**Add Runtime**).
3. Next to **Runs on**, leave **This server** selected, or click it to switch to **Remote**.
   - On **This server**, Open WebUI checks the machine right away.
   - On **Remote**, enter `ssh://user@host` or `ssh://user@host:port` (for example `ssh://user@192.0.2.1`), pick a sign-in method (**Password**, **Private key** or **Add key myself**) and click **Check computer**. Confirm the host key fingerprint and click **Trust and continue**. Open WebUI uses your password or private key once to authorize a generated SSH keypair and discards it afterwards. With **Add key myself**, run the shown command on the remote machine and click **Continue**.
4. Open WebUI detects the operating system, CPU architecture and GPU (NVIDIA CUDA, AMD ROCm or Vulkan) and offers the matching **Ollama** or **llama.cpp** build.
5. Pick **Ollama** or **llama.cpp** and keep or edit **Name**. Open WebUI picks a free loopback port on `127.0.0.1` automatically, starting at `49152`. Expand **Advanced** if you want to change **Port**.
6. Click **Install**.

The target machine downloads the official release archive, verifies its SHA-256 checksum and starts the server, and Open WebUI adds its connection automatically. Managed runtime connections stay in the **Runtimes** section away from your manual connections list.

## Manage a runtime

Use the switch at the end of a runtime's row to turn it on or off. Turning a runtime off stops its server and removes its connection until you switch it back on.

Open the row's ellipsis (**⋯**) menu to manage the runtime. An **Ollama** runtime must be switched on to open **Models**. **Connection** opens that runtime's connection settings (such as **Prefix ID** or **Model IDs**). **Update** installs a newer release when there is one, or says the runtime is up to date. **Restart** stops and starts a runtime that is switched on. **Logs** shows the runtime's server output and follows new lines while it is open. **Remove** stops the runtime, deletes its installation folder while keeping downloaded models on disk and removes its connection. If the machine is unreachable, Open WebUI asks whether to remove the entry from Open WebUI anyway.

## Download models for llama.cpp

For an **Ollama** runtime, **Models** opens the standard [Ollama management dialog](/getting-started/quick-start/connect-a-provider/starting-with-ollama#step-2-managing-your-ollama-instance). For a **llama.cpp** runtime, **Models** opens a Hugging Face GGUF browser.

1. Click your **llama.cpp** runtime or open **⋯ > Models**.
2. Browse popular models from the catalog, or type in **Search Hugging Face** to find public GGUF repositories. Only public repositories that need no access approval are supported.
3. Click a repository to compare its GGUF quantizations, file sizes and vision support (marked with a vision icon when a multimodal projector is included). Multi-part GGUF files are grouped together automatically.
4. Click a quantization to start downloading it. One download can run at a time per runtime. Click **Stop** to cancel an active download.

Downloaded models appear under **On this computer** when the search box is empty. Click a downloaded model to inspect its GGUF metadata, or click the trash icon (**Delete**) to remove it from the machine.

## Where files are stored

| Target | Runtime files | llama.cpp models |
| :--- | :--- | :--- |
| **This server** (Docker) | `DATA_DIR/runtimes/<id>` | `DATA_DIR/models` |
| **This server** (non-Docker) or **Remote** | `~/.open-webui/<id>` | `~/.open-webui/models` |

Managed **Ollama** runtimes keep using Ollama's own model directory.

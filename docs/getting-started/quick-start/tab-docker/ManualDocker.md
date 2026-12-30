Requires [Docker](https://docs.docker.com/get-docker/). Replace `your-secret-key` with the output of `openssl rand -hex 32`, then run the command below. It pulls the image and starts it:

```bash
docker run -d -p 3000:8080 --add-host=host.docker.internal:host-gateway -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:main
```

| Flag | What it does |
|---|---|
| `-p 3000:8080` | The UI is on port 3000 of your machine. Change the left number if 3000 is taken. Keep the right number at 8080, the port Open WebUI listens on inside the container unless you set `PORT`. With `-p 3000:3000` the page never loads. |
| `-v open-webui:/app/backend/data` | Your chats, users and settings live in this volume. It survives updates, so never run without it. Mount it at `/app/backend/data`. A mount at `/app/backend` [covers](https://docs.docker.com/engine/storage/volumes/) the application code in the image, so the container runs whatever the mount holds and updates seem to change nothing. |
| `--add-host=host.docker.internal:host-gateway` | Lets the container reach Ollama, or anything else, running on your machine. |
| `--restart always` | Comes back after a reboot. |
| `-e WEBUI_SECRET_KEY=your-secret-key` | Set it once and keep it. Without a fixed key, every recreated container logs everyone out. Generate one with `openssl rand -hex 32`. |

The log line `Waiting for application startup.` appears on every normal start. Open WebUI accepts connections once the log shows `Uvicorn running on http://0.0.0.0:8080`.

## Image Variants

| Tag | Use case |
|-----|----------|
| `:main` | Standard image (recommended). Everything included: the app plus the bundled speech-to-text and embedding models. |
| `:dev` | Pre-release (nightly) build from the `dev` branch. Fixes and features arrive here first. See [Using the Dev Branch](#using-the-dev-branch). |
| `:slim`, `:main-slim` | About **197 MB** to download, **88% smaller** than `:main` (1.62 GB) on Linux/amd64. Same chat experience with your model provider. See [Why choose slim?](#what-slim-leaves-out) |
| `:cuda` | Runs Open WebUI's own local models (embeddings, reranking, local Whisper) on an Nvidia GPU, CUDA 12.8 (add `--gpus all` to `docker run`). Chat speed depends on the model server. See [GPU support](#gpu-support-nvidia) |
| `:cuda126` | Same as `:cuda`, built against CUDA 12.6 |
| `:ollama` | Deprecated. Bundles Ollama inside the container for an all-in-one setup. Add Ollama from [Runtimes](/getting-started/quick-start/connect-a-provider/runtimes) or run a separate Ollama container. |

The development builds are `:dev-slim`, `:dev-cuda`, `:dev-cuda126` and `:dev-ollama` (deprecated). The short tags `:slim`, `:cuda`, `:cuda126` and `:ollama` follow `main`. Choose one variant. Slim does not combine with CUDA or bundled Ollama.

### Why choose slim? {#what-slim-leaves-out}

**197 MB to download, down from 1.62 GB. Same chat experience.** The `:slim` image is **88% smaller** than `:main`, saving about **1.42 GB on a fresh pull**. That means less time downloading Open WebUI when you set up a machine or deploy a new instance. Use it with a hosted API, your own model server or a separate Ollama instance, even one on the same machine.

These are compressed download sizes for Linux/amd64, checked on October 16, 2026. Sizes vary by build and architecture. `:slim` and `:main-slim` are two tags for the same image.

<!-- Verified from GHCR manifest layer sizes on October 16, 2026. main linux/amd64: sha256:d90e4762f94cae56e74d329a176f0dc76c6460ee7cb01ad6e4b91a503aa70d66 = 1,620,712,040 bytes; slim linux/amd64: sha256:c5645947013018ed78b0740ccdb29a01a673dbfd815ac168c641d9a80427ca9f = 197,296,335 bytes. -->

The saving comes from leaving out the bundled machine-learning stack, including PyTorch, local embedding and speech runtimes, plus document-processing tools and optional database and storage clients. If you use Open WebUI to chat with models through an API, those dependencies would otherwise sit unused in your container.

**To get started, change `:main` to `:slim` in the Docker command above.** The default SQLite database and local file storage work as usual. Connect your model provider and start chatting. No extra services are needed for a basic chat setup.

For knowledge search, document extraction or voice, slim connects to services that do that work. It is a good fit if you already use those services or only need chat. Choose the standard image if you want Open WebUI to handle embeddings, speech recognition and document extraction inside its own container. The table below covers the setup for each feature.

#### RAM usage {#slim-memory-usage}

Slim used **about 300 MiB of RAM at idle** in our October 16, 2026 test of Open WebUI 0.12.3 on Linux/arm64 in Docker Desktop. This is the Open WebUI container alone. Your browser, Docker's VM and any model server or external services need their own memory. Allow extra memory for startup and active workloads, since this idle figure is only a baseline.

#### Moving an existing deployment to slim

Check your database and file storage before switching:

- **Database:** SQLite and PostgreSQL work on slim, the two databases Open WebUI supports. AWS RDS IAM authentication for PostgreSQL requires the standard image.
- **File storage:** Local files and S3 (`STORAGE_PROVIDER=s3`) are supported. Azure Blob and Google Cloud Storage require the standard image.

Slim checks these settings at startup and reports an error for unsupported configurations. Default installs already use SQLite and local files.

#### What each feature needs

| If you want | Point slim at | Otherwise |
|---|---|---|
| **Documents, knowledge or RAG** | An embedding provider: `EMBEDDING_ENGINE` set to `ollama`, `openai` or `azure_openai` | Embedding calls fail with 503, and Settings refuses to save the local engine |
| | PostgreSQL with [pgvector 0.8 or newer](/reference/env-configuration#pgvector), slim's default and only vector store. It uses `DATABASE_URL` when that points at PostgreSQL. Otherwise set `PGVECTOR_DB_URL` | 503 the first time retrieval runs. Nothing else is affected, the store is only opened when it is used |
| **PDFs and Office files** | Tika, Docling, an external extractor or a cloud engine | Uploading one returns 503. Plain text formats are still read by slim itself |
| **Voice input** | Any external speech-to-text engine: OpenAI, Deepgram, Azure, Mistral and so on | Local Whisper is not offered, and Settings refuses to select it |
| **Spoken replies** | Any external text-to-speech engine | The local Transformers voice is not offered, and requesting speech returns 503 |
| **Web search** | Any provider other than DDGS | DDGS is greyed out in Settings and refused on save |
| **Reranking** | An external reranker | Selecting a local reranking model is refused |
| **Code interpreter** | Nothing, but the browser fetches the Python packages directly from `cdn.jsdelivr.net` | Running code fails where the browser cannot reach that CDN |

Also unavailable are the **Playwright** web loader, so pages are fetched over plain HTTP or by an external web loader, and the **Transformers** text splitter, so use the character or the tiktoken token splitter. Slim carries no `git` either, so a tool or function whose requirements install straight from a repository needs the standard image.

If you use Open WebUI as a chat front end for hosted models, none of the above applies and slim is simply the smaller image.

#### What still works without a service

- **Plain text extraction.** `csv`, `html`, `txt`, `md`, `markdown`, `rst`, `xml` and anything else detected as text are read by slim itself.
- **Reranking, in a fashion.** Leave the reranking model empty and results are scored by cosine similarity against the embeddings you already have, which needs no model runtime.
- **Audio passthrough.** Speech from an external provider is served in the format that provider returned, since slim cannot transcode. A provider that answers with something a browser cannot play is rejected before it is stored.

#### Building it yourself

A custom image that edits `backend/requirements.txt` or `backend/requirements-slim.txt` must run `backend/update-locks.sh` (needs [uv](https://docs.astral.sh/uv/)) to regenerate the hash-pinned lock files, or the edit has no effect. `USE_SLIM=true` cannot be combined with `USE_CUDA=true` or `USE_OLLAMA=true`, and the build stops with an error.

#### Offline and air-gapped

Slim never downloads a model, because it cannot run one, and an air-gapped deployment otherwise only has to reach whichever services it uses on your own network. `OFFLINE_MODE=true` still blocks the Hugging Face traffic and the version check.

Two features reach the internet on first use. The **token text splitter** downloads its tiktoken encoding, so offline instances should use the character splitter. The **code interpreter** has the browser pull its Python packages from `cdn.jsdelivr.net`, because slim ships only the Pyodide runtime while the standard image bundles them. Air-gapped instances should leave the code interpreter off, or use the standard image.

### How the tags update

`:main` and `:latest` are the **same rolling image**. Both point to the newest build from the `main` branch and are rebuilt every time a change lands there, so their digest moves forward as development continues. `:latest` follows `main`. For the newest stable release, pin a version tag.

`:dev` is the same idea for the `dev` branch, also rolling. That is the pre-release, effectively a nightly build, and it carries fixes and features weeks before they appear under `:main`.

Version tags, such as `:vX.Y.Z` and the shorter `:X.Y.Z`, are **pinned** to one stable release and never change. `:X.Y` follows the newest patch release of that minor line. `:git-<short-sha>` pins one exact commit.

This is why `:main` and a specific release tag can show different image digests at the same time. `:main` already includes everything merged since that release, while the version tag stays frozen at it.

| Tag | Points to | Immutable? |
| :--- | :--- | :--- |
| `:main`, `:latest` | Newest build of the `main` branch | No (rolling) |
| `:dev` | Newest build of the `dev` branch, the pre-release | No (rolling) |
| `:vX.Y.Z`, `:X.Y.Z` | A specific stable release | Yes |
| `:X.Y` | The newest patch release of that minor line | No (rolling within the minor) |
| `:git-<sha>` | One exact commit | Yes |

For reproducible or production deployments, pin a version tag. For the newest build, use `:main` (or the identical `:latest`). For the next release before it is released, use `:dev`.

### Specific release versions

For production environments, pin a specific version, because floating tags move with every change. Replace `X.Y.Z` with a version from the [releases page](https://github.com/open-webui/open-webui/releases):

```bash
docker pull ghcr.io/open-webui/open-webui:vX.Y.Z
docker pull ghcr.io/open-webui/open-webui:vX.Y.Z-slim
docker pull ghcr.io/open-webui/open-webui:vX.Y.Z-cuda
docker pull ghcr.io/open-webui/open-webui:vX.Y.Z-ollama  # deprecated
```

:::info Docker Hub
The same images are mirrored to Docker Hub as `openwebui/open-webui`, with only a subset of the tags. `latest`, `latest-<variant>` and the bare `<variant>` tags (for example `slim`, `cuda`, `ollama`) follow `main`, and `X.Y.Z` / `X.Y`, with or without a variant suffix, follow releases. `:main`, `:dev`, `:vX.Y.Z` and `:git-<sha>` exist on ghcr.io only.
:::

---

## Common Configurations

### GPU support (Nvidia)

```bash
docker run -d -p 3000:8080 --gpus all --add-host=host.docker.internal:host-gateway -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:cuda
```

The `:cuda` image runs the local embedding model, the local reranking model and local Whisper speech-to-text on the GPU. Chat replies come from Ollama or your provider, so their speed depends on where that model runs. Give the GPU to Ollama. If the container cannot use CUDA, Open WebUI logs `CUDA unavailable (USE_CUDA_DOCKER=true), falling back to CPU` followed by the reason, and runs those models on the CPU. Started without `--gpus all`, the line ends in `CUDA not available`.

`--gpus all` needs the [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html) on the host. Without it, `docker run` fails with `could not select device driver "" with capabilities: [[gpu]]` and no container starts. Install the toolkit, run `sudo nvidia-ctk runtime configure --runtime=docker`, restart Docker with `sudo systemctl restart docker`, then run the command again. Docker's [GPU access](https://docs.docker.com/engine/containers/gpu/) page lists the driver steps.

There is no ROCm image of Open WebUI. With an AMD GPU, run the `:main` image and give the GPU to Ollama's `rocm` image, as shown in [Ollama's Docker guide](https://docs.ollama.com/docker).

### Bundled with Ollama

:::caution Deprecated
The `:ollama` image is deprecated and will stop being published in a future release. Add Ollama under **Settings > Connections > Runtimes** (admin section) (see [Runtimes](/getting-started/quick-start/connect-a-provider/runtimes)) or run Ollama in a separate container.
:::

A single container with Open WebUI and Ollama together:

**With GPU:** `--gpus=all` passes an NVIDIA GPU and needs the NVIDIA Container Toolkit, as in [GPU support](#gpu-support-nvidia). For an AMD GPU, use the ROCm setup described there instead.

```bash
docker run -d -p 3000:8080 --gpus=all -v ollama:/root/.ollama -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:ollama
```

**CPU only:**
```bash
docker run -d -p 3000:8080 -v ollama:/root/.ollama -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:ollama
```

To check whether a chat model is using the GPU, send a message and run `ollama ps` while the model is still loaded. Check the `PROCESSOR` column for CPU, GPU or a split between them.

- For bundled Ollama, run `docker exec open-webui ollama ps`.
- For a separate Ollama container, run `docker exec ollama ollama ps` or substitute its container name.
- For a native install, run `ollama ps` on the machine serving the model.

Match the instance to the Ollama URL in **Settings > Connections**. A device check such as `nvidia-smi` can confirm GPU visibility, while `ollama ps` shows where Ollama loaded the specific model.

### Connecting to Ollama on a different server

```bash
docker run -d -p 3000:8080 -e OLLAMA_BASE_URL=https://example.com -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:main
```

### Single-user mode (no login)

```bash
docker run -d -p 3000:8080 --add-host=host.docker.internal:host-gateway -e WEBUI_AUTH=False -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:main
```

:::warning
An instance that already has accounts cannot switch to single-user mode.

You can move from single-user mode to accounts once. While still in single-user mode, open **Settings > Users**, choose **Edit User** in your account's row menu and set a **New Password**. Then restart with `WEBUI_AUTH=True` and sign in as `admin@localhost` with that password. Open WebUI does not start with `WEBUI_AUTH=True` until the password is changed, and you cannot go back to single-user mode afterward.
:::

---

## Using the Dev Branch

`:dev` is Open WebUI's pre-release channel, and in practice a nightly build. The image is rebuilt from the `dev` branch as changes land, and every change lands there before it lands anywhere else. `dev` is the beta. Changes that reach it stay in place, so the next release is `dev` as it stands on release day.

That has two consequences worth knowing:

- **If you are waiting on a fix, it is probably already available.** Check the [changelog](https://github.com/open-webui/open-webui/blob/dev/CHANGELOG.md) on `dev`, then run `:dev` now, before the release.
- **If you run Open WebUI for other people, testing the pre-release is how you avoid surprises.** A second instance on `:dev` shows you the next release before your users meet it, and tells you whether your plugins, your models and your configuration still behave.

Setup is the same as any other image, with the tag changed:

```bash
docker run -d -p 3001:8080 --add-host=host.docker.internal:host-gateway -v open-webui-dev:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui-dev --restart always ghcr.io/open-webui/open-webui:dev
```

:::warning Use a separate volume
**Never share a data volume between dev and production.** Dev builds may include database migrations that a release image cannot read back, so a shared volume can leave you unable to go back to `:main`. The `-v open-webui-dev:/app/backend/data` above is a different volume from the `open-webui` one used on the Quick Start, and that is deliberate. The container name differs too, so both can run at once.
:::

Report anything that looks wrong on `:dev` on [GitHub](https://github.com/open-webui/open-webui/issues).

If Docker is not your preference, follow the [Developing Open WebUI](/getting-started/advanced-topics/development).

---

## Uninstall

### With docker run

1. **Stop and remove the container:**
    ```bash
    docker rm -f open-webui
    ```

2. **Remove the image (optional):**
    ```bash
    docker rmi ghcr.io/open-webui/open-webui:main
    ```

3. **Remove the volume (optional, deletes all data):**
    ```bash
    docker volume rm open-webui
    ```

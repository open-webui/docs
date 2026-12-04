## Installation with `uv`

Follow these steps to install and run Open WebUI with `uv`:

### 1. Install `uv`

Pick the appropriate installation command for your operating system:

- **macOS/Linux**:

  ```bash
  curl -LsSf https://astral.sh/uv/install.sh | sh
  ```

- **Windows**:

  ```powershell
  powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
  ```

### 2. Run Open WebUI

Once `uv` is installed, run Open WebUI with the command below. Set the `DATA_DIR` environment variable to avoid data loss. Example paths are provided for each platform:

- **macOS/Linux**:

  ```bash
  DATA_DIR=~/.open-webui uvx --python 3.12 open-webui@latest serve
  ```

- **Windows** (PowerShell):

  ```powershell
  $env:DATA_DIR="C:\open-webui\data"; uvx --python 3.12 open-webui@latest serve
  ```

Open WebUI runs at [http://localhost:8080](http://localhost:8080).

:::tip Why set DATA_DIR?
Setting `DATA_DIR` ensures your chats and settings are saved in a predictable location. If you don't set it, the data is stored inside the installed package, which `uvx` keeps in its cache until `uv cache clean` removes it.
:::

### Uninstall

To remove Open WebUI when running with `uvx`:

1.  **Stop the Server:**
    Press `Ctrl+C` in the terminal where it's running.

2. **Uninstall from UV:**
    Enter `uv tool uninstall open-webui`

3.  **Available cleanup commands:**
    The `uvx` command runs the application ephemerally or from cache. To remove cached components:
    ```bash
    uv cache clean
    ```

4.  **Remove Data (WARNING: Deletes all data):**
    Delete the directory you set as `DATA_DIR`. Without it, the data sits in the uv cache that step 3 clears:
    ```bash
    rm -rf ~/.open-webui
    ```

---

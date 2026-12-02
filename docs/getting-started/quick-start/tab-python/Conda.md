## Install with Conda

1. **Create a Conda Environment:**

   ```bash
   conda create -n open-webui python=3.12
   ```

2. **Activate the Environment:**

   ```bash
   conda activate open-webui
   ```

3. **Install Open WebUI:**

   ```bash
   python -m pip install open-webui
   ```

4. **Start the Server:**

   ```bash
   open-webui serve
   ```

:::tip 'open-webui: command not found'?
If your terminal says the command doesn't exist:
1. Ensure your conda environment is **activated** (`conda activate open-webui`).
2. If you want to store your data in a specific place, run `DATA_DIR=./data open-webui serve` on Linux or macOS, or `$env:DATA_DIR=".\data"; open-webui serve` on Windows.
:::

### Uninstall

1.  **Remove the Conda Environment:**
    ```bash
    conda remove --name open-webui --all
    ```

2.  **Remove Data (WARNING: Deletes all data):**
    Without `DATA_DIR`, the data directory sits inside the environment (`.../site-packages/open_webui/data`), so removing the environment above already deletes it. If you set `DATA_DIR`, delete that directory:
    ```bash
    rm -rf <the directory you set as DATA_DIR>
    ```

---

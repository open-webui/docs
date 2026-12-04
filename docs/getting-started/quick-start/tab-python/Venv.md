## Using Virtual Environments

Create isolated Python environments using `venv`.

### Venv Steps

1. **Create a Virtual Environment:**

   With Python 3.12 installed, select it explicitly:

   - On Linux/macOS:

     ```bash
     python3.12 -m venv venv
     ```

   - On Windows with the Python launcher:

     ```powershell
     py -3.12 -m venv venv
     ```

2. **Activate the Virtual Environment:**

   - On Linux/macOS:

     ```bash
     source venv/bin/activate
     ```

   - On Windows:

     ```bash
     venv\Scripts\activate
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
1. Ensure your virtual environment is **activated** (Step 2).
2. If you want to store your data in a specific place, use: `DATA_DIR=./data open-webui serve`
:::

### Uninstall

1.  **Delete the Virtual Environment:**
    Simply remove the `venv` folder:
    ```bash
    rm -rf venv
    ```

2.  **Remove Data (WARNING: Deletes all data):**
    Without `DATA_DIR`, the data directory sits inside the venv (`.../site-packages/open_webui/data`), so removing the `venv` folder above already deletes it. If you set `DATA_DIR`, delete that directory:
    ```bash
    rm -rf <your DATA_DIR path>
    ```

---

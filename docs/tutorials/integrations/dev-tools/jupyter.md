---
sidebar_position: 30
title: "Jupyter Notebooks"
---

# Jupyter Notebook Integration

:::warning

This tutorial is a contributed guide and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case. Want to contribute? Check out the [contributing tutorial](/tutorials/contributing-tutorial).

:::

Open WebUI can run code from a chat in a Jupyter server, so files that the code writes appear in Jupyter. This tutorial walks you through the basics of setting up the connection between the two services.

## Step 0: Configuration Summary

Here is the target configuration we're going to set-up through this tutorial.

![Code Execution Configuration](/images/tutorials/jupyter/jupyter-code-execution.png)

# Step 1: Launch OUI and Jupyter

Run both services with Docker Compose. The file below starts Open WebUI and Jupyter together.

```yaml title="docker-compose.yml"
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:latest
    container_name: open-webui
    ports:
      - "3000:8080"
    volumes:
      - open-webui:/app/backend/data
    extra_hosts:
      - host.docker.internal:host-gateway

  jupyter:
    image: jupyter/minimal-notebook:latest
    container_name: jupyter-notebook
    ports:
      - "8888:8888"
    volumes:
      - jupyter_data:/home/jovyan/work
    environment:
      - JUPYTER_ENABLE_LAB=yes
      - JUPYTER_TOKEN=123456

volumes:
  open-webui:
  jupyter_data:
```

The `extra_hosts` line is what makes `host.docker.internal` resolve on Linux, which the `CODE_EXECUTION_JUPYTER_URL` below relies on; inside this Compose project `http://jupyter:8888` works as well.

You can launch the above stack by running the below command in the directory where the `docker-compose.yml` file is saved:

```bash title="Run Docker Compose"
docker compose up -d
```

You should now be able to access both services at the following URLs:

| Service | URL |
| ---------- | ----------------------- |
| Open-WebUI | `http://localhost:3000` |
| Jupyter | `http://localhost:8888` |

When accessing the Jupyter service, you will need the `JUPYTER_TOKEN` defined above. For this tutorial, use the dummy token value `123456`.

![Jupyter login page asking for a password or token](/images/tutorials/jupyter/jupyter-token.png)

# Step 2: Configure Code Execution for Jupyter

Now that we have Open-WebUI and Jupyter running, we need to configure Open-WebUI's Code Execution to use Jupyter under Settings > Code Execution (admin section, under Legacy). Since Open-WebUI is constantly releasing and improving this feature, I recommend always reviewing the possible configurations in the [`configs.py` file](https://github.com/open-webui/open-webui/blob/dev/backend/open_webui/routers/configs.py) for the latest and greatest. It includes the following:

| Open-WebUI Env Var | Value |
| ------------------------------------- | -------------------------------- |
| `ENABLE_CODE_INTERPRETER` | True |
| `CODE_EXECUTION_ENGINE` | jupyter |
| `CODE_EXECUTION_JUPYTER_URL` | http://host.docker.internal:8888 |
| `CODE_EXECUTION_JUPYTER_AUTH` | token |
| `CODE_EXECUTION_JUPYTER_AUTH_TOKEN` | 123456 |
| `CODE_EXECUTION_JUPYTER_TIMEOUT` | 60 |
| `CODE_INTERPRETER_ENGINE` | jupyter |
| `CODE_INTERPRETER_JUPYTER_URL` | http://host.docker.internal:8888 |
| `CODE_INTERPRETER_JUPYTER_AUTH` | token |
| `CODE_INTERPRETER_JUPYTER_AUTH_TOKEN` | 123456 |
| `CODE_INTERPRETER_JUPYTER_TIMEOUT` | 60 |

These are persisted admin settings. An environment variable only takes effect on the first start against a fresh database. After that, the value saved in the database wins, unless `ENABLE_PERSISTENT_CONFIG=False`. Change it in **Settings > Code Execution**, which is under **Legacy** in the admin section. `CODE_EXECUTION_JUPYTER_AUTH` accepts exactly `token` or `password`. Any other value sends no credentials. Password mode logs in through Jupyter's `/login` form. The `CODE_INTERPRETER_JUPYTER_*` variables default to their `CODE_EXECUTION_JUPYTER_*` twins. `CODE_INTERPRETER_ENGINE` does not, as it defaults to `pyodide`, so set both engine variables.

Once Jupyter is the engine, [`ENABLE_ORJSON`](/reference/env-configuration#enable_orjson), on by default, gets the output of a run into the chat faster, which is most noticeable when the code prints a lot or generates images. Leave it at `True`. It is read once at startup, so restart after changing it.

## Step 3: Test the Connection

To start, let's confirm what's in our Jupyter directory. As you can see from the image below, we only have an empty `work` folder.

![Empty Jupyter workspace with the Launcher open](/images/tutorials/jupyter/jupyter-empty.png)

### Create a CSV

Let's run our first prompt. Make sure you've selected the `Code Interpreter` button.

```txt
Prompt: Create two CSV files using fake data. The first CSV should be created using vanilla python and the second CSV should be created using the pandas library. Name the CSVs data1.csv and data2.csv
```

![Open WebUI chat where the model writes two CSV files with the code interpreter](/images/tutorials/jupyter/jupyter-create-csv.png)

We can see the CSVs were created and are now accessible within Jupyter.

![data1.csv opened in Jupyter, next to data2.csv in the file browser](/images/tutorials/jupyter/jupyter-view-csv.png)

### Create a Visualization

Let's run our second prompt. Again, make sure you've selected the `Code Interpreter` button.

```txt
Prompt: Create several visualizations in python using matplotlib and seaborn and save them to jupyter
```

![Open WebUI chat where the model creates matplotlib and seaborn charts](/images/tutorials/jupyter/jupyter-create-viz.png)

We can see the visualizations were created and are now accessible within Jupyter.

![Seaborn box plot saved by the model, opened in Jupyter](/images/tutorials/jupyter/jupyter-view-viz.png)

### Create a Notebook

Let's run our last prompt together. In this prompt, we'll create an entirely new notebook using just a prompt.

```txt
Prompt: Write python code to read and write json files and save it to my notebook called notebook.ipynb
```

![Open WebUI chat where the model writes a notebook called notebook.ipynb](/images/tutorials/jupyter/jupyter-create-notebook.png)

We can see the notebook was created and is now accessible within Jupyter.

![notebook.ipynb opened in Jupyter with a markdown cell and two code cells](/images/tutorials/jupyter/jupyter-view-notebook.png)

## Note about workflow

Ask for the file in the same prompt, or in a follow-up prompt, to save it to Jupyter. Each run starts a fresh kernel and deletes it when done, so only files written to disk survive between runs.

![Chat overview showing the prompts and replies that created and saved the notebooks](/images/tutorials/jupyter/jupyter-workflow.png)

---
sidebar_position: 0
title: "Multi-User Setup"
---

# Setting Up Open Terminal for a Team

When multiple people on your team need access to a machine through Open WebUI, you have two options.

| | Single Container | Terminals |
| :--- | :--- | :--- |
| **How** | One container, separate accounts inside | Each user, chat or model can get its own instance |
| **Isolation** | Separate workspaces inside one shared container | A separate instance per user, chat or model, with its own files, processes, and resources. On the Docker backend the containers share one network |
| **Setup** | One extra setting | Additional orchestration service |
| **Best for** | Small teams where everyone is trusted equally | Production, larger teams, untrusted users |
| **Included in** | Open Terminal (free) | [Terminals](https://github.com/open-webui/terminals) (enterprise) |

:::danger Required for multi-user Open WebUI deployments
If your Open WebUI instance has **more than one user account** and the same machine is shared across users, you **must** use one of the two options below. A single Open Terminal container without `OPEN_TERMINAL_MULTI_USER=true` (or without per-user containers via Terminals) places every user inside the same shell, the same filesystem, and the same network namespace, which means any user can read, modify, or replace any other user's files, run commands as the shared user, and bind shared ports. Multi-user Open WebUI needs one of the two options below.

**Option 1 separates workspaces for users who trust each other.** Everyone still shares one kernel, one process list, one network namespace and one set of system resources, and provisioning the per-user accounts requires elevated privileges inside that container, so a user who sets out to reach root inside it will get there. Run it where every user on the instance is trusted at the same level.

For deployments with **untrusted users** (open signup, public-facing portals, users who are not trusted with each other's data), use **Option 2 (per-user containers via Terminals)** on its Kubernetes backend with a NetworkPolicy, which is the setup that puts a real boundary between users. Layering `MACHINE_PROXY_HEADERS` on top of Option 1 restricts what a proxied response can do in the user's browser, and it only affects the browser side of each proxied response.
:::

---

## Option 1: Built-in multi-user mode

The simplest approach. Add one setting and each person automatically gets a separate workspace.

```bash
docker run -d --name open-terminal -p 8000:8000 \
  -v open-terminal:/home \
  -e OPEN_TERMINAL_MULTI_USER=true \
  -e OPEN_TERMINAL_API_KEY=your-secret-key \
  ghcr.io/open-webui/open-terminal
```

{/* TODO: Screenshot: Docker run command in terminal with the MULTI_USER=true flag highlighted. */}

### What happens

When someone uses a machine through Open WebUI, Open Terminal automatically:

1. Creates a personal account for that user (based on their Open WebUI user ID)
2. Sets up a private home folder under `/home`, named after the first eight letters and digits of the user ID
3. Runs all their commands under their own account
4. Keeps each user's files under their own folder

Each user sees only their own files in the file browser.

{/* TODO: Screenshot: Two views side by side: User A's file browser showing /home/user-a/ with their files, and User B's file browser showing /home/user-b/ with completely different files. */}

### Home folders on network storage

Each user's home folder is open only to that user's group. Open Terminal itself reaches the folders, for example to list them in the file browser, by joining every user's group. Some NFS setups drop those extra groups, and the file browser then fails with `403` and `Permission denied` while the model's file tools keep working. This happens when the NFS server runs `rpc.mountd --manage-gids`, which ignores the groups the client sends and looks them up in the server's own user list. It also happens with plain `AUTH_SYS`, which carries at most 16 groups, once more users than that have a home folder.

Keep `/home` on local storage, such as the Docker volume in the example above. If it has to live on NFS, use a setup that keeps the client's groups, such as Kerberos, or add the same users and groups on the NFS server.

### What's shared vs. separate

| | Separate per user | Shared |
| :--- | :--- | :--- |
| Home folder and files | Yes | |
| Running commands | Yes | |
| System packages | | Yes |
| CPU and memory | | Yes |
| Network access | | Yes |
| Process list and command lines | | Yes |
| System state and root inside the container | | Yes |

:::warning Good for small trusted teams
This mode gives everyone their own workspace, and they all run inside the same container. Resource pressure (memory, CPU) is shared. The network namespace is shared, so a port one user binds (e.g. `python -m http.server 8080`) is reachable from any other user's shell on that container. The port listing is scoped to the user who owns the port, so it stays out of other users' **Ports** lists, and reaching it takes a direct request from a shell. The process list is shared, so users can watch each other's running commands. Root inside the container is reachable from any account, because provisioning the accounts needs those privileges in the first place.

Treat every user on one instance as equally trusted, and use **Option 2 (per-user containers)** below, on its Kubernetes backend, when users have to be protected from each other. Open WebUI sends a sandbox `Content-Security-Policy` header on proxied machine responses (see [Security best practices](./security.md#port-previews-run-sandboxed)). You can add stricter browser headers with [`MACHINE_PROXY_HEADERS`](/reference/env-configuration#machine_proxy_headers), which affects only the browser side of proxied responses.
:::

```mermaid
flowchart LR
    OW["Open WebUI"]

    subgraph container ["Single Open Terminal Container"]
        direction TB
        UA["/home/user-a"]
        UB["/home/user-b"]
        UC["/home/user-c"]
        SH["Shared: CPU, memory,<br/>packages, network"]
    end

    OW --> container

    style OW fill:#4a90d9,color:#fff
    style UA fill:#27ae60,color:#fff
    style UB fill:#27ae60,color:#fff
    style UC fill:#27ae60,color:#fff
    style SH fill:#e67e22,color:#fff
    style container fill:#f0f0f0,stroke:#ccc
```

---

## Option 2: Per-user containers with Terminals

For larger deployments or when you need real isolation, [**Terminals**](../terminals/) can give each user their own instance, with files, processes and resources separate from everyone else's.

- **Full isolation**: with a separate instance per user, each instance has its own files, processes and resources
- **On-demand provisioning**: instances are created when users start a session and cleaned up when idle
- **Resource controls**: set CPU, memory and storage limits per machine, within the server maximums
- **Multiple environments**: users with write access create machines with different setups for different teams (e.g., data science, development) and share them with users and groups
- **Backends**: Docker, Kubernetes or the Kubernetes Operator
- **Scoped instances**: a machine can run one instance per user, saved chat or model, see [Creating Machines](/features/open-terminal/terminals/orchestration/creating-terminals#machine-scope)
- **Network on the Docker backend**: with `TERMINALS_DOCKER_NETWORK` set, instances share that Docker network, the orchestrator reaches each one by name and an instance can reach a port another user's instance has opened. Without it, the orchestrator reaches instances through their published ports on the Docker host. A terminal's **Network** setting picks one of the network profiles an admin defined in `TERMINALS_NETWORK_PROFILES`, which can place it on another Docker network. Files and processes stay separate. For mutually untrusted users, run the Kubernetes backend and add a NetworkPolicy

```mermaid
flowchart LR
    OW["Open WebUI"]
    OR["Orchestrator"]
    OW --> OR
    OR --> CA["Container<br/>User A"]
    OR --> CB["Container<br/>User B"]
    OR --> CC["Container<br/>User C"]

    style OW fill:#4a90d9,color:#fff
    style OR fill:#e67e22,color:#fff
    style CA fill:#27ae60,color:#fff
    style CB fill:#27ae60,color:#fff
    style CC fill:#27ae60,color:#fff
```

Three deployment backends are available:

- **[Docker Backend](../terminals/#deployment)**: runs on a single Docker host. Best for small-to-medium teams or environments without Kubernetes.
- **Kubernetes**: the orchestrator creates the pods, volumes and services itself, with no operator or CRD. Set `TERMINALS_BACKEND=kubernetes`.
- **[Kubernetes Operator](../terminals/#deployment)**: production-grade deployment using a CRD-based operator. Deploys alongside Open WebUI via the Helm chart.

:::info Enterprise license required
Terminals requires an [Open WebUI Enterprise License](https://docs.openwebui.com/enterprise). See the [Terminals repository](https://github.com/open-webui/terminals) for license details.
:::

## Related

- [Terminals overview →](../terminals/)
- [Terminals: Docker Backend →](../terminals/#deployment)
- [Terminals: Kubernetes Operator →](../terminals/#deployment)
- [Security best practices →](./security.md)
- [All configuration options →](./configuration.md)

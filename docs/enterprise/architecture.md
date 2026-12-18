---
sidebar_position: 1
title: "Architecture & High Availability"
---

### Built for Mission-Critical Reliability

When AI becomes central to your organization's operations, downtime is costly. Open WebUI is architected from the ground up to support enterprise-scale deployments where reliability is required.

Whether you're supporting a pilot team of 15 or a global workforce of thousands of users, Open WebUI's stateless architecture scales with you, without requiring a complete rebuild as your needs grow.

### Architecture Overview

#### Stateless, Container-First Design

Open WebUI follows a **stateless, container-first architecture**. In a scaled deployment, state lives in shared services that every application replica uses. PostgreSQL holds application data, a shared vector database holds embeddings, shared storage holds files and Redis coordinates instances. This enables:

* **Horizontal Scaling:** Add more instances as demand grows, without buying larger (and more expensive) hardware.
* **Flexible Deployment:** Run on-premise, in private clouds or hybrid environments without architectural changes.
* **Container Orchestration Compatibility:** Full support for Kubernetes, Docker Swarm and other orchestration platforms.

The default single-instance setup uses local SQLite and ChromaDB storage. Before adding replicas, configure the shared services and matching secret keys described in the [scaling guide](/getting-started/advanced-topics/scaling).

### High Availability Configuration

For organizations with demanding uptime requirements, Open WebUI supports production-grade high availability configurations:

| Component | Capability |
| :--- | :--- |
| **Load Balancing** | Multiple container instances behind a load balancer for resilience and optimal performance. |
| **External Databases** | PostgreSQL for the main database. SQLite runs only on a single instance. |
| **External Vector Database** | A client-server vector database (PGVector, Milvus, Qdrant) or ChromaDB in HTTP server mode. The default ChromaDB local mode uses SQLite and fits a single instance. |
| **Redis** | Required for WebSocket coordination and shared caches (such as the model list) across instances. Open WebUI stores configuration and session revocation in the PostgreSQL database. |
| **Persistent Storage** | Flexible storage backends to meet your data residency and performance requirements. |
| **Observability** | Integration with modern logging and metrics tools for proactive monitoring. |

When properly configured, Open WebUI is designed to support high availability suitable for enterprise environments.

### Scalability in Practice

Open WebUI is **deployed at scale**. The platform is already trusted in deployments supporting extremely high user counts, including:

* **Universities** managing institution-wide AI access.
* **Multinational Enterprises** deploying across regions and business units.
* **Major Organizations** requiring consistent performance under heavy load.

With the right infrastructure configuration, Open WebUI scales from pilot projects to mission-critical worldwide rollouts.

### What This Means for Your Organization

#### For IT Leadership

You are not adopting a tool that will need to be replaced as you grow. Open WebUI's architecture supports your long-term AI strategy without forced migrations or re-platforming.

#### For Security & Compliance Teams

Stateless architecture and flexible deployment options mean you can meet data residency requirements and maintain control over where your AI infrastructure lives.

#### For Finance & Procurement

Horizontal scaling means you pay for capacity as you need it. No over-provisioning of expensive hardware "just in case."

--- 

[**Contact Enterprise Sales →**](https://openwebui.com/contact/sales)

---
sidebar_position: 52
title: "Using Dragonfly (Redis-compatible)"
---

# Using Dragonfly

:::warning

This tutorial is a community contribution and is not supported by the Open WebUI team. It serves only as a demonstration on how to customize Open WebUI for your specific use case. Want to contribute? Check out the contributing tutorial.

:::

## What is Dragonfly?

[Dragonfly](https://www.dragonflydb.io/) ([source on GitHub](https://github.com/dragonflydb/dragonfly)) is an in-memory data store that speaks the **Redis protocol**, so Open WebUI talks to it through the same `REDIS_*` settings. This is the **same setup as the [Redis tutorial](/tutorials/integrations/redis)** with the Dragonfly image swapped in. Dragonfly is not part of what Open WebUI tests; see [Step 2: Add Redis](/getting-started/advanced-topics/scaling#step-2-add-redis) for what that means.

## When do you need it?

The same as for Redis: see [When is Redis Required?](/tutorials/integrations/redis#when-is-redis-required).

## Setting up Dragonfly

Create a `docker-compose.yml`:

```yml
services:
  dragonfly:
    image: docker.dragonflydb.io/dragonflydb/dragonfly
    container_name: dragonfly
    ulimits:
      memlock: -1
    volumes:
      - dragonfly-data:/data
    command: "dragonfly --dir=/data --snapshot_cron='*/30 * * * *' --maxclients=10000 --timeout=1800"
    restart: unless-stopped
    networks:
      - openwebui-network

volumes:
  dragonfly-data:

networks:
  openwebui-network:
    external: true
```

The image ships its own health check, so none is needed here. Create the shared network if you do not have one yet:

```bash
docker network create openwebui-network
```

The flags map to the Redis ones in [Critical: Redis Server Configuration](/tutorials/integrations/redis#critical-redis-server-configuration) like this:

| Redis tutorial | Dragonfly |
| --- | --- |
| `--maxclients 10000` | `--maxclients=10000` |
| `--timeout 1800` | `--timeout=1800` |
| `--maxmemory-policy noeviction` | Nothing to set. Dragonfly only evicts when started with `--cache_mode=true`, so leave that off. |
| `--save` and `--appendonly yes` | `--dir` with `--snapshot_cron`, which writes periodic snapshots. Append-only files were not tested. |

:::warning Do not use `--cache_mode=true`
Cache mode evicts keys when memory runs low. Open WebUI stores session state, locks and shared configuration in the same Redis, so eviction can drop them. This is the same reason the Redis tutorial requires `noeviction`.
:::

## Connecting Open WebUI

Point Open WebUI at the Dragonfly container. The variables and the `redis://` scheme are unchanged; only the host (the container name) differs:

```bash
REDIS_URL="redis://dragonfly:6379/0"
WEBSOCKET_MANAGER="redis"
```

Run Dragonfly as a single standalone server, since its cluster mode does not carry the pub/sub that live updates depend on; see [Step 2: Add Redis](/getting-started/advanced-topics/scaling#step-2-add-redis).

## Verify

```bash
docker exec -it dragonfly redis-cli ping    # → PONG
```

The `dragonfly` image includes `redis-cli`. To confirm the replicas share state, open `redis-cli` and run `KEYS open-webui*`. Keys such as `open-webui:session_cleanup_lock` and `open-webui:usage_cleanup_lock` appear once a replica is up.

## Tested configuration

Checked with Open WebUI 0.13.5 (`ghcr.io/open-webui/open-webui:main`) and Dragonfly v2.1, against Redis 8 as a control, with two Open WebUI replicas sharing one Postgres database and one Redis. `WEBSOCKET_MANAGER=redis` and `ENABLE_WEBSOCKET_SUPPORT=true` were set. Both servers gave the same results:

- A user created on replica A could sign in on replica B, and A's token was accepted on B.
- A typing event emitted by a socket.io client on replica A reached a client on replica B, which exercises the Redis pub/sub path.
- A change to an admin setting on A was visible on B.
- The Open WebUI cleanup locks and rate limit keys appeared on the server, and neither replica logged a Redis, Lua or script error.
- The four Lua scripts in the Open WebUI source (lock renew, lock release, response stream append and temporary chat ownership) returned the expected results when run directly, 12 of 12 checks on both servers.

This ran on one standalone server without authentication or TLS. Dragonfly clusters, Sentinel-style failover, Open WebUI's `REDIS_CLUSTER` and `REDIS_SENTINEL_HOSTS` settings, append-only persistence and load at scale were not tested.

## Everything else is identical to Redis

Because Open WebUI speaks to Dragonfly over the Redis protocol, the configuration and troubleshooting in the [Redis Websocket Support](/tutorials/integrations/redis) tutorial apply as is. In particular:

- [Configuration variables](/tutorials/integrations/redis#configuring-open-webui), the `REDIS_*` and websocket settings
- [Connection exhaustion fixes](/tutorials/integrations/redis#critical-redis-server-configuration), `maxclients`, `timeout` and health checks
- [Troubleshooting](/tutorials/integrations/redis#troubleshooting)

## Additional Resources

- [Dragonfly Documentation](https://www.dragonflydb.io/docs)
- [Dragonfly on GitHub](https://github.com/dragonflydb/dragonfly)
- [Redis Websocket Support](/tutorials/integrations/redis), the full reference
- [Open WebUI Environment Variables](/reference/env-configuration)

---
sidebar_position: 2
title: "OpenTelemetry"
---

# How do I send traces, metrics and logs to Grafana or another OTel backend?

Open WebUI exports traces, metrics and logs over OTLP to any OpenTelemetry backend, such as Grafana LGTM, Jaeger, Tempo or Prometheus. To try it with a local Grafana stack:

```bash
curl -fsSLO https://docs.openwebui.com/docker-compose.otel.yaml
docker compose -f docker-compose.otel.yaml up -d
```

| Service | Ports | What it is |
| :--- | :--- | :--- |
| `lgtm` | 3000 (Grafana), 4317 (OTLP gRPC), 4318 (OTLP HTTP) | Grafana LGTM: Loki, Grafana, Tempo and Mimir |
| `open-webui` | 8088 on the host, 8080 in the container | Open WebUI with OTel export on |

Open WebUI is at [http://localhost:8088](http://localhost:8088) and Grafana at [http://localhost:3000](http://localhost:3000) (`admin` / `admin`). Open WebUI sends to `http://lgtm:4317` inside the Compose network.

The Docker images include the OpenTelemetry packages. For a `pip` or source install, install the `## Trace` block of `backend/requirements.txt`, which pins the API, SDK, OTLP exporter and the eight `opentelemetry-instrumentation-*` packages.

## How do I see it in a Grafana dashboard?

Start Open WebUI and Grafana together with the Compose file above, or with [`docker-compose.otel.yaml`](https://github.com/open-webui/open-webui/blob/dev/docker-compose.otel.yaml) from the Open WebUI repository.

If you use the repository's file:

- Add `- ENABLE_OTEL_TRACES=true` under `environment`. The panels about model servers, memory and CPU need it.
- Add `- lgtm-data:/data` as a volume of the `grafana` service, and `lgtm-data:` under `volumes` at the end. Without it, Grafana loses your dashboard when its container is recreated.
- Change `container_name: open-webui` if you already have a container with that name.

Download the Open WebUI dashboard:

```bash
curl -fsSLO https://docs.openwebui.com/open-webui-grafana-dashboard.json
```

In Grafana, go to **Dashboards**, choose **New > Import dashboard** and upload the file. It shows chats and users, how quickly model servers answer, failed calls, web requests, memory and CPU. The graphs need a few minutes of use before they draw lines.

### How do I add models and tokens?

Open WebUI doesn't export model names or token counts by itself. The Token Metrics [filter function](/features/functions/) adds them for finished replies in the interface and through the `/api/chat/completions` and `/api/v1/chat/completions` endpoints:

1. In **Settings > Functions** (admin section), open the menu next to **+** and choose **Import from URL**.
2. Enter `https://docs.openwebui.com/token_metrics.py`, import it and save.
3. Turn the function on, then turn on **Global** in its menu.

The dashboard then shows tokens by model, output tokens per second, replies per minute and average tokens per reply. If a model has replies but no tokens, turn on its **Usage** capability in **Settings > Models > Edit** (admin section). That covers streamed API requests too.

The token panels leave out:

- Calls Open WebUI makes in the background, such as the ones that write chat titles.
- Requests sent to a provider without going through Open WebUI's chat pipeline. These are requests to `/openai` and `/ollama`, and requests to `/api/v1/messages` for models on Anthropic or LiteLLM connections.

For tokens by user, open [Analytics](/features/analytics/) in Open WebUI. It counts saved chats, not requests sent straight to the API. Open WebUI doesn't measure GPU use.

### Which other setups does it work with?

The dashboard works with any Grafana where Open WebUI's metrics are in Prometheus under names like `http_server_requests_total`. [This community dashboard](https://grafana.com/grafana/dashboards/22867-grafana-dashboard-for-open-webui/) stays empty with the local stack because it reads from InfluxDB, and Open WebUI doesn't send anything there.

### Where are the traces and logs?

For traces, open **Explore** and pick **Tempo**. For logs, pick **Loki** and use the query `{service_name="open-webui"}`.

## How do I point it at my own collector?

```bash
docker run -d --name open-webui -p 8080:8080 \
  -e ENABLE_OTEL=true \
  -e ENABLE_OTEL_TRACES=true \
  -e ENABLE_OTEL_METRICS=true \
  -e ENABLE_OTEL_LOGS=true \
  -e OTEL_EXPORTER_OTLP_ENDPOINT=http://your-collector:4317 \
  -e OTEL_EXPORTER_OTLP_INSECURE=true \
  -v open-webui:/app/backend/data \
  ghcr.io/open-webui/open-webui:main
```

Metrics and logs use the same endpoint unless you set their own. Remove `OTEL_EXPORTER_OTLP_INSECURE` when the collector uses TLS.

## Which variables control it?

Without them, every `ENABLE_OTEL*` switch is off, the endpoint is `http://localhost:4317` and `OTEL_EXPORTER_OTLP_INSECURE` is off.

| Variable | Default | Description |
| :--- | :--- | :--- |
| `ENABLE_OTEL` | `false` | Master switch required by all signals |
| `ENABLE_OTEL_TRACES` | `false` | Export traces |
| `ENABLE_OTEL_METRICS` | `false` | Export metrics |
| `ENABLE_OTEL_LOGS` | `false` | Export logs |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://localhost:4317` | OTLP endpoint for traces, and for metrics and logs unless overridden |
| `OTEL_METRICS_EXPORTER_OTLP_ENDPOINT` | the traces endpoint | OTLP endpoint for metrics |
| `OTEL_LOGS_EXPORTER_OTLP_ENDPOINT` | the traces endpoint | OTLP endpoint for logs |
| `OTEL_EXPORTER_OTLP_INSECURE` | `false` | Connect without TLS (gRPC only). `OTEL_METRICS_EXPORTER_OTLP_INSECURE` and `OTEL_LOGS_EXPORTER_OTLP_INSECURE` override it per signal |
| `OTEL_SERVICE_NAME` | `open-webui` | Service name on traces, metrics and logs |
| `OTEL_OTLP_SPAN_EXPORTER` | `grpc` | `grpc` (port 4317) or `http` (port 4318, with the signal path in the endpoint, such as `/v1/traces`). `OTEL_METRICS_OTLP_SPAN_EXPORTER` and `OTEL_LOGS_OTLP_SPAN_EXPORTER` override it per signal |
| `OTEL_METRICS_EXPORT_INTERVAL_MILLIS` | `10000` | Metrics export interval. `60000` sends about one data point per minute |
| `OTEL_BASIC_AUTH_USERNAME`, `OTEL_BASIC_AUTH_PASSWORD` | empty | Basic auth for the collector |

## What gets collected?

Traces cover:

- **FastAPI** routes.
- **SQLAlchemy** on the sync engine only, which covers the `/ready` and `/health/db` pings, the user-count gauges and openGauss when `OPENGAUSS_DB_URL` is set to an empty string. Request-time queries run on the async engine, and PGVector always uses its own engine, so neither is traced.
- **Redis**.
- Outgoing calls through **requests**, **httpx**, **httpx2** and **aiohttp**.
- **logging** (trace and span IDs on log records).

Spans carry attributes such as `db.statement`, `db.operation`, `http.url`, `http.method` and `http.status_code`, plus `error.message` on `aiohttp` request exceptions. Authenticated spans also include `client.user.id`, `client.user.email`, `client.user.role` and `client.auth.type`, and Redis spans store the full command arguments in `db.statement`.

Metrics:

| Instrument | Type | Unit | Labels |
| :--- | :--- | :--- | :--- |
| `http.server.requests` | Counter | 1 | `http.method`, `http.route`, `http.status_code` |
| `http.server.duration` | Histogram | ms | same as above |
| `webui.users.total` | Gauge | users | none |
| `webui.users.active` | Gauge | users | none |
| `webui.users.active.today` | Gauge | users | none |

The user gauges are read from the database at each export and exclude archived users. They count registered users, users active in the last 3 minutes and users active since midnight **UTC**. When both `ENABLE_OTEL_TRACES` and `ENABLE_OTEL_METRICS` are `true`, Open WebUI also exports host system metrics.

To leave routes such as health checks out of traces and HTTP metrics, set `OTEL_PYTHON_FASTAPI_EXCLUDED_URLS` (or `OTEL_PYTHON_EXCLUDED_URLS`) to comma-separated regular expressions. Each matches anywhere in the URL, so `/health,/_app/immutable/.*` also covers `/health/db`.

## Why don't traces or metrics appear?

- Check that `ENABLE_OTEL` and the switch for each signal are `true`.
- Check that the endpoint resolves from inside the Open WebUI container. In the example Compose file it is `http://lgtm:4317`.
- Read the container logs (`docker logs open-webui-otel` in the example) for OTLP errors.
- A plain `curl` to port `4317` cannot tell you whether the collector accepts OTLP over gRPC.

### Why does the exporter report UNAVAILABLE?

The exporter protocol does not match the collector's listener. Port `4317` is gRPC and `4318` is HTTP; with HTTP, the endpoint needs the signal path, such as `/v1/traces`, `/v1/metrics` or `/v1/logs` ([OTLP specification](https://opentelemetry.io/docs/specs/otlp/)). Check `OTEL_OTLP_SPAN_EXPORTER`, and `OTEL_METRICS_OTLP_SPAN_EXPORTER` and `OTEL_LOGS_OTLP_SPAN_EXPORTER` if you set them.

### How do I authenticate to the collector?

Set `OTEL_BASIC_AUTH_USERNAME` and `OTEL_BASIC_AUTH_PASSWORD` for basic auth. For other headers, such as an API key, set the standard `OTEL_EXPORTER_OTLP_HEADERS` to comma-separated `key=value` pairs (for example `x-api-key=your-key,x-team-id=your-team`). With gRPC, it is ignored while the basic auth variables are set. With HTTP, it is merged and basic auth overrides only the `authorization` header.

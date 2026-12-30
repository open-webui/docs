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

## What do I look at in Grafana?

Open WebUI has no dashboard file to import. In Grafana, open **Explore**, pick the **Prometheus** data source, switch the query editor to **Code** and paste a query:

| To see | Query |
| :--- | :--- |
| Requests per second, by route | `sum by (http_route) (rate(http_server_requests_total[5m]))` |
| Share of requests that failed with a server error | `(sum(rate(http_server_requests_total{http_status_code=~"5.."}[5m])) or vector(0)) / sum(rate(http_server_requests_total[5m]))` |
| Response time that 95% of requests stay under, in milliseconds | `histogram_quantile(0.95, sum by (le) (rate(http_server_duration_milliseconds_bucket[5m])))` |
| Users active in the last 3 minutes | `webui_users_active` |

The same queries work in the panels of a dashboard you build yourself. For traces, pick **Tempo** in **Explore**. For logs, pick **Loki** and use `{service_name="open-webui"}`.

The local stack also comes with a dashboard named **RED Metrics (classic histogram)**. Its request rate is right for Open WebUI, but its **Error Rate** panel stays empty even when requests fail, and it labels response times as seconds when they are milliseconds.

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

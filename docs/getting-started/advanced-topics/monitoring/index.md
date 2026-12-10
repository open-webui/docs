---
sidebar_position: 1
title: "Monitoring"
---

# How do I know Open WebUI is up and answering?

Check three levels, from cheapest to most thorough. The first needs no credentials:

```bash
curl http://your-open-webui:8080/health
```

| Check | Endpoint | Catches |
| :--- | :--- | :--- |
| Service is up | `GET /health` | The web server is down |
| Models are reachable | `GET /api/models` with an API key | A model provider is down or unreachable |
| Inference works | `POST /api/chat/completions` with an API key | Models fail to load or answer |

For traces, metrics and logs, see [OpenTelemetry](/getting-started/advanced-topics/monitoring/otel).

## Is the service up?

`/health` needs no authentication and returns `200` with `{"status": true}` whenever the web server answers. Two stricter endpoints exist:

- `GET /health/db` pings the database and returns `503` when it does not answer.
- `GET /ready` returns `503` until startup has finished and the database, and Redis when configured, answer. Use it for readiness probes and load balancer checks.

In Uptime Kuma, add an **HTTP(s)** monitor for `http://your-open-webui:8080/health` with a 60-second interval and 3 retries.

## Can Open WebUI reach its models?

`/api/models` lists the models Open WebUI can reach, so an empty list means the providers are down:

```bash
curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://your-open-webui:8080/api/models
```

Use a dedicated non-admin account, such as `monitoring-bot`, with the API keys permission turned on (it is off by default), and generate the key from that account. A leaked key then exposes little. See [API Keys](/features/authentication-access/api-keys).

In Uptime Kuma, add an **HTTP(s) - Json Query** monitor:

| Field | Value |
| :--- | :--- |
| URL | `http://your-open-webui:8080/api/models` |
| Method | `GET` |
| Headers | `{"Authorization": "Bearer YOUR_API_KEY"}` |
| Json Query | `$count(data[*])>0` |
| Expected Value | `true` |
| Interval | 300 seconds |

Other useful queries (test them at [try.jsonata.org](https://try.jsonata.org/) against a real response):

| Goal | Query |
| :--- | :--- |
| At least one Ollama model | `$count(data[owned_by='ollama'])>0` |
| A specific model exists | `$exists(data[id='gpt-5.6-sol'])` |
| Several models exist | `$count(data[id in ['gpt-5.6-sol', 'gpt-5.6-luna']]) = 2` |

## Does a model actually answer?

Send a real completion and check the reply:

```bash
curl -X POST http://your-open-webui:8080/api/chat/completions \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role": "user", "content": "Respond with the word HEALTHY"}],
    "model": "qwen3.6:27b",
    "temperature": 0
  }'
```

A `200` response whose message contains `HEALTHY` means the whole path works: API, backend, provider and model. In Uptime Kuma, use an **HTTP(s) - Json Query** monitor with method `POST`, the body and headers above, and a query such as `$contains(choices[0].message.content, "HEALTHY")` with expected value `true`. Each check runs a real generation, so use a small model and a long interval.

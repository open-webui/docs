"""
title: Token Metrics for OpenTelemetry
description: Adds token counts and replies per model to the metrics Open WebUI already sends. Needs ENABLE_OTEL and ENABLE_OTEL_METRICS.
version: 1.0.0
"""

from opentelemetry import metrics

meter = metrics.get_meter('open_webui.token_metrics')
tokens = meter.create_counter('webui.model.tokens', description='Tokens used, by model')
replies = meter.create_counter('webui.model.replies', description='Finished replies, by model')


class Filter:
    def outlet(self, body: dict) -> dict:
        reply = next((m for m in reversed(body.get('messages') or []) if m.get('role') == 'assistant'), {})
        usage = reply.get('usage') or {}
        model = body.get('model') or 'unknown'

        replies.add(1, {'model': model})
        for direction, keys in {
            'input': ('input_tokens', 'prompt_tokens'),
            'output': ('output_tokens', 'completion_tokens'),
        }.items():
            count = next((usage[key] for key in keys if usage.get(key)), 0)
            if count:
                tokens.add(int(count), {'model': model, 'direction': direction})
        return body

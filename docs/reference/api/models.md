---
sidebar_position: 4
title: "Models"
---

# Models

List the models a key can use, and manage workspace models as code.

| Endpoint | What it does |
| :--- | :--- |
| `GET /api/models` | Every model you can use, under `data`. `/api/v1/models` is an alias. |
| `GET /api/v1/models/model?id=<id>` | One workspace model's record: base model, `params`, `meta.toolIds`, `meta.knowledge`, `meta.machineId`. |
| `POST /api/v1/models/create` | Create a workspace model. |
| `POST /api/v1/models/model/update` | Update a workspace model. |
| `POST /api/v1/models/model/delete` | Delete a workspace model, body `{"id": "..."}`. Returns `true`. Owners, writers and admins can delete. |
| `GET /api/v1/models/export` | Export all workspace models as JSON, or only those named with repeated `?ids=a&ids=b`. Needs `workspace.models_export` for non-admins. |
| `POST /api/v1/models/import` | Create or update the models in `{"models": [...]}`. Never deletes. Needs `workspace.models_import` for non-admins. |
| `POST /api/v1/models/sync` | Admin. Make the instance match `{"models": [...]}` exactly: creates, updates and **deletes** models not in the list. |
| `GET /api/v1/models/all` | Admin. Every saved model record, including models no connection currently offers. |

**Hidden models are still listed.** **Hide Model** only sets `info.meta.hidden` to `true`. `GET /api/models` still returns the model and `/api/chat/completions` still answers for it. To keep a model from API users, remove their access.

**Keep models in git.** Export, edit, then sync on deploy:

```bash
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/models/export" > models.json

curl -s -X POST "$OWUI_URL/api/v1/models/sync" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"models\": $(cat models.json)}"
```

What moves with an export:

- A model's background image goes into the record as `background_image_data`, a `data:image/...;base64,...` URI, and import uploads it again. Export fails with `400` if the background file is missing. Import rejects images over 5 MiB or 25 megapixels, or not PNG, JPEG, WebP or GIF.
- A profile picture stored on the instance is exported as a data URI, or `null` if the file cannot be read.
- A [voice avatar](/features/voice/voice-mode#voice-avatars) travels only as file IDs. Import or sync fails with `403` (`Avatar or animation file is not accessible. Upload it again.`) until those files exist on the target instance.

**Functions sync the same way.** `GET /api/v1/functions/export` (add `?include_valves=true` for Valves) and `POST /api/v1/functions/sync` with `{"functions": [...]}`. Sync deletes functions that are not in the list, with their version history. Both are admin only.

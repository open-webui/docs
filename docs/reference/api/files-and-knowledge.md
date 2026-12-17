---
sidebar_position: 5
title: "Files & Knowledge"
---

# Files & Knowledge

Uploading a file extracts its text and indexes it. Knowledge bases group files for retrieval, the same as [Workspace > Knowledge](/features/knowledge/knowledge-bases).

## Files

| Endpoint | What it does |
| :--- | :--- |
| `POST /api/v1/files/` | Upload, multipart field `file`. Returns the file object with its `id`. See below for options. |
| `GET /api/v1/files/?page=1&content=false` | List your files, 50 per page, as `{"items": [...], "total": n}`. `content=false` leaves out the file's `data`: the extracted text, the processing status and any error. To check an upload, use `GET /api/v1/files/{id}/process/status`. |
| `GET /api/v1/files/search?filename=*.pdf` | Find files by name, wildcards allowed. `404` when nothing matches. |
| `GET /api/v1/files/{id}` | Read a file's record. |
| `GET /api/v1/files/{id}/process/status` | Processing status. See [below](#checking-file-processing-status). |
| `GET /api/v1/files/{id}/content` | Download the original. `404` with `Original file is unavailable.` for a text-only file. |
| `GET /api/v1/files/{id}/content/{file_name}` | Download as an attachment. Falls back to the indexed text when the original is missing. |
| `GET /api/v1/files/{id}/data/content` | Read the extracted text. |
| `POST /api/v1/files/{id}/data/content/update` | Replace the extracted text, body `{"content": "..."}`, and re-index it in every knowledge base that holds the file. Empty content returns `400`. |
| `POST /api/v1/files/{id}/rename` | Rename a file, body `{"filename": "..."}`. |
| `DELETE /api/v1/files/{id}` | Delete a file, its vectors and its links to knowledge bases. Owners, writers and admins can delete. |
| `DELETE /api/v1/files/all` | Admin. Delete every file on the instance. |

Upload options:

- `?process=false` stores the file without extracting or indexing it.
- `?process_in_background=false` waits for processing. Check `data.status` and `data.error` in the response: a `true` top-level `status` alone does not mean processing succeeded.
- A `metadata` form field with JSON `{"knowledge_id": "..."}` (and optionally `"directory_id"`) adds the file to that knowledge base on the server, so the link does not depend on your client staying connected. You need write access to the knowledge base.
- The server stores a SHA-256 of the bytes in `meta.file_hash`. Send `file_hash` in `metadata` to skip hashing on the server.

```bash
curl -s -H "Authorization: Bearer $OWUI_KEY" \
  -F "file=@handbook.pdf" \
  -F 'metadata={"knowledge_id": "KNOWLEDGE_ID"}' \
  "$OWUI_URL/api/v1/files/"
```

## Check file processing status {#checking-file-processing-status}

By default processing runs in the background, and adding an unprocessed file to a knowledge base fails with `400` and `The content provided is empty...`. Poll `GET /api/v1/files/{id}/process/status` until `status` is `completed` (or `failed`, with the reason in `error`). Add `?stream=true` to receive the same objects as Server-Sent Events instead.

```python
import time, requests

def wait_for_file(url, key, file_id, timeout=300):
    deadline = time.time() + timeout
    while time.time() < deadline:
        r = requests.get(f"{url}/api/v1/files/{file_id}/process/status",
                         headers={"Authorization": f"Bearer {key}"}).json()
        if r["status"] == "completed":
            return r
        if r["status"] == "failed":
            raise RuntimeError(r.get("error"))
        time.sleep(2)
    raise TimeoutError(file_id)
```

## Knowledge bases

| Endpoint | What it does |
| :--- | :--- |
| `GET /api/v1/knowledge/?page=1` | Knowledge bases you can read, 30 per page, as `{"items": [...], "total": n}`. |
| `GET /api/v1/knowledge/search?query=...` | Search knowledge bases by name. |
| `POST /api/v1/knowledge/create` | Create one, body `{"name": "...", "description": "..."}`, optional `access_grants`. Non-admins need the knowledge workspace permission. |
| `GET /api/v1/knowledge/{id}` | Read one. |
| `POST /api/v1/knowledge/{id}/update` | Change name, description or metadata, same body as create. |
| `DELETE /api/v1/knowledge/{id}/delete` | Delete the knowledge base. Returns `true`. |
| `POST /api/v1/knowledge/{id}/reset` | Empty it: removes every file and, unless `?include_directories=false`, every directory. Files you own are deleted unless file retention is on. |
| `POST /api/v1/retrieval/query/collection` | Search knowledge bases without a model, body `{"collection_names": ["<id>"], "query": "...", "k": 5}`. |

```bash
KB_ID=$(curl -s -X POST "$OWUI_URL/api/v1/knowledge/create" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name": "Policies", "description": "HR and security policies"}' | jq -r '.id')
```

## Files in a knowledge base

| Endpoint | What it does |
| :--- | :--- |
| `POST /api/v1/knowledge/{id}/file/add` | Add a processed file, body `{"file_id": "..."}`, optional `directory_id`. Text already in the knowledge base is rejected with `400` and `Duplicate content detected...`. |
| `POST /api/v1/knowledge/{id}/files/batch/add` | Add several, body `[{"file_id": "..."}]`. Duplicates are reported as failed files and the rest are added. |
| `POST /api/v1/knowledge/{id}/file/remove` | Remove a file, body `{"file_id": "..."}`. The file itself is deleted too unless you pass `?delete_file=false` or [`ENABLE_KNOWLEDGE_FILE_RETENTION`](/reference/env-configuration#enable_knowledge_file_retention) is on. |
| `GET /api/v1/knowledge/{id}/files?page=1` | List the files. Calls that change files return only the changed ones, so read the full list here. |
| `GET /api/v1/knowledge/{id}/files/pending` | Files still pending or processing. |
| `POST /api/v1/knowledge/{id}/files/validate` | Check an upload against the [file limits](/features/knowledge/knowledge-bases#file-limits) before sending it, body `count`, optional `file_size` and `removed_file_ids`. |
| `POST /api/v1/knowledge/{id}/file/move` | Move a file to another directory, body `file_id`, `directory_id` (`null` for the root). |
| `POST /api/v1/knowledge/{id}/dirs/create` | Create a directory, body `name`, optional `parent_id`. |
| `POST /api/v1/knowledge/{id}/dirs/{dir_id}/update` | Rename or move a directory. |
| `DELETE /api/v1/knowledge/{id}/dirs/{dir_id}/delete` | Delete a directory. `?move_files=true`, the default, moves its files to the parent. `false` deletes them. |

Adding a file needs ownership of the knowledge base, a **Write** grant or an admin account, plus read access to the file.

## Sync a local folder into a knowledge base

1. `POST /api/v1/knowledge/{id}/sync/diff` with `{"manifest": [{"path", "filename", "checksum"}]}`, where `checksum` is the SHA-256 of the file. It returns `added`, `modified`, `deleted`, `mkdir`, `rmdir` and `unmodified_count`, and changes nothing. A matching file uploaded less than an hour ago that is still processing counts as unmodified.
2. Create the `mkdir` directories, then upload the `added` and `modified` files with `knowledge_id` and `file_hash` in `metadata`.
3. `POST /api/v1/knowledge/{id}/sync/cleanup` with `{"file_ids": [...], "dir_ids": [...]}` from the diff. Run it last so deletions do not outrun uploads.

[Knowledge Base Sync (oikb)](/ecosystem/knowledge-base-sync) runs this flow for local folders and remote sources.

## Index a web page

`POST /api/v1/retrieval/process/web` with `{"url": "...", "collection_name": "..."}` fetches a page and stores its chunks in that collection. `?overwrite=true`, the default, empties the collection first. `?process=false` returns the extracted text without storing it. A page that cannot be fetched returns `400` with `[ERROR: Could not read content from <url>]`.

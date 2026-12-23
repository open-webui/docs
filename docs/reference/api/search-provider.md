---
sidebar_position: 9
title: "Search Provider"
---

# Search Provider

With **Web Search Engine** set to `external`, Open WebUI sends each search to your own HTTP service. Set **External Web Search URL** ([`EXTERNAL_WEB_SEARCH_URL`](/reference/env-configuration#external_web_search_url)) to the full endpoint and **External Web Search API Key** ([`EXTERNAL_WEB_SEARCH_API_KEY`](/reference/env-configuration#external_web_search_api_key)) in **Settings > Web Search**.

## What does Open WebUI send?

A `POST` to the URL with these headers:

- `Content-Type: application/json`
- `Authorization: Bearer <External Web Search API Key>`
- `User-Agent: Open WebUI (https://github.com/open-webui/open-webui) RAG Bot`
- The user's identity, only when [`ENABLE_FORWARD_USER_INFO_HEADERS`](/reference/env-configuration#enable_forward_user_info_headers) is `true` (off by default): `X-OpenWebUI-User-Name`, `X-OpenWebUI-User-Id`, `X-OpenWebUI-User-Email` and `X-OpenWebUI-User-Role`, or a signed JWT instead when [`FORWARD_USER_INFO_HEADER_JWT_SECRET`](/reference/env-configuration#forward_user_info_header_jwt_secret) is set
- `X-OpenWebUI-Chat-Id` when the search comes from a chat and the same setting is `true` ([`FORWARD_SESSION_INFO_HEADER_CHAT_ID`](/reference/env-configuration#forward_session_info_header_chat_id) renames it, as the `FORWARD_USER_INFO_HEADER_*` variables rename the identity headers)

and this body, where `count` is the **Search Result Count**:

```json
{
  "query": "the search query",
  "count": 5
}
```

## What must my service return?

A JSON array of objects with `link`, `title` and `snippet`:

```json
[
  {
    "link": "https://example.com/page",
    "title": "Title of the page",
    "snippet": "A short passage from the page that matches the query"
  }
]
```

Open WebUI keeps at most `count` results and applies the **Domain Filter List** to `link`. Return `[]` when nothing matches. An error status, a response that is not JSON, or any other failure is logged as `Error in External search: <error>` and treated as no results, so the chat shows no error.

## Example service (Python, FastAPI)

A minimal service backed by [DDGS](https://pypi.org/project/ddgs/). Install with `pip install fastapi uvicorn ddgs`, save as `main.py`, and point **External Web Search URL** at `http://<host>:8888/search`.

```python
import uvicorn
from ddgs import DDGS
from fastapi import Body, FastAPI, Header, HTTPException
from pydantic import BaseModel

EXPECTED_BEARER_TOKEN = "your_secret_token_here"

app = FastAPI()


class SearchRequest(BaseModel):
    query: str
    count: int


class SearchResult(BaseModel):
    link: str
    title: str | None
    snippet: str | None


@app.post("/search")
async def external_search(
    search_request: SearchRequest = Body(...),
    authorization: str | None = Header(None),
) -> list[SearchResult]:
    if authorization != f"Bearer {EXPECTED_BEARER_TOKEN}":
        raise HTTPException(status_code=401, detail="Unauthorized")

    try:
        hits = DDGS().text(
            search_request.query,
            safesearch="moderate",
            max_results=search_request.count,
        )
    except Exception as e:
        print(f"Search failed: {e}")
        return []

    return [
        SearchResult(link=hit["href"], title=hit.get("title"), snippet=hit.get("body"))
        for hit in hits
    ]


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8888)
```

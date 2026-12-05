---
id: p2-http-rest
phase: phase-2
topic: http-apis
title: "HTTP and REST in one sitting"
minutes: 5
links:
  - { title: "MDN: An overview of HTTP", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview" }
  - { title: "MDN: HTTP response status codes", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Status" }
relatedCards: [p2-http-003, p2-http-006, p2-http-007]
---

Every web app you build in Phase 2 is a conversation of HTTP requests and responses. Learn its grammar once and every API starts to look familiar.

## A request

```
POST /loans/42/draws HTTP/1.1
Content-Type: application/json
Authorization: Bearer eyJhbGci...

{"amount": 18500, "description": "Framing complete"}
```

- **Method:** what you want to do.
- **Path:** what you want to do it to.
- **Headers:** metadata, such as the body's format and who you are.
- **Body:** the data, usually JSON.

## A response

```
HTTP/1.1 201 Created
Content-Type: application/json

{"id": "d_901", "status": "pending", "amount": 18500}
```

Read the **status code** first. 2xx worked. 4xx means the request was wrong: bad data (400 or 422), not logged in (401), not allowed (403), not found (404). 5xx means the server broke, so the answer is in its logs.

## REST in one rule

Nouns in the path, verbs in the method:

| Action | Request |
| --- | --- |
| List a loan's draws | `GET /loans/42/draws` |
| Request a draw | `POST /loans/42/draws` |
| Approve it | `PATCH /draws/d_901` with `{"status": "approved"}` |
| Cancel it | `DELETE /draws/d_901` |

Filters and paging go in the query string: `GET /draws?status=pending&limit=20`.

## Retries and idempotency

Networks fail halfway. If a GET fails, retrying is harmless. If a POST fails after the server already saved the draw, retrying creates a **duplicate**. Two fixes:

- Make the client send an idempotency key, and have the server return the first result when it sees the same key again.
- Or check for an existing matching draw before creating one.

## Debug with curl

```bash
curl -i -H "Authorization: Bearer $TOKEN" https://api.example.com/loans/42/draws
```

`-i` shows the status line and headers. If curl works but the browser fails, suspect CORS: the browser refuses cross-site calls unless the API allows your site's origin.

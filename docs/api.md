# HTTP And SSE API

All application APIs are same-origin JSON endpoints. Authenticated endpoints require the HttpOnly session cookie returned by login.

## Authentication

### `POST /api/login`

~~~json
{"username":"demo","password":"demo"}
~~~

Returns the public user record, selectable models, and active model.

### `POST /api/logout`

Expires the current session cookie.

### `GET /api/me`

Returns the current user, bounded history summaries, recent conversation, and model list.

### `POST /api/password`

Changes the current user's password and invalidates their other active sessions.

## Conversation

### `POST /api/analyze/stream`

~~~json
{
  "question": "下一场世界杯比赛最值得关注哪些变量？",
  "model": "worldcupmind-demo",
  "conversation": []
}
~~~

Response content type: `text/event-stream`.

Events:

- `start`: selected model
- `tool`: research step with `id`, `status`, and `label`
- `delta`: incremental answer text
- `done`: bounded history summary
- `error`: terminal request error

Clients stop generation by aborting the HTTP request.

### `POST /api/analyze`

Non-streaming compatibility endpoint returning a complete analysis record.

## History

- `GET /api/history/:id`: full answer for one owned history item
- `DELETE /api/history`: clear current user's history
- `POST /api/conversation/reset`: clear only the in-memory conversation context

History list responses intentionally exclude full answer bodies.

## Recommendations

### `GET /api/hot-topics`

Returns bounded Chinese pre-match prediction prompts and the next refresh timestamp.

## Health

### `GET /health`

~~~json
{"ok":true,"version":"0.2.0"}
~~~

The health endpoint intentionally excludes provider, model, quota, cache, and infrastructure details.

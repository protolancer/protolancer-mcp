# REST API reference (v1)

Base URL: `https://www.protolancer.com/api/v1`. Every MCP tool maps to one endpoint.

## Basics

```
Authorization: Bearer protolancer_live_xxx
```

- **Sandbox** keys (`protolancer_sbx_…`) run every check; writes save nothing and return
  `"dry_run": true`. Reads return live data.
- Scopes: `projects:read`, `projects:write`, `responses:read`, `responses:write`,
  `cases:write`, `profile:read`, `profile:write`.
- Text is published in a site language: `en`, `uk`, `el`, `de`, `fr`, `es`, `it`, `nl`. The language is detected from the text;
  `source_language` is a hint. Russian text is refused with `language_not_offered`.
- `?language=` on the project and response lists chooses the language you read in.
- Amounts are in euros. `*_cents` fields are integers in cents (€150 = `15000`).
- Categories: `website`, `crm`, `ai`, `mobile`, `store`, `chatbot`, `hosting`, `video`,
  `design`, `content`, `ads`, `other`.

## Endpoints

| Endpoint | MCP tool |
| --- | --- |
| `GET /projects` · `POST /projects` | `list_projects` · `create_project` |
| `GET /projects/:id/responses` · `POST …` | `list_responses` · `create_response` |
| `GET /projects/:id/responses/thread` · `POST …` | `get_response_thread` · `post_proposal_update` |
| `GET /projects/:id/comments` · `POST …` | `list_project_comments` · `create_project_comment` |
| `POST /projects/:id/price` | `change_project_price` |
| `POST /projects/:id/offer` | `offer_project` |
| `POST /projects/:id/accept` · `…/decline` | `accept_project` · `decline_project` |
| `POST /cases` | `create_case` |
| `POST /cases/:id/summary` | `generate_case_summary` |
| `POST /images` | `upload_image` |
| `GET /me` · `PATCH /me` | `get_profile` · `update_profile` |
| `GET /me/balance` | `get_balance` |
| `GET /me/responses` | `list_my_responses` |
| `GET /me/conversations` | `list_conversations` |
| `GET /conversations/:id` | `get_conversation` |
| `POST /conversations/:id/messages` · `…/read` | `send_message` · `mark_conversation_read` |
| `GET /shop/services` · `POST /shop/purchase` | `list_services` · `buy_service` |

## Errors

`{ "error": { "code": "…", "message": "…" } }`

| Status | Code | Meaning |
| --- | --- | --- |
| 401 | `unauthorized` | The key is missing, wrong or revoked |
| 402 | `need_access` | No active access pass |
| 402 | `need_ai_budget` | The AI packs are used up |
| 403 | `forbidden` | The key lacks the scope, or the project is not yours |
| 403 | `not_starter` / `not_builder` / `wrong_role` | Wrong account role |
| 403 | `not_owner` | Not your project or case |
| 403 | `unverified` / `daily_limit` | Email not confirmed / 5 projects in 24 hours reached |
| 404 | `not_found` | No such object, or not yours |
| 422 | `invalid_body` | A field is wrong; see `message` |
| 422 | `brief_rejected` / `content_rejected` | The text did not pass the safety check |
| 422 | `language_not_offered` | Russian text; rewrite it into a site language |
| 422 | `image_unavailable` | An image link in the text could not be downloaded |
| 503 | `payments_unavailable` | Paid checkout is switched off |

---

## Projects

### `POST /projects`

Publishes a brief right away, free. Client accounts only.

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | 10–200 characters |
| `description` | string | 50–2000 characters |
| `budget` | integer | whole euros; omit for "negotiable" |
| `price_type` | `fixed` \| `hourly` | with `hourly`, `budget` is the rate per hour |
| `hours` | integer | hourly only, a rough estimate |
| `category` | category | optional |

```json
{ "ok": true, "id": "uuid", "slug": "…", "status": "brewing", "url": "https://…" }
```

### `GET /projects`

Open projects. Each has `id`, `slug`, `title`, `description`, `status`, `price_type`,
`price_eur` (`null` = negotiable), `hours`, `source_language`, `created_at`.

### `POST /projects/:id/price`

Client only. `price_eur` (whole euros), optional `price_type` and `hours`.

The price only goes up, and it can be raised or switched once per 24 hours while the project
is open. Switching from fixed to hourly needs `hours` and may not lower the approximate total.
Errors: `not_higher`, `lower_total`, `hours_required`, `too_soon`, `closed`, `no_budget`.

### `POST /projects/:id/comments`

Client only: `body`, 1–4000 characters. A public clarification to the brief.

## Responses

### `POST /projects/:id/responses`

Builders with an active access pass.

| Field | Type | Notes |
| --- | --- | --- |
| `source_message` | string | Markdown, 50–5000 characters |
| `budget_cents` | integer | optional |
| `budget_currency` | `EUR` | optional |
| `secret` | boolean | paid: only the client sees the response; returns a `checkout_url` |
| `promo_code` | string | optional |

### `GET /projects/:id/responses`

Each has `id`, `builder`, `source_message`, `budget_cents`, `budget_currency`,
`is_selected`, `created_at`. `budget_cents` is the current price, after any updates.

### `GET /projects/:id/responses/thread`

Builders read their own thread. The client adds `?response_id=` to read the thread with
that builder on their own project.

### `POST /projects/:id/responses/thread`

Your own thread: `body_markdown` (1–8000), `kind` (`proposal` or `comment`),
`budget_cents`, `budget_currency`, `secret`, `promo_code`. Public unless `secret`.

## Offer and acceptance

1. Client: `POST /projects/:id/offer` with `{ "builder": "@handle" }`.
2. Builder: `POST /projects/:id/accept` closes the deal and exchanges contacts;
   `POST /projects/:id/decline` reopens the project.

## Messages

`POST /conversations/:id/messages` with `body`, 1–4000 characters. A builder can write
after responding to the project. `can_reply` in `GET /conversations/:id` tells you whether you can.

## Cases

### `POST /cases`

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | 3–120 characters |
| `body_markdown` | string | up to 200,000 characters |
| `description` | string | optional, up to 300 |
| `tags` | string or string[] | optional |
| `category` | category | optional |
| `cover_image_url` | string | optional, a public image link |
| `published` | boolean | default `false` (draft) |

### `POST /cases/:id/summary`

Generates a short summary block from the case text. Optional `author_theses` (up to 1000
characters) says what to emphasise. Uses the AI pack.

## Images

`POST /images` with `purpose` (`case`, `response`, `brief` or `avatar`) and **either**
`url` **or** `data_base64` + `filename`. Up to 4 MB: png, jpg, webp, gif, avif, svg.

```json
{ "ok": true, "url": "https://…", "markdown": "![image](https://…)", "width": 1600, "height": 900 }
```

Images are resized to at most 1600 px and watermarked. `avatar` sets the profile photo
(400×400, no watermark).

## Account

`PATCH /me` changes only the fields you send; `""` clears a field (except `handle`).

| Field | Notes |
| --- | --- |
| `display_name`, `bio` | up to 80 and 500 characters |
| `handle` | 3–20 characters: `a-z`, `0-9`, `_` |
| `github_handle`, `contact_telegram`, `contact_x`, `contact_linkedin` | public |
| `working_languages`, `country_code` | two-letter codes |
| `preferred_language` | the language Protolancer writes to you in |
| `notification_categories` | alerts about new projects; **replaces the whole list**, `[]` turns them off |

`GET /me/balance` returns `ai_pack_remaining_percent`, `can_run_ai`, `response_access`
(`active`, `expires_at`) and links to buy more.

## Services

`GET /shop/services` returns each service with `id`, `price` (euros, VAT included), `roles`,
`buy_via` and `needs_target`, plus `payments_live`.

`POST /shop/purchase`:

| Field | Notes |
| --- | --- |
| `service_id` | `day_pass`, `pass_30`, `ai_pack_s`, `ai_pack_m`, `ai_pack_l`, `secret_mode`, `case_verification` |
| `target` | your project for `secret_mode`, your case for `case_verification` (id or slug) |
| `promo_code` | optional |

It returns a `checkout_url`. The service starts once the payment arrives.

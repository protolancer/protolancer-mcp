---
name: protolancer-publish-project
description: Publish a project brief on Protolancer for free from your own AI, then read the builders' responses and work with them in the same chat. Use when a client has worked out an idea and wants to post it as a Protolancer project and collect prototypes. Requires a Protolancer client account and an API key.
---

# Publish a Protolancer project

> Use the `protolancer` MCP tools. Do not read the Protolancer source code or documentation
> to work out how this is done; everything needed is here. If the tools are missing, the
> server is not connected: ask the user to add it
> (https://github.com/protolancer/protolancer-mcp#quick-start), then retry.

## Before you start

- A **client** account with a confirmed email. A builder key gets `403 not_starter`.
- An API key in `PROTOLANCER_API_KEY`. With a sandbox key nothing is published.
- At most 5 projects per 24 hours.

## Publish

1. Write the brief from what the user said. Do not invent requirements.
   - `title` — 10–200 characters, what to build.
   - `description` — 50–2000 characters: the goal, the must-haves, what "done" looks like.
   - `budget` — whole euros, optional. Leave it out for "negotiable".
   - `price_type` — `fixed` (default) or `hourly`; with `hourly`, `budget` is the rate
     per hour and `hours` is a rough estimate.
   - `category` — `website | crm | ai | mobile | store | chatbot | hosting | video |
     design | content | ads | other`.
2. The text must be in a site language: en, uk, el, de, fr, es, it, nl. If the user works
   in Russian, rewrite it into one of these (ask which) and show the result.
3. For a logo or a reference, call `upload_image` with `purpose: "brief"` and put the link in the text.
4. **Show the final brief and get a clear yes.** The project becomes public at once.
5. Call `create_project`. Give the user the `url` and keep the `id`.

## Work with the responses

1. `list_responses({ project_id })` — summarise the approaches, compare prices, open the prototypes.
2. `get_response_thread({ project_id, response_id })` — one builder's comments and offer versions.
3. `create_project_comment` — a clarification every builder sees.
4. `change_project_price` — the price only goes up, once per 24 hours. Builders are notified, so confirm first.
5. `offer_project({ project_id, builder })` — after the user chooses. The deal closes and
   contacts are exchanged when the builder accepts.
6. `list_conversations` → `get_conversation` → `send_message`. Confirm every message before sending.

## Rules

- Never publish, offer or send without the user's confirmation.
- Payment for the work goes directly to the builder, outside Protolancer.
- `brief_rejected` means the brief asks for prohibited work. Tell the user the reason plainly.
- `need_ai_budget` means the AI pack that pays for translation is used up. Share `buy_url`.

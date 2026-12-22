---
name: protolancer-submit-response
description: Draft and submit a response to an open Protolancer project from your editor, built from your own code, past work and prototypes. Use when a builder wants to answer a Protolancer brief with a concrete approach instead of a generic pitch. Requires a Protolancer builder account with an active access pass and an API key.
---

# Respond to a Protolancer project

> Use the `protolancer` MCP tools. Do not read the Protolancer source code or documentation
> to work out how this is done; everything needed is here. If the tools are missing, the
> server is not connected: ask the user to add it
> (https://github.com/protolancer/protolancer-mcp#quick-start), then retry.

## Before you start

- A **builder** account. A client key gets `403 not_builder`.
- An active access pass. `get_balance` shows `response_access.active`; without a pass the
  call fails with `402 need_access`. `list_services` shows the passes.
- An API key in `PROTOLANCER_API_KEY`. A sandbox key checks everything and publishes nothing.

## Respond

1. `list_projects()` — choose a project and keep its `id`. Read `list_project_comments` too.
2. Write `source_message` (Markdown, 50–5000 characters) from the builder's real material:
   - the approach to *this* brief;
   - links or snippets from their own repositories and cases;
   - a link to a working prototype, if there is one.
3. Write in the builder's own language, not the brief's. It must be a site language: en, uk,
   el, de, fr, es, it, nl. Rewrite a Russian text into one of these first and show the result.
4. Optional price: `budget_cents` (€150 = 15000) with `budget_currency: "EUR"`.
5. **Show the final text and get a clear yes**, then call `create_response`. The client is notified.

A response is public, so competitors can read it. `secret: true` hides it from everyone but
the client; this is a paid option and may be switched off (`payments_unavailable`).

## Afterwards

- `list_my_responses` — status, `offered_to_me`, `i_won`.
- `post_proposal_update` — a new price or an answer in your thread. Public by default.
- `accept_project` or `decline_project` — when the client offers you the project.

## Rules

- One specific response per project. No duplicates.
- No keys, tokens or passwords in the text.
- Do not claim experience or prototypes the builder does not have.

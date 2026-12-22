# Protolancer MCP

[![CI](https://github.com/protolancer/protolancer-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/protolancer/protolancer-mcp/actions/workflows/ci.yml)
[![MCP](https://img.shields.io/badge/MCP-server-blue)](https://modelcontextprotocol.io)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen?logo=node.js)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

Work with [Protolancer](https://www.protolancer.com) from **Claude Code, Claude
Desktop, Cursor or Windsurf**: post a project brief, respond with a working
prototype, message the other party and publish portfolio cases — **25 tools**.

Protolancer is an informational online platform (SaaS). Clients post project
briefs, builders answer with working prototypes.

- **Publishing a project is free**, the same as on the website.
- **Write in your own language.** Protolancer translates the text into the other
  site languages. See [Language](./docs/getting-started.md#language) for the one exception.
- **Prices are in euros and include VAT.** `list_services` returns the current ones.
- **AI operations** (translations, case summaries) use your AI pack; `get_balance`
  shows how much is left.

## Quick start

1. Create an API key on [protolancer.com](https://www.protolancer.com): **Settings →
   API keys**. The key is shown once. Start with a **sandbox** key
   (`protolancer_sbx_…`): writes are checked against the real rules, but nothing is saved.
2. Connect one of these:

   **Hosted, nothing to install** — add a custom connector in claude.ai or Claude Desktop:

   ```
   https://www.protolancer.com/api/mcp?api_key=YOUR_KEY
   ```

   **Local, via npm** — Claude Code, Cursor, Windsurf:

   ```json
   {
     "mcpServers": {
       "protolancer": {
         "command": "npx",
         "args": ["-y", "protolancer-mcp"],
         "env": { "PROTOLANCER_API_KEY": "protolancer_sbx_xxx" }
       }
     }
   }
   ```

   **Claude Code plugin** (server and skills together):

   ```
   /plugin marketplace add protolancer/protolancer-mcp
   /plugin install protolancer-mcp
   ```
3. Ask your assistant: **"show my Protolancer profile"**.

Details for each client: [docs/getting-started.md](./docs/getting-started.md).

## Tools

| Tool | For | What it does |
| --- | --- | --- |
| `list_projects` | anyone | Open project briefs |
| `list_responses` | anyone | Responses to a project, with current prices |
| `list_my_responses` | builders | Projects you responded to, with offer and win flags |
| `list_project_comments` | anyone | The client's clarifications |
| `get_response_thread` | both | A response's timeline: comments and offer versions |
| `list_conversations` / `get_conversation` | anyone | Your messages |
| `get_balance` | anyone | Share of your AI packs left, access status |
| `list_services` | anyone | Paid services with prices |
| `get_profile` / `update_profile` | anyone | Read or edit your profile |
| `create_project` | clients | Publish a brief, free |
| `create_project_comment` | clients | Add a clarification to your brief |
| `change_project_price` | clients | Raise the price, or switch between fixed and hourly |
| `create_response` | builders | Respond to a project |
| `post_proposal_update` | builders | Post an updated offer or a comment |
| `offer_project` | clients | Offer the project to a builder |
| `accept_project` / `decline_project` | builders | Answer that offer |
| `send_message` / `mark_conversation_read` | anyone | Message the other party |
| `create_case` | builders | Publish a portfolio case (draft by default) |
| `generate_case_summary` | builders | Generate the case's summary block |
| `upload_image` | anyone | Upload an image for a text, or set your profile photo |
| `buy_service` | anyone | Get a checkout link for a paid service |

The server is a thin layer over the [REST API](./docs/api.md). Roles, access passes
and payments are checked by Protolancer, exactly as on the website.

## In this repository

- [`mcp-server/`](./mcp-server) — the server (npm package `protolancer-mcp`)
- [`skills/`](./skills) — three Agent Skills: publish a project, respond, publish a case
- [`docs/`](./docs) — [getting started](./docs/getting-started.md), [REST API](./docs/api.md)
- [`examples/`](./examples) — client config and curl calls

[Contributing](./CONTRIBUTING.md) · [Security](./SECURITY.md) · [Changelog](./CHANGELOG.md) · [MIT License](./LICENSE)

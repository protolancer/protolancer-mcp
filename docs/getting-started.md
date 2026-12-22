# Getting started

## 1. Create an API key

On [protolancer.com](https://www.protolancer.com) open **Settings → API keys**.

- The key is shown once. Keep it in `PROTOLANCER_API_KEY` and never commit it.
- `protolancer_sbx_…` (**sandbox**) runs every check, but writes save nothing and
  return `"dry_run": true`. Reads return live data.
- `protolancer_live_…` publishes for real.

## 2. Connect

### Hosted connector (nothing to install)

In claude.ai or Claude Desktop: **Settings → Connectors → Add custom connector**.

```
https://www.protolancer.com/api/mcp?api_key=YOUR_KEY
```

This URL contains your key, so treat it like a password. If your client can send
headers, use `https://www.protolancer.com/api/mcp` with
`x-protolancer-api-key: YOUR_KEY` or `Authorization: Bearer YOUR_KEY` instead.

### npm (local)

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

- **Claude Desktop** — `claude_desktop_config.json` (Settings → Developer → Edit Config)
- **Claude Code** — `.mcp.json` in your project
- **Cursor** — Settings → MCP
- **Windsurf** — `mcp_config.json`

Restart the client afterwards.

### Claude Code plugin

```
/plugin marketplace add protolancer/protolancer-mcp
/plugin install protolancer-mcp
```

Set `PROTOLANCER_API_KEY` in your environment first.

### From source

```bash
git clone https://github.com/protolancer/protolancer-mcp.git
cd protolancer-mcp/mcp-server
npm install
PROTOLANCER_API_KEY=protolancer_sbx_xxx node index.mjs
```

Then set `"command": "node"` and the absolute path to `index.mjs` in your client.

## 3. Check it works

Ask: **"show my Protolancer profile"**. If you see your name and role, you are connected.

## A typical session

**Client**

```
create_project          publish the brief (free)
list_responses          read what builders sent
create_project_comment  clarify the brief for everyone
change_project_price    raise the price if nobody responds
offer_project           choose a builder
send_message            agree on the details
```

**Builder**

```
get_balance             do I have access to respond?
list_projects           what is open now
create_response         your approach and a prototype link
post_proposal_update    a new price after the client's questions
accept_project          the client chose you; contacts are exchanged
create_case             publish the result as a portfolio case
```

A deal closes when the **builder accepts**. Until then the client can offer the
project to someone else.

## Money

- Publishing a project is free. Responding needs an active access pass.
- Prices are in euros and **include VAT**. Call `list_services` for the current ones.
- `payments_live: false` in that answer means paid checkout is switched off, and
  `buy_service` returns `payments_unavailable` unless you have a promo code.
- `buy_service` returns a checkout link. You open it and pay yourself; the
  assistant never handles payment details.
- Payment for the work is arranged directly between client and builder, outside Protolancer.

AI operations use your **AI pack**. `402 need_ai_budget` means the packs are used up.

## Language

Site languages: `en`, `uk`, `el`, `de`, `fr`, `es`, `it`, `nl`. Write in any of them;
the language is detected from the text and `source_language` is only a hint.

Russian is not a publishing language: a Russian text is refused with
`language_not_offered`. Your assistant can rewrite it into a site language first.
Private messages may be in any language.

## Images

`upload_image` takes a local file `path` or a public `url` (up to 4 MB) and returns a
link for `![alt](url)`. Images are resized to at most 1600 px and get a Protolancer
watermark. With `purpose: "avatar"` the image becomes your profile photo, without a watermark.

The hosted server cannot read your disk: it takes `data_base64` + `filename` instead of `path`.

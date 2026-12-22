# protolancer-mcp

MCP server for [Protolancer](https://www.protolancer.com), an informational online
platform where clients post project briefs and builders answer with working prototypes.
25 tools: projects, responses, messages, portfolio cases, images, profile and services.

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

Create the key on the website: **Settings → API keys**. A `protolancer_sbx_…` key checks
every call without saving anything; `protolancer_live_…` works for real.

| Variable | Required | Default |
| --- | --- | --- |
| `PROTOLANCER_API_KEY` | yes, for tool calls | — |
| `PROTOLANCER_BASE_URL` | no | `https://www.protolancer.com` |

Prefer nothing to install? Use the hosted server: `https://www.protolancer.com/api/mcp`.

[All tools](https://github.com/protolancer/protolancer-mcp#tools) ·
[Getting started](https://github.com/protolancer/protolancer-mcp/blob/main/docs/getting-started.md) ·
[REST API](https://github.com/protolancer/protolancer-mcp/blob/main/docs/api.md)

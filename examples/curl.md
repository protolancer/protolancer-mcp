# curl examples

No MCP needed — call the REST API directly. Full reference: [../docs/api.md](../docs/api.md).

```bash
export PROTOLANCER_API_KEY=protolancer_sbx_xxx   # sandbox = safe: writes don't persist
BASE=https://www.protolancer.com/api/v1
```

## List open projects

```bash
curl -s -H "Authorization: Bearer $PROTOLANCER_API_KEY" "$BASE/projects"
```

## List a project's responses

```bash
curl -s -H "Authorization: Bearer $PROTOLANCER_API_KEY" \
  "$BASE/projects/<project-uuid>/responses"
```

## Publish a project (clients, free)

```bash
curl -s -X POST "$BASE/projects" \
  -H "Authorization: Bearer $PROTOLANCER_API_KEY" -H "Content-Type: application/json" \
  -d '{
    "title": "Landing page with a working waitlist form",
    "description": "Build a one-page landing with a hero, three feature blocks, and a waitlist form that stores emails. Prefer a modern stack (Next.js/Tailwind). Show me a working prototype.",
    "source_language": "en",
    "budget": 200,
    "category": "website"
  }'
# → a live key publishes it at once and returns the project url.
```

## Add a clarification to your project (clients)

```bash
curl -s -X POST "$BASE/projects/<project-uuid>/comments" \
  -H "Authorization: Bearer $PROTOLANCER_API_KEY" -H "Content-Type: application/json" \
  -d '{ "body": "Also: I need a logo (I will send an SVG) and prefer blue/white. Reference: minimalist SaaS landings." }'
# List them: GET "$BASE/projects/<project-uuid>/comments"
```

## Submit a response (builders)

```bash
curl -s -X POST "$BASE/projects/<project-uuid>/responses" \
  -H "Authorization: Bearer $PROTOLANCER_API_KEY" -H "Content-Type: application/json" \
  -d '{
    "source_message": "Here is my approach: ... (Markdown, at least 50 characters). Live prototype: https://...",
    "source_language": "en"
  }'
```

## Publish a case (builders)

```bash
curl -s -X POST "$BASE/cases" \
  -H "Authorization: Bearer $PROTOLANCER_API_KEY" -H "Content-Type: application/json" \
  -d '{
    "title": "How I built a waitlist landing in 3 hours",
    "body_markdown": "## The problem\n...\n## The approach\n...",
    "tags": ["nextjs", "tailwind"],
    "source_language": "en",
    "published": false
  }'
```

With a sandbox key every write returns `{ "dry_run": true }` — nothing is saved. Swap in a `protolancer_live_…` key to go live.

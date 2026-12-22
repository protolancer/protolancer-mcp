---
name: protolancer-publish-case
description: Publish a portfolio case on Protolancer in Markdown, written from your project's code, description and screenshots. Use when a builder has finished work and wants to show it as a public case on their Protolancer profile. Requires a Protolancer builder account and an API key.
---

# Publish a Protolancer case

> Use the `protolancer` MCP tools. Do not read the Protolancer source code or documentation
> to work out how this is done; everything needed is here. If the tools are missing, the
> server is not connected: ask the user to add it
> (https://github.com/protolancer/protolancer-mcp#quick-start), then retry.
> Reading the builder's **own** project to write the case is fine.

## Write

1. `body_markdown`: the problem, the approach and key decisions, the important code, the
   result (screenshots, link, numbers), what comes next. Name the tools that were really used.
2. The text must be in a site language: en, uk, el, de, fr, es, it, nl. Rewrite a Russian
   text into one of these first and show the result.
3. Upload screenshots with `upload_image` (`purpose: "case"`) and use the returned links.
4. Fields:
   - `title` — 3–120 characters.
   - `description` — up to 300 characters, optional.
   - `tags` — optional.
   - `category` — `website | crm | ai | mobile | store | chatbot | hosting | video | design |
     content | ads | other`.
   - `cover_image_url` — optional, a link from `upload_image`.

## Publish

1. **Show the finished text and ask whether to publish it now or save a draft.** The API
   creates a case but does not edit one, so agree on the text before the call.
2. Call `create_case` with `published: true` to publish, or `false` (default) for a draft.
   The user finishes a draft on the website, in their dashboard.
3. Optional: `generate_case_summary({ case_id })` writes a short summary block. It uses the AI pack.

## Rules

- Never set `published: true` without a clear yes: a case is public.
- No secrets in code blocks or screenshots.
- Describe only work the builder did.
- The **Verified** mark is a separate paid service, not part of publishing.

#!/usr/bin/env node
/**
 * Protolancer MCP server (stdio).
 *
 * Exposes the Protolancer REST API v1 as MCP tools so an AI assistant (Claude
 * Desktop, Claude Code, Cursor, …) can run the whole flow from the user's
 * editor. Mirrors the hosted HTTP MCP at https://www.protolancer.com/api/mcp;
 * scripts/check-parity.mjs compares the two.
 *
 *   PROTOLANCER_API_KEY=protolancer_sbx_xxx npx -y protolancer-mcp
 *
 * A sandbox key (protolancer_sbx_…) validates writes without persisting them.
 * The server starts without a key, so registries can list the tools; every
 * tool call needs one.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const API_KEY = process.env.PROTOLANCER_API_KEY;
const BASE_URL = (process.env.PROTOLANCER_BASE_URL || 'https://www.protolancer.com').replace(/\/$/, '');

const NO_KEY =
  'Set PROTOLANCER_API_KEY (a protolancer_live_… or protolancer_sbx_… key). Create one at https://www.protolancer.com → Settings → API keys.';

async function api(path, init = {}) {
  if (!API_KEY) throw new Error(NO_KEY);
  const res = await fetch(`${BASE_URL}/api/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`${res.status} ${body?.error?.code ?? ''}: ${body?.error?.message ?? text}`);
  }
  return body;
}

function ok(data) {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

const LANGS = ['en', 'ru', 'uk', 'el', 'de', 'fr', 'es', 'it', 'nl'];
// Project topics — the same list as on the website (scripts/check-parity.mjs verifies it).
const CATEGORIES = ['website', 'crm', 'ai', 'mobile', 'store', 'chatbot', 'hosting', 'video', 'design', 'content', 'ads', 'other'];

const INSTRUCTIONS = [
  'Protolancer (https://www.protolancer.com) is an informational online platform (SaaS): clients post project briefs, builders answer with working prototypes and publish portfolio cases. Act on what the user asks; confirm with them before anything public or paid.',
  'MONEY: prices are in euros and include VAT; get them from list_services. Paid checkout may be switched off (payments_live:false) — then say paid extras are coming soon and never promise a checkout. Payment for the work itself is arranged directly between client and builder, outside the platform.',
  'AI PACKS: AI operations (translations, case summaries) use the user\'s AI pack. get_balance shows the share left. Speak of AI packs and the share left, not of tokens, a balance or top-ups.',
  'LANGUAGE: content is published in one of the site languages (en, uk, el, de, fr, es, it, nl) and translated into the others. Let the user write in their own language; do not switch to the brief\'s language. Russian is not a publishing language: before a publishing call rewrite the text into a site language (ask which; English by default), keep facts, numbers, names and links, and show the result. Otherwise the call fails with language_not_offered. Private messages may be in any language.',
  'IMAGES: use upload_image, or a public image link in the text. Every image gets a Protolancer watermark, except a profile photo.',
].join('\n');

const server = new McpServer({ name: 'protolancer', version: '0.6.0' }, { instructions: INSTRUCTIONS });

// ── Reads ──────────────────────────────────────────────────────────────────
server.registerTool(
  'list_projects',
  {
    title: 'List open projects',
    description:
      'List open Protolancer projects (briefs) you can respond to. Titles/briefs come back in the account language; pass `language` to override (e.g. the language the user is chatting in).',
    inputSchema: {
      language: z.enum(LANGS).optional().describe('Render titles/briefs in this language'),
    },
  },
  async ({ language }) =>
    ok(await api(`/projects${language ? `?language=${language}` : ''}`)),
);

server.registerTool(
  'get_balance',
  {
    title: 'Get your AI pack & access status',
    description:
      'Check how much of your AI packs is left and your access status (FREE). ai_pack_remaining_percent matches Settings; can_run_ai=false means the AI packs are used up — offer an ai_pack (or share buy_url). response_access.active=false means a day_pass/pass_30 is needed to respond (access_buy_url). Speak of AI packs and the share left, never tokens, a balance or top-ups.',
    inputSchema: {},
  },
  async () => ok(await api('/me/balance')),
);

server.registerTool(
  'list_services',
  {
    title: 'Shop price list',
    description:
      'The Protolancer shop price list (FREE) — every service with its price in EUR (€, VAT included), what it does, how to buy it, and days per pass. Use it to quote and compare plans (Day Pass vs the better-value 30-day Pass). payments_live:false = checkout switched off for now.',
    inputSchema: {},
  },
  async () => ok(await api('/shop/services')),
);

server.registerTool(
  'list_responses',
  {
    title: 'List responses on a project',
    description:
      'List the responses (builder proposals) on a project so you can analyse, compare, and rank them. Prices shown are the current offer. Reads are live for both key types.',
    inputSchema: {
      project_id: z.string().describe('Project UUID from list_projects'),
      language: z.enum(LANGS).optional().describe('Render content in this language'),
    },
  },
  async ({ project_id, language }) =>
    ok(await api(`/projects/${project_id}/responses${language ? `?language=${language}` : ''}`)),
);

server.registerTool(
  'list_my_responses',
  {
    title: 'List projects you responded to',
    description:
      'BUILDER: list the projects YOU responded to, with each status + flags — instead of scanning list_projects. status="brewing" is still open; offered_to_me=true → the client offered it to you (accept_project to close); i_won=true is a deal you already closed. Prices are your current offer.',
    inputSchema: {},
  },
  async () => ok(await api('/me/responses')),
);

server.registerTool(
  'list_project_comments',
  {
    title: 'List a project’s clarifications',
    description:
      'List the client’s clarifications on a project (updates the owner added to the brief — a logo, design wishes, a reference). Public read.',
    inputSchema: { project_id: z.string().describe('Project UUID from list_projects') },
  },
  async ({ project_id }) => ok(await api(`/projects/${project_id}/comments`)),
);

server.registerTool(
  'get_response_thread',
  {
    title: 'Read your response thread',
    description:
      'Read a response timeline — comments and proposal versions. BUILDER: your own response on a project, including your private entries. CLIENT: pass response_id (from list_responses) to read the thread with that builder on YOUR project.',
    inputSchema: {
      project_id: z.string().describe('Project UUID from list_projects'),
      response_id: z.string().optional().describe('CLIENT only: the response UUID (from list_responses) whose thread to read'),
    },
  },
  async ({ project_id, response_id }) =>
    ok(
      await api(
        `/projects/${project_id}/responses/thread${response_id ? `?response_id=${encodeURIComponent(response_id)}` : ''}`,
      ),
    ),
);

// ── Content (writes) ─────────────────────────────────────────────────────────
server.registerTool(
  'create_project',
  {
    title: 'Publish a project',
    description:
      'Publish a project brief (client accounts) — free, live right away, like posting on the website. Write in the user’s own language; translation into every language uses a little of the user’s AI pack (need_ai_budget + buy_url if it is used up). Limits: confirmed email, at most 5 projects per 24 h. A brief asking for prohibited work is refused with brief_rejected and a reason. Returns the project url.',
    inputSchema: {
      title: z.string().min(10).max(200).describe('Project title'),
      description: z.string().min(50).max(2000).describe('What needs to be built'),
      source_language: z.enum(LANGS).default('en').describe('Hint only — auto-detected from the brief; write in the user’s own language'),
      budget: z.number().int().min(0).optional().describe('Work budget in whole euros (peer-to-peer, settled outside the platform): the whole project, or the rate per hour when price_type is hourly; omit = negotiable'),
      price_type: z.enum(['fixed', 'hourly']).optional().describe("'fixed' (default) or 'hourly'"),
      hours: z.number().int().min(1).max(10000).optional().describe('Hourly only: roughly how many hours'),
      category: z.enum(CATEGORIES).optional(),
    },
  },
  async (body) => ok(await api('/projects', { method: 'POST', body: JSON.stringify(body) })),
);

server.registerTool(
  'create_response',
  {
    title: 'Create a response',
    description:
      'Submit a response to a project (builder accounts). Markdown body (≥50 chars). Write in the user’s OWN language — it auto-translates and the language is auto-detected. Responding needs an active access pass; if you have none it fails with need_access — call buy_service (day_pass or pass_30) then retry. Set secret:true to respond privately from v1 — it returns a checkout_url (pay by card in EUR); after payment the response is created PRIVATE. A sandbox key validates without persisting.',
    inputSchema: {
      project_id: z.string().describe('Project UUID from list_projects'),
      source_message: z.string().min(50).describe('Markdown response body'),
      source_language: z.enum(LANGS).default('en').describe('Hint only — auto-detected from your text'),
      budget_cents: z.number().int().positive().optional().describe('Your proposed work budget (peer-to-peer)'),
      budget_currency: z.enum(['EUR']).optional(),
      secret: z.boolean().default(false).describe('Respond privately from v1 (returns a checkout_url — pay by card in EUR — instead of publishing; unavailable while payments are off)'),
      promo_code: z.string().max(64).optional().describe('Optional promo code for a secret response — a valid code publishes it privately for free; ask before paying'),
    },
  },
  async ({ project_id, ...body }) =>
    ok(await api(`/projects/${project_id}/responses`, { method: 'POST', body: JSON.stringify(body) })),
);

server.registerTool(
  'post_proposal_update',
  {
    title: 'Post an updated offer',
    description:
      'Post an updated offer (Markdown body + optional new price) or a plain comment in your OWN response thread. Append-only; no access pass needed. Entries are PUBLIC by default — visible to competing builders. Set secret:true to post privately: if the response isn’t already secret it returns a checkout_url (pay by card in EUR) instead of posting, and after payment the version is published private. Write in the user’s own language (auto-translated/detected).',
    inputSchema: {
      project_id: z.string().describe('Project UUID from list_projects'),
      body_markdown: z.string().min(1).max(8000).describe('Updated offer in Markdown (links/images inline)'),
      kind: z.enum(['proposal', 'comment']).default('proposal'),
      budget_cents: z.number().int().positive().optional(),
      budget_currency: z.enum(['EUR']).optional(),
      secret: z.boolean().default(false).describe('Post privately (returns a checkout_url — pay by card in EUR — unless already secret; unavailable while payments are off)'),
      promo_code: z.string().max(64).optional().describe('Optional promo code for a secret version — a valid code publishes it privately for free; ask before paying'),
    },
  },
  async ({ project_id, ...body }) =>
    ok(await api(`/projects/${project_id}/responses/thread`, { method: 'POST', body: JSON.stringify(body) })),
);

server.registerTool(
  'create_project_comment',
  {
    title: 'Add a clarification to your project',
    description:
      'As the project’s client, add a public clarification to your own brief that every viewer sees — so builders respond against the latest requirements. Owner-only. Write in the user’s own language (auto-translated/detected). A sandbox key validates without persisting.',
    inputSchema: {
      project_id: z.string().describe('Your project UUID'),
      body: z.string().min(1).max(4000).describe('The clarification text'),
    },
  },
  async ({ project_id, ...body }) =>
    ok(await api(`/projects/${project_id}/comments`, { method: 'POST', body: JSON.stringify(body) })),
);

server.registerTool(
  'change_project_price',
  {
    title: 'Change your project price',
    description:
      'As the project’s client, change the price of your own open project: raise it (e.g. €200 → €300 when nobody responds), switch between a fixed price and an hourly rate, or update the hours estimate. price_eur is the whole project (fixed) or the rate per hour (hourly). The rate/amount only goes up; raising or switching at most once per 24 hours, while no builder is selected or offered; switching may not lower the approximate total (fixed → hourly needs hours). Topic subscribers and builders who already responded are notified. Confirm the new terms with the user first. A sandbox key validates without changing anything.',
    inputSchema: {
      project_id: z.string().describe('Your project UUID'),
      price_eur: z.number().int().positive().max(10000000).describe('New price in whole euros: the whole project (fixed) or the rate per hour (hourly)'),
      price_type: z.enum(['fixed', 'hourly']).optional().describe('Omit to keep the current type'),
      hours: z.number().int().min(1).max(10000).optional().describe('Hourly only: roughly how many hours; required when switching from fixed'),
    },
  },
  async ({ project_id, ...body }) =>
    ok(await api(`/projects/${project_id}/price`, { method: 'POST', body: JSON.stringify(body) })),
);

server.registerTool(
  'create_case',
  {
    title: 'Create a case',
    description:
      'Create a portfolio case (dev.to-style Markdown). Defaults to a draft; set published:true to publish. Write in the user’s own language — it auto-translates and the language is auto-detected.',
    inputSchema: {
      title: z.string().min(3).max(120),
      body_markdown: z.string().min(1),
      description: z.string().max(300).optional(),
      tags: z.array(z.string()).optional(),
      category: z.enum(CATEGORIES).optional().describe('Topic of the case — same list as projects'),
      source_language: z.enum(LANGS).default('en').describe('Hint only — auto-detected from the body'),
      published: z.boolean().default(false),
      cover_image_url: z.string().optional().describe('Cover: a URL from upload_image or a public image link'),
    },
  },
  async (body) => ok(await api('/cases', { method: 'POST', body: JSON.stringify(body) })),
);

server.registerTool(
  'upload_image',
  {
    title: 'Upload an image',
    description:
      "Upload an image (screenshot, logo, reference) for a case, a response or a project brief and get Protolancer's URL to put in the text as ![alt](url). Give a local file `path` (this server runs on the user's computer and reads it), or a public `url`. Shrink it first if you can: long side ≤1600 px, WebP, quality ~80, ≤4 MB (e.g. `npx sharp-cli -i in.png -o out.webp resize 1600 1600 --fit inside --withoutEnlargement`); otherwise Protolancer shrinks it. Every image gets a Protolancer watermark. With purpose avatar it becomes the user's profile photo right away (400×400 square, no watermark).",
    inputSchema: {
      purpose: z.enum(['case', 'response', 'brief', 'avatar']).describe('case, response (incl. proposal updates), brief (project + clarifications) or avatar (sets the profile photo)'),
      path: z.string().optional().describe('Absolute path to a local image file'),
      url: z.string().optional().describe('A public http(s) image link'),
    },
  },
  async ({ purpose, path, url }) => {
    if (!!path === !!url) return ok({ error: { code: 'invalid_body', message: 'Give either path or url' } });
    if (url) return ok(await api('/images', { method: 'POST', body: JSON.stringify({ purpose, url }) }));
    const { readFile } = await import('node:fs/promises');
    const { basename } = await import('node:path');
    const buf = await readFile(path);
    return ok(
      await api('/images', {
        method: 'POST',
        body: JSON.stringify({ purpose, filename: basename(path), data_base64: buf.toString('base64') }),
      }),
    );
  },
);

server.registerTool(
  'generate_case_summary',
  {
    title: 'Generate a case summary block',
    description:
      "Generate the AI summary block for one of your cases AFTER you've written it — a grounded ≤300-char 'what this project is' block (plus key facts + entities) built only from the case body. Moderated, saved on the case, and lets the page get indexed once verified. Uses the user's AI pack. A sandbox key generates without saving.",
    inputSchema: {
      case_id: z.string().describe('Case UUID (from create_case / your cases)'),
      author_theses: z.string().max(1000).optional().describe('Optional: what to emphasize (grounds the model, invents nothing)'),
    },
  },
  async ({ case_id, ...body }) =>
    ok(await api(`/cases/${case_id}/summary`, { method: 'POST', body: JSON.stringify(body) })),
);

// ── Handshake (client ↔ builder) ─────────────────────────────────────────────
server.registerTool(
  'offer_project',
  {
    title: 'Offer the project to a builder',
    description:
      'CLIENT: offer your project to a builder (pick one from list_responses). No contacts are shared yet — the builder must accept_project to close the deal. You can re-offer to another builder until then (the previous offer is cancelled + notified).',
    inputSchema: {
      project_id: z.string().describe('Your project UUID'),
      builder: z.string().describe("The builder's @handle to offer (from list_responses)"),
    },
  },
  async ({ project_id, ...body }) =>
    ok(await api(`/projects/${project_id}/offer`, { method: 'POST', body: JSON.stringify(body) })),
);

server.registerTool(
  'accept_project',
  {
    title: "Accept the client's offer",
    description:
      "BUILDER: accept the client's offer on a project you were offered. The project settles and contacts are exchanged (check your conversations with list_conversations).",
    inputSchema: { project_id: z.string().describe('Project UUID you were offered') },
  },
  async ({ project_id }) => ok(await api(`/projects/${project_id}/accept`, { method: 'POST' })),
);

server.registerTool(
  'decline_project',
  {
    title: "Decline the client's offer",
    description:
      "BUILDER: decline the client's offer on a project you were offered. The project reopens and the client is notified.",
    inputSchema: { project_id: z.string().describe('Project UUID you were offered') },
  },
  async ({ project_id }) => ok(await api(`/projects/${project_id}/decline`, { method: 'POST' })),
);

// ── Messages ─────────────────────────────────────────────────────────────────
server.registerTool(
  'list_conversations',
  {
    title: 'List your conversations',
    description:
      'List YOUR message conversations (client↔builder, one per project) — the project, the other party, unread_count and the last message. This is the inbox the "check your Messages" hints point to.',
    inputSchema: {},
  },
  async () => ok(await api('/me/conversations')),
);

server.registerTool(
  'get_conversation',
  {
    title: 'Read a conversation',
    description:
      "Read one conversation's message timeline (participant only). Messages are shown in your language (auto-translated). can_reply tells you whether you may send yet — a builder must have responded to the project first.",
    inputSchema: { conversation_id: z.string().describe('From list_conversations') },
  },
  async ({ conversation_id }) => ok(await api(`/conversations/${conversation_id}`)),
);

server.registerTool(
  'send_message',
  {
    title: 'Send a message',
    description:
      'Send a message in a conversation you are part of. A builder may write only after responding to the project. Write in the user’s own language — it is auto-translated to the recipient (uses the AI pack if the languages differ). ALWAYS confirm the text with the user before sending — this posts on their behalf.',
    inputSchema: {
      conversation_id: z.string().describe('From list_conversations'),
      body: z.string().min(1).max(4000).describe('Message text'),
    },
  },
  async ({ conversation_id, ...body }) =>
    ok(await api(`/conversations/${conversation_id}/messages`, { method: 'POST', body: JSON.stringify(body) })),
);

server.registerTool(
  'mark_conversation_read',
  {
    title: 'Mark a conversation read',
    description: "Mark the other party's messages in a conversation as read (clears its unread_count).",
    inputSchema: { conversation_id: z.string().describe('From list_conversations') },
  },
  async ({ conversation_id }) => ok(await api(`/conversations/${conversation_id}/read`, { method: 'POST' })),
);

// ── Shop / billing ───────────────────────────────────────────────────────────
server.registerTool(
  'buy_service',
  {
    title: 'Buy an access pass or AI pack',
    description:
      'Buy any Protolancer shop service and return a checkout_url; the user opens it and pays in EUR (VAT included). Paid checkout may be switched off (payments_unavailable) — then say paid extras are coming soon; a valid promo_code still works. You are a helpful service, not a salesperson: use this only when a paid option genuinely unblocks the user’s task. Name the fitting option and point out the better-value plans (30-day pass over a single Day Pass) — call list_services for exact prices. When a builder posts a very detailed/valuable response, remind them it can be made secret (create_response secret) so competitors can’t copy it. Mention plainly/unobtrusively that this is paid; the user always confirms. Services: day_pass, pass_30, ai_pack_s|m|l, secret_mode (client, needs target=project), case_verification (builder, needs target=case). Publishing a project → create_project; a secret response → create_response(secret).',
    inputSchema: {
      service_id: z
        .enum(['day_pass', 'pass_30', 'ai_pack_s', 'ai_pack_m', 'ai_pack_l', 'secret_mode', 'case_verification'])
        .describe('What to buy'),
      target: z.string().max(200).optional().describe('Required for secret_mode (project UUID/slug) and case_verification (case UUID/slug)'),
      promo_code: z.string().max(64).optional().describe('Optional promo code — a valid code activates it for free (no checkout_url); ask before paying'),
    },
  },
  async (body) => ok(await api('/shop/purchase', { method: 'POST', body: JSON.stringify(body) })),
);

// ── Profile ──────────────────────────────────────────────────────────────────
server.registerTool(
  'get_profile',
  {
    title: 'Get your profile',
    description:
      'Read your own Protolancer public profile (bio, display name, GitHub, working languages, public contacts, profile URL). Use it before update_profile to see what is already set.',
    inputSchema: {},
  },
  async () => ok(await api('/me')),
);

server.registerTool(
  'update_profile',
  {
    title: 'Update your profile',
    description:
      'Fill out / edit your own Protolancer profile — public fields plus two account settings: preferred_language (the language Protolancer writes to the user in) and notification_categories (which project categories they get new-project alerts about; it REPLACES the whole set, so read get_profile first). Partial update — pass only the fields to change; an empty string clears a field (except handle). Write `bio` in the user’s OWN language — it is moderated then auto-translated into every language (uses the AI pack); the language is auto-detected. The profile photo is set with upload_image (purpose avatar). A sandbox key validates without persisting.',
    inputSchema: {
      display_name: z.string().max(80).optional().describe('Your public display name'),
      handle: z.string().regex(/^[a-z0-9_]{3,20}$/).optional().describe('URL handle: 3–20 chars, lowercase letters, digits, underscore'),
      bio: z.string().max(500).optional().describe('Short profile description (≤500 chars) — auto-translated'),
      bio_source_language: z.enum(LANGS).optional().describe('Hint only — the bio’s language is auto-detected from its text'),
      github_handle: z.string().max(60).optional().describe('GitHub username (with or without @)'),
      working_languages: z.array(z.string().regex(/^[a-z]{2}$/)).max(8).optional().describe("Spoken languages as 2-letter codes, e.g. ['en','uk']"),
      country_code: z.string().length(2).optional().describe('2-letter ISO country code, e.g. UA'),
      contact_telegram: z.string().max(100).optional().describe('Public Telegram handle'),
      contact_x: z.string().max(100).optional().describe('Public X (Twitter) handle'),
      contact_linkedin: z.string().max(200).optional().describe('Public LinkedIn handle or URL'),
      preferred_language: z.enum(LANGS).optional().describe('Language Protolancer writes to the user in: emails, site and Telegram notifications'),
      notification_categories: z
        .array(z.enum(CATEGORIES))
        .max(CATEGORIES.length)
        .optional()
        .describe('Get an email + Telegram alert when a new project appears in these categories. REPLACES the whole set; [] turns alerts off'),
    },
  },
  async (body) => ok(await api('/me', { method: 'PATCH', body: JSON.stringify(body) })),
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error(`Protolancer MCP server ready → ${BASE_URL}`);

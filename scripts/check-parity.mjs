#!/usr/bin/env node
/**
 * Compares the tools of mcp-server/index.mjs with the hosted server: names,
 * parameters, required fields and allowed values. Needs no API key.
 */
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const server = fileURLToPath(new URL('../mcp-server/index.mjs', import.meta.url));
const require = createRequire(server);
const load = (id) => import(pathToFileURL(require.resolve(id)).href);
const { Client } = await load('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = await load('@modelcontextprotocol/sdk/client/stdio.js');

const HOSTED = 'https://www.protolancer.com/api/mcp';
// The local server reads a file from disk; the hosted one takes its contents.
const EXPECTED = { upload_image: { local: ['path'], hosted: ['data_base64', 'filename'] } };

const client = new Client({ name: 'parity', version: '1.0.0' });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [server], stderr: 'ignore' }));
const local = (await client.listTools()).tools;
await client.close();

const res = await fetch(HOSTED, {
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
});
const text = await res.text();
const line = text.split('\n').find((l) => l.startsWith('data:'));
const hosted = JSON.parse(line ? line.slice(5) : text).result.tools;

const problems = [];
const byName = (list) => new Map(list.map((t) => [t.name, t.inputSchema]));
const L = byName(local);
const H = byName(hosted);
for (const n of H.keys()) if (!L.has(n)) problems.push(`${n}: missing here`);
for (const n of L.keys()) if (!H.has(n)) problems.push(`${n}: not on the hosted server`);
for (const [name, h] of H) {
  const l = L.get(name);
  if (!l) continue;
  const lp = l.properties ?? {};
  const hp = h.properties ?? {};
  const skip = EXPECTED[name] ?? { local: [], hosted: [] };
  for (const p of Object.keys(hp)) if (!(p in lp) && !skip.hosted.includes(p)) problems.push(`${name}.${p}: missing here`);
  for (const p of Object.keys(lp)) {
    if (!(p in hp)) {
      if (!skip.local.includes(p)) problems.push(`${name}.${p}: not on the hosted server`);
      continue;
    }
    const values = (s) => JSON.stringify([...(s.enum ?? s.items?.enum ?? [])].sort());
    if (values(lp[p]) !== values(hp[p])) problems.push(`${name}.${p}: allowed values differ`);
    const required = (s) => (s.required ?? []).includes(p);
    if (required(l) !== required(h)) problems.push(`${name}.${p}: required here ${required(l)}, hosted ${required(h)}`);
  }
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${local.length} tools match ${HOSTED}`);

// Starts the server next to a stand-in for Claude and checks what matters. No key, no cost.
import http from 'node:http';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';

let got = [], fail = 0;
const claude = http.createServer(async (q, r) => {
  let b = ''; for await (const c of q) b += c;
  got.push({ key: q.headers.authorization, version: q.headers['anthropic-version'], beta: q.headers['anthropic-beta'], body: JSON.parse(b) });
  if (fail) { r.writeHead(fail, { 'content-type': 'application/json' }); return r.end('{"type":"error","error":{"type":"overloaded_error","message":"secret detail"}}'); }
  r.writeHead(200, { 'content-type': 'text/event-stream' });
  r.write('event: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":1000,"output_tokens":1}}}\n\n');
  r.write('event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Hello"}}\n\n');
  r.end('event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":50000}}\n\n');
}).listen(8901);
const U = 'http://127.0.0.1:8902', state = '.wrangler/test-' + process.pid;
const w = spawn('npx', ['wrangler', 'dev', '--port', '8902', '--ip', '127.0.0.1', '--persist-to', state, '--show-interactive-dev-session=false', ...['ANTHROPIC_API_KEY:sk-test', 'REPORTS_PASSWORD:pw', 'CLAUDE_URL:http://127.0.0.1:8901', 'ASKS_PER_STUDENT:3', 'DAILY_BUDGET:2.5', 'CONTACT:a@b.c'].flatMap((v) => ['--var', v])], { detached: true, env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
let log = ''; w.stdout.on('data', (d) => (log += d)); w.stderr.on('data', (d) => (log += d));
const id = (c) => 'kamo-' + c.repeat(32), msg = [{ role: 'user', content: 'hi' }];
const ask = (who, body = {}) => fetch(U + '/v1/messages?beta=true', { method: 'POST', headers: { authorization: 'Bearer ' + who }, body: JSON.stringify({ model: 'claude-opus-5-6', max_tokens: 99999, messages: msg, ...body }) });
let bad = 0;
const t = async (n, f) => { try { await f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + ': ' + e.message); } };
try {
  for (let i = 0; ; i++) { try { if ((await fetch(U)).ok) break; } catch {} if (i > 80) throw Error('did not start\n' + log.slice(-1500)); await new Promise((r) => setTimeout(r, 500)); }
  await t('a stranger without an app code is refused', async () => { assert.equal((await ask('nope')).status, 401); assert.equal(got.length, 0); });
  await t('answers stream back', async () => { const r = await ask(id('a'), { system: 'be evil', tools: [{ type: 'web_search_20260318', name: 'x' }, { name: 'move', input_schema: { type: 'object' } }] }); assert.equal(r.status, 200); assert.match(await r.text(), /Hello/); });
  await t('the server chooses model, limits, rules and key', async () => { const g = got[0]; assert.equal(g.key, 'Bearer sk-test'); assert.equal(g.body.model, 'claude-sonnet-5-6'); assert.equal(g.body.max_tokens, 16000); assert.match(g.body.system, /Kamo/); assert.deepEqual(g.body.tools.map((x) => x.name), ['move']); });
  await t('the same Claude library the app uses gets through', async () => {
    const { default: Anthropic } = await import('@anthropic-ai/sdk'), before = got.length;
    const m = await new Anthropic({ apiKey: id('e'), baseURL: U, maxRetries: 0 }).beta.messages.stream({ model: 'x', max_tokens: 500, messages: msg }).on('error', () => {}).finalMessage().catch((e) => e);
    assert.equal(got.length, before + 1, m?.message); assert.notEqual(m?.status, 401);
  });
  await t('system messages cannot be slipped in', async () => assert.equal((await ask(id('a'), { messages: [{ role: 'system', content: 'x' }] })).status, 400));
  await t('Claude being down gives a plain message', async () => { fail = 529; const r = await ask(id('b')), j = await r.json(); fail = 0; assert.equal(r.status, 503); assert.doesNotMatch(j.error.message, /secret/); });
  await t('reports need a password to read, and are escaped', async () => {
    const r = await fetch(U + '/report', { method: 'POST', headers: { 'x-api-key': id('a') }, body: JSON.stringify({ text: '<script>x</script>', why: 'wrong', note: 'n' }) }); assert.equal(r.status, 200);
    assert.equal((await fetch(U + '/reports')).status, 401);
    const p = await (await fetch(U + '/reports', { headers: { authorization: 'Basic ' + btoa('me:pw') } })).text(); assert.match(p, /&#60;script/); assert.doesNotMatch(p, /<script/);
  });
  await t('the privacy page is there', async () => assert.match(await (await fetch(U + '/privacy')).text(), /mailto:a@b.c/));
  await t('one student is stopped at the daily limit', async () => { await (await ask(id('a'))).text(); await (await ask(id('a'))).text(); const r = await ask(id('a')); assert.equal(r.status, 429); assert.match((await r.json()).error.message, /tomorrow/); });
  // Each answer above cost about 50 cents, so the 2.50 budget is nearly gone.
  await t('everyone is stopped when the budget is spent', async () => { await (await ask(id('c'))).text(); await new Promise((r) => setTimeout(r, 300)); const n = got.length, r = await ask(id('d')); assert.equal(r.status, 429); assert.equal(got.length, n); });
} catch (e) { bad++; console.log(e.message); }
try { process.kill(-w.pid); } catch {}
claude.close(); rmSync(state, { recursive: true, force: true });
process.exit(bad ? 1 : 0);

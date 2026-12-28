// Kamo's answer server. It keeps the Claude key off every phone, limits how much each student can ask,
// and stops for the day when the budget is spent. Questions pass through and are never stored.
import { DurableObject } from 'cloudflare:workers';

/** US dollars for a million tokens, in and out. Haiku’s dearer long-prompt price is used throughout, to stay on the safe side. */
const PRICE = { 'claude-haiku-5-5': [0.5, 2.5], 'claude-sonnet-5-6': [2, 10], 'claude-opus-5-6': [4, 20] };
const MAX_BODY = 28e6, MAX_OUT = 16000;
const RULES = 'You answer inside Kamo, a study app for college and university students aged 18 and over. Help with studying, planning and everyday student life. Politely decline requests that have nothing to do with that. Never produce sexual, hateful, harassing or dangerous content. If someone seems at risk of harm, be kind, and point them to people nearby and local emergency services. If asked, say you are an AI, Claude, made by Anthropic.';

const day = () => new Date().toISOString().slice(0, 10);
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
const json = (x, status = 200, h = {}) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json', ...h } });
// The app shows `message` to the student as it is, and does not try again by itself.
const no = (status, type, message) => json({ type: 'error', error: { type, message } }, status, { 'x-should-retry': 'false' });
const num = (v, d) => (v !== '' && Number.isFinite(+v) ? +v : d);
const meter = (env) => env.METER.get(env.METER.idFromName('all'));

/** The random code the app made for itself, however its Claude library sends it. */
const appCode = (req) => { const id = (req.headers.get('authorization') || '').replace(/^Bearer /, '') || req.headers.get('x-api-key') || ''; return /^kamo-[a-z0-9]{20,80}$/.test(id) ? id : ''; };
/** Only what Kamo needs reaches Claude: no other model, no paid extra tools, no oversized answers. */
export function shape(b, model) {
  if (!Array.isArray(b?.messages) || !b.messages.length || b.messages.length > 60 || b.messages.some((m) => m?.role !== 'user' && m?.role !== 'assistant')) return null;
  const tools = Array.isArray(b.tools) ? b.tools.filter((t) => t?.input_schema && (!t.type || t.type === 'custom')).slice(0, 20) : [];
  return {
    model, stream: true, messages: b.messages, system: RULES,
    max_tokens: Math.min(MAX_OUT, Math.max(256, +b.max_tokens || MAX_OUT)),
    output_config: { effort: 'medium' },
    ...(tools.length ? { tools } : {}),
    ...(model.includes('haiku') ? {} : { fallbacks: 'default' }),
  };
}
/** Reads what an answer cost as it streams past. */
export function counter(model, done) {
  const dec = new TextDecoder(), [pi, po] = PRICE[model] || [5, 25];
  let rest = '', tin = 0, tout = 0, seen = 0, told = false;
  const line = (l) => {
    if (!l.startsWith('data:') || !l.includes('"usage"')) return;
    try {
      const e = JSON.parse(l.slice(5)), u = e.message?.usage || e.usage || {};
      const n = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
      tin = Math.max(tin, n); tout = Math.max(tout, u.output_tokens || 0);
    } catch {}
  };
  return {
    read(chunk) { seen += chunk.byteLength; rest += dec.decode(chunk, { stream: true }); const p = rest.split('\n'); rest = p.pop(); p.forEach(line); },
    end() { if (told) return; told = true; line(rest); tout = Math.max(tout, seen / 40); /* a stopped answer never says its own total */ return done((tin * pi + tout * po) / 1e6); },
  };
}

async function answer(req, env, ctx) {
  const id = appCode(req);
  if (!id) return no(401, 'kamo_app', 'Please update Kamo, then try again.');
  if (+(req.headers.get('content-length') || 0) > MAX_BODY) return no(413, 'request_too_large', 'That file is too big. Try a smaller part of it.');
  const raw = await req.arrayBuffer();
  if (raw.byteLength > MAX_BODY) return no(413, 'request_too_large', 'That file is too big. Try a smaller part of it.');
  let body; try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { return no(400, 'invalid_request_error', 'That did not work. Please try again.'); }
  const model = env.MODEL || 'claude-sonnet-5-6', out = shape(body, model);
  if (!out) return no(400, 'invalid_request_error', 'That did not work. Please try again.');
  if (!env.ANTHROPIC_API_KEY) return no(503, 'kamo_setup', 'Kamo’s answers are not switched on yet.');
  const m = meter(env), who = await hash(id), net = await hash(day() + (req.headers.get('cf-connecting-ip') || ''));
  const stop = await m.take(who, net, num(env.ASKS_PER_STUDENT, 40), num(env.ASKS_PER_NETWORK, 400), num(env.DAILY_BUDGET, 2));
  if (stop === 'student') return no(429, 'kamo_limit', 'That’s all the questions for today. Your lessons and timetable still work, and you can ask again tomorrow.');
  if (stop) return no(429, 'kamo_limit', 'Kamo has answered all it can today. Please ask again tomorrow.');
  let r;
  try {
    r = await fetch((env.CLAUDE_URL || 'https://api.anthropic.com') + '/v1/messages', {
      method: 'POST', body: JSON.stringify(out), signal: req.signal,
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.ANTHROPIC_API_KEY, 'anthropic-version': '2026-10-21', ...(out.fallbacks ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}) },
    });
  } catch { return no(503, 'kamo_busy', 'Claude is busy. Try again in a minute.'); }
  if (!r.ok || !r.body) {
    const why = await r.text().catch(() => ''); console.log('claude', r.status, why.slice(0, 300));
    if (r.status === 400 && /too long|too large|pages/i.test(why)) return no(413, 'request_too_large', 'That file is too big. Try a smaller part of it.');
    return no(r.status === 429 || r.status >= 500 ? 503 : 502, 'kamo_busy', 'Claude is busy. Try again in a minute.');
  }
  const c = counter(model, (usd) => m.spend(usd)), from = r.body.getReader();
  const body2 = new ReadableStream({
    async pull(k) { try { const { done, value } = await from.read(); if (done) { k.close(); ctx.waitUntil(Promise.resolve(c.end())); } else { c.read(value); k.enqueue(value); } } catch (e) { ctx.waitUntil(Promise.resolve(c.end())); k.error(e); } },
    cancel() { ctx.waitUntil(Promise.resolve(c.end())); return from.cancel(); },
  });
  return new Response(body2, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}

async function report(req, env) {
  const id = appCode(req);
  if (!id || +(req.headers.get('content-length') || 0) > 60000) return no(400, 'invalid_request_error', 'That did not send.');
  const b = await req.json().catch(() => null), s = (v, n) => String(v ?? '').slice(0, n);
  if (!b?.text) return no(400, 'invalid_request_error', 'That did not send.');
  return (await meter(env).report(await hash(id), s(b.why, 60), s(b.note, 1000), s(b.text, 12000))) ? json({ ok: true }) : no(429, 'kamo_limit', 'Thank you. That’s enough reports for today.');
}
function privacy(env) {
  const who = esc(env.PUBLISHER || ''), mail = esc(env.CONTACT || '');
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kamo privacy policy</title><style>body{font:17px/1.6 system-ui;max-width:680px;margin:32px auto;padding:0 20px;color:#10131c}h2{margin-top:1.8em;font-size:20px}</style>
<h1>Kamo privacy policy</h1><p>Last changed 28 December 2026. Kamo is a study app for students aged 18 and over${who ? `, published by ${who}` : ''}. It has no accounts, no adverts and no tracking, and your information is never sold.</p>
<h2>What stays on your phone</h2><p>Your name, school, timetable, subjects, exams, lessons and conversations are kept on your phone. A copy leaves only if you save a backup yourself.</p>
<h2>What is sent when you ask</h2><p>When you ask Kamo something, ask for a lesson or questions, or add a paper to be read, the app sends what is needed to answer: your words, recent messages in that conversation, any photo or file you add, your level and school if you gave one, and, in Ask, your timetable and subjects. It travels encrypted to our server, run on Cloudflare, which passes it to Claude, an AI made by Anthropic. Our server does not keep it. Anthropic handles it for us under its commercial terms and may keep it for a limited time for safety and legal reasons. See <a href="https://www.anthropic.com/legal/privacy">Anthropic’s privacy policy</a> and <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s</a>.</p>
<h2>Counting questions</h2><p>To keep Kamo fair and free from abuse, the app makes up a random code for itself, and the server counts requests against a scrambled form of that code and of your internet address. These counts are deleted within three days.</p>
<h2>Reports</h2><p>If you report an answer, that answer, your reason and anything you write are sent to us so we can improve Kamo. Reports are deleted after about 90 days.</p>
<h2>Permissions</h2><p>The camera and photos are used only when you choose to add a picture. Notifications are used only for the reminders you turn on.</p>
<h2>Deleting your information</h2><p>In Kamo, open My life, then Privacy, then Delete everything. Uninstalling Kamo removes it too.${mail ? ` To have a report deleted sooner, write to us and say roughly when you sent it.` : ''}</p>
<h2>Age</h2><p>Kamo is not for anyone under 18, and we do not knowingly collect their information.</p>
<h2>Contact</h2><p>${mail ? `<a href="mailto:${mail}">${mail}</a>` : 'Use the developer contact on Kamo’s Google Play page.'}</p></html>`, { headers: { 'content-type': 'text/html;charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } });
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
async function reports(req, env) {
  const want = env.REPORTS_PASSWORD, got = atob((req.headers.get('authorization') || '').replace(/^Basic /, '') || '').split(':').slice(1).join(':');
  if (!want || (await hash(got)) !== (await hash(want))) return new Response('Password needed', { status: 401, headers: { 'www-authenticate': 'Basic realm="Kamo reports"' } });
  const { list, asks, usd } = await meter(env).read();
  return new Response(`<!doctype html><meta name="viewport" content="width=device-width"><title>Kamo reports</title><style>body{font:16px/1.5 system-ui;max-width:720px;margin:24px auto;padding:0 16px}article{border-top:1px solid #ccc;padding:14px 0}pre{white-space:pre-wrap;font:inherit}</style><h1>Kamo</h1><p>Today: ${asks} requests, about $${usd.toFixed(2)}.</p><h2>Reported answers</h2>${list.map((r) => `<article><b>${esc(r.why)}</b> ${esc(r.at)}<p>${esc(r.note)}</p><pre>${esc(r.text)}</pre></article>`).join('') || '<p>None.</p>'}`, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } });
}

export default {
  async fetch(req, env, ctx) {
    const p = new URL(req.url).pathname;
    if (req.method === 'POST' && p === '/v1/messages') return answer(req, env, ctx);
    if (req.method === 'POST' && p === '/report') return report(req, env);
    if (req.method === 'GET' && p === '/privacy') return privacy(env);
    if (req.method === 'GET' && p === '/reports') return reports(req, env);
    if (p === '/') return new Response(env.ANTHROPIC_API_KEY ? 'Kamo is ready.' : 'Kamo is running, but the Claude key is missing.');
    return new Response('Not found', { status: 404 });
  },
};

/** One small book of counts. Students and networks appear only as scrambled codes, cleared after two days. Reports go after 90. */
export class Meter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS n (d TEXT, k TEXT, v REAL, PRIMARY KEY (d, k)); CREATE TABLE IF NOT EXISTS r (at TEXT, why TEXT, note TEXT, text TEXT)');
  }
  get(k) { return this.sql.exec('SELECT v FROM n WHERE d = ? AND k = ?', day(), k).toArray()[0]?.v || 0; }
  up(k, v = 1) { this.sql.exec('INSERT INTO n VALUES (?, ?, ?) ON CONFLICT (d, k) DO UPDATE SET v = v + ?', day(), k, v, v); }
  take(who, net, a, b, usd) {
    if (this.get('usd') >= usd) return 'budget';
    if (this.get('s' + who) >= a) return 'student';
    if (this.get('w' + net) >= b) return 'network';
    this.tidy();
    this.up('asks'); this.up('s' + who); this.up('w' + net);
    return '';
  }
  tidy() { this.ctx.storage.getAlarm().then((a) => a ?? this.ctx.storage.setAlarm(Date.now() + 864e5)); }
  alarm() {
    this.sql.exec('DELETE FROM n WHERE d < ?', new Date(Date.now() - 864e5).toISOString().slice(0, 10));
    this.sql.exec('DELETE FROM r WHERE at < ?', new Date(Date.now() - 90 * 864e5).toISOString());
    if (this.sql.exec('SELECT (SELECT count(*) FROM n) + (SELECT count(*) FROM r) AS c').one().c) return this.ctx.storage.setAlarm(Date.now() + 864e5);
  }
  spend(usd) { if (usd > 0) this.up('usd', usd); }
  report(who, why, note, text) {
    if (this.get('r' + who) >= 10 || this.get('reports') >= 500) return false;
    this.tidy(); this.up('r' + who); this.up('reports'); this.sql.exec('INSERT INTO r VALUES (?, ?, ?, ?)', new Date().toISOString(), why, note, text);
    return true;
  }
  read() { return { list: this.sql.exec('SELECT * FROM r ORDER BY at DESC LIMIT 200').toArray(), asks: this.get('asks'), usd: this.get('usd') }; }
}

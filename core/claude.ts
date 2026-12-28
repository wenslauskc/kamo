import Anthropic from '@anthropic-ai/sdk';
import { betaTool } from '@anthropic-ai/sdk/helpers/beta/json-schema';
import { disk } from './storage';
import { secret } from './secret';

/** Which Claude answers. The student picks; the smartest is the default. */
export const MODELS = {
  best: { id: 'claude-opus-5-6', label: 'Smartest' },
  mid: { id: 'claude-sonnet-5-6', label: 'Half the price' },
  low: { id: 'claude-haiku-5-5', label: 'Cheapest' },
} as const;
export type ModelKey = keyof typeof MODELS;
export const model = (): ModelKey => { const m = disk.get('kamo-model') as ModelKey; return MODELS[m] ? m : 'best'; };
export const setModel = (m: ModelKey) => disk.set('kamo-model', m);

/** Kamo's own answer server. It holds the Claude key, so students need none. Set when building. */
export const SERVER = (process.env.EXPO_PUBLIC_KAMO_SERVER || '').replace(/\/+$/, '');
/** A random code for this phone, so the server can share questions out fairly. It says nothing about the student. */
export const phoneId = () => {
  let id = disk.get('kamo-id') || '';
  if (!id) { id = 'kamo-'; while (id.length < 37) id += Math.floor(Math.random() * 36).toString(36); disk.set('kamo-id', id); }
  return id;
};

let client: Anthropic | null = null;
// Without a server, the key is the student's own and lives only on their phone, so calling from the app is safe.
const make = (apiKey: string) => new Anthropic({ apiKey, baseURL: SERVER || process.env.EXPO_PUBLIC_CLAUDE_URL || undefined, dangerouslyAllowBrowser: true, maxRetries: 2 });
export const hasKey = () => !!SERVER || !!secret.get();
export function setKey(k: string) { secret.set(k); client = null; }

/** An error whose message can be shown to a student as it is. */
export class Said extends Error { constructor(m: string, public code = '') { super(m); } }
function explain(e: any): Error {
  if (e instanceof Said || e instanceof Anthropic.APIUserAbortError) return e;
  // Kamo's server already words its errors for students.
  const own = e instanceof Anthropic.APIError ? (e.error as any)?.error : null;
  if (SERVER && own?.message && (String(own.type).startsWith('kamo_') || (e as any).status === 413)) return new Said(own.message, own.type);
  if (e instanceof Anthropic.AuthenticationError) return new Said('Claude did not accept your key. Check it under My life.', 'key');
  if (e instanceof Anthropic.PermissionDeniedError) return new Said('Your key can’t use that Claude. Pick another under My life.', 'key');
  if (e instanceof Anthropic.RateLimitError) return new Said('That’s a lot at once. Wait a minute, then try again.', 'busy');
  if (e instanceof Anthropic.APIConnectionError) return new Said('No connection. Check your internet, then try again.', 'offline');
  if (e instanceof Anthropic.InternalServerError) return new Said('Claude is busy. Try again in a minute.', 'busy');
  if (e instanceof Anthropic.APIError) return e.status === 413 ? new Said('That file is too big. Try a smaller part of it.', 'big') : new Said('Claude said: ' + ((e.error as any)?.error?.message || e.message), 'api');
  return new Said('That did not work. Please try again.');
}
export const why = (e: any) => (e instanceof Said ? e.message : 'That did not work. Please try again.');

export interface File { data: string; type: string }
export interface Tool { name: string; description: string; inputSchema: any; run: (i: any) => any }
interface Opts { files?: File[]; tools?: Tool[]; signal?: AbortSignal; onText?: (t: string) => void }

/** Ask Claude and read the answer as it is written. */
export async function ask(input: string | { role: 'user' | 'assistant'; content: string }[], o: Opts = {}): Promise<{ text: string; cut: boolean }> {
  if (!hasKey()) throw new Said('Connect Claude first.', 'nokey');
  client ??= make(SERVER ? phoneId() : secret.get());
  const messages: any[] = typeof input === 'string' ? [{ role: 'user', content: input }] : input.map((m) => ({ ...m }));
  if (o.files?.length) {
    const last = messages[messages.length - 1];
    last.content = [...o.files.map((f) => ({ type: f.type === 'application/pdf' ? 'document' : 'image', source: { type: 'base64', media_type: f.type, data: f.data } })), { type: 'text', text: last.content }];
  }
  const m = model();
  const params: any = {
    model: MODELS[m].id, max_tokens: 32000, messages, output_config: { effort: 'medium' },
    // If a safety check stops a harmless study question, another Claude answers it in the same call.
    ...(m === 'low' ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }),
  };
  let text = '', msg: any;
  const read = async (s: any) => {
    if (text) text += '\n\n';
    for await (const ev of s) if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') { text += ev.delta.text; o.onText?.(text); }
    msg = await s.finalMessage();
  };
  try {
    if (o.tools?.length) {
      const tools = o.tools.map((t) => betaTool({ name: t.name, description: t.description, inputSchema: t.inputSchema, run: async (i: any) => JSON.stringify((await t.run(i)) ?? { ok: true }) }));
      for await (const s of client.beta.messages.toolRunner({ ...params, tools, stream: true, max_iterations: 8, thread: false } as any, { signal: o.signal }) as any) await read(s);
    } else await read(client.beta.messages.stream(params, { signal: o.signal }));
  } catch (e) { throw Object.assign(explain(e), { text }); }
  if (msg?.stop_reason === 'refusal' && !text.trim()) throw new Said('Claude can’t help with that one. Try asking it another way.', 'refused');
  return { text: text.trim(), cut: msg?.stop_reason === 'max_tokens' };
}

export function parse(t: string): any {
  t = t.replace(/^[\s\S]*?```(?:json)?\s*\n([\s\S]*?)\n```[\s\S]*$/, '$1');
  const a = t.search(/[[{]/), z = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (a < 0 || z < a) throw Error('no json');
  t = t.slice(a, z + 1);
  // A formula written with single backslashes would break JSON, so those are doubled.
  try { return JSON.parse(t); } catch { return JSON.parse(t.replace(/\\(?:["\\/bfnrt]|u[\da-fA-F]{4})|\\/g, (x) => (x === '\\' ? '\\\\' : x))); }
}
export async function askJson(q: string, o: Opts = {}) {
  for (let n = 0; ; n++) {
    const r = await ask(q + '\n\nReply with only the JSON, no other words.', o);
    try { return parse(r.text); } catch { if (n) throw new Said('The answer came back garbled. Please try again.'); }
  }
}
/** Send an answer that was wrong or harmful to the people who run Kamo. */
export async function report(text: string, reason: string, note: string) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
  try {
    const r = await fetch(SERVER + '/report', { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json', 'x-api-key': phoneId() }, body: JSON.stringify({ text: text.slice(0, 12000), why: reason, note: note.slice(0, 1000) }) });
    if (r.ok) return;
    const j = await r.json().catch(() => null);
    throw new Said(j?.error?.message || 'That did not send. Please try again.');
  } catch (e) { throw e instanceof Said ? e : new Said('No connection. Check your internet, then try again.', 'offline'); } finally { clearTimeout(t); }
}
/** Empty when the key works. Reading a model's details costs nothing. */
export async function tryKey(k: string) {
  try { await make(k).models.retrieve(MODELS[model()].id); return ''; } catch (e) { return why(explain(e)); }
}

// Goal Wheel helper: free AI via Cloudflare Workers AI.
//   GET  /?prompt=…&w=&h=&seed=   one picture for the AI collage
//   POST /transcribe?lang=en       a voice note (audio bytes) -> {text}
//   POST /interpret                {lang, text, before, last, wheel} -> {ops:[add|set|remove|undo], title, name}
// Setup: create a Worker, paste this file in, add a Workers AI binding named AI, then deploy.
// On the free plan, requests simply stop when the daily allowance is used up. Nothing is ever charged.
// The app has its own backups too (Hugging Face, Pollinations, and pictures it draws itself), so a collage always finishes.

const ALLOWED_ORIGINS = ['https://granterogers.github.io'];
// Tried in order until one works. FLUX.2 [klein] follows the prompt best; the others are backups.
const MODELS = [
  { id: '@cf/black-forest-labs/flux-2-klein-4b', kind: 'multipart' },
  { id: '@cf/black-forest-labs/flux-1-schnell', kind: 'flux1' },
  { id: '@cf/bytedance/stable-diffusion-xl-lightning', kind: 'sd' },
  { id: '@cf/lykon/dreamshaper-8-lcm', kind: 'sd', steps: 8 },
  { id: '@cf/stabilityai/stable-diffusion-xl-base-1.0', kind: 'sd', steps: 20 },
];
const NEGATIVE = 'text, letters, words, signs, watermark, logo, blurry, deformed';
const WHISPER = ['@cf/openai/whisper-large-v3-turbo', '@cf/openai/whisper'];
const LLMS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast'];
const MAX_AUDIO = 15 * 1024 * 1024;
const LANG_NAMES = { en: 'English', es: 'Spanish', fr: 'French', pt: 'European Portuguese', el: 'Greek' };

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function transcribe(env, bytes, lang) {
  const problems = [];
  try {
    const out = await env.AI.run(WHISPER[0], { audio: toBase64(bytes), task: 'transcribe', ...(lang ? { language: lang } : {}) });
    if (out && typeof out.text === 'string') return out.text.trim();
    throw new Error('no text');
  } catch (e) { problems.push(WHISPER[0] + ': ' + (e && e.message ? e.message : e)); }
  try {
    const out = await env.AI.run(WHISPER[1], { audio: [...bytes] });
    if (out && typeof out.text === 'string') return out.text.trim();
    throw new Error('no text');
  } catch (e) { problems.push(WHISPER[1] + ': ' + (e && e.message ? e.message : e)); }
  throw new Error(problems.join(' | '));
}

const SCHEMA = {
  type: 'object',
  properties: {
    ops: { type: 'array', items: { type: 'object', properties: {
      op: { type: 'string', enum: ['add', 'set', 'remove', 'undo'] },
      area: { type: ['string', 'null'] }, ring: { type: ['string', 'null'] }, text: { type: ['string', 'null'] },
      newArea: { type: 'boolean' } }, required: ['op'] } },
    title: { type: ['string', 'null'] },
    name: { type: ['string', 'null'] },
  },
  required: ['ops'],
};

function interpretPrompt(lang, wheel, maxAreas, before, last) {
  const language = LANG_NAMES[lang] || 'the same language the person used';
  return `You fill in a goal-setting wheel while someone talks. You get the newest bit of what they said.
The wheel has life areas (sections). Each area has three rings:
- "goals": goals in this area of life
- "steps": small steps they can take in the next two weeks
- "feel": how they will feel when the goal comes true
The wheel can have at most ${maxAreas} areas.

Current wheel (JSON): ${JSON.stringify(wheel)}
${before ? `What they said just before (already on the wheel, only for context): "${before}"\n` : ''}${last ? `The last thing changed was: ${JSON.stringify(last)}\n` : ''}
Turn the newest bit into a list of operations ("ops"):
- {"op":"add","area":A,"ring":R,"text":T} adds one new item T to ring R of area A.
- {"op":"set","area":A,"ring":R,"text":T} changes ring R of area A so it says only T (when they say "change", "instead", "actually make it"). Use the full new text.
- {"op":"remove","area":A,"ring":R,"text":T} deletes the item T (copy it exactly from the wheel) from ring R. Use "text": null to clear the whole ring.
- {"op":"set","area":A,"ring":"name","text":T} renames area A to T.
- {"op":"undo"} when they say "undo", "scratch that", "forget that", "delete the last one I said".
- "that", "it", "the last one" mean the last thing changed.
Rules:
- Only use what the person actually said. Never invent goals, steps or feelings.
- Use an existing area name exactly when it fits by meaning ("running" belongs in Health, "money" in Finance). Only if nothing fits, use a new short area name and "newArea": true.
- Never add an item that is already on the wheel.
- Write items in ${language}, in the first person, as short phrases for a poster: no "I want to", no full stop, under 70 characters. One item per "add".
- Feelings are short, e.g. "Calm and proud".
- If they say a title for the poster, put it in "title"; if they say their name to sign it, put it in "name". Otherwise null.
- If the newest bit has nothing for the wheel (for example "um, let me think"), return {"ops":[],"title":null,"name":null}.
Answer with JSON only, for example: {"ops":[{"op":"add","area":"Health","ring":"goals","text":"Run a 10k"},{"op":"add","area":"Health","ring":"feel","text":"Strong and full of energy"}],"title":null,"name":null}`;
}

function parseJson(answer) {
  if (answer && typeof answer === 'object') return answer;
  const s = String(answer || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('no JSON in answer');
  return JSON.parse(s.slice(a, b + 1));
}

async function interpret(env, body) {
  const text = String(body.text || '').slice(0, 6000).trim();
  if (!text) return { ops: [] };
  const lang = String(body.lang || 'en').slice(0, 5);
  const maxAreas = Math.min(10, Math.max(3, parseInt(body.maxAreas, 10) || 10));
  const wheel = body.wheel && typeof body.wheel === 'object' ? body.wheel : { areas: [] };
  const before = String(body.before || '').slice(-600);
  const last = body.last && typeof body.last === 'object' ? body.last : null;
  const messages = [{ role: 'system', content: interpretPrompt(lang, wheel, maxAreas, before, last) }, { role: 'user', content: text }];
  const problems = [];
  for (const model of LLMS) {
    for (const json of [true, false]) {   // JSON mode first; plain answer if the model does not support it
      try {
        const out = await env.AI.run(model, { messages, max_tokens: 1200, temperature: 0.1, ...(json ? { response_format: { type: 'json_schema', json_schema: SCHEMA } } : {}) });
        const result = parseJson(out && out.response !== undefined ? out.response : out);
        if (!Array.isArray(result.ops)) throw new Error('no ops list');
        result.model = model;
        return result;
      } catch (e) { problems.push(model + (json ? ' (json)' : '') + ': ' + (e && e.message ? e.message : e)); }
    }
  }
  throw new Error(problems.join(' | '));
}

const clampSize = v => Math.min(1024, Math.max(256, Math.round((parseInt(v, 10) || 1024) / 16) * 16));

async function runModel(env, m, prompt, width, height, seed) {
  if (m.kind === 'multipart') {
    const form = new FormData();
    form.append('prompt', prompt);
    form.append('width', String(width));
    form.append('height', String(height));
    const packed = new Response(form);   // builds the multipart body and its Content-Type header
    return env.AI.run(m.id, { multipart: { body: packed.body, contentType: packed.headers.get('content-type') } });
  }
  if (m.kind === 'flux1') return env.AI.run(m.id, { prompt, steps: 6, seed });
  const input = { prompt, negative_prompt: NEGATIVE, width, height, seed };
  if (m.steps) input.num_steps = m.steps;
  return env.AI.run(m.id, input);
}

// Models answer either with base64 text ({image}) or with raw picture bytes
async function toBytes(out) {
  if (out && typeof out.image === 'string') return Uint8Array.from(atob(out.image), c => c.charCodeAt(0));
  if (out instanceof ReadableStream) return new Uint8Array(await new Response(out).arrayBuffer());
  if (out instanceof ArrayBuffer) return new Uint8Array(out);
  if (out instanceof Uint8Array) return out;
  throw new Error('unexpected answer');
}
const typeOf = b => b[0] === 0x89 && b[1] === 0x50 ? 'image/png' : b[0] === 0x52 && b[1] === 0x49 ? 'image/webp' : 'image/jpeg';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Expose-Headers': 'X-Model',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return new Response('Not allowed', { status: 403, headers: cors });

    const url = new URL(request.url);
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

    if (request.method === 'POST' && url.pathname === '/transcribe') {
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (bytes.length < 500) return json({ error: 'empty' }, 400);
      if (bytes.length > MAX_AUDIO) return json({ error: 'too big' }, 413);
      try { return json({ text: await transcribe(env, bytes, (url.searchParams.get('lang') || '').slice(0, 5)) }); }
      catch (e) { return json({ error: String(e && e.message ? e.message : e) }, 502); }
    }
    if (request.method === 'POST' && url.pathname === '/interpret') {
      let body;
      try { body = await request.json(); } catch (e) { return json({ error: 'bad request' }, 400); }
      try { return json(await interpret(env, body)); }
      catch (e) { return json({ error: String(e && e.message ? e.message : e) }, 502); }
    }

    const prompt = (url.searchParams.get('prompt') || '').slice(0, 2000);
    if (!prompt) return new Response('Goal Wheel picture service is running (' + MODELS.map(m => m.id).join(', ') + ').', { headers: cors });
    const width = clampSize(url.searchParams.get('w'));
    const height = clampSize(url.searchParams.get('h'));
    const seed = parseInt(url.searchParams.get('seed') || '', 10) || Math.floor(Math.random() * 1e9);

    const problems = [];
    for (const m of MODELS) {
      try {
        const bytes = await toBytes(await runModel(env, m, prompt, width, height, seed));
        if (bytes.length < 1000) throw new Error('empty picture');
        return new Response(bytes, { headers: { ...cors, 'Content-Type': typeOf(bytes), 'Cache-Control': 'no-store', 'X-Model': m.id } });
      } catch (e) {
        problems.push(m.id + ': ' + (e && e.message ? e.message : e));
      }
    }
    return new Response('Picture failed. ' + problems.join(' | '), { status: 502, headers: cors });
  },
};

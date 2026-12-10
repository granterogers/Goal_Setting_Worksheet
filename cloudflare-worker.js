// Goal Wheel picture service: free AI images via Cloudflare Workers AI.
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
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Expose-Headers': 'X-Model',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return new Response('Not allowed', { status: 403, headers: cors });

    const url = new URL(request.url);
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

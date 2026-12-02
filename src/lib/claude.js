// Direct browser calls to the Claude API with the user's own key (stored only on
// this device). Raw HTTP per the spec, no SDK bundle.
const API = 'https://api.anthropic.com/v1/messages';

export const MODELS = [
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', note: 'Fastest and cheapest' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', note: 'Smarter, a bit slower' },
];

export class ClaudeError extends Error {
  constructor(message, kind = 'error') {
    super(message);
    this.kind = kind;
  }
}

function parseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    const a = text.indexOf('{');
    const b = text.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try {
        return JSON.parse(text.slice(a, b + 1));
      } catch {
        /* fall through */
      }
    }
    throw new ClaudeError('Claude’s answer couldn’t be read. Try again.', 'parse');
  }
}

function friendly(status, msg) {
  if (status === 401) return new ClaudeError('That API key was rejected. Check it in Insights › Settings.', 'auth');
  if (status === 403) return new ClaudeError('This API key doesn’t have access to that model.', 'auth');
  if (status === 404) return new ClaudeError('That model isn’t available on your account. Switch models in Settings.', 'model');
  if (status === 413) return new ClaudeError('The photo is too large. Try a closer shot.', 'size');
  if (status === 429) return new ClaudeError('Too many requests right now. Wait a minute and try again.', 'rate');
  if (status >= 500) return new ClaudeError('Anthropic is busy right now. Try again in a moment.', 'server');
  return new ClaudeError(msg || `Request failed (${status}).`, 'request');
}

export async function askClaude({ apiKey, model, system, content, schema, tools, maxTokens = 2500 }) {
  if (!apiKey) throw new ClaudeError('Add your Anthropic API key in Insights › Settings to use this.', 'nokey');
  const send = async (rich) => {
    const headers = {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    };
    const body = {
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content }],
    };
    if (tools) body.tools = tools;
    if (rich) {
      body.output_config = { effort: 'low', ...(schema ? { format: { type: 'json_schema', schema } } : {}) };
      // Server-side fallback if Sonnet 5.5 declines a request.
      if (model === 'claude-sonnet-5-5') {
        headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
        body.fallbacks = 'default';
      }
    }
    let res;
    try {
      res = await fetch(API, { method: 'POST', headers, body: JSON.stringify(body) });
    } catch {
      throw new ClaudeError('No connection. Check your internet and try again.', 'network');
    }
    return res;
  };

  let res = await send(true);
  if (res.status === 400) {
    // If an optional feature isn't accepted for this model, retry with the plain request.
    const err = await res.clone().json().catch(() => ({}));
    const msg = err?.error?.message || '';
    if (/output_config|format|effort|fallback|beta/i.test(msg)) res = await send(false);
    else throw friendly(400, msg);
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw friendly(res.status, err?.error?.message);
  }
  const data = await res.json();
  if (data.stop_reason === 'refusal') throw new ClaudeError('Claude declined this one. Try a different photo or wording.', 'refusal');
  const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  if (!text) throw new ClaudeError('Claude returned an empty answer. Try again.', 'empty');
  return schema ? parseJSON(text) : text;
}

export async function testConnection(apiKey, model) {
  const t0 = performance.now();
  const text = await askClaude({ apiKey, model, system: 'Reply with the single word OK.', content: 'Connection test', maxTokens: 300 });
  return { ok: /ok/i.test(text), ms: Math.round(performance.now() - t0) };
}

// ---------- vision scans ----------

const num = { type: 'number' };
const str = { type: 'string' };
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const arr = (items) => ({ type: 'array', items });

const FOOD_ITEM = obj({ name: str, portion: str, kcal: num, p: num, c: num, f: num });

export const SCAN_MODES = {
  meal: {
    label: 'Meal photo',
    desc: 'Estimates portions, calories and macros from a plate',
    schema: obj({ items: arr(FOOD_ITEM), confidence: { type: 'string', enum: ['low', 'medium', 'high'] }, notes: str }),
    prompt:
      'Identify each food on this plate. Estimate a realistic portion (grams or household measure) and the calories, protein (p), carbs (c) and fat (f) in grams for that portion. Account for visible oils and sauces. Keep notes to one short sentence.',
  },
  label: {
    label: 'Label or diary screenshot',
    desc: 'Reads exact numbers from a nutrition label or food-diary screenshot',
    schema: obj({ items: arr(FOOD_ITEM), notes: str }),
    prompt:
      'Read the exact nutrition numbers in this image. If it is a nutrition facts label, return one item for one serving with the serving size as the portion. If it is a food diary screenshot, return one item per food row with its listed calories and macros. Use 0 when a number is missing. Keep notes to one short sentence.',
  },
  ingredients: {
    label: 'Ingredient grade',
    desc: 'Grades an ingredient list 0–100 and suggests cleaner swaps',
    schema: obj({
      product: str,
      score: num,
      color: { type: 'string', enum: ['green', 'yellow', 'red'] },
      summary: str,
      flags: arr(obj({ name: str, kind: { type: 'string', enum: ['dye', 'preservative', 'seed_oil', 'sweetener', 'additive', 'other'] }, why: str })),
      swaps: arr(obj({ name: str, why: str })),
      serving: obj({ portion: str, kcal: num, p: num, c: num, f: num }),
    }),
    prompt:
      'Read the ingredient list (and nutrition panel if visible). Grade the product 0–100 for ingredient quality: start at 100 and deduct for artificial dyes, synthetic preservatives (e.g. BHA, BHT, sodium benzoate, nitrites), refined seed oils (canola, soybean, corn, cottonseed, sunflower, safflower, rice bran, grapeseed), added sugars and artificial sweeteners, and long additive lists. Color: green 70–100, yellow 40–69, red 0–39. List each flagged ingredient with a short reason. Suggest exactly 2 cleaner grocery swaps of the same kind of product. If the nutrition panel is visible fill serving macros, otherwise use 0s and portion "unknown". Summary: one sentence.',
  },
  menu: {
    label: 'Restaurant menu',
    desc: 'Picks the 3 best high-protein, calorie-smart options',
    schema: obj({ restaurant: str, picks: arr(obj({ name: str, why: str, kcal: num, p: num, c: num, f: num })), tip: str }),
    prompt:
      'From this menu, pick the 3 items with the best protein for their calories. Estimate calories and macros for a typical restaurant portion. "why" is one short sentence (include any easy modification like dressing on the side). Tip: one sentence of ordering advice. Restaurant: the name if visible, otherwise "Menu".',
  },
};

export async function scanImage({ apiKey, model, mode, image, context = '' }) {
  const m = SCAN_MODES[mode];
  const result = await askClaude({
    apiKey,
    model,
    schema: m.schema,
    maxTokens: 3000,
    system: 'You are a precise sports nutritionist inside a private nutrition app. Respond only with JSON that matches the schema. Numbers are plain numbers without units.',
    content: [
      { type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.base64 } },
      { type: 'text', text: m.prompt + (context ? `\n\nContext from the user: ${context}` : '') },
    ],
  });
  return result;
}

// ---------- gentle task breakdown ----------

export async function breakDownTask({ apiKey, model, task }) {
  const schema = obj({ steps: arr(obj({ text: str, minutes: num })), encouragement: str });
  return askClaude({
    apiKey,
    model,
    schema,
    maxTokens: 1200,
    system: 'You help someone who feels stuck start a task. Be warm, calm and concrete. Respond only with JSON.',
    content: `Break this task into exactly 3 tiny, low-pressure first steps. Each step must be a physical action that takes 2–10 minutes and needs no decisions. Give a minutes estimate for each. Add one short line of encouragement (no exclamation marks).\n\nTask: ${task}`,
  });
}

// ---------- exercise demo video finder ----------

// Uses Claude's web search to find real YouTube form videos. The player skips
// any video that turns out to be unavailable or blocked from embedding.
export async function findExerciseVideo({ apiKey, model, exerciseName, avoid = [] }) {
  const tool = model === 'claude-haiku-5-5' ? { type: 'web_search_20250305', name: 'web_search', max_uses: 2 } : { type: 'web_search_20260209', name: 'web_search', max_uses: 2 };
  const text = await askClaude({
    apiKey,
    model,
    tools: [tool],
    maxTokens: 3000,
    system: 'You find short exercise technique videos on YouTube using web search. Your final answer is only JSON.',
    content: `Search YouTube for short videos showing proper form for: ${exerciseName}. Prefer technique videos from well-known strength coaches or physical therapists. Reply with only this JSON: {"videos":[{"videoId":"<11-char id from a youtube.com/watch?v= or youtu.be URL you found>","title":"...","channel":"..."}]} with up to 3 videos.${avoid.length ? ` Exclude these IDs: ${avoid.join(', ')}.` : ''}`,
  });
  const data = parseJSON(text);
  const videos = (data.videos || []).filter((v) => /^[\w-]{11}$/.test(v.videoId || '') && !avoid.includes(v.videoId));
  return { videos };
}

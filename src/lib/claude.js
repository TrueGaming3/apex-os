import { fetchWithTimeout } from './net.js';
// Direct browser calls to the Claude API with the user's own key (stored only on
// this device). Raw HTTP per the spec, no SDK bundle.
const API = 'https://api.anthropic.com/v1/messages';

// The only model APEX ever uses, to keep API costs down. Every request in this
// file sends this id; there is no picker and no fallback to another model.
export const CLAUDE_MODEL = 'claude-haiku-5-5';
export const CLAUDE_MODEL_LABEL = 'Haiku 5.5';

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
  if (status === 401) return new ClaudeError('That API key was rejected. Check it in Settings (gear on Home).', 'auth');
  if (status === 403) return new ClaudeError('This API key doesn’t have access to that model.', 'auth');
  if (status === 404) return new ClaudeError('Claude Haiku isn’t available on this API key. Check the key at console.anthropic.com.', 'model');
  if (status === 413) return new ClaudeError('The photo is too large. Try a closer shot.', 'size');
  if (status === 429) return new ClaudeError('Too many requests right now. Wait a minute and try again.', 'rate');
  if (status >= 500) return new ClaudeError('Anthropic is busy right now. Try again in a moment.', 'server');
  return new ClaudeError(msg || `Request failed (${status}).`, 'request');
}

export async function askClaude({ apiKey, system, content, schema, tools, maxTokens = 2500, effort = 'low', signal }) {
  if (!apiKey) throw new ClaudeError('Add your Anthropic API key in Settings (gear on Home) to use this.', 'nokey');
  const send = async (rich) => {
    const headers = {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    };
    const body = {
      model: CLAUDE_MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content }],
    };
    if (tools) body.tools = tools;
    if (rich) {
      body.output_config = { effort, ...(schema ? { format: { type: 'json_schema', schema } } : {}) };
    }
    let res;
    try {
      res = await fetchWithTimeout(API, { timeout: 150000, method: 'POST', headers, body: JSON.stringify(body), signal });
    } catch (e) {
      if (e?.name === 'AbortError') throw new ClaudeError('Stopped.', 'aborted');
    if (e?.name === 'TimeoutError') throw new ClaudeError(e.message, 'network');
      throw new ClaudeError('No connection. Check your internet and try again.', 'network');
    }
    return res;
  };

  let res = await send(true);
  if (res.status === 400) {
    // If an optional feature isn't accepted for this model, retry with the plain request.
    const err = await res.clone().json().catch(() => ({}));
    const msg = err?.error?.message || '';
    if (/output_config|format|effort/i.test(msg)) res = await send(false);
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

export async function testConnection(apiKey) {
  const t0 = performance.now();
  const text = await askClaude({ apiKey, system: 'Reply with the single word OK.', content: 'Connection test', maxTokens: 300 });
  return { ok: /ok/i.test(text), ms: Math.round(performance.now() - t0) };
}

// ---------- vision scans ----------

const num = { type: 'number' };
const str = { type: 'string' };
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const arr = (items) => ({ type: 'array', items });

// abv and oz are only filled for alcoholic drinks (0 otherwise), so a beer in a
// meal photo still lands in the Alcohol section.
const FOOD_ITEM = obj({ name: str, portion: str, kcal: num, p: num, c: num, f: num, abv: num, oz: num });
const DRINK_HINT = ' If an item is an alcoholic drink, set abv to its alcohol percent by volume and oz to the volume of that portion in US fluid ounces; for everything else use 0 for both.';
export const DRINK_TYPE_ENUM = ['beer', 'light', 'wine', 'spirit', 'cocktail', 'seltzer', 'cider', 'other'];

export const SCAN_MODES = {
  meal: {
    label: 'Meal photo',
    desc: 'Estimates portions, calories and macros from a plate',
    schema: obj({ items: arr(FOOD_ITEM), confidence: { type: 'string', enum: ['low', 'medium', 'high'] }, notes: str }),
    prompt:
      'Identify each food on this plate. Estimate a realistic portion (grams or household measure) and the calories, protein (p), carbs (c) and fat (f) in grams for that portion. Account for visible oils and sauces. Keep notes to one short sentence.' + DRINK_HINT,
  },
  label: {
    label: 'Label or diary screenshot',
    desc: 'Reads exact numbers from a nutrition label or food-diary screenshot',
    schema: obj({ items: arr(FOOD_ITEM), notes: str }),
    prompt:
      'Read the exact nutrition numbers in this image. If it is a nutrition facts label, return one item for one serving with the serving size as the portion. If it is a food diary screenshot, return one item per food row with its listed calories and macros. Use 0 when a number is missing. Keep notes to one short sentence.' + DRINK_HINT,
  },
  drink: {
    label: 'Drink or bottle',
    desc: 'Beer, wine, spirits or a cocktail: size, alcohol % and calories',
    schema: obj({
      items: arr(obj({ name: str, type: { type: 'string', enum: DRINK_TYPE_ENUM }, oz: num, abv: num, kcal: num, c: num })),
      notes: str,
    }),
    prompt:
      'Identify each alcoholic drink in this photo: a can, bottle, label, glass or cocktail. name: brand and style if visible (e.g. "Modelo Especial", "Cabernet Sauvignon", "Margarita"). type: light for light or low-calorie beer. oz: the volume of ONE serving in US fluid ounces (the can or bottle size if it is a can or bottle; a standard pour for a glass: wine 5, shot 1.5, pint 16). abv: alcohol percent by volume, read from the label when printed, otherwise a typical value for that drink. kcal and c (carbs in grams): for that one serving, from the label when printed, otherwise a realistic estimate including mixers. If there is no alcoholic drink in the photo, return no items and say so in notes. Keep notes to one short sentence.',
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

export async function scanImage({ apiKey, mode, image, context = '' }) {
  const m = SCAN_MODES[mode];
  const result = await askClaude({
    apiKey,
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

export async function breakDownTask({ apiKey, task }) {
  const schema = obj({ steps: arr(obj({ text: str, minutes: num })), encouragement: str });
  return askClaude({
    apiKey,
    schema,
    maxTokens: 1200,
    system: 'You help someone who feels stuck start a task. Be warm, calm and concrete. Respond only with JSON.',
    content: `Break this task into exactly 3 tiny, low-pressure first steps. Each step must be a physical action that takes 2–10 minutes and needs no decisions. Give a minutes estimate for each. Add one short line of encouragement (no exclamation marks).\n\nTask: ${task}`,
  });
}

// ---------- exercise demo video finder ----------

// Uses Claude's web search to find real YouTube form videos. The player skips
// any video that turns out to be unavailable or blocked from embedding.
export async function findExerciseVideo({ apiKey, exerciseName, avoid = [] }) {
  const tool = { type: 'web_search_20250305', name: 'web_search', max_uses: 2 };
  const text = await askClaude({
    apiKey,
    tools: [tool],
    maxTokens: 3000,
    system: 'You find short exercise technique videos on YouTube using web search. Your final answer is only JSON.',
    content: `Search YouTube for short videos showing proper form for: ${exerciseName}. Prefer technique videos from well-known strength coaches or physical therapists. Reply with only this JSON: {"videos":[{"videoId":"<11-char id from a youtube.com/watch?v= or youtu.be URL you found>","title":"...","channel":"..."}]} with up to 3 videos.${avoid.length ? ` Exclude these IDs: ${avoid.join(', ')}.` : ''}`,
  });
  const data = parseJSON(text);
  const videos = (data.videos || []).filter((v) => /^[\w-]{11}$/.test(v.videoId || '') && !avoid.includes(v.videoId));
  return { videos };
}

// ---------- recipe import ----------

const AISLE_ENUM = ['produce', 'meat', 'dairy', 'bakery', 'pantry', 'frozen', 'spices', 'other'];
const UNIT_ENUM = ['', 'tsp', 'tbsp', 'cup', 'oz', 'lb', 'g', 'ml', 'can', 'clove', 'pinch', 'slice', 'scoop', 'bunch', 'pouch', 'head', 'inch', 'package', 'handful'];
const HEAT_ENUM = ['', 'Low', 'Medium-low', 'Medium', 'Medium-high', 'High'];

export const RECIPE_SCHEMA = obj({
  found: { type: 'boolean' },
  problem: str,
  name: str,
  author: str,
  prep: { type: 'string', enum: ['quick', 'batch'] },
  minutes: num,
  servings: num,
  kcal: num,
  p: num,
  c: num,
  f: num,
  tags: arr({ type: 'string', enum: ['vegetarian', 'vegan', 'dairy-free', 'gluten-free'] }),
  equipment: arr(str),
  ingredients: arr(obj({ qty: num, unit: { type: 'string', enum: UNIT_ENUM }, item: str, note: str, aisle: { type: 'string', enum: AISLE_ENUM } })),
  steps: arr(obj({ text: str, minutes: num, timerLabel: str, heat: { type: 'string', enum: HEAT_ENUM }, temp: str, done: str, tip: str, learnTerm: str, learnMeaning: str })),
  keeps: str,
});

const REWRITE_SYSTEM = `You turn recipes into clear, beginner-proof instructions for someone who is new to cooking, inside a private nutrition app. Respond only with JSON that matches the schema.

Stay faithful to the original: same dish, same ingredients and amounts, same method. Do not invent a different recipe. If the material does not contain a real recipe (ingredients and a method), set found to false, explain in "problem" in one plain sentence what is missing, and leave the other fields empty or 0.

Ingredients: US units (cup, tbsp, tsp, oz, lb, or a count with unit ""). qty is a plain number (0.5, not "1/2"); use 0 for "to taste". "item" is the ingredient in singular form for counts ("large egg", "lemon"); put prep or size words in "note" ("diced", "about 2 cups"). Pick the store aisle for each: produce (fruit, vegetables, fresh herbs, tofu), meat (meat, poultry, fish, seafood), dairy (milk, cheese, yogurt, butter, eggs), bakery (bread, tortillas, wraps), pantry (canned and dry goods, grains, pasta, nuts, sauces, protein powder), frozen, spices (spices, dried herbs, salt, pepper, oils, vinegar), other.

Steps: exactly one action per step, in order. Give exact heat (heat field plus the words, e.g. "over medium-high heat"), oven temps in °F (also in "temp", e.g. "425°F", else ""), and times. "minutes" is the timer for that step (decimals allowed, 0 if none) with a 1 to 2 word "timerLabel" like "Simmer" or "Rice". "done" says what done looks like, sounds like or smells like. Give safe internal temperatures where they apply: chicken and turkey 165°F, ground meat 160°F, pork 145°F with a 3 minute rest, fish 145°F, egg dishes 160°F, steak 135°F for medium (and mention USDA's 145°F). The first time a cooking technique appears (sauté, simmer, sear, fold, deglaze, mince, etc.) explain it in plain words in learnTerm and learnMeaning; otherwise leave them "". "tip" is an optional short helpful note, else "". Add food-safety notes (washing hands after raw meat, refrigerating within 2 hours) where they matter.

Per-serving macros (kcal, p, c, f in grams) are your careful estimate from the ingredients. prep is "quick" if it takes 10 minutes or less, else "batch". minutes is total time. Tags only when strictly true. equipment lists every tool needed. keeps says how long leftovers last and how to reheat, or "". author is the creator's name or handle if known, else "". Sentence case, no emoji.`;

// Turns recipe text and/or screenshots into the app's beginner recipe format.
export async function rewriteRecipe({ apiKey, text = '', images = [], sourceUrl = '', signal }) {
  const content = [
    ...images.map((im) => ({ type: 'image', source: { type: 'base64', media_type: im.mediaType, data: im.base64 } })),
    {
      type: 'text',
      text: [
        images.length ? `These ${images.length === 1 ? 'is a screenshot' : `are ${images.length} screenshots`} of a recipe, in order.` : '',
        sourceUrl ? `Original link: ${sourceUrl}` : '',
        text ? `Recipe material:\n${text}` : '',
        'Rewrite it in the beginner format.',
      ]
        .filter(Boolean)
        .join('\n\n'),
    },
  ];
  return askClaude({ apiKey, system: REWRITE_SYSTEM, content, schema: RECIPE_SCHEMA, maxTokens: 12000, effort: 'medium', signal });
}

async function postRaw(apiKey, body, beta, signal) {
  const headers = {
    'content-type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  };
  if (beta.length) headers['anthropic-beta'] = beta.join(',');
  try {
    return await fetchWithTimeout(API, { timeout: 150000, method: 'POST', headers, body: JSON.stringify(body), signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw new ClaudeError('Stopped.', 'aborted');
    if (e?.name === 'TimeoutError') throw new ClaudeError(e.message, 'network');
    throw new ClaudeError('No connection. Check your internet and try again.', 'network');
  }
}

// Reads a recipe link with Claude's web fetch tool. For Instagram, TikTok or
// YouTube posts it falls back to the page title and caption and searches for
// the creator's written recipe. Returns the recipe as plain text.
export async function findRecipeText({ apiKey, url, post = '', signal }) {
  if (!apiKey) throw new ClaudeError('Add your Anthropic API key in Settings (gear on Home) to use this.', 'nokey');
  // Instagram's public embed page sometimes opens when the post itself won't.
  const ig = url.match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/i);
  const alt = ig ? `\nIf that link won't open, try its public embed page: https://www.instagram.com/p/${ig[1]}/embed/captioned/` : '';
  const known = post ? `\n\nThe app already read this from the post:\n${post}\n\nIf that already has the ingredients and the steps, reply with them right away without using any tools.` : '';
  const prompt = `Find the full written recipe for this link: ${url}${alt}${known}

1. Fetch the link with web_fetch. If it can't be opened, don't stop: go on to step 2 with whatever you know.
2. If the page is a social video post (Instagram, TikTok, YouTube, Facebook) or the recipe is not on the page, use what you can read (page title, caption, description, creator name or handle) to search the web for that creator's own written version of this recipe: their blog or website, or a caption or video description that lists the ingredients and steps. Fetch the best match.
3. Only use a recipe that clearly matches this post. Never invent or guess one.

Reply in plain text with: the title, the creator, the URL you used, servings, every ingredient with its amount, and every step as written.
If you could not find both the ingredients and the steps, reply with a first line of exactly NOT_FOUND, then one plain sentence saying what you did find.`;

  const system = 'You find recipes on the web for a private cooking app. Be quick and use as few tool calls as you can. Reply in plain text.';
  let variant = 'new';
  const tools = () =>
    variant === 'new'
      ? [
          { type: 'web_fetch_20260209', name: 'web_fetch', max_uses: 4, max_content_tokens: 30000 },
          { type: 'web_search_20260209', name: 'web_search', max_uses: 3 },
        ]
      : [
          { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 4, max_content_tokens: 30000 },
          { type: 'web_search_20250305', name: 'web_search', max_uses: 3 },
        ];

  const messages = [{ role: 'user', content: prompt }];
  let data = null;
  for (let turn = 0; turn < 5; turn++) {
    const body = { model: CLAUDE_MODEL, max_tokens: 8000, system, messages, tools: tools(), output_config: { effort: 'medium' } };
    const beta = variant === 'old' ? ['web-fetch-2025-09-10'] : [];
    let res = await postRaw(apiKey, body, beta, signal);
    if (res.status === 400) {
      const msg = (await res.clone().json().catch(() => ({})))?.error?.message || '';
      if (variant === 'new' && /web_fetch|web_search|tool/i.test(msg)) {
        variant = 'old';
        turn--;
        continue;
      }
      if (/effort|output_config/i.test(msg)) {
        delete body.output_config;
        res = await postRaw(apiKey, body, beta, signal);
      }
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw friendly(res.status, err?.error?.message);
    }
    data = await res.json();
    if (data.stop_reason === 'refusal') throw new ClaudeError('Claude declined this link. Try screenshots or the caption text instead.', 'refusal');
    // The server pauses long tool runs; send its work back and it picks up where it stopped.
    if (data.stop_reason === 'pause_turn') {
      const last = messages[messages.length - 1];
      if (last.role === 'assistant') last.content = [...last.content, ...data.content];
      else messages.push({ role: 'assistant', content: [...data.content] });
      continue;
    }
    break;
  }
  if (data?.stop_reason === 'pause_turn') throw new ClaudeError('Reading that page took too long. Try screenshots or the caption text instead.', 'notfound');
  const text = (data?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  if (!text) throw new ClaudeError('Claude couldn’t read that link. Try screenshots or the caption text instead.', 'notfound');
  const nf = text.match(/NOT_FOUND\s*:?\s*([\s\S]*)/);
  if (nf) throw new ClaudeError(nf[1].trim() || 'No written recipe turned up for that link.', 'notfound');
  return text;
}

// ---------- recipes from the pantry ----------

const IDEAS_SCHEMA = obj({
  ideas: arr(obj({ name: str, why: str, minutes: num, kcal: num, p: num, uses: arr(str), missing: arr(str) })),
});

// Quick ideas (cheap): names, what they use, what's missing.
export async function pantryIdeas({ apiKey, pantry, soon = [], wish = '', macros = null, diet = [], avoid = [], signal }) {
  const list = pantry.map((p) => `- ${p.item || p.name}${p.qty ? ` (${p.qty} ${p.unit || ''})`.replace(' )', ')') : ''}${p.location ? `, ${p.location}` : ''}`).join('\n');
  const text = [
    list ? `Here is what I have at home:\n${list}` : 'I have not listed what is in my kitchen. Suggest meals from a few common, cheap groceries.',
    avoid.length ? `You already suggested these, so pick different ones: ${avoid.join(', ')}.` : '',
    soon.length ? `Use these first, they spoil soon: ${soon.join(', ')}.` : '',
    macros ? `I still have about ${macros.kcal} kcal and ${macros.p} g protein left today.` : '',
    diet.length ? `Diet: ${diet.join(', ')}.` : '',
    wish ? `What I feel like: ${wish}` : '',
    `${list ? 'Suggest 4 different meals I can make mostly from this.' : 'Suggest 4 different meals.'} I am a beginner cook, so keep them simple (under 45 minutes). Prefer high-protein meals. Assume I have salt, pepper, cooking oil, common dried spices and water. Each idea may need at most ${list ? 2 : 6} items I do not have; list those in "missing" (empty if none). "uses" lists the pantry items it uses, by the names above. "why" is one short sentence. Estimate kcal and protein (p, grams) per serving.`,
  ]
    .filter(Boolean)
    .join('\n\n');
  const r = await askClaude({ apiKey, schema: IDEAS_SCHEMA, maxTokens: 2500, signal, system: 'You are a practical home-cooking coach inside a private nutrition app. Respond only with JSON that matches the schema. Sentence case, no emoji.', content: text });
  return (r.ideas || []).slice(0, 4);
}

// The full beginner recipe for one idea, in the same format as imports.
export async function pantryRecipe({ apiKey, idea, pantry, signal }) {
  const list = pantry.map((p) => `- ${p.item || p.name}${p.qty ? ` (${p.qty} ${p.unit || ''})`.replace(' )', ')') : ''}`).join('\n');
  const content = `Write a complete original recipe for "${idea.name}" (${idea.why}) using mainly what I have:\n${list}\n\nIt should use: ${idea.uses.join(', ') || 'what fits'}.${idea.missing.length ? ` I would buy: ${idea.missing.join(', ')}.` : ''} Assume salt, pepper, cooking oil and water. Serves 2 unless the dish is clearly a batch recipe. Use real, tested cooking times and temperatures. Set found to true and author to "".`;
  return askClaude({ apiKey, system: REWRITE_SYSTEM.replace('Stay faithful to the original: same dish, same ingredients and amounts, same method. Do not invent a different recipe. If the material does not contain a real recipe (ingredients and a method), set found to false, explain in "problem" in one plain sentence what is missing, and leave the other fields empty or 0.', 'You are writing an original recipe from the ingredients the cook has. Make it reliable and simple.'), content, schema: RECIPE_SCHEMA, maxTokens: 12000, effort: 'medium', signal });
}

// Swaps for one ingredient, thought through for this exact dish. Asks for the
// nutrition of both amounts, and the change per serving is worked out here.
const NUTRI = { kcal: num, p: num, c: num, f: num };
const SWAPS_SCHEMA = obj({
  original: obj(NUTRI),
  swaps: arr(obj({ item: str, qty: num, unit: { type: 'string', enum: UNIT_ENUM }, aisle: { type: 'string', enum: AISLE_ENUM }, note: str, ...NUTRI })),
});

export async function smartSwaps({ apiKey, recipe, ing, pantry = [], wish = '', signal }) {
  const line = (i) => `- ${i.qty ?? ''} ${i.unit || ''} ${i.item}`.replace(/\s+/g, ' ');
  const text = [
    `Recipe: ${recipe.name}, serves ${recipe.servings || 1}.\nIngredients:\n${recipe.ingredients.map(line).join('\n')}`,
    `Steps:\n${(recipe.steps || []).map((s, i) => `${i + 1}. ${s.text}`).join('\n')}`,
    `I need to replace: ${line(ing).slice(2)}`,
    pantry.length ? `What I have at home: ${pantry.map((p) => p.item || p.name).join(', ')}.` : '',
    wish ? `What matters to me: ${wish}` : '',
    'Give 3 replacements that really work in this dish, best first. Think about what the ingredient does here (flavor, moisture, thickening, structure). Prefer things I have at home, never something already in the recipe unless more of it truly works. If I said something matters, such as an allergy or diet, every replacement must fit it. "item" is a plain shopping name. "qty" and "unit" are for the whole recipe as written. "note" is one or two short plain sentences for a beginner cook: how it changes the dish and anything to do differently, with a safe inside temperature in Fahrenheit for raw meat or fish. "original" is the nutrition of the full amount being replaced, and each swap has the nutrition of its own full amount (kcal, and grams of protein, carbs and fat).',
  ]
    .filter(Boolean)
    .join('\n\n');
  const r = await askClaude({ apiKey, schema: SWAPS_SCHEMA, maxTokens: 2000, signal, system: 'You are a practical home-cooking coach inside a private nutrition app. Respond only with JSON that matches the schema. Sentence case, no emoji.', content: text });
  const n = recipe.servings || 1;
  return (r.swaps || [])
    .filter((x) => x.item?.trim())
    .slice(0, 3)
    .map((x) => ({
      item: x.item.trim(),
      qty: x.qty > 0 ? x.qty : null,
      unit: x.unit || '',
      aisle: x.aisle || 'other',
      note: x.note || '',
      d: Object.fromEntries(['kcal', 'p', 'c', 'f'].map((k) => [k, Math.round((((Number(x[k]) || 0) - (Number(r.original?.[k]) || 0)) / n) * 10) / 10])),
    }));
}

// Lists food items from photos of a fridge, shelf, grocery haul or receipt.
const PHOTO_ITEMS_SCHEMA = obj({
  items: arr(obj({ name: str, item: str, qty: num, unit: { type: 'string', enum: UNIT_ENUM }, aisle: { type: 'string', enum: AISLE_ENUM } })),
  note: str,
});

export async function pantryFromPhotos({ apiKey, images, signal }) {
  const content = [
    ...images.map((im) => ({ type: 'image', source: { type: 'base64', media_type: im.mediaType, data: im.base64 } })),
    {
      type: 'text',
      text: 'List the food and cooking ingredients in these photos so I can add them to my pantry. They may show a fridge, shelves, a grocery haul or a store receipt. For receipts, decode the abbreviated item names into plain food names and skip non-food lines, taxes and totals. "name" is a friendly display name (brand is fine), "item" is the plain generic food name in singular form (e.g. "greek yogurt", "chicken thigh"). qty and unit: what you can see or what the receipt says (count with unit "" if unsure, qty 0 if unknown). Only list things you can actually identify. "note" is one short sentence about anything you were unsure of, or "".',
    },
  ];
  const r = await askClaude({ apiKey, schema: PHOTO_ITEMS_SCHEMA, maxTokens: 4000, signal, system: 'You catalog groceries for a private pantry app. Respond only with JSON that matches the schema.', content });
  return { items: r.items || [], note: r.note || '' };
}

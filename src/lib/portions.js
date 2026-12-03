// Weight <-> pieces for foods that come in pieces: "1.67 lb of salmon" is
// about 4 to 5 fillets, "3 chicken breasts" is about 1.5 lb. Piece weights are
// typical store sizes, so every answer is shown as "about".
import { fmtAmount, pluralize } from './kitchen.js';

export const OZ_PER = { oz: 1, lb: 16, g: 1 / 28.3495, kg: 35.274 };
export const isWeight = (unit) => unit in OZ_PER;

// Words that mean it isn't the whole piece (garlic powder, chicken broth,
// ground chicken, egg whites, cherry tomatoes...).
const NOT_PIECES = /powder|sauce|broth|stock|juice|ground|minced|canned|paste|flake|seasoning|zest|green onion|scallion|cherry|grape tomato|sun.dried|noodle|white|roll|smoked|jerky|bouillon|dressing|salad|lox/i;

// [match, piece name, typical ounces]. First match wins, so specific ones go first.
const PIECES = [
  [/filet mignon|tenderloin steak/, 'steak', 8],
  [/ribeye|rib eye/, 'steak', 14],
  [/new york strip|ny strip|strip steak/, 'steak', 12],
  [/sirloin steak|top sirloin|flat iron|hanger steak/, 'steak', 8],
  [/tuna steak|swordfish/, 'steak', 6],
  [/salmon|steelhead|trout|arctic char/, 'fillet', 6],
  [/\b(cod|tilapia|halibut|mahi|haddock|snapper|sea bass|whitefish|white fish|fish fillet|fish)\b/, 'fillet', 6],
  [/pork chop/, 'chop', 7],
  [/lamb chop/, 'chop', 3],
  [/chicken breast/, 'breast', 8],
  [/bone.in.*thigh|thigh.*bone.in/, 'thigh', 6],
  [/chicken thigh/, 'thigh', 4],
  [/drumstick/, 'drumstick', 4],
  [/chicken wing/, 'wing', 1.5],
  [/chicken tender/, 'tender', 1.5],
  [/\beggs?\b/, 'egg', 1.75],
  [/shrimp|prawn/, 'shrimp', 0.5],
  [/bacon/, 'slice', 1],
  [/sausage|bratwurst|brat\b/, 'link', 3],
  [/baby.*potato|potato.*baby|fingerling/, 'potato', 1.5],
  [/sweet potato/, 'sweet potato', 7],
  [/potato/, 'potato', 8],
  [/avocado/, 'avocado', 7],
  [/bell pepper/, 'pepper', 6],
  [/\bonions?\b/, 'onion', 8],
  [/zucchini/, 'zucchini', 7],
  [/cucumber/, 'cucumber', 10],
  [/\btomato(es)?\b/, 'tomato', 5],
  [/banana/, 'banana', 4],
  [/\bapples?\b/, 'apple', 7],
  [/\blemons?\b/, 'lemon', 3.5],
  [/\blimes?\b/, 'lime', 2.5],
  [/carrot/, 'carrot', 2.5],
  [/broccoli/, 'head', 12],
];

// The food part: "boneless, skinless chicken breasts, sliced" -> "skinless chicken breasts".
const clean = (name = '') => name.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/^(\s*(boneless|skinless|bone-in|skin-on|large|small|fresh|raw)\s*,?)+/, ' ').split(',')[0];

// { piece: 'fillet', oz: 6 } for foods that come in pieces, else null.
export function pieceOf(name = '') {
  const n = clean(name);
  if (!n.trim() || NOT_PIECES.test(n)) return null;
  for (const [re, piece, oz] of PIECES) if (re.test(n)) return { piece, oz };
  return null;
}

// Is this unit a count of pieces? ('' is "count" in the app.)
const isCount = (unit = '', piece) => !unit || unit === 'count' || (piece && unit === piece.piece);

// The amount in ounces, or null when it can't be worked out.
export function toOz(qty, unit, name) {
  if (qty == null || !Number.isFinite(Number(qty))) return null;
  if (isWeight(unit)) return qty * OZ_PER[unit];
  const p = pieceOf(name);
  return p && isCount(unit, p) ? qty * p.oz : null;
}

// Ounces back into a unit (weight or pieces).
export function fromOz(oz, unit, name) {
  if (oz == null) return null;
  if (isWeight(unit)) return oz / OZ_PER[unit];
  const p = pieceOf(name);
  return p && isCount(unit, p) ? oz / p.oz : null;
}

// 4.45 -> "4 to 5", 4.1 -> "4", 0.4 -> "less than 1"
export function roughCount(n) {
  if (n < 0.75) return 'less than 1';
  const lo = Math.floor(n);
  const f = n - lo;
  if (f < 0.3) return String(lo);
  if (f > 0.7) return String(lo + 1);
  return `${lo} to ${lo + 1}`;
}

const nicePieces = (n, piece) => {
  const c = roughCount(n);
  const many = c !== '1';
  return `${c} ${many && piece !== 'shrimp' ? pluralize(piece, 2) : piece}`;
};

// An amount you typed, shown as typed: 1.67 lb stays 1.67 lb (recipe
// formatting would round it to 1¾). Quarters still show as fractions.
export function fmtHave(qty, unit) {
  if (qty == null || qty === 0) return '';
  if (Math.abs(qty * 4 - Math.round(qty * 4)) < 0.01) return fmtAmount(qty, unit);
  const n = qty > 1 ? 2 : 1;
  return fmtAmount(n, unit).replace(new RegExp(`^${n}\\b`), String(Math.round(qty * 100) / 100));
}

// Nice weight: under 1 lb in ounces, else pounds with 1 or 2 decimals.
export const niceWeight = (oz) => (oz < 16 ? `${Math.round(oz)} oz` : `${Math.round((oz / 16) * 100) / 100} lb`);

// The other way to say an amount: "about 4 to 5 fillets (6 oz each)" for a
// weight, or "about 1.5 lb" for a count. Empty when there's nothing useful.
export function portionNote(qty, unit, name, { each = true } = {}) {
  const p = pieceOf(name);
  if (!p || qty == null) return '';
  if (isWeight(unit)) {
    const n = (qty * OZ_PER[unit]) / p.oz;
    return `about ${nicePieces(n, p.piece)}${each ? ` (${p.oz} oz each)` : ''}`;
  }
  if (isCount(unit, p)) {
    // Weights for a few eggs or a lime aren't useful.
    if (p.piece === 'egg' || p.oz * qty < 4) return '';
    return `about ${niceWeight(qty * p.oz)}`;
  }
  return '';
}

// ---------- ingredient nutrition (for changing amounts when logging) ----------

// Per ounce as bought (raw), from USDA averages. cupOz lets cups and spoons
// convert for rice, butter and oil. Only foods that move the macros much.
// [match, kcal, protein, carbs, fat, cupOz]
const NUTRITION = [
  [/salmon|steelhead|arctic char/, 59, 5.7, 0, 3.7],
  [/trout/, 40, 5.6, 0, 1.9],
  [/\b(cod|tilapia|halibut|haddock|snapper|sea bass|whitefish|white fish|mahi)\b/, 25, 5.3, 0, 0.3],
  [/tuna steak|\bahi\b|sushi.grade tuna|swordfish/, 31, 6.9, 0, 0.3],
  [/shrimp|prawn/, 24, 5.7, 0, 0.1],
  [/scallop/, 25, 4.8, 0.9, 0.2],
  [/chicken breast|chicken tender/, 34, 6.4, 0, 0.7],
  [/chicken wing/, 58, 5, 0, 4],
  [/chicken thigh|drumstick|chicken leg/, 40, 5.4, 0, 2],
  [/ground turkey/, 43, 5.4, 0, 2.3],
  [/turkey breast/, 31, 6.6, 0, 0.4],
  [/(93|95|96).{0,6}ground beef|extra.lean ground beef/, 43, 6, 0, 2],
  [/(80|75).{0,6}ground beef/, 72, 4.9, 0, 5.7],
  [/ground beef|ground bison/, 61, 5.3, 0, 4.3],
  [/ribeye|rib eye|prime rib/, 71, 5.4, 0, 5.4],
  [/new york strip|ny strip|strip steak|t.bone|porterhouse/, 65, 5.7, 0, 4.5],
  [/filet mignon|beef tenderloin|tenderloin steak/, 51, 6, 0, 2.8],
  [/sirloin|flank|skirt|hanger|flat iron|tri.tip|round steak|top round|london broil|steak/, 47, 6, 0, 2.4],
  [/chuck roast|beef chuck|short rib|brisket/, 70, 5.2, 0, 5.4],
  [/pork tenderloin/, 34, 6, 0, 1],
  [/pork chop|pork loin/, 48, 6, 0, 2.6],
  [/pork shoulder|pork butt|pulled pork/, 67, 4.8, 0, 5.2],
  [/pork belly/, 147, 2.6, 0, 15],
  [/lamb/, 80, 4.7, 0, 6.6],
  [/bacon/, 130, 3.7, 0.4, 12.6],
  [/\beggs?\b/, 41, 3.6, 0.2, 2.7],
  [/cooked rice|rice, cooked|leftover rice/, 37, 0.8, 8, 0.1, 5.6],
  [/\brice\b/, 103, 2, 22.6, 0.2, 6.5],
  [/pasta|spaghetti|penne|linguine|fettuccine|macaroni/, 105, 3.7, 21, 0.4, 3.5],
  [/potato/, 22, 0.6, 4.9, 0, 5.3],
  [/\bbutter\b/, 203, 0.2, 0, 23, 8],
  [/olive oil|avocado oil|vegetable oil|canola oil|cooking oil|\boil\b/, 250, 0, 0, 28.3, 7.7],
  [/cheddar|mozzarella|monterey|pepper jack|colby|parmesan|swiss/, 114, 7, 0.4, 9.4, 4],
  [/heavy cream|whipping cream/, 96, 0.8, 0.8, 10, 8.4],
];

// Skip things that only sound like the food (salmon seasoning, rice vinegar,
// butter lettuce, peanut butter, egg roll wrappers...).
const NOT_FOOD = /powder|seasoning|sauce|vinegar|broth|stock|lettuce|peanut|almond|nut butter|wrapper|noodle|paper|spray|bouillon|cauliflower rice|riced|rice wine|mirin|flour|juice|tomato|starch|tahini/i;

const VOL_CUP = { cup: 1, tbsp: 1 / 16, tsp: 1 / 48, ml: 1 / 236.588 };

// { kcal, p, c, f, cupOz } per ounce for an ingredient, or null.
export function nutritionOf(name = '') {
  const n = clean(name);
  if (!n.trim() || NOT_FOOD.test(n)) return null;
  for (const [re, kcal, p, c, f, cupOz] of NUTRITION) if (re.test(n)) return { kcal, p, c, f, cupOz: cupOz || null };
  return null;
}

// Ounces of an ingredient amount, including cups and spoons when we know what
// a cup weighs. null when it can't be worked out.
export function ingredientOz(qty, unit, name) {
  const oz = toOz(qty, unit, name);
  if (oz != null) return oz;
  const nu = nutritionOf(name);
  if (qty != null && nu?.cupOz && unit in VOL_CUP) return qty * VOL_CUP[unit] * nu.cupOz;
  return null;
}

// How the macros change when an ingredient's amount changes (whole recipe).
export function amountDelta(name, fromOz, toOzAmount) {
  const nu = nutritionOf(name);
  if (!nu || fromOz == null || toOzAmount == null) return { kcal: 0, p: 0, c: 0, f: 0 };
  const d = toOzAmount - fromOz;
  return { kcal: d * nu.kcal, p: d * nu.p, c: d * nu.c, f: d * nu.f };
}

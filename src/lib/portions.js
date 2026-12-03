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

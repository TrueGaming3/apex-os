// Places and maps for gym locations. No server: address search and the
// address shown for a pin use OpenStreetMap's free Nominatim service straight
// from the phone, and the map picture uses OpenStreetMap tiles. Both need a
// connection; everything else here works offline.
//
// Nominatim rules we follow: one request per user action (no search-as-you-type),
// results cached for the session, and the © OpenStreetMap credit on the map.

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const cache = new Map();

const valid = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
const pt = (a, b) => {
  const lat = Number(a);
  const lng = Number(b);
  return valid(lat, lng) ? { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 } : null;
};

// Reads coordinates out of whatever was pasted: "40.7, -73.9", a Google Maps
// link (…/@40.7,-73.9,17z or …!3d40.7!4d-73.9 or ?q=40.7,-73.9) or an Apple
// Maps link (?ll=40.7,-73.9 or &coordinate=). Returns null if there are none.
export function parseLatLng(text) {
  if (!text) return null;
  let t = String(text).trim();
  try {
    t = decodeURIComponent(t);
  } catch {
    /* keep as typed */
  }
  const num = '(-?\\d{1,3}(?:\\.\\d+)?)';
  const tries = [
    new RegExp(`!3d${num}!4d${num}`),
    new RegExp(`@${num},\\s*${num}`),
    new RegExp(`[?&](?:q|ll|sll|daddr|saddr|center|query|coordinate|destination)=${num},\\s*${num}`),
    new RegExp(`^${num}\\s*[,\\s]\\s*${num}$`),
  ];
  for (const re of tries) {
    const m = t.match(re);
    if (m) {
      const p = pt(m[1], m[2]);
      if (p) return p;
    }
  }
  return null;
}

// Share links like maps.app.goo.gl/… hide the coordinates behind a redirect
// that a web app can't follow, so we ask for the place name instead.
export const isShortMapsLink = (text) => /(maps\.app\.goo\.gl|goo\.gl\/maps|apple\.co\/|g\.co\/kgs)/i.test(String(text || ''));

async function getJSON(url, ms = 10000) {
  if (cache.has(url)) return cache.get(url);
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => ctl?.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl?.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    cache.set(url, json);
    return json;
  } finally {
    clearTimeout(timer);
  }
}

const shortAddress = (r) => {
  const a = r.address || {};
  const street = [a.house_number, a.road].filter(Boolean).join(' ');
  const town = a.city || a.town || a.village || a.suburb || a.county || '';
  const parts = [street, town, a.state].filter(Boolean);
  return parts.length ? parts.join(', ') : (r.display_name || '').split(',').slice(0, 3).join(',').trim();
};

// Search for a gym by name or address. `near` biases results toward a point
// (the phone's last known spot or the gym's current pin) without excluding others.
export async function searchPlaces(query, near) {
  const q = String(query || '').trim();
  if (q.length < 3) return [];
  const params = new URLSearchParams({ format: 'jsonv2', q, limit: '6', addressdetails: '1' });
  if (near && valid(near.lat, near.lng)) {
    const d = 0.6;
    params.set('viewbox', [near.lng - d, near.lat + d, near.lng + d, near.lat - d].join(','));
  }
  const rows = await getJSON(`${NOMINATIM}/search?${params}`);
  return (Array.isArray(rows) ? rows : [])
    .map((r) => {
      const p = pt(r.lat, r.lon);
      if (!p) return null;
      return { ...p, name: r.name || (r.display_name || '').split(',')[0], address: shortAddress(r) };
    })
    .filter(Boolean);
}

// Street address for a pin. Resolves to '' when offline or nothing is found.
export async function addressFor(p) {
  if (!p || !valid(p.lat, p.lng)) return '';
  try {
    const params = new URLSearchParams({ format: 'jsonv2', lat: String(p.lat), lon: String(p.lng), zoom: '18', addressdetails: '1' });
    const r = await getJSON(`${NOMINATIM}/reverse?${params}`, 8000);
    return r && !r.error ? shortAddress(r) : '';
  } catch {
    return '';
  }
}

export const appleMapsUrl = (p, name = '') => `https://maps.apple.com/?ll=${p.lat},${p.lng}${name ? `&q=${encodeURIComponent(name)}` : ''}`;

// ---------- Web Mercator tile math (OpenStreetMap tiles are 256 px) ----------

export const TILE = 256;
export const worldPx = (p, z) => {
  const n = TILE * 2 ** z;
  const s = Math.sin((Math.max(-85, Math.min(85, p.lat)) * Math.PI) / 180);
  return { x: ((p.lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
};
export const fromWorldPx = (x, y, z) => {
  const n = TILE * 2 ** z;
  const lng = (x / n) * 360 - 180;
  const k = Math.PI - (2 * Math.PI * y) / n;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(k) - Math.exp(-k)));
  return pt(lat, lng);
};
export const metersPerPx = (lat, z) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;
export const tileUrl = (x, y, z) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

// Draws the APEX OS app icon (a glowing peak on obsidian glass) and writes PNGs.
// Run: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function png(size, pixel) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const SS = 3;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const c = pixel((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size);
          r += c[0]; g += c[1]; b += c[2];
        }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = Math.round(r / (SS * SS));
      raw[o + 1] = Math.round(g / (SS * SS));
      raw[o + 2] = Math.round(b / (SS * SS));
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

// scale < 1 shrinks the artwork for the maskable safe zone.
const art = (scale) => (u0, v0) => {
  const u = 0.5 + (u0 - 0.5) / scale;
  const v = 0.5 + (v0 - 0.5) / scale;
  let c = [5, 5, 7];
  const blue = Math.max(0, 1 - Math.hypot(u0 - 0.22, v0 - 0.18) / 0.75);
  const green = Math.max(0, 1 - Math.hypot(u0 - 0.85, v0 - 0.9) / 0.7);
  c = mix(c, [10, 132, 255], 0.42 * blue * blue);
  c = mix(c, [48, 209, 88], 0.3 * green * green);
  // glass disc
  const r = Math.hypot(u - 0.5, v - 0.5);
  if (r < 0.34) c = mix(c, [255, 255, 255], 0.06 + 0.05 * (1 - v));
  if (Math.abs(r - 0.34) < 0.012) c = mix(c, [255, 255, 255], 0.32 * (1 - 0.6 * Math.max(0, Math.min(1, (v - 0.2) / 0.6))));
  // peak
  const d = Math.min(segDist(u, v, 0.33, 0.64, 0.5, 0.35), segDist(u, v, 0.5, 0.35, 0.67, 0.64));
  if (d < 0.042) {
    const t = Math.max(0, Math.min(1, (v - 0.35) / 0.29));
    c = mix([48, 209, 88], [10, 132, 255], t);
    c = mix(c, [255, 255, 255], 0.18 * (1 - d / 0.042));
  } else if (d < 0.075) c = mix(c, [10, 132, 255], 0.22 * (1 - (d - 0.042) / 0.033));
  return c;
};

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/apple-touch-icon.png', png(180, art(1)));
writeFileSync('public/icons/icon-192.png', png(192, art(1)));
writeFileSync('public/icons/icon-512.png', png(512, art(1)));
writeFileSync('public/icons/icon-maskable-512.png', png(512, art(0.8)));
console.log('icons written to public/icons');

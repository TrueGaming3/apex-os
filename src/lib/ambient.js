// Background sounds and a meditation bell, made with Web Audio (no files).
let ctx = null;
let nodes = [];

function audio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

function noiseBuffer(c, kind) {
  const len = c.sampleRate * 8;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  const b = [0, 0, 0];
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown' || kind === 'waves') {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    } else {
      b[0] = 0.99765 * b[0] + w * 0.099046;
      b[1] = 0.963 * b[1] + w * 0.2965164;
      b[2] = 0.57 * b[2] + w * 1.0526913;
      d[i] = (b[0] + b[1] + b[2] + w * 0.1848) * 0.12;
    }
  }
  // Fade the seam so the loop doesn't click.
  const n = Math.floor(c.sampleRate * 0.3);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    d[i] = d[i] * k + d[len - n + i] * (1 - k);
  }
  return { buf, end: (len - n) / c.sampleRate };
}

export function stopNoise() {
  for (const n of nodes) {
    try {
      n.stop?.();
      n.disconnect();
    } catch {
      /* already stopped */
    }
  }
  nodes = [];
}

export function startNoise(kind) {
  stopNoise();
  const c = audio();
  if (!c) return;
  const { buf, end } = noiseBuffer(c, kind);
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.loopEnd = end;
  const gain = c.createGain();
  gain.gain.value = kind === 'waves' ? 0.35 : 0.5;
  const filter = c.createBiquadFilter();
  filter.type = kind === 'rain' ? 'highpass' : 'lowpass';
  filter.frequency.value = kind === 'rain' ? 900 : kind === 'pink' ? 9000 : 1200;
  src.connect(filter).connect(gain).connect(c.destination);
  src.start();
  nodes = [src, filter, gain];
  if (kind === 'waves') {
    const lfo = c.createOscillator();
    const depth = c.createGain();
    lfo.frequency.value = 0.1;
    depth.gain.value = 0.28;
    lfo.connect(depth).connect(gain.gain);
    lfo.start();
    nodes.push(lfo, depth);
  }
}

export function bell() {
  const c = audio();
  if (!c) return;
  for (const [f, g] of [[528, 0.22], [1056, 0.08], [1584, 0.04]]) {
    const o = c.createOscillator();
    const v = c.createGain();
    o.frequency.value = f;
    v.gain.setValueAtTime(g, c.currentTime);
    v.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 4);
    o.connect(v).connect(c.destination);
    o.start();
    o.stop(c.currentTime + 4);
  }
}

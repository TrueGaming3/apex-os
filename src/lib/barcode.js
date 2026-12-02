// Barcode reading. iPhone Safari has no built-in barcode reader, so this uses
// zxing-wasm (bundled with the app, works offline). It loads only when the
// scanner opens.
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf'];

let detectorPromise = null;

export function getDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      if ('BarcodeDetector' in window) {
        try {
          const supported = await window.BarcodeDetector.getSupportedFormats();
          if (supported.includes('ean_13')) return new window.BarcodeDetector({ formats: FORMATS.filter((f) => supported.includes(f)) });
        } catch {
          /* fall back to zxing */
        }
      }
      const [{ BarcodeDetector, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([import('barcode-detector/ponyfill'), import('zxing-wasm/reader/zxing_reader.wasm?url')]);
      prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } });
      return new BarcodeDetector({ formats: FORMATS });
    })().catch((e) => {
      detectorPromise = null;
      throw e;
    });
  }
  return detectorPromise;
}

// UPC-A codes are often stored as 13 digits with a leading 0.
export const normalizeCode = (raw = '') => {
  const d = String(raw).replace(/\D/g, '');
  return d.length === 12 ? `0${d}` : d;
};

export async function detectIn(source) {
  const detector = await getDetector();
  const found = await detector.detect(source);
  const hit = found.find((b) => /^\d{8,14}$/.test(b.rawValue)) || found[0];
  return hit ? hit.rawValue : null;
}

export async function detectInFile(file) {
  const bitmap = await createImageBitmap(file);
  try {
    return await detectIn(bitmap);
  } finally {
    bitmap.close?.();
  }
}

export async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('nocamera');
  return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
}

// A short beep when a code is read (iPhone web apps can't vibrate).
export function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 1320;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.13);
    setTimeout(() => ctx.close(), 300);
  } catch {
    /* sound is optional */
  }
}

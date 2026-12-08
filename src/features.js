// Real convolutions on the input photo, computed in the browser.
// Conv 1 uses hand-set kernels; conv 2 and the dense layers use seeded random
// (untrained) weights. Nothing here is faked: every texture is the arithmetic.

export const K1 = [
  { fr: 'Sobel horizontal', en: 'Horizontal Sobel', k: [-1, 0, 1, -2, 0, 2, -1, 0, 1] },
  { fr: 'Sobel vertical', en: 'Vertical Sobel', k: [-1, -2, -1, 0, 0, 0, 1, 2, 1] },
  { fr: 'Laplacien', en: 'Laplacian', k: [0, -1, 0, -1, 4, -1, 0, -1, 0] },
  { fr: 'Netteté', en: 'Sharpen', k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  { fr: 'Flou gaussien', en: 'Gaussian blur', k: [1, 2, 1, 2, 4, 2, 1, 2, 1].map((v) => v / 16) },
  { fr: 'Relief', en: 'Emboss', k: [-2, -1, 0, -1, 1, 1, 0, 1, 2] },
  { fr: 'Diagonale 45°', en: '45° diagonal', k: [0, 1, 2, -1, 0, 1, -2, -1, 0] },
  { fr: 'Diagonale 135°', en: '135° diagonal', k: [2, 1, 0, 1, 0, -1, 0, -1, -2] },
];

const SIZE = 224;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());

function conv3(src, w, h, k) {
  const ow = w - 2, oh = h - 2, out = new Float32Array(ow * oh);
  for (let y = 0; y < oh; y++)
    for (let x = 0; x < ow; x++) {
      let s = 0, i = 0;
      for (let ky = 0; ky < 3; ky++) {
        const row = (y + ky) * w + x;
        s += src[row] * k[i++] + src[row + 1] * k[i++] + src[row + 2] * k[i++];
      }
      out[y * ow + x] = s;
    }
  return out;
}

function maxPool(src, w, h) {
  const ow = w >> 1, oh = h >> 1, out = new Float32Array(ow * oh);
  for (let y = 0; y < oh; y++)
    for (let x = 0; x < ow; x++) {
      const a = 2 * y * w + 2 * x;
      out[y * ow + x] = Math.max(src[a], src[a + 1], src[a + w], src[a + w + 1]);
    }
  return out;
}

const relu = (a) => { for (let i = 0; i < a.length; i++) if (a[i] < 0) a[i] = 0; return a; };

// Scale by a high percentile so one hot pixel does not flatten the map.
function normalise(a) {
  const step = Math.max(1, Math.floor(a.length / 4000)), s = [];
  for (let i = 0; i < a.length; i += step) s.push(a[i]);
  s.sort((p, q) => p - q);
  const lo = s[Math.floor(s.length * 0.01)], hi = s[Math.floor(s.length * 0.995)] || 1;
  const span = hi - lo || 1, out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = Math.min(1, Math.max(0, (a[i] - lo) / span));
  return out;
}

// A four-stop ramp taken from the page tokens (paper, accent-2, accent, ink).
export function makeRamp(stops) {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * (stops.length - 1), j = Math.min(stops.length - 2, Math.floor(t)), f = t - j;
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = stops[j][c] + (stops[j + 1][c] - stops[j][c]) * f;
  }
  return lut;
}

function paint(values, w, h, lut) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), img = cx.createImageData(w, h);
  for (let i = 0; i < values.length; i++) {
    const v = Math.round(values[i] * 255) * 3;
    img.data[i * 4] = lut[v]; img.data[i * 4 + 1] = lut[v + 1]; img.data[i * 4 + 2] = lut[v + 2]; img.data[i * 4 + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  return cv;
}

export async function computeFeatures(src, ramp, duo) {
  const im = new Image();
  im.src = src;
  await im.decode();
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(im, 0, 0, SIZE, SIZE);
  const px = cx.getImageData(0, 0, SIZE, SIZE).data;
  const n = SIZE * SIZE, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), Y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    R[i] = px[i * 4] / 255; G[i] = px[i * 4 + 1] / 255; B[i] = px[i * 4 + 2] / 255;
    Y[i] = 0.299 * R[i] + 0.587 * G[i] + 0.114 * B[i];
  }

  // Input: the photograph as a duotone, then its three channels.
  const input = { photo: paint(Y, SIZE, SIZE, duo), channels: [R, G, B].map((c) => paint(c, SIZE, SIZE, ramp)) };

  // Conv 1: 8 kernels over the three channels (weights k x luminance coefficients), ReLU.
  const c1 = K1.map((f) => relu(conv3(Y, SIZE, SIZE, f.k)));
  const w1 = SIZE - 2;
  const p1 = c1.map((m) => maxPool(m, w1, w1));
  const wp1 = w1 >> 1;

  // Conv 2: 16 filters, each 3 x 3 x 8, He-initialised from a fixed seed, ReLU.
  const r = rng(20270101), std = Math.sqrt(2 / (9 * 8));
  const p1n = p1.map(normalise);
  const c2 = [];
  for (let o = 0; o < 16; o++) {
    const acc = new Float32Array((wp1 - 2) * (wp1 - 2));
    for (let c = 0; c < 8; c++) {
      const k = Array.from({ length: 9 }, () => gauss(r) * std);
      const part = conv3(p1n[c], wp1, wp1, k);
      for (let i = 0; i < acc.length; i++) acc[i] += part[i];
    }
    c2.push(relu(acc));
  }
  const w2 = wp1 - 2;
  const p2 = c2.map((m) => maxPool(m, w2, w2));
  const wp2 = w2 >> 1;

  // Flatten: a 2 x 2 average pool of each pooled map gives a vector of 64.
  const flat = [];
  p2.forEach((m) => {
    const half = wp2 >> 1;
    for (let qy = 0; qy < 2; qy++)
      for (let qx = 0; qx < 2; qx++) {
        let s = 0;
        for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) s += m[(qy * half + y) * wp2 + qx * half + x];
        flat.push(s / (half * half));
      }
  });
  const flatN = normalise(Float32Array.from(flat));

  // Dense 24 with ReLU, then a softmax over 5 outputs.
  const dense = new Float32Array(24);
  for (let j = 0; j < 24; j++) {
    let s = 0;
    for (let i = 0; i < 64; i++) s += (gauss(r) * Math.sqrt(2 / 64)) * (flatN[i] - 0.5);
    dense[j] = Math.max(0, s);
  }
  const denseN = normalise(dense);
  const logits = Array.from({ length: 5 }, () => { let s = 0; for (let j = 0; j < 24; j++) s += gauss(r) * 0.4 * denseN[j]; return s; });
  const mx = Math.max(...logits), ex = logits.map((v) => Math.exp(v - mx)), sum = ex.reduce((a, b) => a + b, 0);

  return {
    input,
    conv1: c1.map((m) => paint(normalise(m), w1, w1, ramp)),
    pool1: p1n.map((m) => paint(m, wp1, wp1, ramp)),
    conv2: c2.map((m) => paint(normalise(m), w2, w2, ramp)),
    pool2: p2.map((m) => paint(normalise(m), wp2, wp2, ramp)),
    flat: Array.from(flatN),
    dense: Array.from(denseN),
    out: ex.map((v) => v / sum),
    shapes: { input: SIZE, conv1: w1, pool1: wp1, conv2: w2, pool2: wp2 },
  };
}

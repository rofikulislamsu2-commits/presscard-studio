import type { ImageSegmenter } from '@mediapipe/tasks-vision';

export type BgRemoveEngine = 'fast' | 'studio';

export interface CutoutCropRect {
  cx: number;
  cy: number;
  cw: number;
  ch: number;
  fullW: number;
  fullH: number;
}

export interface BgRemoveResult {
  objectUrl: string;
  blob: Blob;
  method: 'studio-ai' | 'portrait-ai' | 'fallback';
  warning?: string;
  cropRect?: CutoutCropRect;
}

const MEDIAPIPE_WASM_JSDELIVR =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const MEDIAPIPE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';
const IMGLY_PUBLIC_PATH =
  'https://staticimgly.com/@imgly/background-removal-data/1.7.0/dist/';

let segmenterGpuPromise: Promise<ImageSegmenter> | null = null;
let segmenterCpuPromise: Promise<ImageSegmenter> | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = setTimeout(() => reject(new Error(`${label} timeout`)), ms);
    promise.then(
      (val) => {
        clearTimeout(id);
        resolve(val);
      },
      (err) => {
        clearTimeout(id);
        reject(err);
      }
    );
  });
}

async function loadVisionFileset() {
  const { FilesetResolver } = await import('@mediapipe/tasks-vision');
  // Prefer Google's official gstatic CDN (auto-resolved when no arg passed), fallback to jsDelivr
  try {
    return await withTimeout(FilesetResolver.forVisionTasks(), 20000, 'vision-gstatic');
  } catch {
    return await withTimeout(
      FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_JSDELIVR),
      25000,
      'vision-jsdelivr'
    );
  }
}

async function getSegmenter(delegate: 'GPU' | 'CPU'): Promise<ImageSegmenter> {
  const cache = delegate === 'GPU' ? segmenterGpuPromise : segmenterCpuPromise;
  if (cache) return cache;

  const p = (async () => {
    const { ImageSegmenter: SegmenterClass } = await import('@mediapipe/tasks-vision');
    const vision = await loadVisionFileset();
    return await SegmenterClass.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MEDIAPIPE_MODEL_URL,
        delegate,
      },
      runningMode: 'IMAGE',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
  })().catch((err) => {
    if (delegate === 'GPU') segmenterGpuPromise = null;
    else segmenterCpuPromise = null;
    throw err;
  });

  if (delegate === 'GPU') segmenterGpuPromise = p;
  else segmenterCpuPromise = p;
  return p;
}

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 16));
}

export function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('ছবিটি লোড করা যায়নি'));
    img.src = src;
  });
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a MediaPipe confidence mask for polarity & validity.
 * Returns { valid, shouldInvert, fgStrength }.
 */
function analyzeMask(
  raw: Float32Array,
  mW: number,
  mH: number
): { valid: boolean; shouldInvert: boolean; fgStrength: number } {
  let minV = 1;
  let maxV = 0;
  for (let i = 0; i < raw.length; i += 4) {
    const v = raw[i];
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  // Reject degenerate/flat masks (sometimes produced by broken WebGL delegates on mobile)
  if (maxV - minV < 0.25) {
    return { valid: false, shouldInvert: false, fgStrength: 0 };
  }

  let borderSum = 0;
  let borderCount = 0;
  for (let x = 0; x < mW; x += 2) {
    borderSum += raw[x];
    borderCount++;
  }
  for (let y = 0; y < Math.floor(mH * 0.45); y += 2) {
    borderSum += raw[y * mW] + raw[y * mW + (mW - 1)];
    borderCount += 2;
  }

  // Wide portrait region so slightly off-center speakers are always detected accurately
  let centerSum = 0;
  let centerCount = 0;
  let centerHighCount = 0;
  for (let y = Math.floor(mH * 0.16); y < Math.floor(mH * 0.94); y += 2) {
    for (let x = Math.floor(mW * 0.16); x < Math.floor(mW * 0.84); x += 2) {
      const v = raw[y * mW + x];
      centerSum += v;
      if (v > 0.5) centerHighCount++;
      centerCount++;
    }
  }

  const borderAvg = borderSum / Math.max(1, borderCount);
  const centerAvg = centerSum / Math.max(1, centerCount);
  const shouldInvert = borderAvg > centerAvg + 0.14;
  const fgStrength = shouldInvert ? 1 - centerAvg : centerAvg;
  const highRatio = shouldInvert
    ? 1 - centerHighCount / Math.max(1, centerCount)
    : centerHighCount / Math.max(1, centerCount);

  return {
    valid: fgStrength > 0.1 && highRatio > 0.08 && highRatio < 0.97,
    shouldInvert,
    fgStrength,
  };
}

/**
 * Connected-component filter on alpha channel:
 * keeps the dominant foreground subject (and any large connected region >= 12% of largest),
 * removing isolated floating background patches, specks, or stray wall chunks.
 */
export function removeFloatingIslands(
  canvas: HTMLCanvasElement,
  alphaThreshold = 36,
  minRelativeRatio = 0.14
): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Work at max 320px for instant (<15ms) mobile performance, then mask back cleanly
  const scale = Math.min(1, 320 / Math.max(w, h));
  const sw = Math.max(16, Math.round(w * scale));
  const sh = Math.max(16, Math.round(h * scale));

  const small = new Uint8Array(sw * sh);
  for (let sy = 0; sy < sh; sy++) {
    const oy = Math.min(h - 1, Math.floor(sy / scale));
    for (let sx = 0; sx < sw; sx++) {
      const ox = Math.min(w - 1, Math.floor(sx / scale));
      small[sy * sw + sx] = data[(oy * w + ox) * 4 + 3] > alphaThreshold ? 1 : 0;
    }
  }

  const labels = new Int32Array(sw * sh);
  const areas: number[] = [0];
  const touchesBottom: boolean[] = [false];
  const queue = new Int32Array(sw * sh);
  let nextLabel = 1;

  for (let i = 0; i < sw * sh; i++) {
    if (small[i] === 0 || labels[i] !== 0) continue;
    const label = nextLabel++;
    let head = 0;
    let tail = 0;
    let area = 0;
    let bottom = false;
    queue[tail++] = i;
    labels[i] = label;

    while (head < tail) {
      const curr = queue[head++];
      area++;
      const cx = curr % sw;
      const cy = (curr - cx) / sw;
      if (cy >= sh - 4) bottom = true;

      if (cx > 0 && small[curr - 1] && !labels[curr - 1]) {
        labels[curr - 1] = label;
        queue[tail++] = curr - 1;
      }
      if (cx < sw - 1 && small[curr + 1] && !labels[curr + 1]) {
        labels[curr + 1] = label;
        queue[tail++] = curr + 1;
      }
      if (cy > 0 && small[curr - sw] && !labels[curr - sw]) {
        labels[curr - sw] = label;
        queue[tail++] = curr - sw;
      }
      if (cy < sh - 1 && small[curr + sw] && !labels[curr + sw]) {
        labels[curr + sw] = label;
        queue[tail++] = curr + sw;
      }
    }
    areas[label] = area;
    touchesBottom[label] = bottom;
  }

  if (nextLabel <= 2) return; // Only 0 or 1 component, nothing to clean

  // Pick main subject: prefer large component that touches the bottom edge (typical portrait)
  let mainLabel = 1;
  let bestScore = -1;
  for (let l = 1; l < nextLabel; l++) {
    const score = areas[l] * (touchesBottom[l] ? 1.5 : 1.0);
    if (score > bestScore) {
      bestScore = score;
      mainLabel = l;
    }
  }
  const mainArea = areas[mainLabel];

  const keep = new Uint8Array(nextLabel);
  for (let l = 1; l < nextLabel; l++) {
    const reqRatio = touchesBottom[l] ? minRelativeRatio : Math.max(0.35, minRelativeRatio);
    if (l === mainLabel || areas[l] >= mainArea * reqRatio) {
      keep[l] = 1;
    }
  }

  // Dilate kept small mask by 2px so real anti-aliased edge fringes are preserved
  const keepDilated = new Uint8Array(sw * sh);
  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      let ok = 0;
      for (let dy = -2; dy <= 2 && !ok; dy++) {
        const ny = sy + dy;
        if (ny < 0 || ny >= sh) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = sx + dx;
          if (nx < 0 || nx >= sw) continue;
          const lbl = labels[ny * sw + nx];
          if (lbl > 0 && keep[lbl]) {
            ok = 1;
            break;
          }
        }
      }
      keepDilated[sy * sw + sx] = ok;
    }
  }

  for (let y = 0; y < h; y++) {
    const sy = Math.min(sh - 1, Math.floor(y * scale));
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const sx = Math.min(sw - 1, Math.floor(x * scale));
      if (!keepDilated[sy * sw + sx]) {
        data[(row + x) * 4 + 3] = 0;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Edge-aware joint bilateral alpha refinement on the mask:
 * snaps blurry low-res segmentation edges to crisp hair, ear, and collar boundaries
 * while killing isolated background halo color bleeding.
 */
function refineMaskEdgeAware(
  srcCanvas: HTMLCanvasElement,
  maskRaw: Float32Array,
  mW: number,
  mH: number,
  shouldInvert: boolean
): HTMLCanvasElement {
  const outW = srcCanvas.width;
  const outH = srcCanvas.height;

  // Work at max 512px for fast, silky edge refinement on mobile
  const rScale = Math.min(1, 512 / Math.max(outW, outH));
  const rw = Math.max(64, Math.round(outW * rScale));
  const rh = Math.max(64, Math.round(outH * rScale));

  const guideCanvas = document.createElement('canvas');
  guideCanvas.width = rw;
  guideCanvas.height = rh;
  const gCtx = guideCanvas.getContext('2d', { willReadFrequently: true });
  if (!gCtx) {
    const fallback = document.createElement('canvas');
    fallback.width = mW;
    fallback.height = mH;
    return fallback;
  }
  gCtx.imageSmoothingEnabled = true;
  gCtx.imageSmoothingQuality = 'high';
  gCtx.drawImage(srcCanvas, 0, 0, rw, rh);
  const gData = gCtx.getImageData(0, 0, rw, rh).data;

  // Bilinear sample raw confidence mask to (rw, rh)
  const alphaFloat = new Float32Array(rw * rh);
  for (let y = 0; y < rh; y++) {
    const my = (y / (rh - 1)) * (mH - 1);
    const y0 = Math.floor(my);
    const y1 = Math.min(mH - 1, y0 + 1);
    const fy = my - y0;
    for (let x = 0; x < rw; x++) {
      const mx = (x / (rw - 1)) * (mW - 1);
      const x0 = Math.floor(mx);
      const x1 = Math.min(mW - 1, x0 + 1);
      const fx = mx - x0;

      const v00 = maskRaw[y0 * mW + x0];
      const v10 = maskRaw[y0 * mW + x1];
      const v01 = maskRaw[y1 * mW + x0];
      const v11 = maskRaw[y1 * mW + x1];
      const top = v00 + (v10 - v00) * fx;
      const bot = v01 + (v11 - v01) * fx;
      let val = top + (bot - top) * fy;
      if (shouldInvert) val = 1 - val;
      alphaFloat[y * rw + x] = val;
    }
  }

  // Only run bilateral filter along the transition band (0.04 < a < 0.96) for speed!
  const refined = new Float32Array(alphaFloat);
  const radius = 2;
  const invColorSigmaSq = 1 / (2 * 26 * 26);

  for (let y = radius; y < rh - radius; y++) {
    for (let x = radius; x < rw - radius; x++) {
      const idx = y * rw + x;
      const a = alphaFloat[idx];
      if (a <= 0.03 || a >= 0.97) continue;

      const p = idx * 4;
      const cr = gData[p];
      const cg = gData[p + 1];
      const cb = gData[p + 2];

      let sumW = 0;
      let sumA = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = y + dy;
        const nRow = ny * rw;
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          const nIdx = nRow + nx;
          const np = nIdx * 4;
          const dr = gData[np] - cr;
          const dg = gData[np + 1] - cg;
          const db = gData[np + 2] - cb;
          const colorDistSq = dr * dr + dg * dg + db * db;
          const spatialW = 1 / (1 + (dx * dx + dy * dy) * 0.25);
          const wt = spatialW * Math.exp(-colorDistSq * invColorSigmaSq);
          sumW += wt;
          sumA += wt * alphaFloat[nIdx];
        }
      }
      refined[idx] = sumW > 0 ? sumA / sumW : a;
    }
  }

  const out = document.createElement('canvas');
  out.width = rw;
  out.height = rh;
  const oCtx = out.getContext('2d');
  if (!oCtx) return out;
  const oImg = oCtx.createImageData(rw, rh);
  const od = oImg.data;
  for (let i = 0; i < rw * rh; i++) {
    // Tighter transition removes pale wall halos behind hair/ears cleanly
    const a = Math.round(smoothstep(0.38, 0.72, refined[i]) * 255);
    const p = i * 4;
    od[p] = 255;
    od[p + 1] = 255;
    od[p + 2] = 255;
    od[p + 3] = a;
  }
  oCtx.putImageData(oImg, 0, 0);
  return out;
}

/**
 * Lightly defringes semi-transparent perimeter pixels toward neighboring solid foreground RGB
 * to eliminate white/beige/grey halo outlines on light & dark cards.
 */
function defringeEdges(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const copy = new Uint8ClampedArray(data);

  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = (row + x) * 4;
      const a = copy[i + 3];
      if (a <= 8 || a >= 235) continue;

      let sr = 0;
      let sg = 0;
      let sb = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const ni = ((y + dy) * w + (x + dx)) * 4;
          if (copy[ni + 3] >= 220) {
            sr += copy[ni];
            sg += copy[ni + 1];
            sb += copy[ni + 2];
            count++;
          }
        }
      }
      if (count > 0) {
        const blend = 1 - a / 255;
        data[i] = Math.round(copy[i] * (1 - blend) + (sr / count) * blend);
        data[i + 1] = Math.round(copy[i + 1] * (1 - blend) + (sg / count) * blend);
        data[i + 2] = Math.round(copy[i + 2] * (1 - blend) + (sb / count) * blend);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Fallback flood-fill background remover for solid/uniform backdrops or offline mode.
 */
function smartCornerFloodFill(canvas: HTMLCanvasElement, tolerance = 44): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample multiple border points and pick median-ish color
  const samples: [number, number, number][] = [];
  const stepX = Math.max(4, Math.floor(w / 10));
  for (let x = 2; x < w - 2; x += stepX) {
    const i = (2 * w + x) * 4;
    samples.push([data[i], data[i + 1], data[i + 2]]);
  }
  const sr = samples.reduce((s, c) => s + c[0], 0) / Math.max(1, samples.length);
  const sg = samples.reduce((s, c) => s + c[1], 0) / Math.max(1, samples.length);
  const sb = samples.reduce((s, c) => s + c[2], 0) / Math.max(1, samples.length);

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const push = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) push(x, 0);
  for (let y = 0; y < h * 0.85; y++) {
    push(0, y);
    push(w - 1, y);
  }

  const tolSq = tolerance * tolerance * 3;
  const softTolSq = (tolerance + 26) * (tolerance + 26) * 3;

  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    const dr = data[p] - sr;
    const dg = data[p + 1] - sg;
    const db = data[p + 2] - sb;
    const distSq = dr * dr + dg * dg + db * db;

    if (distSq <= tolSq) {
      data[p + 3] = 0;
      const x = idx % w;
      const y = (idx - x) / w;
      push(x + 1, y);
      push(x - 1, y);
      push(x, y + 1);
      push(x, y - 1);
    } else if (distSq <= softTolSq) {
      const alphaFactor = (distSq - tolSq) / (softTolSq - tolSq);
      data[p + 3] = Math.min(data[p + 3], Math.round(alphaFactor * 255));
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Crops excess transparent padding around the cutout portrait while keeping
 * balanced air on sides/top and touching the bottom edge cleanly.
 */
export function trimTransparentBoundsWithRect(
  canvas: HTMLCanvasElement
): { canvas: HTMLCanvasElement; cropRect: CutoutCropRect } {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  if (!ctx) {
    return { canvas, cropRect: { cx: 0, cy: 0, cw: w, ch: h, fullW: w, fullH: h } };
  }
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y += 2) {
    const row = y * w * 4;
    for (let x = 0; x < w; x += 2) {
      if (data[row + x * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found || maxX <= minX + 10 || maxY <= minY + 10) {
    return { canvas, cropRect: { cx: 0, cy: 0, cw: w, ch: h, fullW: w, fullH: h } };
  }

  const padX = Math.round((maxX - minX) * 0.035);
  const padTop = Math.round((maxY - minY) * 0.035);
  const cx = Math.max(0, minX - padX);
  const cy = Math.max(0, minY - padTop);
  const cw = Math.min(w - cx, maxX - minX + padX * 2);
  const ch = Math.min(h - cy, maxY - minY + padTop);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const octx = out.getContext('2d');
  if (!octx) {
    return { canvas, cropRect: { cx: 0, cy: 0, cw: w, ch: h, fullW: w, fullH: h } };
  }
  octx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
  return { canvas: out, cropRect: { cx, cy, cw, ch, fullW: w, fullH: h } };
}

export function trimTransparentBounds(canvas: HTMLCanvasElement): HTMLCanvasElement {
  return trimTransparentBoundsWithRect(canvas).canvas;
}

/**
 * Attempts MediaPipe Selfie Segmenter on a specific delegate ('GPU' or 'CPU')
 * and applies edge-aware bilateral refinement + connected-component cleanup.
 */
async function runMediaPipeCutout(
  workCanvas: HTMLCanvasElement,
  infCanvas: HTMLCanvasElement,
  delegate: 'GPU' | 'CPU',
  onProgress?: (percent: number, stage: string) => void
): Promise<boolean> {
  onProgress?.(delegate === 'GPU' ? 28 : 42, 'এআই মডেল চালু হচ্ছে...');
  await yieldFrame();

  const segmenter = await withTimeout(getSegmenter(delegate), 45000, `mp-${delegate}`);

  onProgress?.(62, 'মানুষ ও ব্যাকগ্রাউন্ড আলাদা করা হচ্ছে...');
  await yieldFrame();

  const segResult = segmenter.segment(infCanvas);
  const mask = segResult.confidenceMasks?.[0];
  let applied = false;

  if (mask) {
    const mW = mask.width;
    const mH = mask.height;
    const raw = mask.getAsFloat32Array();
    const analysis = analyzeMask(raw, mW, mH);

    if (analysis.valid) {
      onProgress?.(78, 'চুল ও প্রান্ত নিখুঁত করা হচ্ছে...');
      await yieldFrame();

      const refinedMask = refineMaskEdgeAware(
        workCanvas,
        raw,
        mW,
        mH,
        analysis.shouldInvert
      );

      const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
      if (workCtx) {
        workCtx.globalCompositeOperation = 'destination-in';
        workCtx.imageSmoothingEnabled = true;
        workCtx.imageSmoothingQuality = 'high';
        workCtx.drawImage(refinedMask, 0, 0, workCanvas.width, workCanvas.height);
        workCtx.globalCompositeOperation = 'source-over';
        applied = true;
      }
    }
    mask.close?.();
  }
  segResult.close?.();
  return applied;
}

/**
 * High-precision Studio AI mode powered by IS-Net quint8 (~42 MB, cached in browser)
 * running off the main thread in a Web Worker so mobile Chrome never hangs.
 */
async function runStudioAICutout(
  workCanvas: HTMLCanvasElement,
  onProgress?: (percent: number, stage: string) => void
): Promise<boolean> {
  const inputBlob = await new Promise<Blob | null>((resolve) =>
    workCanvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
  );
  if (!inputBlob) return false;

  const { removeBackground } = await import('@imgly/background-removal');

  const progressHandler = (key: string, current: number, total: number) => {
    const frac = total > 0 ? Math.min(1, current / total) : 0;
    if (key.includes('fetch')) {
      const pct = Math.round(12 + frac * 55);
      onProgress?.(pct, `নিখুঁত AI মডেল লোড হচ্ছে (${Math.round(frac * 100)}%)...`);
    } else if (key.includes('compute')) {
      const pct = Math.round(68 + frac * 22);
      onProgress?.(pct, 'নিখুঁত কাটআউট তৈরি হচ্ছে...');
    }
  };

  let outBlob: Blob | null = null;
  try {
    outBlob = await removeBackground(inputBlob, {
      publicPath: IMGLY_PUBLIC_PATH,
      model: 'isnet_quint8',
      device: 'gpu',
      proxyToWorker: true,
      output: { format: 'image/png', quality: 0.96 },
      progress: progressHandler,
    });
  } catch {
    outBlob = await removeBackground(inputBlob, {
      publicPath: IMGLY_PUBLIC_PATH,
      model: 'isnet_quint8',
      device: 'cpu',
      proxyToWorker: true,
      output: { format: 'image/png', quality: 0.96 },
      progress: progressHandler,
    });
  }

  if (!outBlob) return false;
  const url = URL.createObjectURL(outBlob);
  try {
    const outImg = await loadImg(url);
    const ctx = workCanvas.getContext('2d');
    if (!ctx) return false;
    ctx.clearRect(0, 0, workCanvas.width, workCanvas.height);
    ctx.drawImage(outImg, 0, 0, workCanvas.width, workCanvas.height);
    return true;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Dual-engine client-side background removal:
 * - 'fast': Upgraded MediaPipe Selfie Segmenter + bilateral edge refinement + island removal
 * - 'studio': High-precision IS-Net (quint8, Web Worker) for crisp hair, mics & complex press scenes
 */
export async function removeImageBackground(
  imageSrc: string,
  onProgress?: (percent: number, stage: string) => void,
  engine: BgRemoveEngine = 'fast'
): Promise<BgRemoveResult> {
  onProgress?.(8, 'ছবি প্রস্তুত হচ্ছে...');
  await yieldFrame();

  const img = await loadImg(imageSrc);
  const origW = img.naturalWidth || 1000;
  const origH = img.naturalHeight || 1000;

  const maxWorkDim = engine === 'studio' ? 1400 : 1280;
  const workScale = Math.min(1, maxWorkDim / Math.max(origW, origH));
  const outW = Math.max(64, Math.round(origW * workScale));
  const outH = Math.max(64, Math.round(origH * workScale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = outW;
  workCanvas.height = outH;
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!workCtx) throw new Error('ক্যানভাস তৈরি করা যায়নি');
  workCtx.imageSmoothingEnabled = true;
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(img, 0, 0, outW, outH);

  let method: BgRemoveResult['method'] = 'fallback';
  let warning: string | undefined;

  if (engine === 'studio') {
    try {
      const ok = await runStudioAICutout(workCanvas, onProgress);
      if (ok) {
        method = 'studio-ai';
      } else {
        warning = 'নিখুঁত AI মডেল সম্পন্ন হয়নি, দ্রুত পোর্ট্রেট AI দিয়ে চেষ্টা করা হচ্ছে।';
      }
    } catch (err) {
      console.warn('Studio AI background removal failed:', err);
      warning = 'নিখুঁত AI লোড হয়নি (ইন্টারনেট বা মেমোরি সমস্যা)। দ্রুত AI ব্যবহার করা হলো।';
    }
  }

  // Run upgraded MediaPipe pipeline for 'fast' mode OR if 'studio' failed
  if (method === 'fallback') {
    const infScale = Math.min(1, 512 / Math.max(outW, outH));
    const infW = Math.max(64, Math.round(outW * infScale));
    const infH = Math.max(64, Math.round(outH * infScale));
    const infCanvas = document.createElement('canvas');
    infCanvas.width = infW;
    infCanvas.height = infH;
    const infCtx = infCanvas.getContext('2d');
    if (infCtx) infCtx.drawImage(img, 0, 0, infW, infH);

    // Try GPU first, then automatically fall back to CPU delegate on mobile quirks
    try {
      const gpuOk = await runMediaPipeCutout(workCanvas, infCanvas, 'GPU', onProgress);
      if (gpuOk) method = 'portrait-ai';
    } catch (err) {
      console.warn('MediaPipe GPU failed, retrying CPU:', err);
    }

    if (method === 'fallback') {
      try {
        // Restore original image before retrying CPU in case GPU wrote anything partial
        workCtx.clearRect(0, 0, outW, outH);
        workCtx.drawImage(img, 0, 0, outW, outH);
        const cpuOk = await runMediaPipeCutout(workCanvas, infCanvas, 'CPU', onProgress);
        if (cpuOk) method = 'portrait-ai';
      } catch (err) {
        console.warn('MediaPipe CPU failed:', err);
        warning =
          'ইন্টারনেট থেকে AI মডেল লোড হয়নি। বেসিক কাটআউট দেওয়া হয়েছে—‘ব্রাশ দিয়ে ঠিক করুন’ বাটন দিয়ে সহজেই নিখুঁত করতে পারবেন।';
      }
    }
  }

  // Last-resort offline fallback
  if (method === 'fallback') {
    onProgress?.(78, 'বেসিক ব্যাকগ্রাউন্ড ক্লিন করা হচ্ছে...');
    await yieldFrame();
    workCtx.clearRect(0, 0, outW, outH);
    workCtx.drawImage(img, 0, 0, outW, outH);
    smartCornerFloodFill(workCanvas, 44);
    if (!warning) {
      warning =
        'বেসিক কাটআউট করা হয়েছে। কোনো অংশ থেকে গেলে ‘ব্রাশ দিয়ে ঠিক করুন’ দিয়ে এক টানে মুছে দিন।';
    }
  }

  onProgress?.(88, 'ভাসমান অংশ ও প্রান্ত পরিষ্কার হচ্ছে...');
  await yieldFrame();

  // Remove isolated floating patches & specks cleanly (biggest cause of messy cutouts!)
  removeFloatingIslands(workCanvas, 34, 0.14);
  defringeEdges(workCanvas);

  onProgress?.(95, 'কাটআউট ফিনিশিং চলছে...');
  await yieldFrame();

  const { canvas: finalCanvas, cropRect } = trimTransparentBoundsWithRect(workCanvas);

  const blob = await new Promise<Blob | null>((resolve) =>
    finalCanvas.toBlob((b) => resolve(b), 'image/png', 0.96)
  );
  if (!blob) throw new Error('ব্যাকগ্রাউন্ড রিমুভড ছবি সংরক্ষণ করা যায়নি');

  onProgress?.(100, 'সম্পন্ন!');
  return { objectUrl: URL.createObjectURL(blob), blob, method, warning, cropRect };
}

/**
 * One-click client-side HD Photo Enhancer:
 * - High-quality upscale up to 2048px (preserves aspect ratio & alpha channel)
 * - Balanced unsharp-mask edge sharpening
 * - Subtle editorial micro-contrast & natural vibrance boost
 */
export async function enhanceImageHD(imageSrc: string): Promise<string> {
  const img = await loadImg(imageSrc);
  const srcW = img.naturalWidth || 1000;
  const srcH = img.naturalHeight || 1000;
  const maxDim = 2048;

  let targetScale = 1;
  if (Math.max(srcW, srcH) < 1200) {
    targetScale = Math.min(2, maxDim / Math.max(srcW, srcH));
  } else if (Math.max(srcW, srcH) > maxDim) {
    targetScale = maxDim / Math.max(srcW, srcH);
  }

  const outW = Math.round(srcW * targetScale);
  const outH = Math.round(srcH * targetScale);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('ক্যানভাস প্রস্তুত হয়নি');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, outW, outH);

  const imgData = ctx.getImageData(0, 0, outW, outH);
  const src = new Uint8ClampedArray(imgData.data);
  const dst = imgData.data;

  const sharpenStrength = 0.44;
  const contrastFactor = 1.07;
  const vibranceBoost = 1.1;

  for (let y = 1; y < outH - 1; y++) {
    const rowOff = y * outW;
    for (let x = 1; x < outW - 1; x++) {
      const i = (rowOff + x) * 4;
      const a = src[i + 3];
      if (a === 0) continue;

      const top = i - outW * 4;
      const bot = i + outW * 4;
      const lft = i - 4;
      const rgt = i + 4;

      let r = src[i] + sharpenStrength * (4 * src[i] - src[top] - src[bot] - src[lft] - src[rgt]);
      let g =
        src[i + 1] +
        sharpenStrength * (4 * src[i + 1] - src[top + 1] - src[bot + 1] - src[lft + 1] - src[rgt + 1]);
      let b =
        src[i + 2] +
        sharpenStrength * (4 * src[i + 2] - src[top + 2] - src[bot + 2] - src[lft + 2] - src[rgt + 2]);

      r = (r - 128) * contrastFactor + 128;
      g = (g - 128) * contrastFactor + 128;
      b = (b - 128) * contrastFactor + 128;

      const avg = (r + g + b) / 3;
      r = avg + (r - avg) * vibranceBoost;
      g = avg + (g - avg) * vibranceBoost;
      b = avg + (b - avg) * vibranceBoost;

      dst[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      dst[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      dst[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      dst[i + 3] = a;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const outBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 0.96)
  );
  if (!outBlob) throw new Error('হাই কোয়ালিটি ছবি তৈরি করা যায়নি');
  return URL.createObjectURL(outBlob);
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  Paintbrush,
  RotateCcw,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import {
  CutoutCropRect,
  loadImg,
  trimTransparentBoundsWithRect,
} from '../utils/imageTools';

type BrushTool = 'erase' | 'restore' | 'magic';

interface CutoutRefineModalProps {
  open: boolean;
  currentImageUrl: string;
  originalImageUrl: string | null;
  cropRect: CutoutCropRect | null;
  onApply: (newUrl: string, nextCropRect: CutoutCropRect | null) => void;
  onClose: () => void;
}

const CHECKER_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, #E2E6EC 25%, transparent 25%), linear-gradient(-45deg, #E2E6EC 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #E2E6EC 75%), linear-gradient(-45deg, transparent 75%, #E2E6EC 75%)',
  backgroundSize: '20px 20px',
  backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
  backgroundColor: '#F8F9FB',
};

export const CutoutRefineModal: React.FC<CutoutRefineModalProps> = ({
  open,
  currentImageUrl,
  originalImageUrl,
  cropRect,
  onApply,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const initialSnapshotRef = useRef<ImageData | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const [tool, setTool] = useState<BrushTool>('erase');
  const [brushSize, setBrushSize] = useState(36);
  const [magicTol, setMagicTol] = useState(34);
  const [canUndo, setCanUndo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 800, h: 800 });
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  const hasRestoreSource = Boolean(originalImageUrl);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    historyRef.current = [];
    setCanUndo(false);

    (async () => {
      try {
        const curImg = await loadImg(currentImageUrl);
        if (!active) return;

        const cw = curImg.naturalWidth || 800;
        const ch = curImg.naturalHeight || 800;
        const scale = Math.min(1, 1000 / Math.max(cw, ch));
        const w = Math.max(64, Math.round(cw * scale));
        const h = Math.max(64, Math.round(ch * scale));

        setCanvasSize({ w, h });

        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(curImg, 0, 0, w, h);
        initialSnapshotRef.current = ctx.getImageData(0, 0, w, h);

        // Prepare pixel-aligned original image canvas for Restore tool
        if (originalImageUrl) {
          const origImg = await loadImg(originalImageUrl);
          if (!active) return;
          const origCanvas = document.createElement('canvas');
          origCanvas.width = w;
          origCanvas.height = h;
          const oCtx = origCanvas.getContext('2d', { willReadFrequently: true });
          if (oCtx) {
            if (cropRect && cropRect.cw > 0 && cropRect.ch > 0 && cropRect.fullW > 0 && cropRect.fullH > 0) {
              const natW = origImg.naturalWidth || cropRect.fullW;
              const natH = origImg.naturalHeight || cropRect.fullH;
              const sx = (cropRect.cx / cropRect.fullW) * natW;
              const sy = (cropRect.cy / cropRect.fullH) * natH;
              const sw = (cropRect.cw / cropRect.fullW) * natW;
              const sh = (cropRect.ch / cropRect.fullH) * natH;
              oCtx.drawImage(origImg, sx, sy, sw, sh, 0, 0, w, h);
            } else {
              oCtx.drawImage(origImg, 0, 0, w, h);
            }
            originalCanvasRef.current = origCanvas;
          }
        } else {
          originalCanvasRef.current = null;
        }
      } catch {
        // Ignore load errors gracefully
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [open, currentImageUrl, originalImageUrl, cropRect]);

  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current.push(snap);
    if (historyRef.current.length > 10) {
      historyRef.current.shift();
    }
    setCanUndo(true);
  }, []);

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length === 0) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const prev = historyRef.current.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
    setCanUndo(historyRef.current.length > 0);
  };

  const handleReset = () => {
    const canvas = canvasRef.current;
    const snap = initialSnapshotRef.current;
    if (!canvas || !snap) return;
    pushHistory();
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.putImageData(snap, 0, 0);
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const applyBrushDab = (x: number, y: number, activeTool: BrushTool) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const r = Math.max(4, Math.round((brushSize / 2) * (canvas.width / 520)));

    if (activeTool === 'erase') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const grad = ctx.createRadialGradient(x, y, r * 0.45, x, y, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (activeTool === 'restore' && originalCanvasRef.current) {
      const oCanvas = originalCanvasRef.current;
      const oCtx = oCanvas.getContext('2d', { willReadFrequently: true });
      if (!oCtx) return;

      // Composite feathered patch from aligned original photo
      const patch = document.createElement('canvas');
      patch.width = r * 2 + 2;
      patch.height = r * 2 + 2;
      const pCtx = patch.getContext('2d');
      if (!pCtx) return;
      pCtx.drawImage(
        oCanvas,
        x - r - 1,
        y - r - 1,
        patch.width,
        patch.height,
        0,
        0,
        patch.width,
        patch.height
      );
      pCtx.globalCompositeOperation = 'destination-in';
      const grad = pCtx.createRadialGradient(r + 1, r + 1, r * 0.45, r + 1, r + 1, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      pCtx.fillStyle = grad;
      pCtx.beginPath();
      pCtx.arc(r + 1, r + 1, r, 0, Math.PI * 2);
      pCtx.fill();

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(patch, x - r - 1, y - r - 1);
      ctx.restore();
    }
  };

  const applyStrokeSegment = (
    p0: { x: number; y: number },
    p1: { x: number; y: number },
    activeTool: BrushTool
  ) => {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(2, brushSize * 0.16);
    const steps = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      applyBrushDab(p0.x + dx * t, p0.y + dy * t, activeTool);
    }
  };

  /**
   * One-tap Magic Eraser: flood-removes connected pixels similar to the tapped pixel
   * with soft edge feathering — perfect for deleting stray grey boxes or beige wall bars.
   */
  const applyMagicTapErase = (tx: number, ty: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const sx = Math.max(0, Math.min(w - 1, Math.round(tx)));
    const sy = Math.max(0, Math.min(h - 1, Math.round(ty)));

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const seedIdx = (sy * w + sx) * 4;
    if (data[seedIdx + 3] < 12) return;

    const sr = data[seedIdx];
    const sg = data[seedIdx + 1];
    const sb = data[seedIdx + 2];
    const tolSq = magicTol * magicTol * 3;
    const softTolSq = (magicTol + 20) * (magicTol + 20) * 3;

    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;
    const start = sy * w + sx;
    visited[start] = 1;
    queue[tail++] = start;

    while (head < tail) {
      const idx = queue[head++];
      const p = idx * 4;
      if (data[p + 3] === 0) continue;

      const dr = data[p] - sr;
      const dg = data[p + 1] - sg;
      const db = data[p + 2] - sb;
      const distSq = dr * dr + dg * dg + db * db;

      if (distSq <= tolSq) {
        data[p + 3] = 0;
        const x = idx % w;
        const y = (idx - x) / w;
        if (x > 0 && !visited[idx - 1]) {
          visited[idx - 1] = 1;
          queue[tail++] = idx - 1;
        }
        if (x < w - 1 && !visited[idx + 1]) {
          visited[idx + 1] = 1;
          queue[tail++] = idx + 1;
        }
        if (y > 0 && !visited[idx - w]) {
          visited[idx - w] = 1;
          queue[tail++] = idx - w;
        }
        if (y < h - 1 && !visited[idx + w]) {
          visited[idx + w] = 1;
          queue[tail++] = idx + w;
        }
      } else if (distSq <= softTolSq) {
        const factor = (distSq - tolSq) / (softTolSq - tolSq);
        data[p + 3] = Math.min(data[p + 3], Math.round(factor * 255));
      }
    }

    ctx.putImageData(imgData, 0, 0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (loading) return;
    const pt = getCanvasPoint(e);
    if (!pt) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    pushHistory();

    if (tool === 'magic') {
      applyMagicTapErase(pt.x, pt.y);
      return;
    }

    drawingRef.current = true;
    lastPtRef.current = pt;
    applyBrushDab(pt.x, pt.y, tool);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (pt) setCursorPos({ x: e.clientX, y: e.clientY });
    if (!drawingRef.current || !pt || tool === 'magic') return;
    e.preventDefault();
    if (lastPtRef.current) {
      applyStrokeSegment(lastPtRef.current, pt, tool);
    } else {
      applyBrushDab(pt.x, pt.y, tool);
    }
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleApply = async () => {
    const canvas = canvasRef.current;
    if (!canvas || saving) return;
    setSaving(true);
    try {
      const { canvas: trimmed, cropRect: sub } = trimTransparentBoundsWithRect(canvas);
      let nextCropRect: CutoutCropRect | null = sub;
      if (cropRect && cropRect.fullW > 0 && cropRect.fullH > 0) {
        const rx = cropRect.cw / sub.fullW;
        const ry = cropRect.ch / sub.fullH;
        nextCropRect = {
          cx: cropRect.cx + sub.cx * rx,
          cy: cropRect.cy + sub.cy * ry,
          cw: sub.cw * rx,
          ch: sub.ch * ry,
          fullW: cropRect.fullW,
          fullH: cropRect.fullH,
        };
      }
      const blob = await new Promise<Blob | null>((resolve) =>
        trimmed.toBlob((b) => resolve(b), 'image/png', 0.96)
      );
      if (blob) {
        onApply(URL.createObjectURL(blob), nextCropRect);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#111318]/92 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="কাটআউট ব্রাশ এডিটর"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#171A21] px-4 py-3 text-white">
        <div className="min-w-0">
          <h2 className="truncate text-[14px] font-semibold">কাটআউট নিখুঁত করুন</h2>
          <p className="truncate text-[11px] text-[#A4ABB8]">
            {tool === 'magic'
              ? 'যে রঙের অবাঞ্ছিত অংশ মুছতে চান তার ওপর ট্যাপ করুন'
              : tool === 'erase'
              ? 'আঙুল বা মাউস ঘষে অবাঞ্ছিত অংশ মুছে ফেলুন'
              : 'মুছে যাওয়া অংশে ঘষে মূল ছবি ফিরিয়ে আনুন'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-white/10 disabled:opacity-35"
            title="আগের অবস্থায় ফিরুন"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">আনডু</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-white/10"
            title="রিসেট করুন"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">রিসেট</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#B8C0CE] hover:bg-white/10 hover:text-white"
            aria-label="বন্ধ করুন"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
        <div
          className="relative max-h-full max-w-full overflow-hidden rounded-md shadow-2xl ring-1 ring-white/20"
          style={CHECKER_BG_STYLE}
        >
          <canvas
            ref={canvasRef}
            width={canvasSize.w}
            height={canvasSize.h}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => {
              handlePointerUp();
              setCursorPos(null);
            }}
            className={`block max-h-[62vh] max-w-[92vw] touch-none select-none ${
              tool === 'magic' ? 'cursor-crosshair' : 'cursor-none'
            }`}
          />
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-[13px] font-medium text-white">
              ছবি লোড হচ্ছে...
            </div>
          )}
        </div>

        {/* Custom desktop cursor preview */}
        {cursorPos && tool !== 'magic' && (
          <div
            className="pointer-events-none fixed z-50 hidden -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-sm sm:block"
            style={{
              left: cursorPos.x,
              top: cursorPos.y,
              width: Math.max(12, brushSize),
              height: Math.max(12, brushSize),
              borderColor: tool === 'erase' ? '#EF4444' : '#10B981',
              backgroundColor:
                tool === 'erase' ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.16)',
            }}
          />
        )}
      </div>

      {/* Bottom Toolbar */}
      <div className="border-t border-white/10 bg-[#171A21] px-4 py-3 text-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          {/* Tool buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTool('erase')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold transition ${
                tool === 'erase'
                  ? 'bg-[#B91C1C] text-white'
                  : 'bg-white/10 text-[#D7DCE5] hover:bg-white/15'
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              মুছুন
            </button>
            <button
              type="button"
              onClick={() => setTool('magic')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold transition ${
                tool === 'magic'
                  ? 'bg-[#B91C1C] text-white'
                  : 'bg-white/10 text-[#D7DCE5] hover:bg-white/15'
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
              রঙ মুছুন
            </button>
            <button
              type="button"
              onClick={() => setTool('restore')}
              disabled={!hasRestoreSource}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold transition disabled:opacity-35 ${
                tool === 'restore'
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-white/10 text-[#D7DCE5] hover:bg-white/15'
              }`}
            >
              <Paintbrush className="h-3.5 w-3.5" />
              ফেরান
            </button>
          </div>

          {/* Size / Tolerance Slider */}
          <div className="flex min-w-[160px] flex-1 items-center gap-2.5 sm:max-w-[230px]">
            <span className="shrink-0 text-[11px] text-[#B8C0CE]">
              {tool === 'magic' ? 'সহনশীলতা' : 'ব্রাশ সাইজ'}
            </span>
            {tool === 'magic' ? (
              <input
                type="range"
                min={10}
                max={80}
                step={2}
                value={magicTol}
                onChange={(e) => setMagicTol(Number(e.target.value))}
                className="studio-range flex-1"
              />
            ) : (
              <input
                type="range"
                min={10}
                max={100}
                step={2}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="studio-range flex-1"
              />
            )}
            <span className="w-8 text-right font-mono text-[11px] tabular-nums text-[#E5E9F0]">
              {tool === 'magic' ? magicTol : brushSize}
            </span>
          </div>

          {/* Apply Button */}
          <button
            type="button"
            disabled={loading || saving}
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 rounded-md bg-white px-4 py-2 text-[12px] font-semibold text-[#111318] transition hover:bg-[#ECEEF2] disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'প্রয়োগ করুন'}
          </button>
        </div>
      </div>
    </div>
  );
};

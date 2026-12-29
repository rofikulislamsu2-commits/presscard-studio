import {
  BrandKit,
  FontChoice,
  NewsContent,
  PhotoCardState,
  VideoCardState,
} from '../types/studio';
import { VIDEO_FILTER_PRESETS } from '../data/presets';

function getFontFamily(brandOrChoice: BrandKit | FontChoice): string {
  if (typeof brandOrChoice === 'string') {
    return brandOrChoice === 'serif'
      ? '"Noto Serif Bengali", Georgia, serif'
      : '"Hind Siliguri", system-ui, sans-serif';
  }
  const chosen = brandOrChoice.fontFamily?.trim();
  const fallback =
    brandOrChoice.fontChoice === 'serif'
      ? '"Noto Serif Bengali", Georgia, serif'
      : '"Hind Siliguri", "Noto Serif Bengali", system-ui, sans-serif';
  if (!chosen) return fallback;
  return `"${chosen}", ${fallback}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 17, g: 19, b: 24 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6;
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function darkenHex(hex: string, factor = 0.48): string {
  const { r, g, b } = hexToRgb(hex);
  const dr = Math.max(0, Math.round(r * factor));
  const dg = Math.max(0, Math.round(g * factor));
  const db = Math.max(0, Math.round(b * factor));
  return `rgb(${dr}, ${dg}, ${db})`;
}

function drawGlobeIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.46, r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx - r * 0.85, cy - r * 0.45);
  ctx.lineTo(cx + r * 0.85, cy - r * 0.45);
  ctx.moveTo(cx - r * 0.85, cy + r * 0.45);
  ctx.lineTo(cx + r * 0.85, cy + r * 0.45);
  ctx.stroke();
  ctx.restore();
}

function drawThumbIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Cuff
  ctx.strokeRect(x, y + s * 0.42, s * 0.24, s * 0.46);
  // Hand outline
  ctx.beginPath();
  ctx.moveTo(x + s * 0.24, y + s * 0.46);
  ctx.lineTo(x + s * 0.46, y + s * 0.1);
  ctx.quadraticCurveTo(x + s * 0.58, y + s * 0.06, x + s * 0.6, y + s * 0.22);
  ctx.lineTo(x + s * 0.58, y + s * 0.4);
  ctx.lineTo(x + s * 0.86, y + s * 0.4);
  ctx.quadraticCurveTo(x + s * 0.96, y + s * 0.42, x + s * 0.92, y + s * 0.56);
  ctx.lineTo(x + s * 0.84, y + s * 0.82);
  ctx.quadraticCurveTo(x + s * 0.8, y + s * 0.88, x + s * 0.68, y + s * 0.88);
  ctx.lineTo(x + s * 0.24, y + s * 0.88);
  ctx.stroke();
  ctx.restore();
}

function drawCommentIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(x + s * 0.5, y + s * 0.48, s * 0.38, Math.PI * 0.85, Math.PI * 0.58, false);
  ctx.lineTo(x + s * 0.14, y + s * 0.88);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawShareIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.14, y + s * 0.82);
  ctx.quadraticCurveTo(x + s * 0.18, y + s * 0.38, x + s * 0.58, y + s * 0.38);
  ctx.lineTo(x + s * 0.58, y + s * 0.18);
  ctx.lineTo(x + s * 0.92, y + s * 0.48);
  ctx.lineTo(x + s * 0.58, y + s * 0.78);
  ctx.lineTo(x + s * 0.58, y + s * 0.58);
  ctx.quadraticCurveTo(x + s * 0.34, y + s * 0.58, x + s * 0.14, y + s * 0.82);
  ctx.stroke();
  ctx.restore();
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // single very long word
        lines.push(word);
        current = '';
      }
      if (lines.length === maxLines) {
        // append ellipsis to last line if words remain
        let last = lines[maxLines - 1];
        while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
          last = last.slice(0, -1);
        }
        lines[maxLines - 1] = `${last}…`;
        return lines;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawTextBlock(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
  align: CanvasTextAlign = 'left'
): number {
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });
  return y + lines.length * lineHeight;
}

function drawMediaCover(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement | null,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  fit: 'cover' | 'contain' = 'cover',
  bgColor = '#161920',
  flipX = false,
  filterCss = ''
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  ctx.fillStyle = bgColor;
  ctx.fillRect(dx, dy, dw, dh);

  if (!media) {
    // Styled fallback gradient so canvas is never broken
    const grad = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
    grad.addColorStop(0, '#1F2937');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(dx, dy, dw, dh);
    ctx.restore();
    return;
  }

  const mw =
    media instanceof HTMLVideoElement
      ? media.videoWidth || 1280
      : media.naturalWidth || 1280;
  const mh =
    media instanceof HTMLVideoElement
      ? media.videoHeight || 720
      : media.naturalHeight || 720;

  if (mw === 0 || mh === 0) {
    ctx.restore();
    return;
  }

  const mediaAspect = mw / mh;
  const boxAspect = dw / dh;
  let drawW = dw;
  let drawH = dh;

  if (fit === 'cover') {
    if (mediaAspect > boxAspect) {
      drawH = dh * zoom;
      drawW = drawH * mediaAspect;
    } else {
      drawW = dw * zoom;
      drawH = drawW / mediaAspect;
    }
  } else {
    // contain with softly blurred fill behind, still respecting zoom/pan
    if (mediaAspect > boxAspect) {
      drawW = dw * zoom;
      drawH = drawW / mediaAspect;
    } else {
      drawH = dh * zoom;
      drawW = drawH * mediaAspect;
    }
    ctx.save();
    ctx.filter = `blur(16px) brightness(0.42)${filterCss ? ` ${filterCss}` : ''}`;
    let bgW = dw;
    let bgH = dh;
    if (mediaAspect > boxAspect) {
      bgH = dh * 1.15;
      bgW = bgH * mediaAspect;
    } else {
      bgW = dw * 1.15;
      bgH = bgW / mediaAspect;
    }
    try {
      ctx.drawImage(media, dx + (dw - bgW) / 2, dy + (dh - bgH) / 2, bgW, bgH);
    } catch {
      // ignore if frame not ready
    }
    ctx.restore();
  }

  const maxShiftX = Math.max(0, (drawW - dw) / 2);
  const maxShiftY = Math.max(0, (drawH - dh) / 2);
  // Allow slight extra vertical/horizontal nudge even when zoomed at 1x
  const x =
    dx +
    (dw - drawW) / 2 +
    (maxShiftX > 0 ? offsetX * maxShiftX : offsetX * dw * 0.25);
  const y =
    dy +
    (dh - drawH) / 2 +
    (maxShiftY > 0 ? offsetY * maxShiftY : offsetY * dh * 0.25);

  ctx.save();
  if (filterCss) {
    ctx.filter = filterCss;
  }
  if (flipX) {
    ctx.translate(dx + dw, 0);
    ctx.scale(-1, 1);
    const flippedX = dx + dw - (x - dx) - drawW;
    try {
      ctx.drawImage(media, flippedX, y, drawW, drawH);
    } catch {
      // ignore transient decode frames
    }
  } else {
    try {
      ctx.drawImage(media, x, y, drawW, drawH);
    } catch {
      // ignore transient decode frames
    }
  }
  ctx.restore();
  ctx.restore();
}

function drawLogoMark(
  ctx: CanvasRenderingContext2D,
  brand: BrandKit,
  logoImg: HTMLImageElement | null,
  anchorX: number,
  anchorY: number,
  maxW: number,
  maxH: number,
  align: 'left' | 'right' | 'center',
  onDarkBg: boolean
) {
  const scaledW = maxW * brand.logoScale;
  const scaledH = maxH * brand.logoScale;
  const padX = Math.round(scaledH * 0.24);
  const padY = Math.round(scaledH * 0.16);

  if (logoImg && logoImg.naturalWidth > 0) {
    const aspect = logoImg.naturalWidth / logoImg.naturalHeight;
    let lw = scaledW;
    let lh = lw / aspect;
    if (lh > scaledH) {
      lh = scaledH;
      lw = lh * aspect;
    }
    const boxW = brand.logoBacking === 'none' ? lw : lw + padX * 2;
    const boxH = brand.logoBacking === 'none' ? lh : lh + padY * 2;

    let bx = anchorX;
    if (align === 'right') bx = anchorX - boxW;
    else if (align === 'center') bx = anchorX - boxW / 2;

    ctx.save();
    if (brand.logoBacking === 'white') {
      drawRoundRect(ctx, bx, anchorY, boxW, boxH, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.fill();
    } else if (brand.logoBacking === 'dark') {
      drawRoundRect(ctx, bx, anchorY, boxW, boxH, 8);
      ctx.fillStyle = 'rgba(15,17,22,0.88)';
      ctx.fill();
    }
    const ix = brand.logoBacking === 'none' ? bx : bx + padX;
    const iy = brand.logoBacking === 'none' ? anchorY : anchorY + padY;
    ctx.drawImage(logoImg, ix, iy, lw, lh);
    ctx.restore();
    return;
  }

  // Crisp editorial wordmark fallback when no logo image uploaded yet
  const name = brand.siteName.trim() || 'প্রেসকার্ড';
  const fontSize = Math.round(scaledH * 0.46);
  ctx.save();
  ctx.font = `700 ${fontSize}px ${getFontFamily(brand)}`;
  const textW = ctx.measureText(name).width;
  const emblemSize = Math.round(fontSize * 0.9);
  const gap = Math.round(fontSize * 0.35);
  const contentW = emblemSize + gap + textW;
  const boxW = brand.logoBacking === 'none' ? contentW : contentW + padX * 2;
  const boxH = brand.logoBacking === 'none' ? Math.max(emblemSize, fontSize * 1.25) : Math.max(emblemSize, fontSize * 1.25) + padY * 2;

  let bx = anchorX;
  if (align === 'right') bx = anchorX - boxW;
  else if (align === 'center') bx = anchorX - boxW / 2;

  let textColor = onDarkBg ? '#FFFFFF' : '#111318';
  if (brand.logoBacking === 'white') {
    drawRoundRect(ctx, bx, anchorY, boxW, boxH, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    textColor = '#111318';
  } else if (brand.logoBacking === 'dark') {
    drawRoundRect(ctx, bx, anchorY, boxW, boxH, 8);
    ctx.fillStyle = 'rgba(15,17,22,0.88)';
    ctx.fill();
    textColor = '#FFFFFF';
  }

  const startX = brand.logoBacking === 'none' ? bx : bx + padX;
  const centerY = anchorY + boxH / 2;

  // Minimal geometric press mark
  drawRoundRect(ctx, startX, centerY - emblemSize / 2, emblemSize, emblemSize, 4);
  ctx.fillStyle = brand.primaryColor;
  ctx.fill();
  ctx.fillStyle = brand.onPrimaryColor;
  ctx.font = `700 ${Math.round(emblemSize * 0.62)}px ${getFontFamily(brand)}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.charAt(0), startX + emblemSize / 2, centerY + 1);

  ctx.fillStyle = textColor;
  ctx.font = `700 ${fontSize}px ${getFontFamily(brand)}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, startX + emblemSize + gap, centerY + 1);
  ctx.restore();
}

function drawCategoryTag(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  fontSize: number,
  bg: string,
  fg: string,
  fontFamily: string,
  align: 'left' | 'center' | 'right' = 'left'
): { width: number; height: number } {
  const clean = label.trim();
  if (!clean) return { width: 0, height: 0 };
  ctx.save();
  ctx.font = `700 ${fontSize}px ${fontFamily}`;
  const tw = ctx.measureText(clean).width;
  const px = Math.round(fontSize * 0.78);
  const py = Math.round(fontSize * 0.34);
  const bw = tw + px * 2;
  const bh = fontSize + py * 2;
  let bx = x;
  if (align === 'center') bx = x - bw / 2;
  else if (align === 'right') bx = x - bw;

  drawRoundRect(ctx, bx, y, bw, bh, 4);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(clean, bx + px, y + bh / 2 + 1);
  ctx.restore();
  return { width: bw, height: bh };
}

export function renderPhotoCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  brand: BrandKit,
  content: NewsContent,
  state: PhotoCardState,
  photoImg: HTMLImageElement | null,
  logoImg: HTMLImageElement | null,
  isPreview = false
) {
  ctx.clearRect(0, 0, W, H);
  const font = getFontFamily(brand);
  const baseUnit = Math.min(W, H);
  const pad = Math.round(baseUnit * 0.055);
  const headlineSize = Math.round(baseUnit * 0.056 * state.headlineScale);
  const headlineLH = headlineSize * 1.28;
  const summarySize = Math.round(baseUnit * 0.028 * Math.min(state.headlineScale, 1.15));
  const summaryLH = summarySize * 1.48;
  const metaSize = Math.round(baseUnit * 0.023);
  const catSize = Math.round(baseUnit * 0.023);
  const logoMaxW = Math.round(baseUnit * 0.3);
  const logoMaxH = Math.round(baseUnit * 0.072);
  const surfaceIsLight = isLightColor(brand.surfaceColor);
  const mutedOnSurface = surfaceIsLight ? rgba('#111318', 0.68) : rgba('#FFFFFF', 0.76);
  const dividerOnSurface = surfaceIsLight ? rgba('#111318', 0.12) : rgba('#FFFFFF', 0.16);
  const logoX = state.logoPosition === 'top-right' ? W - pad : pad;
  const logoAlign = state.logoPosition === 'top-right' ? 'right' : 'left';
  const dateAlign = state.logoPosition === 'top-right' ? 'left' : 'right';
  const dateX = state.logoPosition === 'top-right' ? pad : W - pad;

  const drawMetaLine = (x: number, y: number, color: string, align: CanvasTextAlign = 'left') => {
    const parts: string[] = [];
    if (state.showDate && content.dateText.trim()) parts.push(content.dateText.trim());
    if (content.sourceLabel.trim()) parts.push(content.sourceLabel.trim());
    if (parts.length === 0) return;
    ctx.save();
    ctx.font = `500 ${metaSize}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(parts.join('  ·  '), x, y);
    ctx.restore();
  };

  switch (state.templateId) {
    /* 0A-0C. Signature Split News Card (Teal / Maroon / Navy) */
    case 'news-split-teal':
    case 'news-split-maroon':
    case 'news-split-navy': {
      // Crisp bright off-white upper header zone
      ctx.fillStyle = '#F7F8FA';
      ctx.fillRect(0, 0, W, H);

      // Subtle atmospheric header gradient
      const topBg = ctx.createLinearGradient(0, 0, 0, H * 0.45);
      topBg.addColorStop(0, '#FFFFFF');
      topBg.addColorStop(1, '#F1F4F7');
      ctx.fillStyle = topBg;
      ctx.fillRect(0, 0, W, H * 0.45);

      // Lower rich colored gradient panel starting behind the photo midpoint
      const splitY = Math.round(H * 0.445);
      const panelGrad = ctx.createLinearGradient(0, splitY, 0, H);
      panelGrad.addColorStop(0, brand.primaryColor);
      panelGrad.addColorStop(1, darkenHex(brand.primaryColor, 0.45));
      ctx.fillStyle = panelGrad;
      ctx.fillRect(0, splitY, W, H - splitY);

      const outerMargin = Math.round(baseUnit * 0.036);
      const headerTop = Math.round(baseUnit * 0.04);
      const logoH = Math.round(baseUnit * 0.078);
      const logoW = Math.round(baseUnit * 0.34);
      const isLeftLogo = state.logoPosition === 'top-left';

      // Draw Logo
      drawLogoMark(
        ctx,
        brand,
        logoImg,
        isLeftLogo ? outerMargin + 8 : W - outerMargin - 8,
        headerTop,
        logoW,
        logoH,
        isLeftLogo ? 'left' : 'right',
        false
      );

      // Clean rounded bordered date box on opposite corner
      if (state.showDate && content.dateText.trim()) {
        ctx.save();
        const dateFont = Math.round(baseUnit * 0.025);
        ctx.font = `600 ${dateFont}px ${font}`;
        const dText = content.dateText.trim();
        const dtw = ctx.measureText(dText).width;
        const dpx = Math.round(baseUnit * 0.024);
        const dpy = Math.round(baseUnit * 0.011);
        const dbw = dtw + dpx * 2;
        const dbh = dateFont + dpy * 2;
        const dbx = isLeftLogo ? W - outerMargin - dbw - 4 : outerMargin + 4;
        const dby = headerTop + Math.round((logoH - dbh) / 2);

        drawRoundRect(ctx, dbx, dby, dbw, dbh, Math.round(baseUnit * 0.012));
        ctx.fillStyle = '#F3F5F8';
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, baseUnit * 0.0018);
        ctx.strokeStyle = '#9AA3B2';
        ctx.stroke();

        ctx.fillStyle = '#111827';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dText, dbx + dbw / 2, dby + dbh / 2 + 1);
        ctx.restore();
      }

      // Optional category kicker tucked subtly near photo top if enabled
      const photoX = outerMargin;
      const photoW = W - outerMargin * 2;
      const photoY = Math.round(H * 0.165);
      const photoH = Math.round(H * (H > W ? 0.45 : W > H ? 0.47 : 0.525));
      const photoRadius = Math.round(baseUnit * 0.02);

      // Soft shadow beneath overlapping photo (lighter during live mobile preview)
      ctx.save();
      if (!isPreview) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
      }
      drawRoundRect(ctx, photoX, photoY, photoW, photoH, photoRadius);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      // Clipped photo
      ctx.save();
      drawRoundRect(ctx, photoX, photoY, photoW, photoH, photoRadius);
      ctx.clip();
      drawMediaCover(
        ctx,
        photoImg,
        photoX,
        photoY,
        photoW,
        photoH,
        state.imageZoom,
        state.imageOffsetX,
        state.imageOffsetY
      );
      ctx.restore();

      // Crisp white frame stroke around photo
      ctx.save();
      drawRoundRect(ctx, photoX, photoY, photoW, photoH, photoRadius);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(3, Math.round(baseUnit * 0.0045));
      ctx.stroke();
      ctx.restore();

      // Footer bar geometry
      const footerH = Math.round(baseUnit * 0.072);
      const footerTopY = H - footerH;

      // Two-tone centered headline (Line 1 highlighted yellow/gold, remaining lines white)
      const headlineZoneTop = photoY + photoH + Math.round(baseUnit * 0.028);
      const headlineZoneBottom = footerTopY - Math.round(baseUnit * 0.02);
      const headlineZoneH = Math.max(80, headlineZoneBottom - headlineZoneTop);

      const maxTW = W - outerMargin * 2.6;
      const splitHeadlineSize = Math.round(baseUnit * 0.062 * state.headlineScale);
      const splitHeadlineLH = splitHeadlineSize * 1.26;
      ctx.font = `700 ${splitHeadlineSize}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 3);

      const splitSummarySize = Math.round(baseUnit * 0.026 * Math.min(state.headlineScale, 1.15));
      const splitSummaryLH = splitSummarySize * 1.4;
      ctx.font = `400 ${splitSummarySize}px ${font}`;
      const sLines = state.showSummary ? wrapTextLines(ctx, content.summary, maxTW * 0.92, 2) : [];

      const totalCopyH =
        hLines.length * splitHeadlineLH +
        (sLines.length ? baseUnit * 0.012 + sLines.length * splitSummaryLH : 0);
      let cy = headlineZoneTop + Math.max(0, (headlineZoneH - totalCopyH) / 2);

      // Draw headline lines with subtle broadcast shadow
      ctx.save();
      ctx.font = `700 ${splitHeadlineSize}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = isPreview ? 4 : 10;
      ctx.shadowOffsetY = 2;
      hLines.forEach((line, idx) => {
        ctx.fillStyle = idx === 0 ? brand.highlightColor || '#FFE14D' : '#FFFFFF';
        ctx.fillText(line, W / 2, cy + idx * splitHeadlineLH);
      });
      ctx.restore();

      cy += hLines.length * splitHeadlineLH;
      if (sLines.length) {
        cy += baseUnit * 0.012;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
        ctx.font = `400 ${splitSummarySize}px ${font}`;
        drawTextBlock(ctx, sLines, W / 2, cy, splitSummaryLH, 'center');
      }

      // Subtle hairline above footer bar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(0, footerTopY, W, 1.5);

      const footMidY = footerTopY + footerH / 2;

      // Left footer: globe icon + site URL
      if (state.showFooterUrl && brand.siteUrl.trim()) {
        const gR = Math.round(baseUnit * 0.015);
        const displayUrl = brand.siteUrl.replace(/^https?:\/\/(www\.)?/i, '');
        drawGlobeIcon(ctx, outerMargin + gR + 4, footMidY, gR, 'rgba(255,255,255,0.9)');
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = `500 ${Math.round(baseUnit * 0.023)}px ${font}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayUrl, outerMargin + gR * 2 + 16, footMidY + 1);
        ctx.restore();
      }

      // Right footer: translucent Like / Comment / Share pill bar
      if (state.showSocialBar) {
        const labelSize = Math.round(baseUnit * 0.021);
        const iconSize = Math.round(baseUnit * 0.022);
        const itemGap = Math.round(baseUnit * 0.022);
        const innerPadX = Math.round(baseUnit * 0.02);
        const pillH = Math.round(baseUnit * 0.046);
        const items: { label: string; kind: 'like' | 'comment' | 'share' }[] = [
          { label: 'লাইক', kind: 'like' },
          { label: 'কমেন্ট', kind: 'comment' },
          { label: 'শেয়ার', kind: 'share' },
        ];

        ctx.save();
        ctx.font = `500 ${labelSize}px ${font}`;
        const widths = items.map((it) => iconSize + 7 + ctx.measureText(it.label).width);
        const totalItemsW =
          widths.reduce((acc, v) => acc + v, 0) + itemGap * (items.length - 1);
        const pillW = totalItemsW + innerPadX * 2;
        const pillX = W - outerMargin - pillW;
        const pillY = footMidY - pillH / 2;

        drawRoundRect(ctx, pillX, pillY, pillW, pillH, Math.round(baseUnit * 0.01));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        let ix = pillX + innerPadX;
        const fg = 'rgba(255, 255, 255, 0.94)';
        items.forEach((it, idx) => {
          const iconTop = footMidY - iconSize / 2;
          if (it.kind === 'like') drawThumbIcon(ctx, ix, iconTop, iconSize, fg);
          else if (it.kind === 'comment') drawCommentIcon(ctx, ix, iconTop, iconSize, fg);
          else drawShareIcon(ctx, ix, iconTop, iconSize, fg);

          ctx.fillStyle = fg;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(it.label, ix + iconSize + 7, footMidY + 1);
          ix += widths[idx] + itemGap;
        });
        ctx.restore();
      }
      break;
    }

    /* 0D. Quote & Cutout Portrait Card (matches clean Bangladeshi press quote style) */
    case 'quote-cutout': {
      // Soft crisp studio light background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#FFFFFF');
      bgGrad.addColorStop(0.55, '#F5F7FA');
      bgGrad.addColorStop(1, '#ECF0F5');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Delicate rounded inner frame border
      const framePad = Math.round(baseUnit * 0.038);
      const frameW = W - framePad * 2;
      const frameH = H - framePad * 2;
      const frameR = Math.round(baseUnit * 0.022);
      ctx.save();
      drawRoundRect(ctx, framePad, framePad, frameW, frameH, frameR);
      ctx.strokeStyle = '#BFC8D4';
      ctx.lineWidth = Math.max(1.5, baseUnit * 0.002);
      ctx.stroke();
      ctx.restore();

      const innerPad = framePad + Math.round(baseUnit * 0.038);

      // Top-left: date text + crisp dark hairline rule beneath
      if (state.showDate && content.dateText.trim()) {
        const dSize = Math.round(baseUnit * 0.025);
        const dY = innerPad + Math.round(baseUnit * 0.012);
        ctx.save();
        ctx.fillStyle = '#1E293B';
        ctx.font = `600 ${dSize}px ${font}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const dText = content.dateText.trim();
        ctx.fillText(dText, innerPad, dY);
        const dWidth = ctx.measureText(dText).width;
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(innerPad, dY + dSize + Math.round(baseUnit * 0.016), Math.max(dWidth, baseUnit * 0.24), Math.max(2, Math.round(baseUnit * 0.0024)));
        ctx.restore();
      }

      // Top-right: Brand logo mark (clean, no URL beneath logo)
      const logoH = Math.round(baseUnit * 0.088);
      const logoW = Math.round(baseUnit * 0.36);
      drawLogoMark(
        ctx,
        brand,
        logoImg,
        W - innerPad,
        innerPad - Math.round(baseUnit * 0.008),
        logoW,
        logoH,
        'right',
        false
      );

      // Bottom-left overlapping portrait cutout (cleanly proportioned to avoid colliding with quote)
      if (photoImg && photoImg.naturalWidth > 0) {
        ctx.save();
        const maxPortW = Math.round(W * 0.46 * state.imageZoom);
        const maxPortH = Math.round(H * 0.56 * state.imageZoom);
        const aspect = photoImg.naturalWidth / photoImg.naturalHeight;
        let pw = maxPortW;
        let ph = pw / aspect;
        if (ph > maxPortH) {
          ph = maxPortH;
          pw = ph * aspect;
        }
        const baseX = Math.round(W * 0.015) + state.imageOffsetX * Math.round(W * 0.22);
        const baseY = H - ph + state.imageOffsetY * Math.round(H * 0.14);

        if (!isPreview) {
          ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
          ctx.shadowBlur = 16;
          ctx.shadowOffsetX = 3;
          ctx.shadowOffsetY = -2;
        }
        if (state.hdEnhance && !isPreview) {
          ctx.filter = 'contrast(1.06) brightness(1.02) saturate(1.08)';
        }
        ctx.drawImage(photoImg, baseX, baseY, pw, ph);
        ctx.restore();
      }

      // Right column: right-aligned bold quote headline in deep accent color
      const rightX = W - innerPad;
      const quoteMaxW = Math.round(W * 0.52);
      const qSize = Math.round(baseUnit * 0.052 * state.headlineScale);
      const qLH = qSize * 1.3;
      ctx.save();
      ctx.font = `700 ${qSize}px ${font}`;
      const qLines = wrapTextLines(ctx, content.headline, quoteMaxW, 5);
      const totalQH = qLines.length * qLH;
      const qStartY = Math.max(
        innerPad + Math.round(baseUnit * 0.14),
        Math.round(H * 0.36 - totalQH / 2)
      );
      ctx.fillStyle = brand.primaryColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      qLines.forEach((line, idx) => {
        ctx.fillText(line, rightX, qStartY + idx * qLH);
      });

      // Crisp dark divider bar beneath the quote
      const ruleY = qStartY + totalQH + Math.round(baseUnit * 0.036);
      const ruleW = Math.round(baseUnit * 0.32);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(rightX - ruleW, ruleY, ruleW, Math.max(3, Math.round(baseUnit * 0.004)));

      // Speaker name (bold dark) & designation (muted grey) cleanly right-aligned
      const speakerY = Math.max(
        ruleY + Math.round(baseUnit * 0.095),
        H - innerPad - Math.round(baseUnit * 0.12)
      );
      const speakerName = content.sourceLabel.trim();
      const speakerRole = content.summary.trim();

      if (speakerName) {
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${Math.round(baseUnit * 0.035)}px ${font}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(speakerName, rightX, speakerY);
      }

      if (state.showSummary && speakerRole) {
        ctx.fillStyle = '#64748B';
        ctx.font = `500 ${Math.round(baseUnit * 0.023)}px ${font}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        const rLines = wrapTextLines(ctx, speakerRole, Math.round(W * 0.38), 2);
        rLines.forEach((line, idx) => {
          ctx.fillText(
            line,
            rightX,
            speakerY + Math.round(baseUnit * 0.044) + idx * Math.round(baseUnit * 0.032)
          );
        });
      }

      // Bottom-right footer: show website URL only at the bottom edge inside the frame
      if (state.showFooterUrl && brand.siteUrl.trim()) {
        const displayUrl = brand.siteUrl.replace(/^https?:\/\/(www\.)?/i, '');
        const fSize = Math.round(baseUnit * 0.02);
        const fY = H - framePad - Math.round(baseUnit * 0.024);
        ctx.save();
        ctx.fillStyle = '#475569';
        ctx.font = `600 ${fSize}px ${font}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayUrl, rightX, fY);
        const urlW = ctx.measureText(displayUrl).width;
        const gR = Math.round(baseUnit * 0.011);
        drawGlobeIcon(ctx, rightX - urlW - gR - 7, fY, gR, '#475569');
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    /* 1. Classic Dark Scrim Bottom Bar */
    case 'classic-scrim': {
      drawMediaCover(ctx, photoImg, 0, 0, W, H, state.imageZoom, state.imageOffsetX, state.imageOffsetY);
      // Top subtle scrim for logo legibility
      const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.24);
      topGrad.addColorStop(0, 'rgba(0,0,0,0.55)');
      topGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, W, H * 0.24);

      // Bottom measured scrim
      const botGrad = ctx.createLinearGradient(0, H * 0.34, 0, H);
      botGrad.addColorStop(0, 'rgba(0,0,0,0)');
      botGrad.addColorStop(0.45, rgba('#0A0C10', state.scrimOpacity * 0.85));
      botGrad.addColorStop(1, rgba('#0A0C10', Math.min(0.96, state.scrimOpacity + 0.16)));
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, H * 0.34, W, H * 0.66);

      drawLogoMark(ctx, brand, logoImg, logoX, pad, logoMaxW, logoMaxH, logoAlign, true);
      if (state.showDate) {
        drawMetaLine(dateX, pad + logoMaxH * 0.48, 'rgba(255,255,255,0.9)', dateAlign);
      }

      const maxTextW = W - pad * 2;
      ctx.font = `700 ${headlineSize}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTextW, 3);
      ctx.font = `400 ${summarySize}px ${font}`;
      const sLines = state.showSummary ? wrapTextLines(ctx, content.summary, maxTextW, 2) : [];

      const barH = Math.round(baseUnit * 0.014);
      const footerH = state.showFooterUrl ? Math.round(baseUnit * 0.052) : pad * 0.6;
      const sH = sLines.length * summaryLH + (sLines.length ? baseUnit * 0.018 : 0);
      const hH = hLines.length * headlineLH;
      const cH = state.showCategory && content.category.trim() ? catSize + baseUnit * 0.04 : 0;

      let cursorY = H - barH - footerH - sH - hH - cH;
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(ctx, content.category, pad, cursorY, catSize, brand.primaryColor, brand.onPrimaryColor, font);
        cursorY += cH;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${headlineSize}px ${font}`;
      cursorY = drawTextBlock(ctx, hLines, pad, cursorY, headlineLH);
      if (sLines.length) {
        cursorY += baseUnit * 0.014;
        ctx.fillStyle = 'rgba(255,255,255,0.84)';
        ctx.font = `400 ${summarySize}px ${font}`;
        drawTextBlock(ctx, sLines, pad, cursorY, summaryLH);
      }
      if (state.showFooterUrl) {
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand.siteUrl, pad, H - barH - footerH * 0.45);
      }
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, H - barH, W, barH);
      break;
    }

    /* 2. Breaking Frame (Broadcast Border + Clean Lower Box) */
    case 'breaking-frame': {
      const frame = Math.round(baseUnit * 0.022);
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, W, H);

      const innerX = frame;
      const innerY = frame;
      const innerW = W - frame * 2;
      const innerH = H - frame * 2;
      ctx.fillStyle = brand.surfaceColor;
      ctx.fillRect(innerX, innerY, innerW, innerH);

      const panelH = Math.round(innerH * (H > W ? 0.36 : W > H ? 0.44 : 0.39));
      const photoH = innerH - panelH;
      drawMediaCover(
        ctx,
        photoImg,
        innerX,
        innerY,
        innerW,
        photoH,
        state.imageZoom,
        state.imageOffsetX,
        state.imageOffsetY
      );

      // Subtle top shade for logo
      const topShade = ctx.createLinearGradient(0, innerY, 0, innerY + photoH * 0.28);
      topShade.addColorStop(0, 'rgba(0,0,0,0.45)');
      topShade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topShade;
      ctx.fillRect(innerX, innerY, innerW, photoH * 0.28);

      const innerPad = Math.round(baseUnit * 0.045);
      drawLogoMark(
        ctx,
        brand,
        logoImg,
        state.logoPosition === 'top-right' ? innerX + innerW - innerPad : innerX + innerPad,
        innerY + innerPad * 0.75,
        logoMaxW,
        logoMaxH,
        logoAlign,
        true
      );

      // Category bridge straddling photo and text panel
      const panelY = innerY + photoH;
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(
          ctx,
          content.category,
          innerX + innerPad,
          panelY - Math.round(catSize * 0.85),
          catSize,
          brand.primaryColor,
          brand.onPrimaryColor,
          font
        );
      }

      const maxTW = innerW - innerPad * 2;
      let cy = panelY + Math.round(baseUnit * 0.036);
      ctx.fillStyle = brand.textColor;
      ctx.font = `700 ${headlineSize}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 3);
      cy = drawTextBlock(ctx, hLines, innerX + innerPad, cy, headlineLH);

      if (state.showSummary && content.summary.trim()) {
        cy += Math.round(baseUnit * 0.012);
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `400 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, maxTW, 2);
        drawTextBlock(ctx, sLines, innerX + innerPad, cy, summaryLH);
      }

      // Clean footer divider row
      const footY = innerY + innerH - Math.round(baseUnit * 0.068);
      ctx.fillStyle = dividerOnSurface;
      ctx.fillRect(innerX + innerPad, footY, maxTW, 1.5);
      if (state.showDate) {
        drawMetaLine(innerX + innerPad, footY + Math.round(baseUnit * 0.034), mutedOnSurface, 'left');
      }
      if (state.showFooterUrl) {
        ctx.save();
        ctx.fillStyle = brand.primaryColor;
        ctx.font = `600 ${metaSize}px ${font}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand.siteUrl, innerX + innerW - innerPad, footY + Math.round(baseUnit * 0.034));
        ctx.restore();
      }
      break;
    }

    /* 3. Editorial Split (Magazine Top Photo, Clean Structured Copy) */
    case 'editorial-split': {
      ctx.fillStyle = brand.surfaceColor;
      ctx.fillRect(0, 0, W, H);

      const headerH = Math.round(baseUnit * 0.11);
      ctx.fillStyle = dividerOnSurface;
      ctx.fillRect(pad, headerH, W - pad * 2, 1.5);
      drawLogoMark(ctx, brand, logoImg, pad, Math.round((headerH - logoMaxH * 0.85) / 2), logoMaxW, logoMaxH * 0.85, 'left', !surfaceIsLight);
      if (state.showDate) {
        drawMetaLine(W - pad, headerH / 2, mutedOnSurface, 'right');
      }

      const photoY = headerH + Math.round(baseUnit * 0.028);
      const photoH = Math.round(H * (W > H ? 0.44 : 0.48));
      ctx.save();
      drawRoundRect(ctx, pad, photoY, W - pad * 2, photoH, 8);
      ctx.clip();
      drawMediaCover(ctx, photoImg, pad, photoY, W - pad * 2, photoH, state.imageZoom, state.imageOffsetX, state.imageOffsetY);
      ctx.restore();

      let cy = photoY + photoH + Math.round(baseUnit * 0.035);
      if (state.showCategory && content.category.trim()) {
        ctx.save();
        ctx.fillStyle = brand.primaryColor;
        ctx.font = `700 ${catSize}px ${font}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(content.category, pad, cy);
        ctx.restore();
        cy += catSize * 1.55;
      }

      const maxTW = W - pad * 2;
      ctx.fillStyle = brand.textColor;
      ctx.font = `700 ${Math.round(headlineSize * 1.02)}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 3);
      cy = drawTextBlock(ctx, hLines, pad, cy, headlineLH * 1.02);

      if (state.showSummary && content.summary.trim()) {
        cy += Math.round(baseUnit * 0.016);
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `400 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, maxTW, 2);
        drawTextBlock(ctx, sLines, pad, cy, summaryLH);
      }

      if (state.showFooterUrl) {
        const footBarY = H - Math.round(baseUnit * 0.012);
        ctx.fillStyle = brand.primaryColor;
        ctx.fillRect(0, footBarY, W, Math.round(baseUnit * 0.012));
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand.siteUrl, W / 2, footBarY - Math.round(baseUnit * 0.036));
      }
      break;
    }

    /* 4. Quote / Statement Card */
    case 'quote-card': {
      ctx.fillStyle = brand.surfaceColor;
      ctx.fillRect(0, 0, W, H);
      // Top accent rule
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, W, Math.round(baseUnit * 0.02));

      drawLogoMark(ctx, brand, logoImg, logoX, pad * 1.05, logoMaxW, logoMaxH, logoAlign, !surfaceIsLight);
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(ctx, content.category, dateX, pad * 1.15, catSize, rgba(brand.primaryColor, 0.12), brand.primaryColor, font, dateAlign);
      }

      // Clean decorative quotation glyph
      const qY = Math.round(H * 0.19);
      ctx.save();
      ctx.fillStyle = brand.primaryColor;
      ctx.font = `700 ${Math.round(baseUnit * 0.18)}px Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('“', pad - 6, qY - baseUnit * 0.055);
      ctx.restore();

      const maxTW = W - pad * 2;
      ctx.fillStyle = brand.textColor;
      ctx.font = `700 ${Math.round(headlineSize * 1.02)}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 4);
      const afterH = drawTextBlock(ctx, hLines, pad, qY + baseUnit * 0.06, headlineLH * 1.08);

      // Speaker / portrait row
      const rowY = Math.min(H - pad - baseUnit * 0.17, Math.max(afterH + baseUnit * 0.04, H * 0.66));
      ctx.fillStyle = dividerOnSurface;
      ctx.fillRect(pad, rowY - baseUnit * 0.028, maxTW, 1.5);

      const avatarSize = Math.round(baseUnit * 0.145);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pad + avatarSize / 2, rowY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      drawMediaCover(ctx, photoImg, pad, rowY, avatarSize, avatarSize, state.imageZoom, state.imageOffsetX, state.imageOffsetY);
      ctx.restore();

      ctx.strokeStyle = brand.primaryColor;
      ctx.lineWidth = Math.round(baseUnit * 0.006);
      ctx.beginPath();
      ctx.arc(pad + avatarSize / 2, rowY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.stroke();

      const infoX = pad + avatarSize + baseUnit * 0.032;
      const infoW = W - infoX - pad;
      if (state.showSummary && content.summary.trim()) {
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `500 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, infoW, 2);
        drawTextBlock(ctx, sLines, infoX, rowY + baseUnit * 0.014, summaryLH);
      }
      if (state.showDate) {
        drawMetaLine(infoX, rowY + avatarSize - baseUnit * 0.02, mutedOnSurface, 'left');
      }

      if (state.showFooterUrl) {
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand.siteUrl, W / 2, H - pad * 0.65);
      }
      break;
    }

    /* 5. Cinematic Centered Overlay */
    case 'cinematic-center': {
      drawMediaCover(ctx, photoImg, 0, 0, W, H, state.imageZoom, state.imageOffsetX, state.imageOffsetY);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, rgba('#090B0E', 0.45));
      grad.addColorStop(0.5, rgba('#090B0E', state.scrimOpacity * 0.85));
      grad.addColorStop(1, rgba('#090B0E', Math.min(0.95, state.scrimOpacity + 0.14)));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      drawLogoMark(ctx, brand, logoImg, W / 2, pad * 1.1, logoMaxW, logoMaxH, 'center', true);

      const maxTW = W - pad * 2.2;
      ctx.font = `700 ${Math.round(headlineSize * 1.04)}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 4);
      ctx.font = `400 ${summarySize}px ${font}`;
      const sLines = state.showSummary ? wrapTextLines(ctx, content.summary, maxTW, 2) : [];

      const totalH =
        (state.showCategory && content.category.trim() ? catSize + baseUnit * 0.05 : 0) +
        hLines.length * headlineLH * 1.06 +
        (sLines.length ? baseUnit * 0.028 + sLines.length * summaryLH : 0);

      let cy = (H - totalH) / 2 + baseUnit * 0.08;
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(ctx, content.category, W / 2, cy, catSize, brand.primaryColor, brand.onPrimaryColor, font, 'center');
        cy += catSize + baseUnit * 0.05;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(headlineSize * 1.04)}px ${font}`;
      cy = drawTextBlock(ctx, hLines, W / 2, cy, headlineLH * 1.06, 'center');

      // Short accent rule
      const ruleW = Math.round(baseUnit * 0.12);
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect((W - ruleW) / 2, cy + baseUnit * 0.018, ruleW, 4);

      if (sLines.length) {
        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.font = `400 ${summarySize}px ${font}`;
        drawTextBlock(ctx, sLines, W / 2, cy + baseUnit * 0.044, summaryLH, 'center');
      }

      if (state.showDate || state.showFooterUrl) {
        const footText = [
          state.showDate ? content.dateText : '',
          state.showFooterUrl ? brand.siteUrl : '',
        ]
          .filter(Boolean)
          .join('  ·  ');
        ctx.fillStyle = 'rgba(255,255,255,0.76)';
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(footText, W / 2, H - pad * 0.9);
      }
      break;
    }

    /* 6. Dual Accent Frame */
    case 'dual-border': {
      ctx.fillStyle = brand.surfaceColor;
      ctx.fillRect(0, 0, W, H);

      const m = Math.round(baseUnit * 0.04);
      const photoH = Math.round(H * 0.56);
      // Offset accent plate behind photo
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(m + 10, m + 10, W - m * 2 - 4, photoH - 6);
      drawMediaCover(ctx, photoImg, m, m, W - m * 2 - 10, photoH - 10, state.imageZoom, state.imageOffsetX, state.imageOffsetY);

      drawLogoMark(ctx, brand, logoImg, m + 16, m + 16, logoMaxW, logoMaxH * 0.9, 'left', true);

      let cy = m + photoH + Math.round(baseUnit * 0.036);
      const maxTW = W - m * 2;
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(ctx, content.category, m, cy, catSize, brand.primaryColor, brand.onPrimaryColor, font);
        if (state.showDate) {
          drawMetaLine(W - m, cy + catSize * 0.85, mutedOnSurface, 'right');
        }
        cy += catSize + baseUnit * 0.042;
      }

      ctx.fillStyle = brand.textColor;
      ctx.font = `700 ${headlineSize}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 3);
      cy = drawTextBlock(ctx, hLines, m, cy, headlineLH);

      if (state.showSummary && content.summary.trim()) {
        cy += Math.round(baseUnit * 0.014);
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `400 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, maxTW, 2);
        drawTextBlock(ctx, sLines, m, cy, summaryLH);
      }

      if (state.showFooterUrl) {
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand.siteUrl, m, H - m * 0.72);
      }
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(W - m - baseUnit * 0.14, H - m * 0.76, baseUnit * 0.14, 5);
      break;
    }

    /* 7. Blogger Landscape Banner (Clean 2-zone split or wide overlay) */
    case 'blog-landscape': {
      ctx.fillStyle = '#0F131A';
      ctx.fillRect(0, 0, W, H);
      const splitX = Math.round(W * 0.56);
      drawMediaCover(ctx, photoImg, splitX, 0, W - splitX, H, state.imageZoom, state.imageOffsetX, state.imageOffsetY);

      // Soft feather transition from solid panel into photo
      const blend = ctx.createLinearGradient(splitX - 10, 0, splitX + W * 0.14, 0);
      blend.addColorStop(0, '#0F131A');
      blend.addColorStop(1, 'rgba(15,19,26,0)');
      ctx.fillStyle = blend;
      ctx.fillRect(splitX - 10, 0, W * 0.15, H);

      // Accent top bar
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, W, Math.round(baseUnit * 0.014));

      const panelW = splitX - pad * 0.6;
      drawLogoMark(ctx, brand, logoImg, pad, pad * 0.9, logoMaxW, logoMaxH * 0.95, 'left', true);

      let cy = Math.round(H * 0.28);
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(ctx, content.category, pad, cy, catSize, brand.primaryColor, brand.onPrimaryColor, font);
        cy += catSize + baseUnit * 0.045;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(headlineSize * 0.96)}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, panelW, 4);
      cy = drawTextBlock(ctx, hLines, pad, cy, headlineLH * 0.98);

      if (state.showSummary && content.summary.trim()) {
        cy += Math.round(baseUnit * 0.018);
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.font = `400 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, panelW, 2);
        drawTextBlock(ctx, sLines, pad, cy, summaryLH);
      }

      if (state.showDate || state.showFooterUrl) {
        const footStr = [
          state.showDate ? content.dateText : '',
          state.showFooterUrl ? brand.siteUrl : '',
        ]
          .filter(Boolean)
          .join('  ·  ');
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(footStr, pad, H - pad * 0.8);
      }
      break;
    }

    /* 8. Bold Masthead (Solid Color Header + Headline Top + Photo Bottom) */
    case 'bold-masthead': {
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, W, H);

      drawLogoMark(ctx, brand, logoImg, pad, pad * 0.72, logoMaxW, logoMaxH * 0.9, 'left', true);
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(
          ctx,
          content.category,
          W - pad,
          pad * 0.78,
          catSize,
          'rgba(255,255,255,0.2)',
          brand.onPrimaryColor,
          font,
          'right'
        );
      }

      let cy = pad * 0.72 + logoMaxH + baseUnit * 0.025;
      const maxTW = W - pad * 2;
      ctx.fillStyle = brand.onPrimaryColor;
      ctx.font = `700 ${Math.round(headlineSize * 0.98)}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 2);
      cy = drawTextBlock(ctx, hLines, pad, cy, headlineLH * 0.98);

      if (state.showSummary && content.summary.trim()) {
        cy += Math.round(baseUnit * 0.01);
        ctx.fillStyle = rgba(brand.onPrimaryColor, 0.88);
        ctx.font = `400 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, maxTW, 2);
        cy = drawTextBlock(ctx, sLines, pad, cy, summaryLH * 0.95);
      }

      const photoTop = Math.max(cy + baseUnit * 0.028, H * 0.34);
      const footerH = Math.round(baseUnit * 0.068);
      const photoH = H - photoTop - footerH;
      ctx.save();
      drawRoundRect(ctx, pad, photoTop, W - pad * 2, Math.max(120, photoH), 10);
      ctx.clip();
      drawMediaCover(ctx, photoImg, pad, photoTop, W - pad * 2, Math.max(120, photoH), state.imageZoom, state.imageOffsetX, state.imageOffsetY);
      ctx.restore();

      const fy = H - footerH / 2;
      if (state.showDate) {
        drawMetaLine(pad, fy, rgba(brand.onPrimaryColor, 0.85), 'left');
      }
      if (state.showFooterUrl) {
        ctx.fillStyle = brand.onPrimaryColor;
        ctx.font = `600 ${metaSize}px ${font}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand.siteUrl, W - pad, fy);
      }
      break;
    }

    /* 9. Press Paper White (Clean Minimal Broadsheet) */
    case 'press-white': {
      ctx.fillStyle = '#F7F5F0';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(17,19,24,0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad * 0.55, pad * 0.55, W - pad * 1.1, H - pad * 1.1);

      // Top masthead hairline
      drawLogoMark(ctx, brand, logoImg, W / 2, pad * 0.95, logoMaxW * 1.05, logoMaxH * 0.92, 'center', false);
      const rule1Y = pad * 0.95 + logoMaxH + baseUnit * 0.018;
      ctx.fillStyle = '#111318';
      ctx.fillRect(pad, rule1Y, W - pad * 2, 2);

      // Subtle unboxed kicker line
      const kickerParts = [
        state.showCategory ? content.category : '',
        state.showDate ? content.dateText : '',
        content.sourceLabel,
      ].filter(Boolean);
      ctx.fillStyle = brand.primaryColor;
      ctx.font = `600 ${metaSize}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kickerParts.join('  ·  '), W / 2, rule1Y + baseUnit * 0.028);

      const photoTop = rule1Y + baseUnit * 0.056;
      const photoH = Math.round(H * 0.44);
      drawMediaCover(ctx, photoImg, pad, photoTop, W - pad * 2, photoH, state.imageZoom, state.imageOffsetX, state.imageOffsetY);

      let cy = photoTop + photoH + baseUnit * 0.036;
      const maxTW = W - pad * 2;
      ctx.fillStyle = '#111318';
      ctx.font = `700 ${headlineSize}px "Noto Serif Bengali", ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 3);
      cy = drawTextBlock(ctx, hLines, W / 2, cy, headlineLH * 1.04, 'center');

      if (state.showSummary && content.summary.trim()) {
        cy += baseUnit * 0.018;
        ctx.fillStyle = 'rgba(17,19,24,0.72)';
        ctx.font = `400 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, maxTW * 0.94, 2);
        drawTextBlock(ctx, sLines, W / 2, cy, summaryLH, 'center');
      }

      if (state.showFooterUrl) {
        ctx.fillStyle = 'rgba(17,19,24,0.6)';
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand.siteUrl, W / 2, H - pad * 0.95);
      }
      break;
    }

    /* 10. Diagonal Accent Band */
    case 'diagonal-accent': {
      drawMediaCover(ctx, photoImg, 0, 0, W, H * 0.72, state.imageZoom, state.imageOffsetX, state.imageOffsetY);
      drawLogoMark(ctx, brand, logoImg, logoX, pad, logoMaxW, logoMaxH, logoAlign, true);

      // Slanted colored news band across bottom
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, H * 0.56);
      ctx.lineTo(W, H * 0.49);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = brand.primaryColor;
      ctx.fill();

      // Secondary inner dark sheet
      ctx.beginPath();
      ctx.moveTo(0, H * 0.585);
      ctx.lineTo(W, H * 0.515);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = '#0F1116';
      ctx.fill();
      ctx.restore();

      let cy = Math.round(H * 0.6);
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(ctx, content.category, pad, cy - baseUnit * 0.015, catSize, brand.primaryColor, brand.onPrimaryColor, font);
        cy += catSize + baseUnit * 0.032;
      }

      const maxTW = W - pad * 2;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${headlineSize}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, 3);
      cy = drawTextBlock(ctx, hLines, pad, cy, headlineLH);

      if (state.showSummary && content.summary.trim()) {
        cy += baseUnit * 0.014;
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = `400 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, maxTW, 2);
        drawTextBlock(ctx, sLines, pad, cy, summaryLH);
      }

      if (state.showDate || state.showFooterUrl) {
        if (state.showDate) drawMetaLine(pad, H - pad * 0.72, 'rgba(255,255,255,0.72)', 'left');
        if (state.showFooterUrl) {
          ctx.fillStyle = brand.primaryColor;
          ctx.font = `700 ${metaSize}px ${font}`;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(brand.siteUrl, W - pad, H - pad * 0.72);
        }
      }
      break;
    }
  }
}

export function renderVideoFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  brand: BrandKit,
  content: NewsContent,
  state: VideoCardState,
  media: HTMLVideoElement | HTMLImageElement | null,
  logoImg: HTMLImageElement | null,
  elapsedSec: number,
  isDemoImage: boolean
) {
  ctx.clearRect(0, 0, W, H);
  const font = getFontFamily(brand);
  const baseUnit = Math.min(W, H);
  const pad = Math.round(baseUnit * 0.05);
  const surfaceIsLight = isLightColor(brand.surfaceColor);
  const mutedOnSurface = surfaceIsLight ? rgba('#111318', 0.68) : rgba('#FFFFFF', 0.78);
  const logoMaxW = Math.round(baseUnit * 0.28);
  const logoMaxH = Math.round(baseUnit * 0.068);
  const headlineSize = Math.round(baseUnit * 0.052 * state.headlineScale);
  const headlineLH = headlineSize * 1.28;
  const summarySize = Math.round(baseUnit * 0.027 * Math.min(state.headlineScale, 1.15));
  const summaryLH = summarySize * 1.44;
  const metaSize = Math.round(baseUnit * 0.022);
  const catSize = Math.round(baseUnit * 0.022);

  // Entrance animation progress (0 -> 1 over first 0.7s)
  let animAlpha = 1;
  let animOffsetY = 0;
  if (state.entrance !== 'none') {
    const t = Math.min(1, Math.max(0, elapsedSec / 0.7));
    const eased = 1 - Math.pow(1 - t, 3);
    if (state.entrance === 'fade') {
      animAlpha = eased;
    } else if (state.entrance === 'slide-up') {
      animAlpha = eased;
      animOffsetY = (1 - eased) * baseUnit * 0.05;
    }
  }

  // User video transforms (zoom, up/down/left/right pan, horizontal flip) + gentle Ken Burns for demo
  const userZoom = state.videoZoom ?? 1;
  const userOffsetX = state.videoOffsetX ?? 0;
  const userOffsetY = state.videoOffsetY ?? 0;
  const flipX = Boolean(state.videoFlipX);
  const demoZoom = isDemoImage ? userZoom * (1.0 + 0.08 * (0.5 - 0.5 * Math.cos(elapsedSec * 0.45))) : userZoom;
  const demoShiftX = isDemoImage ? userOffsetX + Math.sin(elapsedSec * 0.28) * 0.14 : userOffsetX;
  const demoShiftY = userOffsetY;

  // Build live CSS filter string for color grading & presets
  const presetMeta = VIDEO_FILTER_PRESETS.find((p) => p.id === (state.filterPreset || 'none'));
  const br = state.brightness ?? 1;
  const ct = state.contrast ?? 1;
  const sat = state.saturation ?? 1;
  const filterParts: string[] = [];
  if (Math.abs(br - 1) > 0.005) filterParts.push(`brightness(${br.toFixed(2)})`);
  if (Math.abs(ct - 1) > 0.005) filterParts.push(`contrast(${ct.toFixed(2)})`);
  if (Math.abs(sat - 1) > 0.005) filterParts.push(`saturate(${sat.toFixed(2)})`);
  if (presetMeta?.extraCss) filterParts.push(presetMeta.extraCss);
  const videoFilterCss = filterParts.join(' ');

  const drawTicker = (y: number, h: number) => {
    if (!state.showTicker || !content.tickerText.trim()) return;
    ctx.save();
    ctx.fillStyle = brand.primaryColor;
    ctx.fillRect(0, y, W, h);

    // Static label box left
    const labelText = 'ব্রেকিং';
    ctx.font = `700 ${Math.round(h * 0.46)}px ${font}`;
    const labelW = ctx.measureText(labelText).width + h * 0.9;
    ctx.fillStyle = '#0D0F14';
    ctx.fillRect(0, y, labelW, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, labelW / 2, y + h / 2 + 1);

    // Scrolling text region
    ctx.beginPath();
    ctx.rect(labelW, y, W - labelW, h);
    ctx.clip();
    const tickerStr = `${content.tickerText.trim()}    •    ${content.tickerText.trim()}    •    `;
    ctx.font = `600 ${Math.round(h * 0.46)}px ${font}`;
    const tw = ctx.measureText(tickerStr).width / 2;
    const speed = baseUnit * 0.11; // px per sec
    const scrollX = (elapsedSec * speed) % Math.max(tw, 200);
    ctx.fillStyle = brand.onPrimaryColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tickerStr, labelW + 20 - scrollX, y + h / 2 + 1);
    ctx.restore();
  };

  const tickerH = state.showTicker && content.tickerText.trim() ? Math.round(baseUnit * 0.068) : 0;

  const isTall = H > W * 1.15;

  switch (state.templateId) {
    /* 1. Framed News Reel */
    case 'framed-news': {
      ctx.fillStyle = brand.surfaceColor;
      ctx.fillRect(0, 0, W, H);

      const accentBarH = Math.round(baseUnit * 0.011);
      const topBarH = isTall
        ? Math.round(Math.min(H * 0.112, baseUnit * 0.19))
        : Math.round(baseUnit * 0.125);

      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, W, accentBarH);

      const headerContentCenterY = accentBarH + Math.round((topBarH - accentBarH) / 2);
      const headerLogoH = isTall ? Math.round(logoMaxH * 1.12) : logoMaxH;
      const headerLogoW = isTall ? Math.round(logoMaxW * 1.12) : logoMaxW;
      drawLogoMark(
        ctx,
        brand,
        logoImg,
        pad,
        Math.round(headerContentCenterY - headerLogoH / 2),
        headerLogoW,
        headerLogoH,
        'left',
        !surfaceIsLight
      );

      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(
          ctx,
          content.category,
          W - pad,
          Math.round(headerContentCenterY - (catSize * 1.8) / 2),
          catSize,
          brand.primaryColor,
          brand.onPrimaryColor,
          font,
          'right'
        );
      }

      // Subtle hairline divider under header for clean broadcast framing
      ctx.fillStyle = surfaceIsLight ? rgba('#111318', 0.08) : rgba('#FFFFFF', 0.12);
      ctx.fillRect(0, topBarH - 1, W, 1);

      // Measure wrapped copy first so the bottom panel fits tightly with zero dead gap
      const maxTW = W - pad * 2;
      ctx.font = `700 ${headlineSize}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, isTall ? 3 : 2);
      const hBlockH = hLines.length * headlineLH;

      let sLines: string[] = [];
      let sBlockH = 0;
      const gapAfterHeadline = Math.round(baseUnit * 0.014);
      if (state.showSummary && content.summary.trim()) {
        ctx.font = `400 ${summarySize}px ${font}`;
        sLines = wrapTextLines(ctx, content.summary, maxTW, 2);
        sBlockH = sLines.length * summaryLH;
      }
      const copyH = hBlockH + (sLines.length > 0 ? gapAfterHeadline + sBlockH : 0);
      const hasMeta = state.showDate || state.showFooterUrl;
      const metaBandH = hasMeta ? Math.round(baseUnit * 0.072) : Math.round(baseUnit * 0.025);

      const bottomAreaH = isTall
        ? Math.round(
            Math.max(
              baseUnit * 0.3,
              Math.min(H * 0.255, copyH + metaBandH + baseUnit * 0.095)
            )
          )
        : Math.round((H - topBarH - tickerH) * 0.34);

      const videoH = Math.max(120, H - topBarH - bottomAreaH - tickerH);
      drawMediaCover(ctx, media, 0, topBarH, W, videoH, demoZoom, demoShiftX, demoShiftY, state.videoFit, '#0D1016', flipX, videoFilterCss);

      // Subtle hairline above footer band on tall cards
      if (isTall) {
        ctx.fillStyle = surfaceIsLight ? rgba('#111318', 0.08) : rgba('#FFFFFF', 0.12);
        ctx.fillRect(0, topBarH + videoH, W, 1);
      }

      ctx.save();
      ctx.globalAlpha = animAlpha;
      ctx.translate(0, animOffsetY);

      // Vertically center headline + summary between video bottom and meta row
      const copyZoneTop = topBarH + videoH;
      const copyZoneBottom = H - tickerH - metaBandH;
      const copyStartY = isTall
        ? Math.round(copyZoneTop + Math.max(baseUnit * 0.026, (copyZoneBottom - copyZoneTop - copyH) / 2))
        : copyZoneTop + Math.round(baseUnit * 0.032);

      let cy = copyStartY;
      ctx.fillStyle = brand.textColor;
      ctx.font = `700 ${headlineSize}px ${font}`;
      cy = drawTextBlock(ctx, hLines, pad, cy, headlineLH);

      if (sLines.length > 0) {
        cy += gapAfterHeadline;
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `400 ${summarySize}px ${font}`;
        drawTextBlock(ctx, sLines, pad, cy, summaryLH);
      }

      if (hasMeta) {
        const metaY = H - tickerH - Math.round(metaBandH * 0.52);
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textBaseline = 'middle';
        if (state.showDate) {
          ctx.textAlign = 'left';
          ctx.fillText(content.dateText, pad, metaY);
        }
        if (state.showFooterUrl) {
          ctx.fillStyle = brand.primaryColor;
          ctx.textAlign = 'right';
          ctx.font = `600 ${metaSize}px ${font}`;
          ctx.fillText(brand.siteUrl, W - pad, metaY);
        }
      }
      ctx.restore();

      drawTicker(H - tickerH, tickerH);
      break;
    }

    /* 2. Broadcast TV Lower-Third */
    case 'lower-third': {
      drawMediaCover(ctx, media, 0, 0, W, H, demoZoom, demoShiftX, demoShiftY, state.videoFit, '#0D1016', flipX, videoFilterCss);

      // Top corner scrim + logo
      const topShade = ctx.createLinearGradient(0, 0, 0, H * 0.22);
      topShade.addColorStop(0, 'rgba(0,0,0,0.55)');
      topShade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topShade;
      ctx.fillRect(0, 0, W, H * 0.22);

      const lx = state.logoPosition === 'top-right' ? W - pad : pad;
      const la = state.logoPosition === 'top-right' ? 'right' : 'left';
      drawLogoMark(ctx, brand, logoImg, lx, pad * 0.9, logoMaxW, logoMaxH, la, true);

      // Lower-third card
      ctx.save();
      ctx.globalAlpha = animAlpha;
      ctx.translate(0, animOffsetY);
      const ltW = W - pad * 2;
      const ltH = Math.round(baseUnit * (state.showSummary ? 0.23 : 0.16));
      const ltY = H - tickerH - ltH - pad * 0.72;

      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(
          ctx,
          content.category,
          pad,
          ltY - Math.round(catSize * 1.55),
          catSize,
          brand.primaryColor,
          brand.onPrimaryColor,
          font
        );
      }

      drawRoundRect(ctx, pad, ltY, ltW, ltH, 6);
      ctx.fillStyle = rgba(brand.surfaceColor, 0.96);
      ctx.fill();
      // Accent bar on left edge of lower third
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(pad, ltY, Math.round(baseUnit * 0.014), ltH);

      const tx = pad + Math.round(baseUnit * 0.036);
      const tw = ltW - Math.round(baseUnit * 0.06);
      let cy = ltY + Math.round(baseUnit * 0.024);
      ctx.fillStyle = brand.textColor;
      ctx.font = `700 ${Math.round(headlineSize * 0.95)}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, tw, 2);
      cy = drawTextBlock(ctx, hLines, tx, cy, headlineLH * 0.96);

      if (state.showSummary && content.summary.trim()) {
        cy += Math.round(baseUnit * 0.008);
        ctx.fillStyle = mutedOnSurface;
        ctx.font = `400 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, tw, 1);
        drawTextBlock(ctx, sLines, tx, cy, summaryLH);
      }
      ctx.restore();

      drawTicker(H - tickerH, tickerH);
      break;
    }

    /* 3. Split Broadcast */
    case 'split-broadcast': {
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, W, H);

      const maxTW = W - pad * 2;
      ctx.font = `700 ${headlineSize}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, isTall ? 3 : 2);
      const hBlockH = hLines.length * headlineLH;
      let sLines: string[] = [];
      let sBlockH = 0;
      const gapAfterHeadline = Math.round(baseUnit * 0.014);
      if (state.showSummary && content.summary.trim()) {
        ctx.font = `400 ${summarySize}px ${font}`;
        sLines = wrapTextLines(ctx, content.summary, maxTW, 2);
        sBlockH = sLines.length * summaryLH;
      }
      const copyH = hBlockH + (sLines.length > 0 ? gapAfterHeadline + sBlockH : 0);
      const hasMeta = state.showDate || state.showFooterUrl;
      const metaBandH = hasMeta ? Math.round(baseUnit * 0.072) : Math.round(baseUnit * 0.025);

      const bottomPanelH = isTall
        ? Math.round(
            Math.max(
              baseUnit * 0.32,
              Math.min(H * 0.28, copyH + metaBandH + baseUnit * 0.11)
            )
          )
        : Math.round((H - tickerH) * 0.44);

      const topH = Math.max(120, H - tickerH - bottomPanelH);
      drawMediaCover(ctx, media, 0, 0, W, topH, demoZoom, demoShiftX, demoShiftY, state.videoFit, '#0D1016', flipX, videoFilterCss);

      const topShade = ctx.createLinearGradient(0, 0, 0, Math.min(topH, baseUnit * 0.28));
      topShade.addColorStop(0, 'rgba(0,0,0,0.45)');
      topShade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topShade;
      ctx.fillRect(0, 0, W, Math.min(topH, baseUnit * 0.28));

      const lx = state.logoPosition === 'top-right' ? W - pad : pad;
      const la = state.logoPosition === 'top-right' ? 'right' : 'left';
      drawLogoMark(ctx, brand, logoImg, lx, pad * 0.85, logoMaxW, logoMaxH, la, true);

      // Colored lower editorial block
      ctx.save();
      ctx.globalAlpha = animAlpha;
      ctx.translate(0, animOffsetY);
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(
          ctx,
          content.category,
          pad,
          topH - Math.round(catSize * 0.85),
          catSize,
          '#0F1116',
          '#FFFFFF',
          font
        );
      }

      const copyZoneTop = topH + Math.round(baseUnit * 0.028);
      const copyZoneBottom = H - tickerH - metaBandH;
      let cy = isTall
        ? Math.round(copyZoneTop + Math.max(baseUnit * 0.02, (copyZoneBottom - copyZoneTop - copyH) / 2))
        : topH + Math.round(baseUnit * 0.036);

      ctx.fillStyle = brand.onPrimaryColor;
      ctx.font = `700 ${headlineSize}px ${font}`;
      cy = drawTextBlock(ctx, hLines, pad, cy, headlineLH);

      if (sLines.length > 0) {
        cy += gapAfterHeadline;
        ctx.fillStyle = rgba(brand.onPrimaryColor, 0.88);
        ctx.font = `400 ${summarySize}px ${font}`;
        drawTextBlock(ctx, sLines, pad, cy, summaryLH);
      }

      if (hasMeta) {
        const metaY = H - tickerH - Math.round(metaBandH * 0.52);
        ctx.fillStyle = rgba(brand.onPrimaryColor, 0.84);
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textBaseline = 'middle';
        if (state.showDate) {
          ctx.textAlign = 'left';
          ctx.fillText(content.dateText, pad, metaY);
        }
        if (state.showFooterUrl) {
          ctx.textAlign = 'right';
          ctx.fillText(brand.siteUrl, W - pad, metaY);
        }
      }
      ctx.restore();
      drawTicker(H - tickerH, tickerH);
      break;
    }

    /* 4. Reels / Shorts Vertical */
    case 'reels-vertical': {
      // Dark rich ambient backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#0C0F14');
      bgGrad.addColorStop(0.5, brand.surfaceColor === '#FFFFFF' ? '#151922' : brand.surfaceColor);
      bgGrad.addColorStop(1, '#0A0C10');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Top accent line + centered logo
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, W, Math.round(baseUnit * 0.014));
      const logoTopY = isTall ? Math.round(H * 0.065) : Math.round(H * 0.05);
      drawLogoMark(ctx, brand, logoImg, W / 2, logoTopY, logoMaxW * 1.1, logoMaxH * 1.1, 'center', true);

      // Headline above video for instant Reels readability
      ctx.save();
      ctx.globalAlpha = animAlpha;
      ctx.translate(0, animOffsetY);
      const maxTW = W - pad * 2;
      let cy = logoTopY + Math.round(logoMaxH * 1.35) + Math.round(baseUnit * 0.032);
      if (state.showCategory && content.category.trim()) {
        drawCategoryTag(ctx, content.category, W / 2, cy, catSize, brand.primaryColor, brand.onPrimaryColor, font, 'center');
        cy += catSize + baseUnit * 0.04;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(headlineSize * 1.05)}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, maxTW, isTall ? 3 : 2);
      cy = drawTextBlock(ctx, hLines, W / 2, cy, headlineLH * 1.06, 'center');
      ctx.restore();

      // Framed centered video window
      const footerReserve = (state.showSummary && content.summary.trim() ? baseUnit * 0.16 : baseUnit * 0.06) +
        (state.showFooterUrl ? baseUnit * 0.08 : baseUnit * 0.03);
      const vidY = Math.round(cy + baseUnit * 0.042);
      const maxAvailVidH = Math.max(180, H - tickerH - footerReserve - vidY);
      const vidH = Math.round(Math.min(maxAvailVidH, Math.max(H * 0.38, (W - pad * 2) * (isTall ? 0.92 : 0.65))));
      ctx.save();
      drawRoundRect(ctx, pad, vidY, W - pad * 2, vidH, 12);
      ctx.clip();
      drawMediaCover(ctx, media, pad, vidY, W - pad * 2, vidH, demoZoom, demoShiftX, demoShiftY, state.videoFit, '#090B0E', flipX, videoFilterCss);
      ctx.restore();
      ctx.strokeStyle = rgba(brand.primaryColor, 0.8);
      ctx.lineWidth = 3;
      drawRoundRect(ctx, pad, vidY, W - pad * 2, vidH, 12);
      ctx.stroke();

      // Short summary & website balanced below video
      const footerTop = vidY + vidH;
      const footerBottom = H - tickerH;
      if (state.showSummary && content.summary.trim()) {
        ctx.fillStyle = 'rgba(255,255,255,0.84)';
        ctx.font = `400 ${Math.round(summarySize * 1.06)}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, maxTW, 3);
        const sBlockH = sLines.length * summaryLH * 1.05;
        const urlReserve = state.showFooterUrl ? baseUnit * 0.075 : baseUnit * 0.02;
        const belowY = Math.round(footerTop + Math.max(baseUnit * 0.03, (footerBottom - urlReserve - footerTop - sBlockH) / 2));
        drawTextBlock(ctx, sLines, W / 2, belowY, summaryLH * 1.05, 'center');
      }
      if (state.showFooterUrl) {
        ctx.fillStyle = rgba('#FFFFFF', 0.72);
        ctx.font = `600 ${metaSize}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand.siteUrl, W / 2, footerBottom - Math.round(baseUnit * 0.05));
      }

      drawTicker(H - tickerH, tickerH);
      break;
    }

    /* 5. Breaking Header Banner */
    case 'breaking-banner': {
      const topPad = Math.round(baseUnit * (isTall ? 0.048 : 0.03));
      const headFontSize = Math.round(headlineSize * 0.96);
      ctx.font = `700 ${headFontSize}px ${font}`;
      const hLines = wrapTextLines(ctx, content.headline, W - pad * 2, isTall ? 3 : 2);
      const hBlockH = hLines.length * headlineLH * 0.96;
      const headerH = isTall
        ? Math.round(Math.max(baseUnit * 0.28, topPad + logoMaxH * 0.9 + baseUnit * 0.032 + hBlockH + baseUnit * 0.042))
        : Math.round(Math.max(H * 0.25, topPad + logoMaxH * 0.85 + baseUnit * 0.02 + hBlockH + baseUnit * 0.028));

      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, W, headerH);

      drawLogoMark(ctx, brand, logoImg, pad, topPad, logoMaxW * 0.95, logoMaxH * 0.9, 'left', true);
      if (state.showDate) {
        ctx.fillStyle = rgba(brand.onPrimaryColor, 0.88);
        ctx.font = `500 ${metaSize}px ${font}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(content.dateText, W - pad, topPad + logoMaxH * 0.45);
      }

      ctx.save();
      ctx.globalAlpha = animAlpha;
      ctx.translate(0, animOffsetY);
      ctx.fillStyle = brand.onPrimaryColor;
      ctx.font = `700 ${headFontSize}px ${font}`;
      drawTextBlock(ctx, hLines, pad, topPad + logoMaxH * 0.9 + baseUnit * 0.028, headlineLH * 0.96);
      ctx.restore();

      const vidH = Math.max(120, H - headerH - tickerH);
      drawMediaCover(ctx, media, 0, headerH, W, vidH, demoZoom, demoShiftX, demoShiftY, state.videoFit, '#0D1016', flipX, videoFilterCss);

      if (state.showSummary && content.summary.trim()) {
        const shadeH = Math.round(baseUnit * 0.24);
        const subGrad = ctx.createLinearGradient(0, headerH + vidH - shadeH, 0, headerH + vidH);
        subGrad.addColorStop(0, 'rgba(0,0,0,0)');
        subGrad.addColorStop(1, 'rgba(0,0,0,0.82)');
        ctx.fillStyle = subGrad;
        ctx.fillRect(0, headerH + vidH - shadeH, W, shadeH);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `500 ${summarySize}px ${font}`;
        const sLines = wrapTextLines(ctx, content.summary, W - pad * 2, 2);
        const sY = headerH + vidH - sLines.length * summaryLH - baseUnit * 0.032;
        drawTextBlock(ctx, sLines, pad, sY, summaryLH);
      }

      drawTicker(H - tickerH, tickerH);
      break;
    }
  }
}

export function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function triggerCanvasDownload(
  canvas: HTMLCanvasElement,
  filename: string,
  format: 'png' | 'jpeg' = 'png'
): void {
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpeg' ? 0.94 : undefined;
  canvas.toBlob(
    (blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    },
    mime,
    quality
  );
}

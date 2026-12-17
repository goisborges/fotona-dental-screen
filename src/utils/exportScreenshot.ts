import { domToCanvas } from 'modern-screenshot';
import {
  HANDPIECES,
  computeFluenceJcm2,
  computeIrradianceWcm2,
  formatPowerReadout,
  getEffectiveSpotMm,
} from '../data/protocols';
import { GuiAssetOverrides } from '../data/guiAssets';
import {
  DriveImageFile,
  ExportLayout,
  HandpieceSpec,
  LaserModelProfile,
  LaserSettings,
} from '../types/laser';

interface RenderTeachingScreenshotParams {
  title: string;
  presenter: string;
  courseName: string;
  clinicalNotes: string;
  layout: ExportLayout;
  settings: LaserSettings;
  protocolName: string;
  protocolCategory: string;
  isModified?: boolean;
  pinnedReference?: DriveImageFile | null;
  guiAssets?: GuiAssetOverrides;
  handpieces?: HandpieceSpec[];
  modelProfile?: LaserModelProfile;
  capturedConsoleCanvas?: HTMLCanvasElement | null;
}

export async function captureLiveConsoleCanvas(): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const target = document.querySelector(
    '[data-console-capture-target="true"]'
  ) as HTMLElement | null;
  if (!target) return null;

  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const captureScale = Math.max(
    2,
    Math.min(3, Number((1600 / Math.max(320, rect.width)).toFixed(2)))
  );

  const filter = (node: Node) => {
    if (node instanceof HTMLElement && node.dataset.captureIgnore === 'true') {
      return false;
    }
    return true;
  };

  try {
    return await domToCanvas(target, {
      scale: captureScale,
      timeout: 10000,
      filter,
      fetch: {
        requestInit: { mode: 'cors', cache: 'force-cache' },
      },
      font:
        typeof navigator !== 'undefined' && !navigator.onLine
          ? false
          : { preferredFormat: 'woff2' },
    });
  } catch {
    try {
      return await domToCanvas(target, {
        scale: captureScale,
        timeout: 8000,
        filter,
        font: false,
      });
    } catch {
      return null;
    }
  }
}

function drawContainedCanvas(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  pad = 0
) {
  const innerW = Math.max(1, boxW - pad * 2);
  const innerH = Math.max(1, boxH - pad * 2);
  const scale = Math.min(innerW / source.width, innerH / source.height);
  const drawW = source.width * scale;
  const drawH = source.height * scale;
  const dx = boxX + pad + (innerW - drawW) / 2;
  const dy = boxY + pad + (innerH - drawH) / 2;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, dx, dy, drawW, drawH);
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  const paragraphs = text.split('\n');
  let currentY = y;
  let lineCount = 0;

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      currentY += lineHeight;
      lineCount++;
      if (lineCount >= maxLines) return;
      continue;
    }
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, currentY);
        lineCount++;
        if (lineCount >= maxLines) return;
        line = words[i];
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line && lineCount < maxLines) {
      ctx.fillText(line, x, currentY);
      lineCount++;
      if (lineCount >= maxLines) return;
      currentY += lineHeight;
    }
  }
}

function degToRad(degFromTopClockwise: number): number {
  return ((degFromTopClockwise - 90) * Math.PI) / 180;
}

function drawArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
  color: string,
  lineWidth: number,
  anticlockwise = false
) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, degToRad(startDeg), degToRad(endDeg), anticlockwise);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'butt';
  ctx.stroke();
}

// Compute exact 16:10 (1024x640) inner screen + bezel bounding box centered inside (boxX, boxY, boxW, boxH)
function fitFotonaConsoleRect(
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  // Inner screen aspect = 16 : 10 (1024 x 640, sh = 0.625 * sw)
  // Bezel paddings relative to sw: side = 0.018, top = 0.046, bottom = 0.018
  const screenRatio = 640 / 1024;
  const outerWRatio = 1.036;
  const outerHRatio = screenRatio + 0.046 + 0.018;
  const sw = Math.min(boxW / outerWRatio, boxH / outerHRatio);
  const sh = sw * screenRatio;
  const sidePad = sw * 0.018;
  const topPad = sw * 0.046;
  const botPad = sw * 0.018;
  const w = sw + sidePad * 2;
  const h = sh + topPad + botPad;
  const x = boxX + (boxW - w) / 2;
  const y = boxY + (boxH - h) / 2;
  const sx = x + sidePad;
  const sy = y + topPad;
  return { x, y, w, h, sx, sy, sw, sh, topPad };
}

async function drawLightWalkerScreen(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  params: RenderTeachingScreenshotParams
) {
  const { x, y, w, h, sx, sy, sw, sh, topPad } = fitFotonaConsoleRect(
    boxX,
    boxY,
    boxW,
    boxH
  );
  // Uniform scale anchored to the live console's 1024x640 (16:10) coordinate space
  const u = sw / 1024;

  const isEr = params.settings.wavelength === 'Er:YAG';
  const hpCatalog = params.handpieces?.length ? params.handpieces : HANDPIECES;
  const handpiece =
    hpCatalog.find((h) => h.id === params.settings.handpieceId) || hpCatalog[0];
  const scaleMaxEnergy = params.settings.scaleMaxEnergyMj ?? (isEr ? 700 : 300);
  const treatmentMaxEnergy = Math.min(
    scaleMaxEnergy,
    params.settings.maxEnergyMj ?? scaleMaxEnergy
  );
  const minEnergy = params.settings.minEnergyMj ?? 5;
  const maxFreq = params.settings.maxFrequencyHz ?? (isEr ? 50 : 100);

  // Outer dark charcoal bezel
  drawRoundedRect(ctx, x, y, w, h, 18 * u);
  ctx.fillStyle = '#23262B';
  ctx.fill();
  ctx.strokeStyle = '#383D45';
  ctx.lineWidth = Math.max(1.5, 2.5 * u);
  ctx.stroke();

  // Bezel Branding centered in topPad + model label on left
  if (params.modelProfile?.bezelTitle) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${Math.round(11 * u)}px "Open Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(params.modelProfile.bezelTitle, sx + 4 * u, y + topPad * 0.62);
  }

  if (params.guiAssets?.fotonaLogoUrl) {
    try {
      const logoImg = await loadImage(params.guiAssets.fotonaLogoUrl);
      const maxH = topPad * 0.68;
      const drawW = (logoImg.width / logoImg.height) * maxH;
      ctx.drawImage(
        logoImg,
        x + w / 2 - drawW / 2,
        y + (topPad - maxH) / 2,
        drawW,
        maxH
      );
    } catch {
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 ${Math.round(16 * u)}px "Open Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Fotona', x + w / 2, y + topPad * 0.64);
    }
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 ${Math.round(16 * u)}px "Open Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Fotona', x + w / 2, y + topPad * 0.58);
    ctx.fillStyle = '#64748B';
    ctx.font = `400 ${Math.round(8.5 * u)}px "Open Sans", sans-serif`;
    ctx.fillText('choose perfection', x + w / 2, y + topPad * 0.84);
  }
  ctx.textAlign = 'left';

  // Inner bright LightWalker II screen (strict 16:10 / 1024:640)
  drawRoundedRect(ctx, sx, sy, sw, sh, 6 * u);
  ctx.fillStyle = '#F2F6F8';
  ctx.fill();
  ctx.save();
  drawRoundedRect(ctx, sx, sy, sw, sh, 6 * u);
  ctx.clip();

  // Top Bar inside screen (134px / 640px)
  const topBarH = 134 * u;
  const headerRowH = 44 * u;
  const lowerRowY = sy + headerRowH;
  const lowerRowH = topBarH - headerRowH; // 90 * u

  // Upper continuous header strip (44px tall)
  ctx.fillStyle = '#EDF2F5';
  ctx.fillRect(sx, sy, sw, headerRowH);

  // Category label (left)
  ctx.fillStyle = '#3B4E5E';
  ctx.font = `500 ${Math.round(17 * u)}px "Open Sans", sans-serif`;
  ctx.fillText(params.protocolCategory, sx + 48 * u, sy + 28 * u);

  // Center top downward pull-tab triangle (centered on 1024px screen)
  const midScreenX = sx + sw / 2;
  ctx.fillStyle = '#3B5B76';
  ctx.beginPath();
  ctx.moveTo(midScreenX - 24 * u, sy + 12 * u);
  ctx.lineTo(midScreenX + 24 * u, sy + 12 * u);
  ctx.lineTo(midScreenX, sy + 24 * u);
  ctx.closePath();
  ctx.fill();

  // Lower strip zones: Tooth (178px) | Procedure Card (178px) | Middle Grey (332px) | 3 Dark Tiles (336px)
  const iconBoxW = 178 * u;
  const procCardW = 178 * u;
  const tilesZoneW = 336 * u;
  const tilesRightPad = 6 * u;
  const tileGap = 3 * u;
  const tileW = (tilesZoneW - tilesRightPad - tileGap * 2) / 3; // ~108 * u
  const tileH = lowerRowH - 2 * u; // ~96 * u
  const tilesStartX = sx + sw - tilesZoneW;

  // Zone 1: Specialty Tooth Icon box
  ctx.fillStyle = '#E3E9EE';
  ctx.fillRect(sx, lowerRowY, iconBoxW, lowerRowH);
  ctx.fillStyle = '#D1D9E0';
  ctx.fillRect(sx + iconBoxW - 1 * u, lowerRowY, 1 * u, lowerRowH);

  const catIconUrl = (
    params.guiAssets?.categoryIcons as Record<string, string | undefined> | undefined
  )?.[params.protocolCategory];
  if (catIconUrl) {
    try {
      const catImg = await loadImage(catIconUrl);
      ctx.drawImage(
        catImg,
        sx + (iconBoxW - 68 * u) / 2,
        lowerRowY + (lowerRowH - 68 * u) / 2,
        68 * u,
        68 * u
      );
    } catch {
      // ignore fallback
    }
  }

  // Zone 2: Active Procedure Card (top blue accent when at default, crimson ! badge when modified)
  const procX = sx + iconBoxW;
  ctx.fillStyle = '#F5F8FA';
  ctx.fillRect(procX, lowerRowY, procCardW, lowerRowH);
  if (!params.isModified) {
    ctx.fillStyle = '#2B5B84';
    ctx.fillRect(procX, lowerRowY, procCardW, 3 * u);
  } else {
    const bx = procX + procCardW - 18.5 * u;
    const by = lowerRowY + 16 * u;
    const br = 10.5 * u;
    const grad = ctx.createLinearGradient(bx, by - br, bx, by + br);
    grad.addColorStop(0, '#B82A2E');
    grad.addColorStop(0.62, '#8E1B1E');
    grad.addColorStop(1, '#6E1114');
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 20, 23, 0.75)';
    ctx.lineWidth = 1 * u;
    ctx.stroke();

    // Crisp white exclamation mark
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(bx - 1.4 * u, by - 5.2 * u);
    ctx.lineTo(bx + 1.4 * u, by - 5.2 * u);
    ctx.lineTo(bx + 0.9 * u, by + 1.9 * u);
    ctx.lineTo(bx - 0.9 * u, by + 1.9 * u);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by + 4.8 * u, 1.4 * u, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#2B4358';
  ctx.font = `500 ${Math.round(17 * u)}px "Open Sans", sans-serif`;
  ctx.textAlign = 'center';
  const words = params.protocolName.split(/\s+/).filter(Boolean);
  if (words.length <= 1 || ctx.measureText(params.protocolName).width <= procCardW - 24 * u) {
    ctx.fillText(params.protocolName, procX + procCardW / 2, lowerRowY + 51 * u);
  } else {
    let bestSplit = Math.ceil(words.length / 2);
    let bestDiff = Infinity;
    for (let i = 1; i < words.length; i++) {
      const l1 = words.slice(0, i).join(' ');
      const l2 = words.slice(i).join(' ');
      const diff = Math.abs(ctx.measureText(l1).width - ctx.measureText(l2).width);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestSplit = i;
      }
    }
    const line1 = words.slice(0, bestSplit).join(' ');
    const line2 = words.slice(bestSplit).join(' ');
    ctx.fillText(line1, procX + procCardW / 2, lowerRowY + 40 * u);
    ctx.fillText(line2, procX + procCardW / 2, lowerRowY + 61 * u);
  }
  ctx.textAlign = 'left';

  // Zone 3: Middle Grey Strip with Heart & Reset Icons
  const midZoneStart = procX + procCardW;
  const midZoneW = tilesStartX - midZoneStart;
  ctx.fillStyle = '#DCE3E8';
  ctx.fillRect(midZoneStart, lowerRowY, midZoneW, lowerRowH);

  // Heart icon
  const heartX = midZoneStart + midZoneW * 0.34;
  const heartY = lowerRowY + lowerRowH * 0.51;
  ctx.strokeStyle = '#1E242B';
  ctx.lineWidth = 2.4 * u;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(heartX, heartY + 10 * u);
  ctx.bezierCurveTo(
    heartX - 13 * u,
    heartY + 1.5 * u,
    heartX - 14.5 * u,
    heartY - 11 * u,
    heartX - 6.2 * u,
    heartY - 11 * u
  );
  ctx.bezierCurveTo(
    heartX - 2.1 * u,
    heartY - 11 * u,
    heartX,
    heartY - 7 * u,
    heartX,
    heartY - 5.8 * u
  );
  ctx.bezierCurveTo(
    heartX,
    heartY - 7 * u,
    heartX + 2.1 * u,
    heartY - 11 * u,
    heartX + 6.2 * u,
    heartY - 11 * u
  );
  ctx.bezierCurveTo(
    heartX + 14.5 * u,
    heartY - 11 * u,
    heartX + 13 * u,
    heartY + 1.5 * u,
    heartX,
    heartY + 10 * u
  );
  ctx.stroke();

  // Reset/List circular arrow icon
  const rstX = midZoneStart + midZoneW * 0.66;
  const rstY = lowerRowY + lowerRowH * 0.5;
  ctx.strokeStyle = '#1E242B';
  ctx.lineWidth = 2.4 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(rstX, rstY, 12.5 * u, Math.PI * 0.65, Math.PI * 1.15, true);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(rstX - 11 * u, rstY - 11 * u);
  ctx.lineTo(rstX - 11 * u, rstY - 3.5 * u);
  ctx.lineTo(rstX - 3.5 * u, rstY - 3.5 * u);
  ctx.stroke();
  for (let l = -1; l <= 1; l++) {
    ctx.beginPath();
    ctx.moveTo(rstX - 3.5 * u, rstY + l * 4.5 * u);
    ctx.lineTo(rstX + 7.5 * u, rstY + l * 4.5 * u);
    ctx.stroke();
  }

  // Subtle bottom border under top bar
  ctx.fillStyle = '#CFD7DE';
  ctx.fillRect(sx, sy + topBarH - 1 * u, sw, 1 * u);

  // Zone 4: 3 Square Dark Navy Tiles & Header Labels
  ctx.fillStyle = '#EDF2F5';
  ctx.fillRect(tilesStartX, lowerRowY, tilesZoneW, lowerRowH);

  const tiles = [
    { top: isEr ? '2940' : '1064', type: 'wave' },
    { top: handpiece.shortCode, type: 'hp' },
    { top: params.settings.pulseMode, type: 'pulse' },
  ];

  for (let idx = 0; idx < tiles.length; idx++) {
    const t = tiles[idx];
    const tx = tilesStartX + idx * (tileW + tileGap);

    ctx.fillStyle = '#78271E';
    ctx.font = `500 ${Math.round((t.top.length > 6 ? 13.5 : 17) * u)}px "Open Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(t.top, tx + tileW / 2, sy + 28 * u);

    ctx.fillStyle = '#0B131F';
    ctx.fillRect(tx, lowerRowY, tileW, tileH);

    const customIconUrl =
      t.type === 'wave'
        ? params.guiAssets?.wavelengthTileIcon
        : t.type === 'hp'
        ? params.guiAssets?.handpieceTileIcon
        : params.guiAssets?.pulseTileIcon;

    let drewCustom = false;
    if (customIconUrl) {
      try {
        const iconImg = await loadImage(customIconUrl);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(
          iconImg,
          tx + (tileW - 60 * u) / 2,
          lowerRowY + (tileH - 60 * u) / 2,
          60 * u,
          60 * u
        );
        ctx.restore();
        drewCustom = true;
      } catch {
        drewCustom = false;
      }
    }

    if (!drewCustom) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.2 * u;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const icx = tx + tileW / 2;
      const icy = lowerRowY + tileH / 2;
      if (t.type === 'wave') {
        ctx.beginPath();
        ctx.moveTo(icx - 20 * u, icy + 17 * u);
        ctx.lineTo(icx - 13 * u, icy - 17 * u);
        ctx.lineTo(icx - 5 * u, icy + 17 * u);
        ctx.lineTo(icx + 3 * u, icy - 17 * u);
        ctx.lineTo(icx + 11 * u, icy + 17 * u);
        ctx.lineTo(icx + 18 * u, icy - 17 * u);
        ctx.stroke();
      } else if (t.type === 'hp') {
        ctx.beginPath();
        ctx.moveTo(icx - 18 * u, icy - 14 * u);
        ctx.lineTo(icx + 7 * u, icy + 4 * u);
        ctx.lineTo(icx + 2 * u, icy + 10 * u);
        ctx.lineTo(icx - 19 * u, icy - 8 * u);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(icx + 6 * u, icy + 3 * u);
        ctx.lineTo(icx + 20 * u, icy + 14 * u);
        ctx.lineWidth = 3.5 * u;
        ctx.stroke();
      } else {
        ctx.lineCap = 'square';
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        ctx.moveTo(icx - 21 * u, icy + 16 * u);
        ctx.lineTo(icx - 9 * u, icy + 16 * u);
        ctx.lineTo(icx - 9 * u, icy - 17 * u);
        ctx.lineTo(icx + 9 * u, icy - 17 * u);
        ctx.lineTo(icx + 9 * u, icy + 16 * u);
        ctx.lineTo(icx + 21 * u, icy + 16 * u);
        ctx.stroke();
      }
    }
  }

  // Optional Blue R-SWEEPS status banner directly below 3 tiles
  if (params.settings.rSweepsConfig) {
    const cfg = params.settings.rSweepsConfig;
    const bannerH = 28 * u;
    ctx.fillStyle = '#135CA8';
    ctx.fillRect(tilesStartX, sy + topBarH, tilesZoneW, bannerH);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `500 ${Math.round(12 * u)}px "Open Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `${cfg.arch} ${cfg.tooth} | ${cfg.size} | ${cfg.fiber} | ${cfg.depth}`,
      tilesStartX + tilesZoneW / 2,
      sy + topBarH + 18 * u
    );
  }
  ctx.textAlign = 'left';

  // 3 Circular Gauges with clean non-overlapping spacing matching LightWalkerConsole (1024x640)
  const dialCenterY = sy + 478 * u;
  const midDialY = sy + 312 * u;
  const leftCx = sx + 184 * u;
  const midCx = sx + 512 * u;
  const rightCx = sx + 840 * u;

  // --- LEFT DIAL: Hz & Timer (256px circle -> r = 128*u) ---
  const lr = 128 * u;
  const timerEnabled = params.settings.timerEnabled !== false;
  const timerSec = params.settings.timerSec ?? 60;
  const maxTimer = timerSec <= 30 ? 30 : timerSec > 60 ? 120 : 60;
  const timerRatio = Math.min(1, Math.max(0, timerSec / maxTimer));

  ctx.beginPath();
  ctx.arc(leftCx, dialCenterY, lr, 0, Math.PI * 2);
  ctx.fillStyle = '#ECEFF2';
  ctx.fill();
  ctx.strokeStyle = '#DFE4E8';
  ctx.lineWidth = 2 * u;
  ctx.stroke();

  const lArcR = 116 * u;
  drawArc(ctx, leftCx, dialCenterY, lArcR, 270, 90, '#DFE4E8', 16 * u);
  const freqRatio = Math.min(1, Math.max(0, params.settings.frequencyHz / maxFreq));
  if (freqRatio > 0) {
    drawArc(
      ctx,
      leftCx,
      dialCenterY,
      lArcR,
      270,
      270 + freqRatio * 180,
      '#A81E24',
      16 * u
    );
  }

  // Bottom Timer recessed track & dark outer arc
  drawArc(
    ctx,
    leftCx,
    dialCenterY,
    lArcR,
    104,
    266,
    timerEnabled ? '#DFE4E8' : '#E6EAEF',
    16 * u
  );
  if (timerEnabled && timerRatio > 0) {
    drawArc(
      ctx,
      leftCx,
      dialCenterY,
      lr - 1 * u,
      266 - timerRatio * 162,
      266,
      '#2B3036',
      4.5 * u
    );
  }

  // Center horizontal divider line
  ctx.beginPath();
  ctx.moveTo(leftCx - 94 * u, dialCenterY);
  ctx.lineTo(leftCx + 94 * u, dialCenterY);
  ctx.strokeStyle = '#D4DBE2';
  ctx.lineWidth = 1.8 * u;
  ctx.stroke();

  // Tick dots & 0 / maxFreq / maxTimer labels
  const lDotR = 3 * u;
  const lLabelOffsetR = lr + 4 * u;
  const drawLeftDot = (deg: number) => {
    const rad = degToRad(deg);
    ctx.beginPath();
    ctx.arc(
      leftCx + Math.cos(rad) * lLabelOffsetR,
      dialCenterY + Math.sin(rad) * lLabelOffsetR,
      lDotR,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#1E242B';
    ctx.fill();
  };
  drawLeftDot(270);
  drawLeftDot(90);

  if (maxFreq <= 20) {
    ctx.beginPath();
    ctx.moveTo(leftCx + lLabelOffsetR - 18 * u, dialCenterY + 2.5 * u);
    ctx.lineTo(leftCx + lLabelOffsetR, dialCenterY);
    ctx.strokeStyle = '#A81E24';
    ctx.lineWidth = 2 * u;
    ctx.stroke();
  }

  ctx.fillStyle = '#374151';
  ctx.font = `500 ${Math.round(16 * u)}px "Open Sans", sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText('0', leftCx - lLabelOffsetR - 6 * u, dialCenterY + 5 * u);
  ctx.textAlign = 'left';
  ctx.fillText(`${maxFreq}`, leftCx + lLabelOffsetR + 6 * u, dialCenterY + 5 * u);

  if (timerEnabled) {
    drawLeftDot(104);
    ctx.fillText(
      `${maxTimer}`,
      leftCx + Math.cos(degToRad(104)) * lLabelOffsetR + 6 * u,
      dialCenterY + Math.sin(degToRad(104)) * lLabelOffsetR + 5 * u
    );
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = `500 ${Math.round(15 * u)}px "Open Sans", sans-serif`;
  ctx.fillText('Hz', leftCx + 14 * u, dialCenterY - 56 * u);

  // Tiny pulse train mark next to Hz
  ctx.strokeStyle = '#525860';
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  const ptX = leftCx - 25 * u;
  const ptY = dialCenterY - 57 * u;
  ctx.moveTo(ptX, ptY);
  ctx.lineTo(ptX + 4.2 * u, ptY);
  ctx.lineTo(ptX + 4.2 * u, ptY - 7.5 * u);
  ctx.lineTo(ptX + 8.5 * u, ptY - 7.5 * u);
  ctx.lineTo(ptX + 8.5 * u, ptY);
  ctx.lineTo(ptX + 12.8 * u, ptY);
  ctx.lineTo(ptX + 12.8 * u, ptY - 7.5 * u);
  ctx.lineTo(ptX + 17 * u, ptY - 7.5 * u);
  ctx.lineTo(ptX + 17 * u, ptY);
  ctx.stroke();

  ctx.fillStyle = '#1E242B';
  ctx.font = `500 ${Math.round(38 * u)}px "Open Sans", sans-serif`;
  ctx.fillText(params.settings.frequencyHz.toFixed(1), leftCx, dialCenterY - 12 * u);

  // Bottom Timer Readout + flanking icons
  const timerRowY = dialCenterY + 43 * u;
  ctx.fillStyle = timerEnabled ? '#1E242B' : '#B4BAC2';
  ctx.font = `500 ${Math.round(34 * u)}px "Open Sans", sans-serif`;
  ctx.fillText(`${timerSec}`, leftCx, timerRowY);

  // Left pie-timer icon
  const iconR = 10.5 * u;
  const leftIconX = leftCx - 45 * u;
  const iconCy = timerRowY - 11 * u;
  ctx.beginPath();
  ctx.arc(leftIconX, iconCy, iconR, 0, Math.PI * 2);
  ctx.fillStyle = timerEnabled ? '#A81E24' : '#C2C8D0';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(leftIconX, iconCy);
  ctx.arc(leftIconX, iconCy, iconR, Math.PI, Math.PI * 1.5);
  ctx.closePath();
  ctx.fillStyle = '#ECEFF2';
  ctx.fill();

  // Right circular loop-arrow icon
  const rightIconX = leftCx + 45 * u;
  ctx.beginPath();
  ctx.arc(rightIconX, iconCy, iconR, 0, Math.PI * 2);
  ctx.fillStyle = timerEnabled ? '#A81E24' : '#C2C8D0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rightIconX, iconCy, 5.4 * u, -0.35, Math.PI * 1.65, true);
  ctx.strokeStyle = timerEnabled ? '#FFFFFF' : '#F3F5F7';
  ctx.lineWidth = 1.9 * u;
  ctx.stroke();

  // Stopwatch + s below number
  const swY = timerRowY + 24 * u;
  ctx.strokeStyle = timerEnabled ? '#4B5563' : '#B4BAC2';
  ctx.lineWidth = 1.7 * u;
  ctx.beginPath();
  ctx.arc(leftCx - 8.5 * u, swY - 4.2 * u, 6 * u, 0, Math.PI * 2);
  ctx.moveTo(leftCx - 8.5 * u, swY - 4.2 * u);
  ctx.lineTo(leftCx - 5.5 * u, swY - 7 * u);
  ctx.moveTo(leftCx - 10.6 * u, swY - 11.8 * u);
  ctx.lineTo(leftCx - 6.4 * u, swY - 11.8 * u);
  ctx.stroke();

  ctx.fillStyle = timerEnabled ? '#4B5563' : '#B4BAC2';
  ctx.font = `500 ${Math.round(15 * u)}px "Open Sans", sans-serif`;
  ctx.fillText('s', leftCx + 8 * u, swY);

  // --- CENTER DIAL: Energy (mJ), Power (mW / W), Fluence (J/cm²), or Irradiance (W/cm²) + Starburst ---
  const centerMetric = params.settings.centerDialMetric ?? 'mJ';
  const isMwMetric = centerMetric === 'mW';
  const isPowerWMetric = centerMetric === 'W';
  const isFluenceMetric = centerMetric === 'J/cm2';
  const isIrradianceMetric = centerMetric === 'W/cm2';
  const effectiveSpotMm = getEffectiveSpotMm(params.settings, handpiece);

  const maxPowerMw = params.settings.maxPowerMw ?? 600;
  const midPowerMw = params.settings.midPowerMw ?? Math.round(maxPowerMw / 2);
  const currentPowerMw = Math.round(params.settings.powerW * 1000);
  const treatmentMaxMw = Math.min(
    maxPowerMw,
    Math.max(midPowerMw, currentPowerMw)
  );

  const scaleMaxPowerW = params.settings.scaleMaxPowerW ?? 10;
  const treatmentMaxPowerW = Math.min(
    scaleMaxPowerW,
    params.settings.maxPowerW ?? scaleMaxPowerW
  );
  const minPowerW = params.settings.minPowerW ?? 0.25;

  const currentFluence =
    params.settings.fluenceJcm2 ??
    Number(Math.max(0.1, computeFluenceJcm2(params.settings.energyMj, effectiveSpotMm)).toFixed(1));
  const scaleMaxFluence = params.settings.scaleMaxFluenceJcm2 ?? 10;
  const treatmentMaxFluence = Math.min(
    scaleMaxFluence,
    params.settings.maxFluenceJcm2 ?? scaleMaxFluence
  );
  const minFluence = params.settings.minFluenceJcm2 ?? 0.5;

  const currentIrradiance =
    params.settings.irradianceWcm2 ??
    Number(Math.max(0.05, computeIrradianceWcm2(params.settings.powerW, effectiveSpotMm)).toFixed(2));
  const scaleMaxIrradiance = params.settings.scaleMaxIrradianceWcm2 ?? 1.2;
  const treatmentMaxIrradiance = Math.min(
    scaleMaxIrradiance,
    params.settings.maxIrradianceWcm2 ?? scaleMaxIrradiance
  );
  const minIrradiance = params.settings.minIrradianceWcm2 ?? 0.05;

  const dialScaleMax = isPowerWMetric
    ? scaleMaxPowerW
    : isFluenceMetric
    ? scaleMaxFluence
    : isIrradianceMetric
    ? scaleMaxIrradiance
    : scaleMaxEnergy;
  const dialTreatmentMax = isPowerWMetric
    ? treatmentMaxPowerW
    : isFluenceMetric
    ? treatmentMaxFluence
    : isIrradianceMetric
    ? treatmentMaxIrradiance
    : treatmentMaxEnergy;
  const dialMin = isPowerWMetric
    ? minPowerW
    : isFluenceMetric
    ? minFluence
    : isIrradianceMetric
    ? minIrradiance
    : minEnergy;
  const dialCurrent = isPowerWMetric
    ? params.settings.powerW
    : isFluenceMetric
    ? currentFluence
    : isIrradianceMetric
    ? currentIrradiance
    : params.settings.energyMj;

  const formatDialScaleLabel = (val: number) => {
    if (isPowerWMetric) return Number.isInteger(val) ? `${val}` : val.toFixed(2).replace(/0$/, '');
    if (isFluenceMetric) return Number.isInteger(val) ? `${val}` : val.toFixed(1);
    if (isIrradianceMetric) return val.toFixed(2).replace(/0$/, '');
    return `${val}`;
  };

  const mwTrackEndDeg = 230 + (treatmentMaxMw / maxPowerMw) * 260;
  const energyTrackEndDeg = 230 + (dialTreatmentMax / dialScaleMax) * 260;
  const energyMinDeg = 230 + (dialMin / dialScaleMax) * 260;
  const currentEnergyDeg =
    230 +
    (Math.min(dialTreatmentMax, Math.max(dialMin, dialCurrent)) / dialScaleMax) *
      260;
  const currentMwDeg =
    230 +
    (Math.min(maxPowerMw, Math.max(0, currentPowerMw)) / maxPowerMw) * 260;

  const cr = 161 * u;
  ctx.beginPath();
  ctx.arc(midCx, midDialY, cr, 0, Math.PI * 2);
  ctx.fillStyle = '#F4F6F8';
  ctx.fill();
  ctx.strokeStyle = '#DCE1E6';
  ctx.lineWidth = 2.2 * u;
  ctx.stroke();

  const cArcR = 147.5 * u;
  drawArc(
    ctx,
    midCx,
    midDialY,
    cArcR,
    230,
    isMwMetric ? mwTrackEndDeg : energyTrackEndDeg,
    '#DCE1E6',
    18 * u
  );
  if (isMwMetric ? currentPowerMw > 0 : dialCurrent >= dialMin) {
    drawArc(
      ctx,
      midCx,
      midDialY,
      cArcR,
      isMwMetric ? 230 : energyMinDeg,
      isMwMetric
        ? currentMwDeg
        : Math.max(energyMinDeg + 0.6, currentEnergyDeg),
      '#A81E24',
      18 * u
    );
  }

  // Center Dial ticks for mW or mJ mode
  if (isMwMetric) {
    const midDeg =
      230 + Math.min(0.95, Math.max(0.05, midPowerMw / maxPowerMw)) * 260;
    const mRad = degToRad(midDeg);
    ctx.beginPath();
    ctx.moveTo(
      midCx + Math.cos(mRad) * (cr - 26 * u),
      midDialY + Math.sin(mRad) * (cr - 26 * u)
    );
    ctx.lineTo(
      midCx + Math.cos(mRad) * (cr - 3.5 * u),
      midDialY + Math.sin(mRad) * (cr - 3.5 * u)
    );
    ctx.strokeStyle = '#6B7280';
    ctx.lineWidth = 1.8 * u;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      midCx + Math.cos(mRad) * (cr - 26 * u),
      midDialY + Math.sin(mRad) * (cr - 26 * u),
      2.3 * u,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#6B7280';
    ctx.fill();

    ctx.fillStyle = '#4B5563';
    ctx.font = `500 ${Math.round(14 * u)}px "Open Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      (midPowerMw / 1000).toFixed(2),
      midCx + Math.cos(mRad) * (cr - 44 * u),
      midDialY + Math.sin(mRad) * (cr - 44 * u) + 4 * u
    );

    const startRad = degToRad(230);
    const endRad = degToRad(130);
    ctx.beginPath();
    ctx.arc(
      midCx + Math.cos(startRad) * (cr + 4 * u),
      midDialY + Math.sin(startRad) * (cr + 4 * u),
      2.8 * u,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#1E242B';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(
      midCx + Math.cos(endRad) * (cr + 4 * u),
      midDialY + Math.sin(endRad) * (cr + 4 * u),
      2.8 * u,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = '#374151';
    ctx.font = `500 ${Math.round(15 * u)}px "Open Sans", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(
      '0',
      midCx + Math.cos(startRad) * (cr + 10 * u),
      midDialY + Math.sin(startRad) * (cr + 10 * u) + 14 * u
    );
    ctx.textAlign = 'left';
    ctx.fillText(
      (maxPowerMw / 1000).toFixed(2),
      midCx + Math.cos(endRad) * (cr + 8 * u),
      midDialY + Math.sin(endRad) * (cr + 8 * u) + 14 * u
    );
  } else {
    const startRad = degToRad(230);
    const endRad = degToRad(130);
    const minRad = degToRad(energyMinDeg);
    const tMaxRad = degToRad(energyTrackEndDeg);

    // 0 and hardware scale max dots
    ctx.beginPath();
    ctx.arc(
      midCx + Math.cos(startRad) * (cr + 4 * u),
      midDialY + Math.sin(startRad) * (cr + 4 * u),
      2.8 * u,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#1E242B';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(
      midCx + Math.cos(endRad) * (cr + 4 * u),
      midDialY + Math.sin(endRad) * (cr + 4 * u),
      2.8 * u,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Min energy tick (5)
    ctx.beginPath();
    ctx.moveTo(
      midCx + Math.cos(minRad) * (cr - 25 * u),
      midDialY + Math.sin(minRad) * (cr - 25 * u)
    );
    ctx.lineTo(
      midCx + Math.cos(minRad) * (cr - 3.5 * u),
      midDialY + Math.sin(minRad) * (cr - 3.5 * u)
    );
    ctx.strokeStyle = '#6B7280';
    ctx.lineWidth = 1.7 * u;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      midCx + Math.cos(minRad) * (cr - 25 * u),
      midDialY + Math.sin(minRad) * (cr - 25 * u),
      2.2 * u,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#6B7280';
    ctx.fill();

    ctx.fillStyle = '#4B5563';
    ctx.font = `500 ${Math.round(14 * u)}px "Open Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(
      formatDialScaleLabel(dialMin),
      midCx + Math.cos(minRad) * (cr - 42 * u) + 2 * u,
      midDialY + Math.sin(minRad) * (cr - 42 * u) - 2 * u
    );

    // Treatment max tick (e.g. 500)
    if (dialTreatmentMax < dialScaleMax) {
      ctx.beginPath();
      ctx.moveTo(
        midCx + Math.cos(tMaxRad) * (cr - 26 * u),
        midDialY + Math.sin(tMaxRad) * (cr - 26 * u)
      );
      ctx.lineTo(
        midCx + Math.cos(tMaxRad) * (cr - 3.5 * u),
        midDialY + Math.sin(tMaxRad) * (cr - 3.5 * u)
      );
      ctx.strokeStyle = '#6B7280';
      ctx.lineWidth = 1.8 * u;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        midCx + Math.cos(tMaxRad) * (cr - 26 * u),
        midDialY + Math.sin(tMaxRad) * (cr - 26 * u),
        2.3 * u,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = '#6B7280';
      ctx.fill();

      ctx.fillStyle = '#4B5563';
      ctx.textAlign = 'center';
      ctx.fillText(
        formatDialScaleLabel(dialTreatmentMax),
        midCx + Math.cos(tMaxRad) * (cr - 44 * u),
        midDialY + Math.sin(tMaxRad) * (cr - 44 * u) + 4 * u
      );
    }

    ctx.fillStyle = '#374151';
    ctx.font = `500 ${Math.round(15 * u)}px "Open Sans", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(
      '0',
      midCx + Math.cos(startRad) * (cr + 10 * u),
      midDialY + Math.sin(startRad) * (cr + 10 * u) + 14 * u
    );
    ctx.textAlign = 'left';
    ctx.fillText(
      formatDialScaleLabel(dialScaleMax),
      midCx + Math.cos(endRad) * (cr + 8 * u),
      midDialY + Math.sin(endRad) * (cr + 8 * u) + 14 * u
    );
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#374151';
  ctx.font = `500 ${Math.round(18 * u)}px "Open Sans", sans-serif`;
  ctx.fillText(
    isMwMetric
      ? 'mW'
      : isPowerWMetric
      ? 'W'
      : isFluenceMetric
      ? 'J/cm²'
      : isIrradianceMetric
      ? 'W/cm²'
      : 'mJ',
    midCx,
    midDialY - 80 * u
  );

  ctx.fillStyle = '#1E242B';
  ctx.font = `500 ${Math.round(55 * u)}px "Open Sans", sans-serif`;
  ctx.fillText(
    isMwMetric
      ? `${currentPowerMw}`
      : isPowerWMetric
      ? params.settings.powerW.toFixed(2)
      : isFluenceMetric
      ? currentFluence.toFixed(1)
      : isIrradianceMetric
      ? currentIrradiance.toFixed(2)
      : `${Math.round(params.settings.energyMj)}`,
    midCx,
    midDialY - 10 * u
  );

  ctx.fillStyle = '#8B2E32';
  ctx.font = `500 ${Math.round(15.5 * u)}px "Open Sans", sans-serif`;
  ctx.fillText(
    isMwMetric || isPowerWMetric
      ? `( ${params.settings.energyMj.toFixed(1)} mJ${
          params.settings.dualPulse ? ' / pulse' : ''
        } )`
      : `( ${formatPowerReadout(params.settings.powerW)} )`,
    midCx,
    midDialY + 16 * u
  );

  // Enlarged Ready State circle + authentic 12-ray starburst icon at bottom of center dial
  const sbY = midDialY + 88 * u;
  const sbR = 40 * u;
  ctx.save();
  ctx.beginPath();
  ctx.arc(midCx, sbY, sbR, 0, Math.PI * 2);
  ctx.fillStyle = '#F7F8FA';
  ctx.fill();
  ctx.clip();

  for (let i = 0; i < 12; i++) {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    const isTopRay = i === 0;
    const isLongRay = i % 2 === 0;
    const rayLen = isTopRay ? sbR : isLongRay ? 29 * u : 21 * u;
    ctx.beginPath();
    ctx.moveTo(midCx, sbY);
    ctx.lineTo(midCx + Math.cos(a) * rayLen, sbY + Math.sin(a) * rayLen);
    ctx.strokeStyle = '#CFD4DA';
    ctx.lineWidth = (isTopRay ? 4.4 : isLongRay ? 4.2 : 3.8) * u;
    ctx.lineCap = isTopRay ? 'butt' : 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(midCx, sbY, 3.8 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#CFD4DA';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(midCx, sbY, sbR, 0, Math.PI * 2);
  ctx.strokeStyle = '#B43A3F';
  ctx.lineWidth = 2.4 * u;
  ctx.stroke();

  // --- RIGHT DIAL: Air & Water Spray (256px circle -> r = 128*u) ---
  const airEnabled =
    params.settings.airEnabled ?? params.settings.sprayEnabled !== false;
  const waterEnabled =
    params.settings.waterEnabled ?? params.settings.sprayEnabled !== false;
  const anySprayEnabled = airEnabled || waterEnabled;
  const maxSpray = params.settings.maxSprayLevel ?? 9;

  ctx.beginPath();
  ctx.arc(rightCx, dialCenterY, lr, 0, Math.PI * 2);
  ctx.fillStyle = '#ECEFF2';
  ctx.fill();
  ctx.strokeStyle = anySprayEnabled ? '#DFE4E8' : '#E6EAEF';
  ctx.lineWidth = 2 * u;
  ctx.stroke();

  // Air arc
  drawArc(
    ctx,
    rightCx,
    dialCenterY,
    lArcR,
    272,
    80,
    airEnabled ? '#DFE4E8' : '#E6EAEF',
    16 * u
  );
  const airRatio = Math.min(1, Math.max(0, params.settings.airLevel / maxSpray));
  if (airRatio > 0) {
    drawArc(
      ctx,
      rightCx,
      dialCenterY,
      lArcR,
      272,
      272 + airRatio * 168,
      airEnabled ? '#A81E24' : '#CBD1D8',
      16 * u
    );
  }

  // Water arc
  drawArc(
    ctx,
    rightCx,
    dialCenterY,
    lArcR,
    100,
    268,
    waterEnabled ? '#DFE4E8' : '#E6EAEF',
    16 * u
  );
  const waterRatio = Math.min(1, Math.max(0, params.settings.waterLevel / maxSpray));
  if (waterRatio > 0) {
    drawArc(
      ctx,
      rightCx,
      dialCenterY,
      lArcR,
      268 - waterRatio * 168,
      268,
      waterEnabled ? '#A81E24' : '#CBD1D8',
      16 * u
    );
  }

  // Center horizontal divider line
  ctx.beginPath();
  ctx.moveTo(rightCx - 94 * u, dialCenterY);
  ctx.lineTo(rightCx + 94 * u, dialCenterY);
  ctx.strokeStyle = anySprayEnabled ? '#D4DBE2' : '#E0E5EA';
  ctx.lineWidth = 1.8 * u;
  ctx.stroke();

  // Tick dots and 0 / maxSpray labels
  const dotR = 3 * u;
  const labelOffsetR = lr + 4 * u;
  const drawTickDot = (deg: number, dotColor: string) => {
    const rad = degToRad(deg);
    ctx.beginPath();
    ctx.arc(
      rightCx + Math.cos(rad) * labelOffsetR,
      dialCenterY + Math.sin(rad) * labelOffsetR,
      dotR,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = dotColor;
    ctx.fill();
  };
  drawTickDot(270, anySprayEnabled ? '#1E242B' : '#B8BEC7');
  drawTickDot(80, airEnabled ? '#1E242B' : '#B8BEC7');
  drawTickDot(100, waterEnabled ? '#1E242B' : '#B8BEC7');

  ctx.fillStyle = anySprayEnabled ? '#374151' : '#B8BEC7';
  ctx.font = `500 ${Math.round(16 * u)}px "Open Sans", sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText('0', rightCx - labelOffsetR - 6 * u, dialCenterY + 5 * u);
  ctx.textAlign = 'left';
  ctx.fillStyle = airEnabled ? '#374151' : '#B8BEC7';
  ctx.fillText(
    `${maxSpray}`,
    rightCx + Math.cos(degToRad(80)) * labelOffsetR + 6 * u,
    dialCenterY + Math.sin(degToRad(80)) * labelOffsetR + 5 * u
  );
  ctx.fillStyle = waterEnabled ? '#374151' : '#B8BEC7';
  ctx.fillText(
    `${maxSpray}`,
    rightCx + Math.cos(degToRad(100)) * labelOffsetR + 6 * u,
    dialCenterY + Math.sin(degToRad(100)) * labelOffsetR + 5 * u
  );

  // Top Wind Icon (3 curling streams)
  ctx.save();
  ctx.translate(rightCx - 17 * u, dialCenterY - 80 * u);
  ctx.scale(1.0 * u, 1.0 * u);
  ctx.strokeStyle = airEnabled ? '#7F868F' : '#C2C8D0';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5, 8);
  ctx.bezierCurveTo(9, 5.5, 13, 5.5, 17, 7);
  ctx.bezierCurveTo(19.5, 7.8, 21.4, 6.2, 20.5, 4.2);
  ctx.bezierCurveTo(19.6, 2.8, 17.5, 3.4, 17.8, 5.1);
  ctx.moveTo(4, 12);
  ctx.bezierCurveTo(10, 9.5, 17, 10.4, 24, 12.2);
  ctx.bezierCurveTo(27.6, 13.1, 30, 10.6, 29.2, 7.9);
  ctx.bezierCurveTo(28.4, 6.2, 26.2, 6.8, 26.2, 8.7);
  ctx.moveTo(5, 15.8);
  ctx.bezierCurveTo(9.5, 13.5, 14, 14.2, 17, 15.8);
  ctx.bezierCurveTo(19, 17, 18.6, 19.6, 16.3, 20.2);
  ctx.bezierCurveTo(14.8, 20.5, 14.4, 19, 15.4, 18.2);
  ctx.stroke();
  ctx.restore();

  // Air & Water numbers
  ctx.textAlign = 'center';
  ctx.font = `500 ${Math.round(37 * u)}px "Open Sans", sans-serif`;
  ctx.fillStyle = airEnabled ? '#1E242B' : '#B8BEC7';
  ctx.fillText(`${params.settings.airLevel}`, rightCx, dialCenterY - 11 * u);
  ctx.fillStyle = waterEnabled ? '#1E242B' : '#B8BEC7';
  ctx.fillText(`${params.settings.waterLevel}`, rightCx, dialCenterY + 44 * u);

  // Bottom 3 solid water droplets side-by-side
  for (let d = -1; d <= 1; d++) {
    const dx = rightCx + d * 12.5 * u;
    const dy = dialCenterY + 59 * u;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.bezierCurveTo(
      dx,
      dy,
      dx + 4.8 * u,
      dy + 5.8 * u,
      dx + 4.8 * u,
      dy + 9.2 * u
    );
    ctx.arc(dx, dy + 9.2 * u, 4.8 * u, 0, Math.PI, false);
    ctx.bezierCurveTo(dx - 4.8 * u, dy + 5.8 * u, dx, dy, dx, dy);
    ctx.closePath();
    ctx.fillStyle = waterEnabled ? '#8A9098' : '#C2C8D0';
    ctx.fill();
  }

  ctx.restore();
  ctx.textAlign = 'left';
}

export async function renderTeachingScreenshotPng(
  params: RenderTeachingScreenshotParams
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.ready,
        document.fonts.load('500 56px "Open Sans"'),
        document.fonts.load('600 18px "Open Sans"'),
      ]);
    } catch {
      // ignore if font preload fails
    }
  }

  const liveCanvas =
    params.capturedConsoleCanvas !== undefined
      ? params.capturedConsoleCanvas
      : await captureLiveConsoleCanvas();

  const isConsoleOnly = params.layout === 'console-only';
  const width = 1600;

  if (isConsoleOnly && liveCanvas && liveCanvas.width > 0 && liveCanvas.height > 0) {
    const pad = 28;
    const innerW = width - pad * 2;
    const innerH = Math.round((innerW * liveCanvas.height) / liveCanvas.width);
    const height = innerH + pad * 2;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize export canvas.');
    ctx.fillStyle = '#181A1F';
    ctx.fillRect(0, 0, width, height);
    drawContainedCanvas(ctx, liveCanvas, 0, 0, width, height, pad);
    return canvas.toDataURL('image/png');
  }

  // Fallback height or annotated/split layouts
  const height = isConsoleOnly ? 1070 : 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize export canvas.');

  ctx.fillStyle = isConsoleOnly ? '#181A1F' : '#F8FAFC';
  ctx.fillRect(0, 0, width, height);

  if (isConsoleOnly) {
    await drawLightWalkerScreen(ctx, 20, 16, width - 40, height - 32, params);
    return canvas.toDataURL('image/png');
  }

  if (params.layout === 'split-comparison' && params.pinnedReference?.blobUrl) {
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 28px "Open Sans", sans-serif';
    ctx.fillText(params.title || params.protocolName, 40, 56);
    ctx.fillStyle = '#475569';
    ctx.font = '500 16px "Open Sans", sans-serif';
    ctx.fillText(
      `Reference Comparison  ·  ${params.pinnedReference.name}`,
      40,
      84
    );

    drawRoundedRect(ctx, 40, 112, 740, 512, 16);
    ctx.fillStyle = '#0F172A';
    ctx.fill();

    try {
      const refImg = await loadImage(params.pinnedReference.blobUrl);
      const pad = 16;
      const boxW = 740 - pad * 2;
      const boxH = 512 - pad * 2;
      const scale = Math.min(boxW / refImg.width, boxH / refImg.height);
      const drawW = refImg.width * scale;
      const drawH = refImg.height * scale;
      ctx.drawImage(
        refImg,
        40 + pad + (boxW - drawW) / 2,
        112 + pad + (boxH - drawH) / 2,
        drawW,
        drawH
      );
    } catch {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 18px "Open Sans", sans-serif';
      ctx.fillText('Reference preview unavailable', 240, 368);
    }

    if (liveCanvas && liveCanvas.width > 0 && liveCanvas.height > 0) {
      drawContainedCanvas(ctx, liveCanvas, 804, 112, 756, 512, 4);
    } else {
      await drawLightWalkerScreen(ctx, 804, 112, 756, 512, params);
    }

    drawRoundedRect(ctx, 40, 646, width - 80, 274, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 18px "Open Sans", sans-serif';
    ctx.fillText('Clinical Teaching Notes', 68, 682);
    ctx.fillStyle = '#334155';
    ctx.font = '400 17px "Open Sans", sans-serif';
    wrapText(ctx, params.clinicalNotes || '', 68, 716, width - 136, 26, 7);

    return canvas.toDataURL('image/png');
  }

  // Annotated Slide Layout: Live console capture on left + Clinical Parameters & Notes sidebar on right
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 32px "Open Sans", sans-serif';
  ctx.fillText(params.title || params.protocolName, 40, 58);

  ctx.fillStyle = '#475569';
  ctx.font = '500 17px "Open Sans", sans-serif';
  const subtitleParts = [
    params.protocolCategory,
    params.courseName,
    params.presenter,
  ].filter(Boolean);
  ctx.fillText(subtitleParts.join('  ·  '), 40, 90);

  if (liveCanvas && liveCanvas.width > 0 && liveCanvas.height > 0) {
    drawContainedCanvas(ctx, liveCanvas, 36, 112, 1024, 768, 4);
  } else {
    await drawLightWalkerScreen(ctx, 36, 112, 1024, 768, params);
  }

  // Right-side Clinical Parameters & Teaching Notes card
  const cardX = 1084;
  const cardY = 114;
  const cardW = width - cardX - 40;
  const cardH = 762;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  const hpCatalog = params.handpieces?.length ? params.handpieces : HANDPIECES;
  const handpiece =
    hpCatalog.find((h) => h.id === params.settings.handpieceId) || hpCatalog[0];
  const metric = params.settings.centerDialMetric ?? 'mJ';
  const isMw = metric === 'mW';
  const isPowerW = metric === 'W';
  const isFluence = metric === 'J/cm2';
  const isIrradiance = metric === 'W/cm2';
  const spotMm = getEffectiveSpotMm(params.settings, handpiece);
  const fluenceVal =
    params.settings.fluenceJcm2 ??
    computeFluenceJcm2(params.settings.energyMj, spotMm);
  const irrVal =
    params.settings.irradianceWcm2 ??
    computeIrradianceWcm2(params.settings.powerW, spotMm);

  const paramRows: Array<[string, string]> = [
    ['Wavelength', params.settings.wavelength === 'Er:YAG' ? '2940 nm (Er:YAG)' : '1064 nm (Nd:YAG)'],
    [
      'Handpiece',
      params.settings.spotDiameterMm
        ? `${handpiece.shortCode} (Ø ${params.settings.spotDiameterMm} mm)`
        : handpiece.name,
    ],
    ['Pulse Mode', params.settings.pulseMode],
    [
      isMw || isPowerW
        ? 'Avg Power'
        : isFluence
        ? 'Fluence'
        : isIrradiance
        ? 'Power Density'
        : 'Pulse Energy',
      isPowerW
        ? `${params.settings.powerW.toFixed(2)} W (${params.settings.energyMj.toFixed(1)} mJ)`
        : isMw
        ? `${Math.round(params.settings.powerW * 1000)} mW (${params.settings.energyMj.toFixed(1)} mJ)`
        : isFluence
        ? `${fluenceVal.toFixed(1)} J/cm² (${formatPowerReadout(params.settings.powerW)})`
        : isIrradiance
        ? `${irrVal.toFixed(2)} W/cm² (${formatPowerReadout(params.settings.powerW)})`
        : `${Math.round(params.settings.energyMj)} mJ (${formatPowerReadout(params.settings.powerW)})`,
    ],
    ['Frequency', `${params.settings.frequencyHz.toFixed(1)} Hz`],
    [
      'Timer',
      params.settings.timerEnabled === false
        ? 'Off'
        : `${params.settings.timerSec ?? 60} s`,
    ],
    [
      'Air / Water',
      (() => {
        const airOn =
          params.settings.airEnabled ?? params.settings.sprayEnabled !== false;
        const waterOn =
          params.settings.waterEnabled ??
          params.settings.sprayEnabled !== false;
        if (!airOn && !waterOn) return 'Disabled (0 / 0)';
        return `${airOn ? params.settings.airLevel : 'Off'} / ${
          waterOn ? params.settings.waterLevel : 'Off'
        }`;
      })(),
    ],
  ];

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 17px "Open Sans", sans-serif';
  ctx.fillText('Protocol Parameters', cardX + 22, cardY + 34);

  let rowY = cardY + 64;
  for (const [label, val] of paramRows) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 13px "Open Sans", sans-serif';
    ctx.fillText(label, cardX + 22, rowY);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 13px "Open Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(val, cardX + cardW - 22, rowY);
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX + 22, rowY + 11);
    ctx.lineTo(cardX + cardW - 22, rowY + 11);
    ctx.stroke();

    rowY += 34;
  }

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 17px "Open Sans", sans-serif';
  ctx.fillText('Clinical Teaching Notes', cardX + 22, rowY + 24);

  ctx.fillStyle = '#334155';
  ctx.font = '400 15px "Open Sans", sans-serif';
  wrapText(
    ctx,
    params.clinicalNotes ||
      `Standard ${params.modelProfile?.name ?? 'LightWalker II'} clinical protocol parameters.`,
    cardX + 22,
    rowY + 54,
    cardW - 44,
    24,
    15
  );

  ctx.fillStyle = '#64748B';
  ctx.font = '500 13px "Open Sans", sans-serif';
  ctx.fillText(
    `LightWalker Studio  ·  Fotona ${params.modelProfile?.bezelTitle || params.modelProfile?.name || 'LightWalker II'} Interface`,
    40,
    920
  );

  return canvas.toDataURL('image/png');
}

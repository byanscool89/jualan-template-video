import type { AppleUiSceneTexts, PhotoFilterStyle } from '../types/store';

export interface AppleUiRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  elapsedSec: number;
  bpm: number;
  photoStyle: PhotoFilterStyle;
  songTitle: string;
  artist: string;
  sceneTexts: AppleUiSceneTexts;
  images: HTMLImageElement[];
}

export interface SceneInfo {
  index: number;
  name: string;
  startSec: number;
  endSec: number;
}

export const APPLE_UI_SCENES: SceneInfo[] = [
  { index: 1, name: 'Scene 1 · Desktop & AirDrop', startSec: 0, endSec: 6 },
  { index: 2, name: 'Scene 2 · Music Library', startSec: 6, endSec: 10 },
  { index: 3, name: 'Scene 3 · Frosted Player', startSec: 10, endSec: 14 },
  { index: 4, name: 'Scene 4 · Social Profile', startSec: 14, endSec: 18 },
  { index: 5, name: 'Scene 5 · 3D Story Carousel', startSec: 18, endSec: 22 },
  { index: 6, name: 'Scene 6 · Polaroid Arc', startSec: 22, endSec: 28 },
  { index: 7, name: 'Scene 7 · Navy Search Outro', startSec: 28, endSec: 32 },
];

export function getAppleUiSceneIndex(elapsedSec: number): number {
  const t = ((elapsedSec % 32) + 32) % 32;
  if (t < 6) return 1;
  if (t < 10) return 2;
  if (t < 14) return 3;
  if (t < 18) return 4;
  if (t < 22) return 5;
  if (t < 28) return 6;
  return 7;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(x: number): number {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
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

function getPhotoCssFilter(style: PhotoFilterStyle): string {
  switch (style) {
    case 'clean-original':
      return 'none';
    case 'retro-blur':
      return 'contrast(1.06) saturate(1.08) sepia(0.12)';
    case 'film-90s':
      return 'contrast(1.08) saturate(0.92) sepia(0.22)';
    case 'polaroid-warm':
      return 'contrast(1.04) saturate(1.1) sepia(0.25) brightness(1.03)';
    case 'bw-classic':
      return 'grayscale(1) contrast(1.18)';
    case 'vivid-jj':
      return 'contrast(1.12) saturate(1.22)';
    default:
      return 'none';
  }
}

function drawRoundedPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  photoStyle: PhotoFilterStyle,
  fallbackColor = '#d8d2c7',
) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.filter = getPhotoCssFilter(photoStyle);
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let drawW = w;
    let drawH = h;
    if (imgRatio > boxRatio) {
      drawH = h;
      drawW = h * imgRatio;
    } else {
      drawW = w;
      drawH = w / imgRatio;
    }
    ctx.drawImage(img, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
  } else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, fallbackColor);
    g.addColorStop(1, '#9f988c');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

function drawMacWindowChrome(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  radius = 12,
  bg = 'rgba(255, 255, 255, 0.94)',
) {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Title bar dots
  const dotY = y + 14;
  const dotColors = ['#ff5f56', '#ffbd2e', '#27c93f'];
  dotColors.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(x + 14 + i * 14, dotY, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  if (title) {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, x + w / 2, dotY + 3.5);
  }
  ctx.restore();
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  stroke?: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(
    -size * 0.6,
    -size * 0.15,
    -size * 0.55,
    -size * 0.72,
    0,
    -size * 0.28,
  );
  ctx.bezierCurveTo(
    size * 0.55,
    -size * 0.72,
    size * 0.6,
    -size * 0.15,
    0,
    size * 0.35,
  );
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCursor(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 19);
  ctx.lineTo(4.8, 14.8);
  ctx.lineTo(8.5, 22);
  ctx.lineTo(11.4, 20.5);
  ctx.lineTo(7.7, 13.5);
  ctx.lineTo(13.8, 13.5);
  ctx.closePath();
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawSubtleFilmGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  const seedBase = Math.floor(t * 24) * 131;
  for (let i = 0; i < 65; i += 1) {
    const gx = ((seedBase + i * 733) % 997) / 997;
    const gy = ((seedBase + i * 1423) % 991) / 991;
    ctx.fillRect(gx * w, gy * h, 1.5, 1.5);
  }
  ctx.restore();
}

function pickImg(images: HTMLImageElement[], idx: number): HTMLImageElement | undefined {
  if (images.length === 0) return undefined;
  return images[((idx % images.length) + images.length) % images.length];
}

/**
 * Renders the 32-second, 7-scene Apple-like aesthetic fan-edit motion graphics video
 * at 4:3 (base coordinate system 768x576, automatically scaled to any canvas size).
 */
export function renderAppleUiAestheticFrame(params: AppleUiRenderParams): void {
  const {
    ctx,
    width,
    height,
    elapsedSec,
    bpm,
    photoStyle,
    songTitle,
    artist,
    sceneTexts,
    images,
  } = params;

  const loaded = images.filter((img) => img.complete && img.naturalWidth > 0);
  const t = ((elapsedSec % 32) + 32) % 32;
  const beatDur = 60 / Math.max(60, Math.min(200, bpm || 110));
  const beatFrac = (t % beatDur) / beatDur;
  const beatPulse = Math.pow(1 - beatFrac, 3);

  // Normalize coordinate space to exact 768x576 (4:3)
  const W = 768;
  const H = 576;
  ctx.save();
  const scaleX = width / W;
  const scaleY = height / H;
  ctx.scale(scaleX, scaleY);

  // Subtle camera drift shared across scenes
  const driftX = Math.sin(t * 0.75) * 4;
  const driftY = Math.cos(t * 0.55) * 3;

  // =========================================================================
  // SCENE 1 (0–6s): Desktop Computer UI + AirDrop Accept + Heart + Folder
  // =========================================================================
  if (t < 6) {
    const local = t;
    const enter = easeInOutCubic(local / 0.7);
    const exit = local > 5.4 ? easeInOutCubic((local - 5.4) / 0.6) : 0;

    // Muted blue-gray Apple desktop background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#8d9cb0');
    bg.addColorStop(0.55, '#76869b');
    bg.addColorStop(1, '#5e6d82');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle soft wallpaper light wash
    const glow = ctx.createRadialGradient(W * 0.3, H * 0.25, 30, W * 0.3, H * 0.25, 420);
    glow.addColorStop(0, 'rgba(255,255,255,0.18)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Top translucent macOS Menu Bar
    ctx.fillStyle = 'rgba(248, 250, 252, 0.76)';
    ctx.fillRect(0, 0, W, 26);
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('   Finder   File   Edit   View   Photos', 16, 17);
    ctx.textAlign = 'right';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText('Wi-Fi · 100% · Sun 16:20', W - 16, 17);

    // Camera wrapper with gentle zoom-in transition at end
    ctx.save();
    const camZoom = 1 + local * 0.008 + exit * 0.14;
    ctx.translate(W / 2 + driftX, H / 2 + driftY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-W / 2, -H / 2);

    // Elegant serif italic text at top: "love you indah"
    ctx.save();
    ctx.globalAlpha = enter;
    ctx.fillStyle = '#fffdf8';
    ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    ctx.shadowBlur = 14;
    ctx.font = 'italic 52px "Instrument Serif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(sceneTexts.scene1Title || 'love you indah', W / 2, 82);
    ctx.restore();

    // Left Photo Viewer Window #1 (subtle 3D tilt)
    ctx.save();
    const win1Y = 128 + (1 - enter) * 28 + Math.sin(local * 1.4) * 3;
    ctx.translate(160, win1Y + 115);
    ctx.rotate(-0.03);
    ctx.translate(-160, -(win1Y + 115));
    drawMacWindowChrome(ctx, 46, win1Y, 232, 238, 'IMG_0412.JPG');
    drawRoundedPhoto(ctx, pickImg(loaded, 0), 58, win1Y + 30, 208, 196, 8, photoStyle, '#cbd5e1');
    ctx.restore();

    // Center-bottom Photo Viewer Window #2 + Heart icon that turns red at 3.0s
    ctx.save();
    const win2Y = 175 + (1 - enter) * 40 + Math.cos(local * 1.2) * 3;
    drawMacWindowChrome(ctx, 250, win2Y, 236, 248, 'memories.heic');
    drawRoundedPhoto(ctx, pickImg(loaded, 1), 262, win2Y + 30, 212, 182, 8, photoStyle, '#d6cfc0');
    const heartTurnedRed = local >= 3.05;
    const heartPop = heartTurnedRed
      ? 1 + Math.sin(clamp01((local - 3.05) / 0.35) * Math.PI) * 0.35
      : 1;
    ctx.save();
    ctx.translate(454, win2Y + 228);
    ctx.scale(heartPop, heartPop);
    drawHeart(
      ctx,
      0,
      0,
      14,
      heartTurnedRed ? '#e11d48' : 'rgba(100,116,139,0.22)',
      heartTurnedRed ? '#be123c' : '#64748b',
    );
    ctx.restore();
    ctx.fillStyle = '#475569';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(heartTurnedRed ? 'Saved to Favorites' : 'Preview', 266, win2Y + 231);
    ctx.restore();

    // Sliding Folder Window from right (slides in at 3.4s)
    const folderSlide = easeInOutCubic((local - 3.3) / 0.85);
    if (folderSlide > 0.01) {
      const fx = W + 20 - folderSlide * 270;
      const fy = 228;
      drawMacWindowChrome(ctx, fx, fy, 224, 192, 'Archive · Folder');
      for (let i = 0; i < 4; i += 1) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        drawRoundedPhoto(
          ctx,
          pickImg(loaded, i + 2),
          fx + 14 + col * 100,
          fy + 34 + row * 74,
          92,
          64,
          6,
          photoStyle,
          '#e2e8f0',
        );
      }
    }

    // AirDrop Popup (top-right) + Cursor clicking "Accept" at 2.15s
    const airdropPop = easeOutBack((local - 0.55) / 0.55);
    const acceptClicked = local >= 2.15;
    if (airdropPop > 0.01) {
      const ax = 472;
      const ay = 104;
      const aw = 248;
      const ah = 152;
      ctx.save();
      ctx.translate(ax + aw / 2, ay + ah / 2);
      ctx.scale(airdropPop, airdropPop);
      ctx.translate(-(ax + aw / 2), -(ay + ah / 2));

      ctx.shadowColor = 'rgba(15, 23, 42, 0.34)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 12;
      roundRectPath(ctx, ax, ay, aw, ah, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AirDrop', ax + aw / 2, ay + 24);
      ctx.fillStyle = '#475569';
      ctx.font = '500 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        `${sceneTexts.username || '@febyan.puther'} wants to share photos`,
        ax + aw / 2,
        ay + 40,
      );

      drawRoundedPhoto(ctx, pickImg(loaded, 2), ax + 68, ay + 48, 112, 62, 8, photoStyle, '#cbd5e1');

      // Decline / Accept buttons
      roundRectPath(ctx, ax + 16, ay + 118, 102, 24, 7);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Decline', ax + 67, ay + 134);

      roundRectPath(ctx, ax + 130, ay + 118, 102, 24, 7);
      ctx.fillStyle = acceptClicked ? '#16a34a' : '#2563eb';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(acceptClicked ? 'Accepted ✓' : 'Accept', ax + 181, ay + 134);
      ctx.restore();

      // Animated macOS cursor moving to "Accept" then to Heart
      const toAccept = easeInOutCubic((local - 1.1) / 0.95);
      const toHeart = easeInOutCubic((local - 2.35) / 0.65);
      let cx = 690 - toAccept * 42;
      let cy = 320 - toAccept * 88;
      if (local > 2.35) {
        cx = 648 - toHeart * 194;
        cy = 232 + toHeart * 172;
      }
      const clickScale =
        (local > 2.1 && local < 2.28) || (local > 3.0 && local < 3.18) ? 0.86 : 1;
      drawCursor(ctx, cx, cy, clickScale);
    }

    // Bottom Frosted Dock
    const dockW = 340;
    const dockX = (W - dockW) / 2;
    const dockY = H - 62;
    roundRectPath(ctx, dockX, dockY, dockW, 46, 15);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const dockColors = ['#3b82f6', '#ec4899', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#1e293b'];
    dockColors.forEach((col, i) => {
      const ix = dockX + 20 + i * 44;
      const iy = dockY + 8;
      roundRectPath(ctx, ix, iy, 30, 30, 8);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(ix + 6, iy + 6, 18, 6);
    });

    ctx.restore();
  }

  // =========================================================================
  // SCENE 2 (6–10s): Cream-White Music Library App + Playlists Grid + Zoom
  // =========================================================================
  else if (t < 10) {
    const local = t - 6;
    const zoom = 1 + easeInOutCubic(local / 4) * 0.14;

    ctx.fillStyle = '#f8f5ef';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2 + driftX * 0.7, H / 2 + driftY * 0.7);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);

    // Main app window
    drawMacWindowChrome(ctx, 26, 24, W - 52, H - 48, 'Music Library', 16, '#fffdf9');

    // Left Sidebar
    ctx.fillStyle = '#f3eee4';
    ctx.fillRect(26, 52, 186, H - 76);
    ctx.strokeStyle = '#e5dfd3';
    ctx.beginPath();
    ctx.moveTo(212, 52);
    ctx.lineTo(212, H - 24);
    ctx.stroke();

    ctx.fillStyle = '#78716c';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIBRARY', 44, 80);

    const navItems = ['Listen Now', 'Recently Added', 'Favorite Albums', 'Shared Playlists'];
    navItems.forEach((item, idx) => {
      const ny = 96 + idx * 28;
      if (idx === 1) {
        roundRectPath(ctx, 36, ny - 15, 164, 24, 6);
        ctx.fillStyle = '#e7dfd0';
        ctx.fill();
      }
      ctx.fillStyle = idx === 1 ? '#1c1917' : '#57534e';
      ctx.font = idx === 1 ? '700 11.5px "Plus Jakarta Sans", sans-serif' : '500 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(item, 46, ny);
    });

    // Mini player card in sidebar
    roundRectPath(ctx, 38, 332, 160, 198, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#e7e1d6';
    ctx.stroke();
    drawRoundedPhoto(ctx, pickImg(loaded, 0), 48, 342, 140, 122, 8, photoStyle, '#d6cfc0');
    ctx.fillStyle = '#1c1917';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(songTitle.slice(0, 20), 48, 482);
    ctx.fillStyle = '#78716c';
    ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(artist.slice(0, 22), 48, 497);
    // Mini progress bar
    roundRectPath(ctx, 48, 509, 140, 4, 2);
    ctx.fillStyle = '#e7e1d6';
    ctx.fill();
    roundRectPath(ctx, 48, 509, 45 + local * 18, 4, 2);
    ctx.fillStyle = '#b91c1c';
    ctx.fill();

    // Right Main Playlist Grid Header
    ctx.fillStyle = '#1c1917';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Playlists', 236, 92);

    ctx.fillStyle = '#7f1d1d';
    ctx.font = 'italic 22px "Instrument Serif", Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(sceneTexts.scene2Text || 'every frame stays warm', W - 48, 92);
    ctx.textAlign = 'left';

    const playlists = [
      'late afternoon',
      'little moments',
      'quiet hours',
      'gallery walk',
      'favorite smile',
    ];

    playlists.forEach((label, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const px = 236 + col * 164;
      const py = 114 + row * 196;
      const stagger = easeOutBack((local - idx * 0.14) / 0.55);
      ctx.save();
      ctx.translate(px + 74, py + 74);
      ctx.scale(Math.max(0.85, stagger), Math.max(0.85, stagger));
      ctx.translate(-(px + 74), -(py + 74));

      ctx.shadowColor = 'rgba(28, 25, 23, 0.14)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      roundRectPath(ctx, px, py, 148, 148, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      drawRoundedPhoto(ctx, pickImg(loaded, idx), px, py, 148, 148, 12, photoStyle, '#e5dfd3');

      ctx.fillStyle = '#1c1917';
      ctx.font = '600 12.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(label, px + 2, py + 168);
      ctx.fillStyle = '#78716c';
      ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${12 + idx * 5} photos`, px + 2, py + 183);
      ctx.restore();
    });

    ctx.restore();
  }

  // =========================================================================
  // SCENE 3 (10–14s): Deep Burgundy + Frosted Music Player + 2 Floating Cards
  // =========================================================================
  else if (t < 14) {
    const local = t - 10;
    const enter = easeInOutCubic(local / 0.65);

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#5a1324');
    bg.addColorStop(0.55, '#3b0a17');
    bg.addColorStop(1, '#22050c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Warm ambient burgundy glow
    const glow = ctx.createRadialGradient(W * 0.28, H * 0.45, 20, W * 0.28, H * 0.45, 340);
    glow.addColorStop(0, 'rgba(244, 114, 182, 0.22)');
    glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(driftX, driftY);

    // Large serif italic text at top
    ctx.save();
    ctx.globalAlpha = enter;
    ctx.fillStyle = '#fdf2f4';
    ctx.font = 'italic 54px "Instrument Serif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(sceneTexts.scene3Text || 'still my favorite memory', W / 2, 78);
    ctx.restore();

    // Left Frosted-Glass Music Player Card
    const cardX = 56 - (1 - enter) * 32;
    const cardY = 120;
    const cardW = 304;
    const cardH = 388;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 16;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    drawRoundedPhoto(ctx, pickImg(loaded, 1), cardX + 22, cardY + 22, 260, 220, 14, photoStyle, '#7f1d1d');

    ctx.fillStyle = '#fffdf8';
    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(songTitle.slice(0, 26), cardX + 24, cardY + 272);
    ctx.fillStyle = 'rgba(255, 253, 248, 0.72)';
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(artist.slice(0, 28), cardX + 24, cardY + 291);

    // Beat-reactive waveform
    const bars = 26;
    for (let i = 0; i < bars; i += 1) {
      const bx = cardX + 24 + i * 9.8;
      const amp =
        6 +
        Math.abs(Math.sin(t * 7.5 + i * 0.55)) * (16 + beatPulse * 14);
      roundRectPath(ctx, bx, cardY + 324 - amp / 2, 5, amp, 2.5);
      ctx.fillStyle = i < bars * (0.35 + local * 0.1) ? '#fda4af' : 'rgba(255,255,255,0.34)';
      ctx.fill();
    }

    // Progress bar
    roundRectPath(ctx, cardX + 24, cardY + 352, 256, 4, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fill();
    roundRectPath(ctx, cardX + 24, cardY + 352, 90 + local * 34, 4, 2);
    ctx.fillStyle = '#fffdf8';
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText('01:12', cardX + 24, cardY + 372);
    ctx.textAlign = 'right';
    ctx.fillText('04:31', cardX + 280, cardY + 372);
    ctx.restore();

    // Two 3D Floating Photo Cards on the right
    const float1Y = 128 + Math.sin(local * 2.1) * 7;
    ctx.save();
    ctx.translate(546, float1Y + 106);
    ctx.rotate(0.055 - beatPulse * 0.015);
    ctx.scale(1 + beatPulse * 0.02, 1 + beatPulse * 0.02);
    ctx.shadowColor = 'rgba(0,0,0,0.48)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;
    roundRectPath(ctx, -118, -106, 236, 212, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    drawRoundedPhoto(ctx, pickImg(loaded, 2), -110, -98, 220, 196, 12, photoStyle, '#9f1239');
    ctx.restore();

    const float2Y = 304 + Math.cos(local * 1.8) * 7;
    ctx.save();
    ctx.translate(520, float2Y + 95);
    ctx.rotate(-0.065 + beatPulse * 0.015);
    ctx.scale(1 + beatPulse * 0.025, 1 + beatPulse * 0.025);
    ctx.shadowColor = 'rgba(0,0,0,0.52)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 16;
    roundRectPath(ctx, -124, -95, 248, 190, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    drawRoundedPhoto(ctx, pickImg(loaded, 3), -116, -87, 232, 174, 12, photoStyle, '#881337');
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // SCENE 4 (14–18s): White Social Media Profile Page + Scrolling Photo Grid
  // =========================================================================
  else if (t < 18) {
    const local = t - 14;
    const scrollPx = easeInOutCubic(local / 4) * 190;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, H);

    // Centered sleek white profile container
    const px = 98;
    const py = 20;
    const pw = W - 196;
    const ph = H - 40;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    roundRectPath(ctx, px, py, pw, ph, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // Profile Header
    ctx.save();
    roundRectPath(ctx, px, py, pw, ph, 22);
    ctx.clip();

    // Top bar
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sceneTexts.username || '@febyan.puther', W / 2, py + 32);
    ctx.strokeStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.moveTo(px, py + 46);
    ctx.lineTo(px + pw, py + 46);
    ctx.stroke();

    // Circular Avatar
    const avX = px + 34;
    const avY = py + 64;
    ctx.save();
    ctx.beginPath();
    ctx.arc(avX + 38, avY + 38, 41, 0, Math.PI * 2);
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    drawRoundedPhoto(ctx, pickImg(loaded, 0), avX, avY, 76, 76, 38, photoStyle, '#e2e8f0');

    // Stats (Posts, Followers, Following)
    const stats = [
      { n: '142', l: 'Posts' },
      { n: '12.4K', l: 'Followers' },
      { n: '318', l: 'Following' },
    ];
    stats.forEach((st, idx) => {
      const sx = px + 210 + idx * 116;
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 17px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.n, sx, avY + 34);
      ctx.fillStyle = '#64748b';
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(st.l, sx, avY + 51);
    });

    // Bio
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sceneTexts.username || '@febyan.puther', avX, avY + 100);
    ctx.fillStyle = '#475569';
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      sceneTexts.profileBio || 'collecting quiet afternoons & favorite moments ✦',
      avX,
      avY + 118,
    );

    // Follow / Message pills
    roundRectPath(ctx, avX, avY + 130, 240, 28, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Following', avX + 120, avY + 148);

    roundRectPath(ctx, avX + 252, avY + 130, 240, 28, 8);
    ctx.fillStyle = '#f1f5f9';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Message', avX + 372, avY + 148);

    // Scrolling 3-Column Photo Grid (clipped cleanly below header)
    const gridTop = py + 244;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 14, gridTop, pw - 28, ph - 252);
    ctx.clip();

    const cellGap = 6;
    const cellW = (pw - 28 - cellGap * 2) / 3;
    const cellH = cellW * 1.05;

    for (let i = 0; i < 9; i += 1) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const gx = px + 14 + col * (cellW + cellGap);
      const gy = gridTop + row * (cellH + cellGap) - scrollPx;
      drawRoundedPhoto(
        ctx,
        pickImg(loaded, i),
        gx,
        gy,
        cellW,
        cellH,
        4,
        photoStyle,
        '#e2e8f0',
      );
    }
    ctx.restore();
    ctx.restore();
  }

  // =========================================================================
  // SCENE 5 (18–22s): Black Background + Rotating 3D Story Cards Carousel
  // =========================================================================
  else if (t < 22) {
    const local = t - 18;
    const angleBase = local * 1.15;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    // Subtle dark vignette glow
    const spot = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 360);
    spot.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    const cardCount = 5;
    const cards = Array.from({ length: cardCount }, (_, i) => {
      const theta = angleBase + (i * Math.PI * 2) / cardCount;
      const depth = Math.cos(theta); // -1 back .. +1 front
      const xOffset = Math.sin(theta) * 245;
      const scale = 0.64 + ((depth + 1) / 2) * 0.44;
      const alpha = 0.35 + ((depth + 1) / 2) * 0.65;
      return { i, theta, depth, xOffset, scale, alpha };
    });

    // Painter's algorithm: draw back-to-front
    cards.sort((a, b) => a.depth - b.depth);

    for (const c of cards) {
      const cw = 216;
      const ch = 384;
      ctx.save();
      ctx.globalAlpha = c.alpha;
      ctx.translate(W / 2 + c.xOffset, H / 2 + 6 - c.depth * 10);
      ctx.scale(c.scale, c.scale);
      // Slight 3D tilt by horizontal position
      ctx.transform(1, Math.sin(c.theta) * 0.05, 0, 1, 0, 0);

      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 28;
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 20);
      ctx.fillStyle = '#18181b';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      drawRoundedPhoto(
        ctx,
        pickImg(loaded, c.i),
        -cw / 2,
        -ch / 2,
        cw,
        ch,
        20,
        photoStyle,
        '#27272a',
      );

      // Top & bottom story readability scrims
      const topScrim = ctx.createLinearGradient(0, -ch / 2, 0, -ch / 2 + 80);
      topScrim.addColorStop(0, 'rgba(0,0,0,0.68)');
      topScrim.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topScrim;
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, 80, 20);
      ctx.fill();

      const botScrim = ctx.createLinearGradient(0, ch / 2 - 80, 0, ch / 2);
      botScrim.addColorStop(0, 'rgba(0,0,0,0)');
      botScrim.addColorStop(1, 'rgba(0,0,0,0.75)');
      ctx.fillStyle = botScrim;
      roundRectPath(ctx, -cw / 2, ch / 2 - 80, cw, 80, 20);
      ctx.fill();

      // Story progress bar segments
      const segW = (cw - 32) / 3;
      for (let s = 0; s < 3; s += 1) {
        const sx = -cw / 2 + 12 + s * (segW + 4);
        roundRectPath(ctx, sx, -ch / 2 + 12, segW, 3, 1.5);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fill();
        if (s === 0 || (s === 1 && c.depth > 0.2)) {
          roundRectPath(
            ctx,
            sx,
            -ch / 2 + 12,
            s === 0 ? segW : segW * ((local / 4) % 1),
            3,
            1.5,
          );
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      }

      // Username header
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(sceneTexts.username || '@febyan.puther', -cw / 2 + 14, -ch / 2 + 32);

      // Message field + heart icon at bottom
      roundRectPath(ctx, -cw / 2 + 12, ch / 2 - 42, cw - 54, 28, 14);
      ctx.strokeStyle = 'rgba(255,255,255,0.62)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Send message...', -cw / 2 + 24, ch / 2 - 24);

      drawHeart(ctx, cw / 2 - 22, ch / 2 - 27, 11, '#f43f5e', '#ffffff');

      // Border highlight on front card
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 20);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    }
  }

  // =========================================================================
  // SCENE 6 (22–28s): Burgundy + Polaroid Fan-Out Arc + Serif Text + Music Pill
  // =========================================================================
  else if (t < 28) {
    const local = t - 22;
    const firstEnter = easeOutBack(local / 0.85);
    const fanProgress = easeInOutCubic((local - 1.55) / 1.45);

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#5a1324');
    bg.addColorStop(0.55, '#3e0c19');
    bg.addColorStop(1, '#25060e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(driftX * 0.8, driftY * 0.8);

    const polaroidSpecs = [
      { idx: 1, targetX: -225, targetY: 34, targetRot: -0.26, note: 'quiet hours' },
      { idx: 2, targetX: -115, targetY: 6, targetRot: -0.13, note: 'little moments' },
      { idx: 3, targetX: 115, targetY: 6, targetRot: 0.13, note: 'gallery walk' },
      { idx: 4, targetX: 225, targetY: 34, targetRot: 0.26, note: 'favorite smile' },
      // Center hero polaroid drawn last on top
      {
        idx: 0,
        targetX: 0,
        targetY: -12,
        targetRot: Math.sin(local * 1.1) * 0.025,
        note: sceneTexts.polaroidCaption || 'our favorite day',
      },
    ];

    polaroidSpecs.forEach((p, orderIdx) => {
      const isCenter = orderIdx === polaroidSpecs.length - 1;
      const spread = isCenter ? 1 : fanProgress;
      if (!isCenter && spread < 0.02) return;

      const x = W / 2 + p.targetX * spread;
      const y = 228 + p.targetY * spread;
      const rot = p.targetRot * spread;
      const sc = isCenter ? firstEnter * (1 + beatPulse * 0.02) : 0.92 * spread;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(sc, sc);

      const pw = 188;
      const ph = 228;
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 12;
      roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 6);
      ctx.fillStyle = '#fcfaf5';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      drawRoundedPhoto(
        ctx,
        pickImg(loaded, p.idx),
        -pw / 2 + 12,
        -ph / 2 + 12,
        pw - 24,
        166,
        3,
        photoStyle,
        '#d6cfc0',
      );

      // Handwritten-style Polaroid caption
      ctx.fillStyle = '#292524';
      ctx.font = '600 21px "Caveat", cursive';
      ctx.textAlign = 'center';
      ctx.fillText(p.note, 0, ph / 2 - 18);
      ctx.restore();
    });

    // Serif italic text below
    ctx.fillStyle = '#fdf2f4';
    ctx.font = 'italic 46px "Instrument Serif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(sceneTexts.scene6Text || 'always in my heart', W / 2, 462);

    // Small frosted music pill widget
    const pillW = 264;
    const pillH = 38;
    const pillX = (W - pillW) / 2;
    const pillY = 492;
    roundRectPath(ctx, pillX, pillY, pillW, pillH, 19);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawRoundedPhoto(ctx, pickImg(loaded, 0), pillX + 7, pillY + 6, 26, 26, 13, photoStyle, '#f43f5e');
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${songTitle} · ${artist}`.slice(0, 26), pillX + 42, pillY + 23);

    // Mini animated music bars inside pill
    for (let b = 0; b < 4; b += 1) {
      const bh = 5 + Math.abs(Math.sin(t * 9 + b * 1.2)) * 11;
      roundRectPath(ctx, pillX + pillW - 34 + b * 6, pillY + 19 - bh / 2, 3, bh, 1.5);
      ctx.fillStyle = '#fda4af';
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // SCENE 7 (28–32s): Dark Navy Outro + Search Bar Typing @febyan.puther
  // =========================================================================
  else {
    const local = t - 28;
    const targetText = sceneTexts.username || '@febyan.puther';
    const typedCount = Math.min(
      targetText.length,
      Math.floor(clamp01(local / 2.6) * (targetText.length + 1)),
    );
    const typedStr = targetText.slice(0, typedCount);

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#0b1224');
    bg.addColorStop(1, '#050814');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle navy ambient halo
    const halo = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 320);
    halo.addColorStop(0, 'rgba(96, 165, 250, 0.14)');
    halo.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    const barW = 430;
    const barH = 58;
    const barX = (W - barW) / 2;
    const barY = (H - barH) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 32;
    roundRectPath(ctx, barX, barY, barW, barH, 29);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Magnifying glass icon
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(barX + 34, barY + 27, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(barX + 40, barY + 33);
    ctx.lineTo(barX + 46, barY + 39);
    ctx.stroke();

    // Typed text + blinking caret
    ctx.fillStyle = '#f8fafc';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(typedStr, barX + 60, barY + 36);

    const showCaret = Math.floor(local * 3) % 2 === 0;
    if (showCaret) {
      const tw = ctx.measureText(typedStr).width;
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(barX + 62 + tw, barY + 16, 2.2, 26);
    }

    // Subtle nostalgic subtitle
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.font = 'italic 22px "Instrument Serif", Georgia, serif';
    ctx.fillText(sceneTexts.scene1Title || 'love you indah', W / 2, barY + 96);
    ctx.restore();
  }

  // Smooth fade-dip transitions between scenes + light cinematic film grain
  const boundaries = [6, 10, 14, 18, 22, 28];
  for (const b of boundaries) {
    const dist = Math.abs(t - b);
    if (dist < 0.22) {
      const alpha = (1 - dist / 0.22) * 0.32;
      ctx.fillStyle = `rgba(10, 10, 14, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  drawSubtleFilmGrain(ctx, W, H, t);
  ctx.restore();
}

import type {
  AppleUiSceneTexts,
  EffectPreset,
  JedagIntensity,
  LyricLine,
  PhotoFilterStyle,
} from '../types/store';
import { formatTimecode, getBeatAndLyricState } from './storeLogic';
import { renderAppleUiAestheticFrame } from './appleUiRenderer';

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  elapsedSec: number;
  bpm: number;
  effectPreset: EffectPreset;
  photoStyle: PhotoFilterStyle;
  jedagIntensity: JedagIntensity;
  showVhsStamp: boolean;
  showLyrics: boolean;
  headline: string;
  names: string;
  sceneCaption: string;
  songTitle: string;
  artist: string;
  accentHex: string;
  lyrics: LyricLine[];
  images: HTMLImageElement[];
  sceneTexts?: AppleUiSceneTexts;
}

const DEFAULT_APPLE_UI_TEXTS: AppleUiSceneTexts = {
  scene1Title: 'love you indah',
  scene2Text: 'every frame stays warm',
  scene3Text: 'still my favorite memory',
  username: '@febyan.puther',
  profileBio: 'collecting quiet afternoons & favorite moments ✦',
  polaroidCaption: 'our favorite day',
  scene6Text: 'always in my heart',
};

function getCssFilter(style: PhotoFilterStyle, beatPulse: number): string {
  switch (style) {
    case 'clean-original':
      return 'none';
    case 'retro-blur': {
      const blurPx = (1.6 - beatPulse * 1.1).toFixed(2);
      return `blur(${Math.max(0.2, Number(blurPx))}px) contrast(1.12) saturate(1.18) sepia(0.18)`;
    }
    case 'film-90s':
      return 'contrast(1.1) saturate(0.92) sepia(0.26) brightness(0.98)';
    case 'polaroid-warm':
      return 'contrast(1.06) saturate(1.15) sepia(0.32) brightness(1.04)';
    case 'bw-classic':
      return 'grayscale(1) contrast(1.28) brightness(1.02)';
    case 'vivid-jj':
      return `contrast(1.22) saturate(${(1.32 + beatPulse * 0.25).toFixed(2)}) brightness(1.04)`;
    default:
      return 'none';
  }
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  scale: number,
  offsetX: number,
  offsetY: number,
) {
  if (!img.complete || img.naturalWidth === 0) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = w / h;

  let drawW = w;
  let drawH = h;
  if (imgRatio > canvasRatio) {
    drawH = h;
    drawW = h * imgRatio;
  } else {
    drawW = w;
    drawH = w / imgRatio;
  }

  drawW *= scale;
  drawH *= scale;

  const dx = (w - drawW) / 2 + offsetX;
  const dy = (h - drawH) / 2 + offsetY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  const totalHeight = lines.length * lineHeight;
  const startY = centerY - totalHeight / 2 + lineHeight / 2;

  lines.forEach((line, idx) => {
    const y = startY + idx * lineHeight;
    ctx.strokeText(line, centerX, y);
    ctx.fillText(line, centerX, y);
  });
}

export function renderStudioFrame(params: RenderFrameParams): void {
  const {
    ctx,
    width: w,
    height: h,
    elapsedSec,
    bpm,
    effectPreset,
    photoStyle,
    jedagIntensity,
    showVhsStamp,
    showLyrics,
    headline,
    names,
    sceneCaption,
    songTitle,
    artist,
    accentHex,
    lyrics,
    images,
    sceneTexts,
  } = params;

  if (effectPreset === 'apple-ui-aesthetic') {
    renderAppleUiAestheticFrame({
      ctx,
      width: w,
      height: h,
      elapsedSec,
      bpm,
      photoStyle,
      songTitle,
      artist,
      sceneTexts: sceneTexts || DEFAULT_APPLE_UI_TEXTS,
      images,
    });
    return;
  }

  const loadedImages = images.filter((img) => img.complete && img.naturalWidth > 0);
  const frame = getBeatAndLyricState(
    elapsedSec,
    bpm,
    lyrics,
    Math.max(1, loadedImages.length),
    jedagIntensity,
  );

  const isJedag = effectPreset === 'jedag-jedug';
  const zoom = isJedag
    ? frame.zoomScale
    : 1.02 + Math.sin(elapsedSec * 0.9) * 0.03 + frame.beatPulse * 0.03;
  const shakeX = isJedag ? frame.shakeX : Math.sin(elapsedSec * 2) * 2;
  const shakeY = isJedag ? frame.shakeY : Math.cos(elapsedSec * 1.5) * 2;

  ctx.save();
  ctx.fillStyle = '#141210';
  ctx.fillRect(0, 0, w, h);

  const filterString = getCssFilter(photoStyle, frame.beatPulse);

  if (loadedImages.length > 0) {
    const currentImg = loadedImages[frame.photoIndex % loadedImages.length];
    const nextImg = loadedImages[frame.nextPhotoIndex % loadedImages.length];

    // Background full-bleed photo with Jedag Jedug beat pulse
    ctx.save();
    ctx.filter = filterString;
    drawCoverImage(ctx, currentImg, w, h, zoom, shakeX, shakeY);

    if (frame.photoTransition > 0 && loadedImages.length > 1) {
      ctx.globalAlpha = frame.photoTransition;
      drawCoverImage(
        ctx,
        nextImg,
        w,
        h,
        zoom + (1 - frame.photoTransition) * 0.08,
        -shakeX * 0.6,
        shakeY * 0.6,
      );
    }
    ctx.restore();

    // Subtle Jedag Jedug RGB chromatic split ghost on beat hit
    if (isJedag && frame.rgbSplitPx > 1.8) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.2 * frame.beatPulse;
      ctx.filter = 'saturate(2) hue-rotate(-30deg)';
      drawCoverImage(ctx, currentImg, w, h, zoom, shakeX + frame.rgbSplitPx, shakeY);
      ctx.filter = 'saturate(2) hue-rotate(160deg)';
      drawCoverImage(ctx, currentImg, w, h, zoom, shakeX - frame.rgbSplitPx, shakeY);
      ctx.restore();
    }

    // Polaroid inset card for polaroid-90s preset
    if (effectPreset === 'polaroid-90s') {
      const cardW = w * 0.78;
      const cardH = h * 0.52;
      const cardX = (w - cardW) / 2;
      const cardY = h * 0.19;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(Math.sin(elapsedSec * 1.2) * 0.025);
      ctx.translate(-w / 2, -h / 2);
      ctx.fillStyle = '#fffdf8';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 18;
      ctx.fillRect(cardX, cardY, cardW, cardH);
      ctx.shadowBlur = 0;

      const pad = w * 0.035;
      const imgBoxW = cardW - pad * 2;
      const imgBoxH = cardH - pad * 3.4;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cardX + pad, cardY + pad, imgBoxW, imgBoxH);
      ctx.clip();
      ctx.filter = filterString;
      drawCoverImage(ctx, currentImg, w, h, 1.05, 0, 0);
      ctx.restore();

      ctx.fillStyle = '#1c1917';
      ctx.font = `700 ${Math.round(w * 0.038)}px "Bricolage Grotesque", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(names || 'Kenangan Kita', w / 2, cardY + cardH - pad * 1.1);
      ctx.restore();
    }
  } else {
    // Rich retro warm fallback gradient before images load
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#2a1d17');
    grad.addColorStop(0.55, accentHex || '#c84312');
    grad.addColorStop(1, '#141210');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Dark retro film vignette for strong text legibility
  const vignette = ctx.createRadialGradient(
    w * 0.5,
    h * 0.45,
    w * 0.15,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.72,
  );
  vignette.addColorStop(0, 'rgba(20, 18, 16, 0.08)');
  vignette.addColorStop(0.7, 'rgba(20, 18, 16, 0.42)');
  vignette.addColorStop(1, 'rgba(20, 18, 16, 0.78)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  // Bottom readability gradient for lyrics & song info
  const bottomGrad = ctx.createLinearGradient(0, h * 0.58, 0, h);
  bottomGrad.addColorStop(0, 'rgba(20, 18, 16, 0)');
  bottomGrad.addColorStop(0.6, 'rgba(20, 18, 16, 0.55)');
  bottomGrad.addColorStop(1, 'rgba(20, 18, 16, 0.88)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, h * 0.58, w, h * 0.42);

  // Retro scanlines
  ctx.fillStyle = 'rgba(255, 250, 240, 0.04)';
  const step = Math.max(4, Math.round(h / 110));
  for (let y = 0; y < h; y += step * 2) {
    ctx.fillRect(0, y, w, 1);
  }

  // Jedag Jedug beat flash
  if (isJedag && frame.flashAlpha > 0.01) {
    ctx.fillStyle = `rgba(255, 244, 224, ${frame.flashAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Retro camcorder frame corners & VHS date stamp
  const margin = Math.round(w * 0.055);
  const bracket = Math.round(w * 0.055);
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.72)';
  ctx.lineWidth = Math.max(2, Math.round(w * 0.0045));

  // Top-left bracket
  ctx.beginPath();
  ctx.moveTo(margin, margin + bracket);
  ctx.lineTo(margin, margin);
  ctx.lineTo(margin + bracket, margin);
  // Top-right bracket
  ctx.moveTo(w - margin - bracket, margin);
  ctx.lineTo(w - margin, margin);
  ctx.lineTo(w - margin, margin + bracket);
  // Bottom-left bracket
  ctx.moveTo(margin, h - margin - bracket);
  ctx.lineTo(margin, h - margin);
  ctx.lineTo(margin + bracket, h - margin);
  // Bottom-right bracket
  ctx.moveTo(w - margin - bracket, h - margin);
  ctx.lineTo(w - margin, h - margin);
  ctx.lineTo(w - margin, h - margin - bracket);
  ctx.stroke();

  if (showVhsStamp) {
    const monoSize = Math.max(11, Math.round(w * 0.032));
    ctx.font = `600 ${monoSize}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8b931';
    ctx.fillText('PLAY ▶ 60FPS', margin + w * 0.025, margin + monoSize * 1.45);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fffdf8';
    ctx.fillText(
      `TC ${formatTimecode(elapsedSec)}:${String(Math.floor((elapsedSec % 1) * 60)).padStart(2, '0')}`,
      w - margin - w * 0.025,
      margin + monoSize * 1.45,
    );
  }

  // Top headline & couple/creator name
  const titleSize = Math.max(15, Math.round(w * 0.058));
  const subSize = Math.max(11, Math.round(w * 0.034));
  ctx.textAlign = 'center';
  ctx.font = `800 ${titleSize}px "Bricolage Grotesque", sans-serif`;
  ctx.fillStyle = '#fffdf8';
  ctx.lineWidth = Math.max(2, Math.round(w * 0.006));
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.85)';
  const topY = showVhsStamp ? h * 0.145 : h * 0.115;
  ctx.strokeText(headline.toUpperCase(), w / 2, topY);
  ctx.fillText(headline.toUpperCase(), w / 2, topY);

  if (names.trim()) {
    ctx.font = `600 ${subSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#f8e6b8';
    ctx.fillText(names, w / 2, topY + titleSize * 0.92);
  }

  // Synchronized lyrics block (center-lower third with beat bounce)
  if (showLyrics) {
    const activeLine = frame.activeLyric;
    const lyricText = activeLine ? activeLine.text : sceneCaption;
    const lyricSub = activeLine?.subtext || `${songTitle} — ${artist}`;
    const lyricSize = Math.max(16, Math.round(w * 0.068));
    const lyricScale = 1 + (isJedag ? frame.beatPulse * 0.08 : frame.beatPulse * 0.03);

    ctx.save();
    ctx.translate(w / 2, h * 0.74);
    ctx.scale(lyricScale, lyricScale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${lyricSize}px "Bricolage Grotesque", sans-serif`;
    ctx.lineWidth = Math.max(3, Math.round(w * 0.01));
    ctx.strokeStyle = '#1c1917';
    ctx.fillStyle = '#fffdf8';
    drawWrappedText(ctx, lyricText, 0, 0, w * 0.82, lyricSize * 1.18);

    ctx.font = `600 ${Math.max(11, Math.round(w * 0.03))}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#e8b931';
    ctx.fillText(lyricSub.toUpperCase(), 0, lyricSize * 1.45);
    ctx.restore();
  }

  // Bottom mini retro cassette equalizer + scene caption
  const barCount = 12;
  const eqWidth = w * 0.42;
  const barGap = 4;
  const barW = (eqWidth - barGap * (barCount - 1)) / barCount;
  const eqStartX = (w - eqWidth) / 2;
  const eqBaseY = h - margin - h * 0.055;

  for (let i = 0; i < barCount; i += 1) {
    const wave =
      0.28 +
      0.72 *
        Math.abs(
          Math.sin(elapsedSec * (isJedag ? 9 : 4.5) + i * 0.7) *
            (0.6 + frame.beatPulse * 0.65),
        );
    const barH = Math.max(4, wave * h * 0.04);
    ctx.fillStyle = i % 3 === 0 ? '#e8b931' : accentHex || '#c84312';
    ctx.fillRect(eqStartX + i * (barW + barGap), eqBaseY - barH, barW, barH);
  }

  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.max(10, Math.round(w * 0.028))}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = 'rgba(255, 253, 248, 0.86)';
  ctx.fillText(
    `${sceneCaption} · ${songTitle} (${artist})`,
    w / 2,
    h - margin - h * 0.018,
  );

  ctx.restore();
}

import { useEffect, useRef, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import type { VideoTemplate } from '../types/store';
import { renderStudioFrame } from '../utils/canvasRenderer';

interface LivePreviewCanvasProps {
  template: VideoTemplate;
  isActive: boolean;
  alwaysAnimate?: boolean;
  aspectClass?: string;
  showAudioButton?: boolean;
  previewTimeSec?: number;
}

export function LivePreviewCanvas({
  template,
  isActive,
  alwaysAnimate = false,
  aspectClass,
  showAudioButton = true,
  previewTimeSec,
}: LivePreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const rafRef = useRef<number | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [imagesTick, setImagesTick] = useState(0);

  const isAppleUi = template.effectPreset === 'apple-ui-aesthetic';
  const resolvedAspectClass =
    aspectClass ||
    (template.aspectRatio === '4:3'
      ? 'aspect-[4/3]'
      : template.aspectRatio === '16:9'
        ? 'aspect-video'
        : 'aspect-[4/5]');

  const shouldAnimate = isActive || alwaysAnimate || audioPlaying;

  // Preload template photos once and trigger redraw on load
  useEffect(() => {
    let active = true;
    const urls =
      template.samplePhotos.length > 0
        ? template.samplePhotos
        : [template.coverImage];
    const imgs = urls.map((url) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (active) setImagesTick((n) => n + 1);
      };
      img.src = url;
      return img;
    });
    imagesRef.current = imgs;
    return () => {
      active = false;
    };
  }, [template.id, template.coverImage, template.samplePhotos]);

  // Draw static frame or run live animation while active
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width =
      template.aspectRatio === '4:3'
        ? 576
        : template.aspectRatio === '16:9'
          ? 480
          : 420;
    const height =
      template.aspectRatio === '4:3'
        ? 432
        : template.aspectRatio === '16:9'
          ? 270
          : 525;

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const drawAt = (elapsed: number) => {
      renderStudioFrame({
        ctx,
        width,
        height,
        elapsedSec: elapsed,
        bpm: template.bpm,
        effectPreset: template.effectPreset,
        photoStyle: template.defaultPhotoStyle,
        jedagIntensity: template.effectPreset === 'jedag-jedug' ? 'sedang' : 'santai',
        showVhsStamp: !isAppleUi,
        showLyrics: true,
        headline: template.defaultHeadline,
        names: template.defaultNames,
        sceneCaption: template.defaultSceneCaption,
        songTitle: template.songTitle,
        artist: template.artist,
        accentHex: template.accentHex,
        lyrics: template.defaultLyrics,
        images: imagesRef.current,
        sceneTexts: template.defaultSceneTexts,
      });
    };

    const restTime =
      typeof previewTimeSec === 'number'
        ? previewTimeSec
        : isAppleUi
          ? 3.2
          : 1.2;

    if (!shouldAnimate) {
      drawAt(restTime);
      const timer = window.setTimeout(() => drawAt(restTime), 250);
      return () => window.clearTimeout(timer);
    }

    const baseOffset = typeof previewTimeSec === 'number' ? previewTimeSec : 0;
    const startPerf = performance.now();
    const duration = Math.max(8, template.durationSec);

    const tick = (now: number) => {
      const audio = audioRef.current;
      let elapsed = baseOffset + (now - startPerf) / 1000;
      if (audio && !audio.paused) {
        elapsed = Math.max(0, audio.currentTime - template.audioStartSec);
      }
      elapsed = elapsed % duration;
      drawAt(elapsed);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [shouldAnimate, template, previewTimeSec, isAppleUi, imagesTick]);

  // Stop audio when preview stops
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!isActive && !alwaysAnimate && audioPlaying) {
      audio.pause();
      setAudioPlaying(false);
    }
  }, [isActive, alwaysAnimate, audioPlaying]);

  const toggleAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio || !template.audioUrl) return;
    if (audioPlaying) {
      audio.pause();
      setAudioPlaying(false);
    } else {
      audio.currentTime = template.audioStartSec;
      audio.volume = 0.75;
      audio
        .play()
        .then(() => setAudioPlaying(true))
        .catch(() => setAudioPlaying(false));
    }
  };

  const showCanvasAtRest = isAppleUi || typeof previewTimeSec === 'number';

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#141210] border-b-2 border-[#1c1917] ${resolvedAspectClass}`}
      data-preview-active={shouldAnimate ? 'true' : 'false'}
    >
      {!showCanvasAtRest && (
        <img
          src={template.coverImage}
          alt={template.title}
          className={`w-full h-full object-cover transition-opacity duration-200 ${
            shouldAnimate ? 'opacity-0' : 'opacity-100'
          }`}
          loading="lazy"
        />
      )}

      <canvas
        ref={canvasRef}
        aria-label={`Preview animasi ${template.title}`}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
          shouldAnimate || showCanvasAtRest ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {!shouldAnimate && (
        <div className="absolute inset-0 bg-gradient-to-t from-[#1c1917]/55 via-transparent to-transparent flex flex-col justify-end p-3 pointer-events-none">
          <div className="flex items-center justify-between gap-2 text-[#fffdf8]">
            <span className="text-xs font-semibold flex items-center gap-1.5 bg-[#1c1917]/80 px-2 py-0.5">
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              Arahkan kursor untuk preview 7 scene
            </span>
            <span className="font-mono text-[11px] font-bold text-[#e8b931] bg-[#1c1917]/85 px-2 py-0.5 border border-[#f4efe4]/25">
              {template.aspectRatio} · {template.fps}FPS · {template.durationSec}s
            </span>
          </div>
        </div>
      )}

      {shouldAnimate && showAudioButton && template.audioUrl && (
        <button
          type="button"
          onClick={toggleAudio}
          className="absolute bottom-3 right-3 min-h-[36px] px-2.5 py-1.5 bg-[#1c1917]/90 text-[#fffdf8] border border-[#fffdf8]/40 text-xs font-mono font-semibold flex items-center gap-1.5 hover:bg-[#c84312] transition-colors z-10"
          aria-label={
            audioPlaying
              ? `Matikan audio ${template.songTitle}`
              : `Putar lagu ${template.songTitle}`
          }
        >
          {audioPlaying ? (
            <>
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lagu Aktif</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dengar Lagu</span>
            </>
          )}
        </button>
      )}

      {template.audioUrl && (
        <audio
          ref={audioRef}
          src={template.audioUrl}
          preload="none"
          onEnded={() => setAudioPlaying(false)}
        />
      )}
    </div>
  );
}

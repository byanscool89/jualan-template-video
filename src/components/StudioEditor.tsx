import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Film,
  ImagePlus,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import type {
  AppleUiSceneTexts,
  AspectRatioOption,
  JedagIntensity,
  LyricLine,
  PhotoFilterStyle,
  StudioPhoto,
  StudioProjectState,
  VideoTemplate,
} from '../types/store';
import { SAL_PRIADI_AUDIO_URL } from '../data/templates';
import { APPLE_UI_SCENES, getAppleUiSceneIndex } from '../utils/appleUiRenderer';
import { renderStudioFrame } from '../utils/canvasRenderer';
import { formatTimecode } from '../utils/storeLogic';

interface StudioEditorProps {
  template: VideoTemplate;
  onBack: () => void;
}

type EditorTab = 'photos' | 'lyrics' | 'audio' | 'render';

const PHOTO_STYLES: { value: PhotoFilterStyle; label: string; desc: string }[] = [
  {
    value: 'clean-original',
    label: 'Asli Tanpa Filter',
    desc: '100% foto asli upload-mu, wajah tidak diubah',
  },
  { value: 'retro-blur', label: 'Retro Blur', desc: 'Halus nostalgia ala Foto Kita Blur' },
  { value: 'film-90s', label: 'Film 90-an', desc: 'Tone kaset hangat klasik' },
  { value: 'polaroid-warm', label: 'Warm Polaroid', desc: 'Cerah hangat ramah keluarga' },
  { value: 'bw-classic', label: 'Hitam Putih', desc: 'Kontras monokrom vintage' },
  { value: 'vivid-jj', label: 'Vibrant JJ', desc: 'Warna tajam mengikuti beat' },
];

const INTENSITY_OPTIONS: { value: JedagIntensity; label: string }[] = [
  { value: 'santai', label: 'Santai' },
  { value: 'sedang', label: 'Sedang' },
  { value: 'kencang', label: 'Kencang (JJ)' },
];

const DEFAULT_SCENE_TEXTS: AppleUiSceneTexts = {
  scene1Title: 'love you indah',
  scene2Text: 'every frame stays warm',
  scene3Text: 'still my favorite memory',
  username: '@febyan.puther',
  profileBio: 'collecting quiet afternoons & favorite moments ✦',
  polaroidCaption: 'our favorite day',
  scene6Text: 'always in my heart',
};

function createInitialProject(template: VideoTemplate): StudioProjectState {
  const defaultPhotos: StudioPhoto[] = (
    template.samplePhotos.length > 0 ? template.samplePhotos : [template.coverImage]
  ).map((url, idx) => ({
    id: `seed-photo-${idx}`,
    name: `Foto ${idx + 1}`,
    url,
  }));

  return {
    templateId: template.id,
    headline: template.defaultHeadline,
    names: template.defaultNames,
    sceneCaption: template.defaultSceneCaption,
    sceneTexts: {
      ...DEFAULT_SCENE_TEXTS,
      ...(template.defaultSceneTexts || {}),
    },
    photoStyle: template.defaultPhotoStyle,
    jedagIntensity: template.effectPreset === 'jedag-jedug' ? 'kencang' : 'sedang',
    showVhsStamp: template.effectPreset !== 'apple-ui-aesthetic',
    showLyrics: true,
    aspectRatio: template.aspectRatio,
    photos: defaultPhotos,
    lyrics: template.defaultLyrics.map((line) => ({ ...line })),
    songTitle: template.songTitle,
    artist: template.artist,
    audioUrl: template.audioUrl || SAL_PRIADI_AUDIO_URL,
    audioStartSec: template.audioStartSec,
    audioVolume: 0.85,
    bpm: template.bpm,
    renderDurationSec:
      template.effectPreset === 'apple-ui-aesthetic'
        ? template.durationSec
        : Math.min(15, template.durationSec),
    renderQuality: '1080p',
  };
}

export function StudioEditor({ template, onBack }: StudioEditorProps) {
  const [project, setProject] = useState<StudioProjectState>(() =>
    createInitialProject(template),
  );
  const [activeTab, setActiveTab] = useState<EditorTab>('photos');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0.8);

  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  const [renderedMime, setRenderedMime] = useState<string>('video/mp4');
  const [renderNote, setRenderNote] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const rafRef = useRef<number | null>(null);
  const renderAbortRef = useRef(false);
  const projectRef = useRef(project);
  projectRef.current = project;

  // Reset project when switching template
  useEffect(() => {
    setProject(createInitialProject(template));
    setIsPlaying(false);
    setCurrentTime(0.8);
    setRenderedVideoUrl(null);
    setRenderNote(null);
  }, [template]);

  // Preload photos whenever project.photos changes
  useEffect(() => {
    let cancelled = false;
    const loaded: HTMLImageElement[] = project.photos.map((photo) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cancelled) {
          drawPreviewFrame(currentTime);
        }
      };
      img.src = photo.url;
      return img;
    });
    imagesRef.current = loaded;
    return () => {
      cancelled = true;
    };
  }, [project.photos]);

  const getCanvasDimensions = (ratio: AspectRatioOption, forExport: boolean) => {
    if (ratio === '4:3') {
      return { w: 768, h: 576 };
    }
    if (forExport) {
      const is1080 = projectRef.current.renderQuality === '1080p';
      if (ratio === '16:9') return is1080 ? { w: 1280, h: 720 } : { w: 960, h: 540 };
      if (ratio === '1:1') return is1080 ? { w: 1080, h: 1080 } : { w: 720, h: 720 };
      return is1080 ? { w: 1080, h: 1920 } : { w: 720, h: 1280 };
    }
    if (ratio === '16:9') return { w: 640, h: 360 };
    if (ratio === '1:1') return { w: 500, h: 500 };
    return { w: 405, h: 720 };
  };

  const drawPreviewFrame = (elapsed: number) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const p = projectRef.current;
    const { w, h } = getCanvasDimensions(p.aspectRatio, false);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    renderStudioFrame({
      ctx,
      width: w,
      height: h,
      elapsedSec: elapsed,
      bpm: p.bpm,
      effectPreset: template.effectPreset,
      photoStyle: p.photoStyle,
      jedagIntensity: p.jedagIntensity,
      showVhsStamp: p.showVhsStamp,
      showLyrics: p.showLyrics,
      headline: p.headline,
      names: p.names,
      sceneCaption: p.sceneCaption,
      songTitle: p.songTitle,
      artist: p.artist,
      accentHex: template.accentHex,
      lyrics: p.lyrics,
      images: imagesRef.current,
      sceneTexts: p.sceneTexts,
    });
  };

  // Re-draw static preview frame whenever project settings or scrubber change while paused
  useEffect(() => {
    if (!isPlaying) {
      drawPreviewFrame(currentTime);
    }
  }, [project, currentTime, isPlaying]);

  // Real-time 60fps preview loop while playing
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const startPerf = performance.now() - currentTime * 1000;
    let lastUiSync = 0;

    const tick = (now: number) => {
      const p = projectRef.current;
      const audio = audioRef.current;
      let elapsed = (now - startPerf) / 1000;

      if (audio && !audio.paused) {
        elapsed = Math.max(0, audio.currentTime - p.audioStartSec);
      }

      if (elapsed >= p.renderDurationSec) {
        elapsed = 0;
        if (audio) {
          audio.currentTime = p.audioStartSec;
        }
        setCurrentTime(0);
        setIsPlaying(false);
        audio?.pause();
        drawPreviewFrame(0);
        return;
      }

      drawPreviewFrame(elapsed);

      if (now - lastUiSync > 120) {
        lastUiSync = now;
        setCurrentTime(elapsed);
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      renderAbortRef.current = true;
      if (renderedVideoUrl) {
        URL.revokeObjectURL(renderedVideoUrl);
      }
    };
  }, [renderedVideoUrl]);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (isPlaying) {
      audio?.pause();
      setIsPlaying(false);
    } else {
      if (audio && project.audioUrl) {
        audio.volume = project.audioVolume;
        audio.currentTime = project.audioStartSec + currentTime;
        audio.play().catch(() => {});
      }
      setIsPlaying(true);
    }
  };

  const handleRestartPreview = () => {
    const audio = audioRef.current;
    setCurrentTime(0);
    if (audio && project.audioUrl) {
      audio.currentTime = project.audioStartSec;
    }
    drawPreviewFrame(0);
  };

  const handleScrub = (nextSec: number) => {
    setCurrentTime(nextSec);
    const audio = audioRef.current;
    if (audio && project.audioUrl) {
      audio.currentTime = project.audioStartSec + nextSec;
    }
    drawPreviewFrame(nextSec);
  };

  const handleUploadPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: StudioPhoto[] = Array.from(files).map((file, i) => ({
      id: `upload-${Date.now()}-${i}`,
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setProject((prev) => ({
      ...prev,
      photos: [...prev.photos, ...added].slice(0, 12),
    }));
    e.target.value = '';
  };

  const handleRemovePhoto = (photoId: string) => {
    setProject((prev) => {
      if (prev.photos.length <= 1) return prev;
      return {
        ...prev,
        photos: prev.photos.filter((p) => p.id !== photoId),
      };
    });
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setIsPlaying(false);
    audioRef.current?.pause();
    setProject((prev) => ({
      ...prev,
      audioUrl: url,
      songTitle: file.name.replace(/\.[^.]+$/, ''),
      artist: 'Audio Kustom',
      audioStartSec: 0,
    }));
    e.target.value = '';
  };

  const handleApplyAudioPreset = (presetId: string) => {
    const preset = template.audioPresets?.find((p) => p.id === presetId);
    if (!preset) return;
    setIsPlaying(false);
    audioRef.current?.pause();
    setCurrentTime(0.5);
    setProject((prev) => ({
      ...prev,
      audioUrl: template.audioUrl || SAL_PRIADI_AUDIO_URL,
      songTitle: template.songTitle,
      artist: template.artist,
      audioStartSec: preset.startSec,
      lyrics: preset.lyrics.map((l) => ({ ...l })),
    }));
  };

  const handleUpdateLyric = (
    id: string,
    field: keyof LyricLine,
    value: string | number,
  ) => {
    setProject((prev) => ({
      ...prev,
      lyrics: prev.lyrics.map((line) =>
        line.id === id ? { ...line, [field]: value } : line,
      ),
    }));
  };

  const handleAddLyricLine = () => {
    setProject((prev) => {
      const last = prev.lyrics[prev.lyrics.length - 1];
      const startSec = last ? Number(last.endSec) : 0;
      return {
        ...prev,
        lyrics: [
          ...prev.lyrics,
          {
            id: `lyric-${Date.now()}`,
            startSec,
            endSec: startSec + 3.5,
            text: 'Baris lirik baru...',
            subtext: 'febyandev',
          },
        ],
      };
    });
  };

  const handleDeleteLyricLine = (id: string) => {
    setProject((prev) => ({
      ...prev,
      lyrics: prev.lyrics.filter((l) => l.id !== id),
    }));
  };

  const handleStartRender = async () => {
    if (isRendering) return;
    setIsPlaying(false);
    audioRef.current?.pause();
    if (renderedVideoUrl) {
      URL.revokeObjectURL(renderedVideoUrl);
      setRenderedVideoUrl(null);
    }

    setIsRendering(true);
    setRenderProgress(0);
    setRenderNote(null);
    renderAbortRef.current = false;

    const p = projectRef.current;
    const { w, h } = getCanvasDimensions(p.aspectRatio, true);
    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const ctx = offscreen.getContext('2d');

    if (!ctx || typeof MediaRecorder === 'undefined') {
      setIsRendering(false);
      setRenderNote(
        'Browser ini belum mendukung perekaman video langsung. Coba gunakan Chrome atau Edge terbaru.',
      );
      return;
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const supportedMime =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    const targetFps = template.fps || 30;
    const videoStream = offscreen.captureStream(targetFps);
    let combinedStream: MediaStream = videoStream;
    let exportAudio: HTMLAudioElement | null = null;
    let audioCtx: AudioContext | null = null;

    // Mix real audio track into MediaRecorder stream if audio is available
    if (p.audioUrl) {
      try {
        exportAudio = new Audio(p.audioUrl);
        exportAudio.crossOrigin = 'anonymous';
        exportAudio.currentTime = p.audioStartSec;
        exportAudio.volume = p.audioVolume;

        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioContextCtor) {
          audioCtx = new AudioContextCtor();
          const source = audioCtx.createMediaElementSource(exportAudio);
          const dest = audioCtx.createMediaStreamDestination();
          source.connect(dest);
          combinedStream = new MediaStream([
            ...videoStream.getVideoTracks(),
            ...dest.stream.getAudioTracks(),
          ]);
        }
        await exportAudio.play().catch(() => {});
      } catch {
        combinedStream = videoStream;
      }
    }

    const chunks: BlobPart[] = [];
    let recorder: MediaRecorder;
    try {
      recorder = supportedMime
        ? new MediaRecorder(combinedStream, {
            mimeType: supportedMime,
            videoBitsPerSecond: p.renderQuality === '1080p' ? 8_000_000 : 4_500_000,
          })
        : new MediaRecorder(combinedStream);
    } catch {
      recorder = new MediaRecorder(videoStream);
    }

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    const donePromise = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(200);

    const totalMs = Math.max(2000, p.renderDurationSec * 1000);
    const startPerf = performance.now();

    await new Promise<void>((resolve) => {
      const stepFrame = (now: number) => {
        if (renderAbortRef.current) {
          resolve();
          return;
        }
        const elapsedMs = now - startPerf;
        const elapsedSec = Math.min(p.renderDurationSec, elapsedMs / 1000);

        renderStudioFrame({
          ctx,
          width: w,
          height: h,
          elapsedSec,
          bpm: p.bpm,
          effectPreset: template.effectPreset,
          photoStyle: p.photoStyle,
          jedagIntensity: p.jedagIntensity,
          showVhsStamp: p.showVhsStamp,
          showLyrics: p.showLyrics,
          headline: p.headline,
          names: p.names,
          sceneCaption: p.sceneCaption,
          songTitle: p.songTitle,
          artist: p.artist,
          accentHex: template.accentHex,
          lyrics: p.lyrics,
          images: imagesRef.current,
          sceneTexts: p.sceneTexts,
        });

        const pct = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
        setRenderProgress(pct);

        if (elapsedMs >= totalMs) {
          resolve();
          return;
        }
        window.requestAnimationFrame(stepFrame);
      };
      window.requestAnimationFrame(stepFrame);
    });

    exportAudio?.pause();
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    await donePromise;

    if (!renderAbortRef.current && chunks.length > 0) {
      const outMime = supportedMime || 'video/webm';
      const blob = new Blob(chunks, { type: outMime });
      const url = URL.createObjectURL(blob);
      setRenderedMime(outMime);
      setRenderedVideoUrl(url);
      setRenderProgress(100);
      setRenderNote(
        outMime.includes('mp4')
          ? `Video ${w}×${h} ${targetFps}fps MP4 tanpa watermark siap disimpan ke galeri!`
          : `Video ${w}×${h} ${targetFps}fps tanpa watermark selesai dirender! Siap diputar & disimpan.`,
      );
    }
    setIsRendering(false);
  };

  const handleDownloadRendered = () => {
    if (!renderedVideoUrl) return;
    const ext = renderedMime.includes('mp4') ? 'mp4' : 'webm';
    const baseLabel =
      template.effectPreset === 'apple-ui-aesthetic'
        ? project.sceneTexts.scene1Title
        : project.headline;
    const safeName = baseLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.href = renderedVideoUrl;
    link.download = `febyandev-${safeName || 'video'}-${template.fps}fps.${ext}`;
    link.click();
  };

  const isAppleUi = template.effectPreset === 'apple-ui-aesthetic';
  const activeAppleScene = getAppleUiSceneIndex(currentTime);
  const aspectBoxClass =
    project.aspectRatio === '4:3'
      ? 'aspect-[4/3] max-w-xl'
      : project.aspectRatio === '16:9'
        ? 'aspect-video max-w-xl'
        : project.aspectRatio === '1:1'
          ? 'aspect-square max-w-md'
          : 'aspect-[9/16] max-w-[300px] sm:max-w-[330px]';

  return (
    <section
      className="retro-paper-bg min-h-screen py-8 sm:py-10"
      data-testid="studio-editor"
      data-audio-src={project.audioUrl}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Studio Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#1c1917] pb-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBack}
              className="font-mono text-xs font-bold uppercase text-[#57534e] hover:text-[#c84312] flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Template Saya</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1c1917]">
              Studio Editor · {template.title}
            </h1>
            <p className="font-mono text-xs text-[#0f6e68] font-bold">
              {project.aspectRatio === '4:3' ? '768×576 (4:3)' : project.aspectRatio} ·{' '}
              {template.fps}FPS · Lagu: {project.songTitle} — {project.artist}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('render')}
            className="retro-btn-primary min-h-[46px] px-5 py-2.5 text-sm font-bold flex items-center gap-2 self-start sm:self-auto"
          >
            <Film className="w-4 h-4" aria-hidden="true" />
            <span>Render MP4 {template.fps}fps</span>
          </button>
        </div>

        {/* Main Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Live Canvas Preview Player */}
          <div className="lg:col-span-5 retro-card p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between font-mono text-xs text-[#57534e]">
              <span className="font-bold text-[#1c1917]">
                PREVIEW LANGSUNG ({project.aspectRatio})
              </span>
              <span className="tabular-nums">
                {formatTimecode(currentTime)} / {formatTimecode(project.renderDurationSec)}
              </span>
            </div>

            <div className={`mx-auto w-full border-2 border-[#1c1917] bg-[#141210] overflow-hidden ${aspectBoxClass}`}>
              <canvas
                ref={previewCanvasRef}
                data-testid="studio-preview-canvas"
                aria-label="Kanvas preview video Studio Editor"
                className="w-full h-full object-contain block"
              />
            </div>

            {/* Playback Controls */}
            <div className="space-y-3">
              <div>
                <label htmlFor="studio-scrubber" className="sr-only">
                  Geser waktu video
                </label>
                <input
                  id="studio-scrubber"
                  type="range"
                  min={0}
                  max={project.renderDurationSec}
                  step={0.1}
                  value={Math.min(currentTime, project.renderDurationSec)}
                  onChange={(e) => handleScrub(Number(e.target.value))}
                  className="w-full accent-[#c84312] cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="flex-1 retro-btn-primary min-h-[44px] px-4 py-2 text-sm font-bold flex items-center justify-center gap-2"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>Jeda Preview</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Putar dengan Lagu</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRestartPreview}
                  className="retro-btn-secondary w-11 h-11 flex items-center justify-center shrink-0"
                  aria-label="Ulangi dari awal"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* 7-Scene Quick Jump Strip for Apple UI Aesthetic */}
              {isAppleUi && (
                <div className="pt-2 border-t border-[#1c1917]/15 space-y-2">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#57534e]">
                    Lompat ke Adegan (0–32 detik):
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {APPLE_UI_SCENES.map((scene) => {
                      const active = activeAppleScene === scene.index;
                      return (
                        <button
                          key={scene.index}
                          type="button"
                          onClick={() => handleScrub(scene.startSec + 1.4)}
                          className={`px-2 py-1.5 text-[11px] font-mono font-bold border border-[#1c1917] text-left truncate transition-colors ${
                            active
                              ? 'bg-[#1c1917] text-[#e8b931]'
                              : 'bg-[#f4efe4] text-[#1c1917] hover:bg-[#ebe3d2]'
                          }`}
                          title={scene.name}
                        >
                          S{scene.index} · {scene.startSec}–{scene.endSec}s
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Preset Segment Switcher */}
              {template.audioPresets && template.audioPresets.length > 0 && (
                <div className="pt-2 border-t border-[#1c1917]/15 space-y-2">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#57534e]">
                    Pilih Bagian Lagu:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {template.audioPresets.map((preset) => {
                      const active =
                        Math.abs(project.audioStartSec - preset.startSec) < 0.5 &&
                        project.audioUrl === template.audioUrl;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyAudioPreset(preset.id)}
                          className={`min-h-[40px] px-3 py-2 text-xs font-bold border-2 border-[#1c1917] text-left transition-colors ${
                            active
                              ? 'bg-[#e8b931] text-[#1c1917]'
                              : 'bg-[#f4efe4] text-[#44403c] hover:bg-[#ebe3d2]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <audio
              ref={audioRef}
              src={project.audioUrl}
              preload="metadata"
              onEnded={() => setIsPlaying(false)}
            />
          </div>

          {/* Right: 4-Tab Editor Controls */}
          <div className="lg:col-span-7 retro-card overflow-hidden">
            {/* Tabs */}
            <div
              className="grid grid-cols-2 sm:grid-cols-4 border-b-2 border-[#1c1917] bg-[#ebe3d2]"
              role="tablist"
              aria-label="Menu edit video"
            >
              {(
                [
                  { id: 'photos', label: 'Foto & Style', icon: ImagePlus },
                  { id: 'lyrics', label: 'Teks & Lirik', icon: Type },
                  { id: 'audio', label: 'Lagu & Beat', icon: Music },
                  { id: 'render', label: 'Render MP4', icon: Film },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[48px] px-3 py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-r border-b sm:border-b-0 border-[#1c1917] last:border-r-0 transition-colors ${
                      active
                        ? 'bg-[#1c1917] text-[#fffdf8]'
                        : 'text-[#1c1917] hover:bg-[#fffdf8]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {/* TAB 1: PHOTOS & STYLE */}
              {activeTab === 'photos' && (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-lg font-extrabold text-[#1c1917]">
                          Foto dari Galeri ({project.photos.length}/12)
                        </h2>
                        <p className="text-xs text-[#57534e]">
                          Upload foto dari HP atau laptop. Foto akan berganti otomatis mengikuti ketukan beat.
                        </p>
                      </div>
                      <label className="retro-btn-primary min-h-[42px] px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>Upload Foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleUploadPhotos}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                      {project.photos.map((photo, index) => (
                        <div
                          key={photo.id}
                          className="relative border-2 border-[#1c1917] bg-[#141210] aspect-square overflow-hidden"
                        >
                          <img
                            src={photo.url}
                            alt={photo.name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1 left-1 bg-[#1c1917] text-[#fffdf8] font-mono text-[10px] font-bold px-1.5 py-0.5">
                            #{index + 1}
                          </span>
                          {project.photos.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(photo.id)}
                              className="absolute top-1 right-1 w-7 h-7 bg-[#1c1917]/90 text-[#fffdf8] hover:bg-[#b91c1c] flex items-center justify-center"
                              aria-label={`Hapus ${photo.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Photo Style Picker */}
                  <div className="space-y-2.5 pt-4 border-t-2 border-[#1c1917]/15">
                    <h3 className="font-display text-base font-extrabold text-[#1c1917] flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-[#c84312]" aria-hidden="true" />
                      <span>Style Warna &amp; Efek Foto</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {PHOTO_STYLES.map((style) => {
                        const active = project.photoStyle === style.value;
                        return (
                          <button
                            key={style.value}
                            type="button"
                            onClick={() =>
                              setProject((prev) => ({
                                ...prev,
                                photoStyle: style.value,
                              }))
                            }
                            className={`p-3 text-left border-2 border-[#1c1917] transition-colors ${
                              active
                                ? 'bg-[#e8b931] text-[#1c1917]'
                                : 'bg-[#f4efe4] text-[#1c1917] hover:bg-[#ebe3d2]'
                            }`}
                          >
                            <p className="text-sm font-bold">{style.label}</p>
                            <p className="text-xs text-[#44403c]">{style.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Jedag Jedug Intensity & Aspect Ratio */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t-2 border-[#1c1917]/15">
                    <div className="space-y-2">
                      <p className="text-sm font-bold text-[#1c1917]">
                        Kekuatan Efek Jedag Jedug
                      </p>
                      <div className="flex gap-2">
                        {INTENSITY_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              setProject((prev) => ({
                                ...prev,
                                jedagIntensity: opt.value,
                              }))
                            }
                            className={`flex-1 min-h-[40px] px-2 text-xs font-bold border-2 border-[#1c1917] ${
                              project.jedagIntensity === opt.value
                                ? 'bg-[#1c1917] text-[#fffdf8]'
                                : 'bg-[#f4efe4] text-[#1c1917]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-bold text-[#1c1917]">
                        Ukuran Layar Video
                      </p>
                      <div className="flex gap-2">
                        {(['4:3', '9:16', '16:9', '1:1'] as AspectRatioOption[]).map(
                          (ratio) => (
                            <button
                              key={ratio}
                              type="button"
                              onClick={() =>
                                setProject((prev) => ({
                                  ...prev,
                                  aspectRatio: ratio,
                                }))
                              }
                              className={`flex-1 min-h-[40px] px-2 font-mono text-xs font-bold border-2 border-[#1c1917] ${
                                project.aspectRatio === ratio
                                  ? 'bg-[#1c1917] text-[#fffdf8]'
                                  : 'bg-[#f4efe4] text-[#1c1917]'
                              }`}
                            >
                              {ratio}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-5 pt-2">
                    <label className="flex items-center gap-2 text-sm font-semibold text-[#1c1917] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={project.showVhsStamp}
                        onChange={(e) =>
                          setProject((prev) => ({
                            ...prev,
                            showVhsStamp: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#c84312]"
                      />
                      <span>Tampilkan Stempel Retro VHS 60FPS</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm font-semibold text-[#1c1917] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={project.showLyrics}
                        onChange={(e) =>
                          setProject((prev) => ({
                            ...prev,
                            showLyrics: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#c84312]"
                      />
                      <span>Tampilkan Lirik di Layar</span>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 2: TEXT & SCENES */}
              {activeTab === 'lyrics' && (
                <div className="space-y-5">
                  {isAppleUi ? (
                    <div className="space-y-4">
                      <div>
                        <h2 className="font-display text-lg font-extrabold text-[#1c1917]">
                          Edit Teks 7 Scene Apple UI
                        </h2>
                        <p className="text-xs text-[#57534e]">
                          Ubah teks serif italic, username profil, caption polaroid, dan teks outro secara langsung.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="apple-scene1-title"
                            className="block text-sm font-bold text-[#1c1917] mb-1"
                          >
                            Scene 1 (0–6s) · Serif Italic Atas
                          </label>
                          <input
                            id="apple-scene1-title"
                            type="text"
                            value={project.sceneTexts.scene1Title}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                sceneTexts: {
                                  ...prev.sceneTexts,
                                  scene1Title: e.target.value,
                                },
                              }))
                            }
                            className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm font-semibold"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="apple-username"
                            className="block text-sm font-bold text-[#1c1917] mb-1"
                          >
                            Scene 4 &amp; 7 · Username (@)
                          </label>
                          <input
                            id="apple-username"
                            type="text"
                            value={project.sceneTexts.username}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                sceneTexts: {
                                  ...prev.sceneTexts,
                                  username: e.target.value,
                                },
                              }))
                            }
                            className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm font-mono font-semibold"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="apple-scene2-text"
                            className="block text-sm font-bold text-[#1c1917] mb-1"
                          >
                            Scene 2 (6–10s) · Music Library Text
                          </label>
                          <input
                            id="apple-scene2-text"
                            type="text"
                            value={project.sceneTexts.scene2Text}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                sceneTexts: {
                                  ...prev.sceneTexts,
                                  scene2Text: e.target.value,
                                },
                              }))
                            }
                            className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="apple-scene3-text"
                            className="block text-sm font-bold text-[#1c1917] mb-1"
                          >
                            Scene 3 (10–14s) · Burgundy Serif Italic
                          </label>
                          <input
                            id="apple-scene3-text"
                            type="text"
                            value={project.sceneTexts.scene3Text}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                sceneTexts: {
                                  ...prev.sceneTexts,
                                  scene3Text: e.target.value,
                                },
                              }))
                            }
                            className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="apple-polaroid-caption"
                            className="block text-sm font-bold text-[#1c1917] mb-1"
                          >
                            Scene 6 (22–28s) · Caption Polaroid
                          </label>
                          <input
                            id="apple-polaroid-caption"
                            type="text"
                            value={project.sceneTexts.polaroidCaption}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                sceneTexts: {
                                  ...prev.sceneTexts,
                                  polaroidCaption: e.target.value,
                                },
                              }))
                            }
                            className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="apple-scene6-text"
                            className="block text-sm font-bold text-[#1c1917] mb-1"
                          >
                            Scene 6 (22–28s) · Teks Serif Bawah
                          </label>
                          <input
                            id="apple-scene6-text"
                            type="text"
                            value={project.sceneTexts.scene6Text}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                sceneTexts: {
                                  ...prev.sceneTexts,
                                  scene6Text: e.target.value,
                                },
                              }))
                            }
                            className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="apple-profile-bio"
                          className="block text-sm font-bold text-[#1c1917] mb-1"
                        >
                          Scene 4 (14–18s) · Bio Profil Sosial Media
                        </label>
                        <input
                          id="apple-profile-bio"
                          type="text"
                          value={project.sceneTexts.profileBio}
                          onChange={(e) =>
                            setProject((prev) => ({
                              ...prev,
                              sceneTexts: {
                                ...prev.sceneTexts,
                                profileBio: e.target.value,
                              },
                            }))
                          }
                          className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="studio-headline"
                            className="block text-sm font-bold text-[#1c1917] mb-1"
                          >
                            Judul Utama Video
                          </label>
                          <input
                            id="studio-headline"
                            type="text"
                            value={project.headline}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                headline: e.target.value,
                              }))
                            }
                            className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm font-semibold"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="studio-names"
                            className="block text-sm font-bold text-[#1c1917] mb-1"
                          >
                            Nama Pasangan / Kreator
                          </label>
                          <input
                            id="studio-names"
                            type="text"
                            value={project.names}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                names: e.target.value,
                              }))
                            }
                            className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="studio-caption"
                          className="block text-sm font-bold text-[#1c1917] mb-1"
                        >
                          Teks Adegan Bawah
                        </label>
                        <input
                          id="studio-caption"
                          type="text"
                          value={project.sceneCaption}
                          onChange={(e) =>
                            setProject((prev) => ({
                              ...prev,
                              sceneCaption: e.target.value,
                            }))
                          }
                          className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                        />
                      </div>
                    </>
                  )}

                  <div className="pt-4 border-t-2 border-[#1c1917]/15 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-extrabold text-[#1c1917]">
                          Editor Lirik Sinkron ({project.lyrics.length} baris)
                        </h3>
                        <p className="text-xs text-[#57534e]">
                          Ubah teks lirik atau waktu munculnya (dalam detik) sesuai lagumu.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddLyricLine}
                        className="retro-btn-secondary min-h-[38px] px-3 py-1.5 text-xs font-bold flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tambah Baris</span>
                      </button>
                    </div>

                    <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                      {project.lyrics.map((line, idx) => (
                        <div
                          key={line.id}
                          className="p-3 bg-[#f4efe4] border-2 border-[#1c1917] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#0f6e68]">
                              BARIS #{idx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              <label className="font-mono text-[11px] flex items-center gap-1">
                                Mulai
                                <input
                                  type="number"
                                  step={0.5}
                                  min={0}
                                  value={line.startSec}
                                  onChange={(e) =>
                                    handleUpdateLyric(
                                      line.id,
                                      'startSec',
                                      Number(e.target.value),
                                    )
                                  }
                                  className="w-16 px-1.5 py-1 bg-[#fffdf8] border border-[#1c1917] text-xs font-mono"
                                />
                                dtk
                              </label>
                              <label className="font-mono text-[11px] flex items-center gap-1">
                                Sampai
                                <input
                                  type="number"
                                  step={0.5}
                                  min={0.5}
                                  value={line.endSec}
                                  onChange={(e) =>
                                    handleUpdateLyric(
                                      line.id,
                                      'endSec',
                                      Number(e.target.value),
                                    )
                                  }
                                  className="w-16 px-1.5 py-1 bg-[#fffdf8] border border-[#1c1917] text-xs font-mono"
                                />
                                dtk
                              </label>
                              <button
                                type="button"
                                onClick={() => handleDeleteLyricLine(line.id)}
                                className="w-7 h-7 border border-[#1c1917] bg-[#fffdf8] hover:bg-[#fee2e2] hover:text-[#b91c1c] flex items-center justify-center"
                                aria-label={`Hapus baris lirik ${idx + 1}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                          <input
                            type="text"
                            value={line.text}
                            onChange={(e) =>
                              handleUpdateLyric(line.id, 'text', e.target.value)
                            }
                            aria-label={`Teks lirik baris ${idx + 1}`}
                            className="w-full px-3 py-2 bg-[#fffdf8] border border-[#1c1917] text-sm font-semibold"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: AUDIO & SONG */}
              {activeTab === 'audio' && (
                <div className="space-y-5">
                  <div className="p-4 bg-[#f4efe4] border-2 border-[#1c1917] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-bold uppercase text-[#0f6e68]">
                        LAGU TERPASANG
                      </p>
                      <p className="font-display text-lg font-extrabold text-[#1c1917]">
                        {project.songTitle}
                      </p>
                      <p className="text-xs text-[#57534e]">
                        Artis: {project.artist} · Mulai di detik ke-{project.audioStartSec}s
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label className="retro-btn-primary min-h-[42px] px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ganti Lagu (MP3/WAV)</span>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={handleUploadAudio}
                          className="sr-only"
                        />
                      </label>
                      {project.audioUrl !== SAL_PRIADI_AUDIO_URL && (
                        <button
                          type="button"
                          onClick={() =>
                            setProject((prev) => ({
                              ...prev,
                              audioUrl: SAL_PRIADI_AUDIO_URL,
                              songTitle: 'Foto Kita Blur',
                              artist: 'Sal Priadi',
                              audioStartSec: 24.5,
                              bpm: 118,
                            }))
                          }
                          className="retro-btn-secondary min-h-[42px] px-3 text-xs font-bold"
                        >
                          Pakai Sal Priadi
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="audio-start-sec"
                        className="block text-sm font-bold text-[#1c1917] mb-1"
                      >
                        Mulai Lagu dari Detik ke- ({project.audioStartSec}s)
                      </label>
                      <input
                        id="audio-start-sec"
                        type="number"
                        min={0}
                        max={240}
                        step={0.5}
                        value={project.audioStartSec}
                        onChange={(e) =>
                          setProject((prev) => ({
                            ...prev,
                            audioStartSec: Math.max(0, Number(e.target.value)),
                          }))
                        }
                        className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] font-mono text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="audio-bpm"
                        className="block text-sm font-bold text-[#1c1917] mb-1"
                      >
                        Tempo Ketukan Beat ({project.bpm} BPM)
                      </label>
                      <input
                        id="audio-bpm"
                        type="range"
                        min={70}
                        max={180}
                        value={project.bpm}
                        onChange={(e) =>
                          setProject((prev) => ({
                            ...prev,
                            bpm: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#c84312] mt-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="audio-volume"
                      className="block text-sm font-bold text-[#1c1917] mb-1"
                    >
                      Volume Lagu ({Math.round(project.audioVolume * 100)}%)
                    </label>
                    <input
                      id="audio-volume"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={project.audioVolume}
                      onChange={(e) => {
                        const vol = Number(e.target.value);
                        setProject((prev) => ({ ...prev, audioVolume: vol }));
                        if (audioRef.current) audioRef.current.volume = vol;
                      }}
                      className="w-full accent-[#0f6e68]"
                    />
                  </div>
                </div>
              )}

              {/* TAB 4: RENDER MP4 */}
              {activeTab === 'render' && (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-extrabold text-[#1c1917]">
                      Render &amp; Simpan MP4{' '}
                      {project.aspectRatio === '4:3'
                        ? `4:3 (768×576) · ${template.fps}fps`
                        : `Full HD ${template.fps}fps`}
                    </h2>
                    <p className="text-sm text-[#44403c]">
                      Video dirender langsung di browser kamu tanpa watermark,
                      hanya memakai foto asli &amp; musik yang kamu upload.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <p className="text-sm font-bold text-[#1c1917]">
                        Durasi Video
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {(isAppleUi ? [10, 20, 32] : [5, 15, 25]).map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            disabled={isRendering}
                            onClick={() =>
                              setProject((prev) => ({
                                ...prev,
                                renderDurationSec: sec,
                              }))
                            }
                            className={`min-h-[42px] font-mono text-xs font-bold border-2 border-[#1c1917] ${
                              project.renderDurationSec === sec
                                ? 'bg-[#e8b931] text-[#1c1917]'
                                : 'bg-[#f4efe4] text-[#1c1917]'
                            }`}
                          >
                            {sec} dtk{isAppleUi && sec === 32 ? ' (Full)' : ''}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-bold text-[#1c1917]">
                        Resolusi Export
                      </p>
                      {project.aspectRatio === '4:3' ? (
                        <div className="min-h-[42px] px-3 py-2 bg-[#1c1917] text-[#fffdf8] border-2 border-[#1c1917] font-mono text-xs font-bold flex items-center justify-center">
                          4:3 · 768×576 · {template.fps}fps (Standar)
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {(['1080p', '720p'] as const).map((q) => (
                            <button
                              key={q}
                              type="button"
                              disabled={isRendering}
                              onClick={() =>
                                setProject((prev) => ({
                                  ...prev,
                                  renderQuality: q,
                                }))
                              }
                              className={`min-h-[42px] font-mono text-xs font-bold border-2 border-[#1c1917] ${
                                project.renderQuality === q
                                  ? 'bg-[#1c1917] text-[#fffdf8]'
                                  : 'bg-[#f4efe4] text-[#1c1917]'
                              }`}
                            >
                              {q === '1080p' ? 'Full HD 1080p' : 'HD 720p'}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {!isRendering ? (
                    <button
                      type="button"
                      onClick={handleStartRender}
                      className="w-full retro-btn-primary min-h-[50px] px-5 py-3 text-base font-bold flex items-center justify-center gap-2"
                    >
                      <Film className="w-5 h-5" aria-hidden="true" />
                      <span>
                        Mulai Render MP4 {template.fps}fps ({project.renderDurationSec} dtk ·{' '}
                        {project.aspectRatio === '4:3' ? '768×576' : project.renderQuality})
                      </span>
                    </button>
                  ) : (
                    <div
                      className="p-4 bg-[#f4efe4] border-2 border-[#1c1917] space-y-3"
                      data-testid="render-progress-box"
                    >
                      <div className="flex items-center justify-between font-mono text-xs font-bold">
                        <span>MEREKAM FRAME {template.fps}FPS + AUDIO...</span>
                        <span className="tabular-nums text-[#c84312]">
                          {renderProgress}%
                        </span>
                      </div>
                      <div className="w-full h-4 bg-[#fffdf8] border-2 border-[#1c1917] overflow-hidden">
                        <div
                          className="h-full bg-[#0f6e68] transition-all duration-150"
                          style={{ width: `${renderProgress}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          renderAbortRef.current = true;
                          setIsRendering(false);
                        }}
                        className="retro-btn-secondary px-3 py-1.5 text-xs font-bold"
                      >
                        Batalkan Render
                      </button>
                    </div>
                  )}

                  {renderNote && (
                    <div className="p-4 bg-[#fffdf8] border-2 border-[#0f6e68] space-y-3">
                      <p className="text-sm font-bold text-[#0f6e68] flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{renderNote}</span>
                      </p>

                      {renderedVideoUrl && (
                        <div className="space-y-3">
                          <video
                            src={renderedVideoUrl}
                            controls
                            className="w-full max-h-72 bg-[#141210] border-2 border-[#1c1917]"
                          />
                          <button
                            type="button"
                            onClick={handleDownloadRendered}
                            className="w-full retro-btn-teal min-h-[48px] px-4 py-3 text-sm sm:text-base font-bold flex items-center justify-center gap-2"
                          >
                            <Download className="w-5 h-5" aria-hidden="true" />
                            <span>
                              Simpan Video ke Galeri (
                              {renderedMime.includes('mp4') ? 'MP4' : 'WEBM'} {template.fps}fps)
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { ArrowRight, Disc3, Play, Sparkles, Square } from 'lucide-react';
import type { VideoTemplate } from '../types/store';
import { APPLE_UI_SCENES } from '../utils/appleUiRenderer';
import { formatIDR } from '../utils/storeLogic';
import { LivePreviewCanvas } from './LivePreviewCanvas';

interface HeroSectionProps {
  flagship: VideoTemplate;
  isFlagshipOwned: boolean;
  onExploreCatalog: () => void;
  onBuyFlagship: (template: VideoTemplate) => void;
  onEditFlagship: (template: VideoTemplate) => void;
}

export function HeroSection({
  flagship,
  isFlagshipOwned,
  onExploreCatalog,
  onBuyFlagship,
  onEditFlagship,
}: HeroSectionProps) {
  const [heroPreviewActive, setHeroPreviewActive] = useState(false);
  const [selectedSceneSec, setSelectedSceneSec] = useState<number>(3.2);

  const isAppleUi = flagship.effectPreset === 'apple-ui-aesthetic';

  return (
    <section className="retro-paper-bg border-b-2 border-[#1c1917] py-10 sm:py-14 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Copy Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0f6e68]">
            STUDIO TEMPLATE VIDEO WEB · 4:3 (768×576) · TANPA INSTALL APLIKASI
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-[1.06] tracking-tight text-[#1c1917]">
            Template Video Aesthetic Apple UI, Langsung Edit di Web.
          </h1>

          <p className="text-base sm:text-lg text-[#44403c] leading-relaxed max-w-xl">
            Bukan preset rumit dan tanpa download file ZIP. Pilih template di{' '}
            <strong className="text-[#1c1917]">febyandev</strong>, bayar cepat lewat
            QRIS, upload foto &amp; musikmu sendiri tanpa mengubah wajah, atur teks
            tiap adegan, lalu render video MP4 tanpa watermark langsung dari HP
            maupun laptop.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={onExploreCatalog}
              className="retro-btn-primary min-h-[48px] px-6 py-3 text-base font-bold flex items-center gap-2"
            >
              <span>Lihat Katalog</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>

            {isFlagshipOwned ? (
              <button
                type="button"
                onClick={() => onEditFlagship(flagship)}
                className="retro-btn-teal min-h-[48px] px-6 py-3 text-base font-bold flex items-center gap-2"
              >
                <Sparkles className="w-5 h-5" aria-hidden="true" />
                <span>Buka Studio Editor</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onBuyFlagship(flagship)}
                className="retro-btn-secondary min-h-[48px] px-6 py-3 text-base font-bold flex items-center gap-2"
              >
                <span>Beli Template · {formatIDR(flagship.price)}</span>
              </button>
            )}
          </div>

          <dl className="grid grid-cols-3 gap-4 pt-4 border-t-2 border-[#1c1917]/15 max-w-xl">
            <div>
              <dt className="font-mono text-xs uppercase text-[#57534e]">
                Format Video
              </dt>
              <dd className="font-display text-lg sm:text-xl font-extrabold text-[#1c1917]">
                4:3 · {flagship.fps}fps
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs uppercase text-[#57534e]">
                Durasi Total
              </dt>
              <dd className="font-display text-lg sm:text-xl font-extrabold text-[#1c1917]">
                {flagship.durationSec}s · 7 Scene
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs uppercase text-[#57534e]">
                Privasi Foto
              </dt>
              <dd className="font-display text-lg sm:text-xl font-extrabold text-[#1c1917]">
                100% Asli
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Flagship Showcase Card */}
        <div className="lg:col-span-6">
          <div
            className="retro-card overflow-hidden max-w-xl mx-auto lg:ml-auto"
            onMouseEnter={() => setHeroPreviewActive(true)}
            onMouseLeave={() => setHeroPreviewActive(false)}
          >
            <div className="bg-[#1c1917] text-[#f4efe4] px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Disc3 className="w-4 h-4 text-[#e8b931] shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider truncate">
                  TEMPLATE UNGGULAN · 32S · 4:3 (768×576)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setHeroPreviewActive((v) => !v)}
                className="font-mono text-xs font-bold text-[#e8b931] hover:text-[#fffdf8] flex items-center gap-1 shrink-0"
              >
                {heroPreviewActive ? (
                  <>
                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Hentikan</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Putar 32s</span>
                  </>
                )}
              </button>
            </div>

            <LivePreviewCanvas
              template={flagship}
              isActive={heroPreviewActive}
              aspectClass={flagship.aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-[4/4.3]'}
              previewTimeSec={selectedSceneSec}
              showAudioButton
            />

            {/* Interactive 7-Scene Inspector Strip */}
            {isAppleUi && (
              <div className="px-4 py-2.5 bg-[#ebe3d2] border-b-2 border-[#1c1917] flex items-center gap-1.5 overflow-x-auto">
                <span className="font-mono text-[10px] font-bold uppercase text-[#57534e] shrink-0 mr-1">
                  Scene:
                </span>
                {APPLE_UI_SCENES.map((scene) => {
                  const previewSample = scene.startSec + (scene.endSec - scene.startSec) * 0.58;
                  const isCurrent =
                    Math.abs(selectedSceneSec - previewSample) < 0.1;
                  return (
                    <button
                      key={scene.index}
                      type="button"
                      onClick={() => {
                        setHeroPreviewActive(false);
                        setSelectedSceneSec(previewSample);
                      }}
                      title={scene.name}
                      data-hero-scene={scene.index}
                      className={`px-2 py-1 font-mono text-[11px] font-bold border border-[#1c1917] shrink-0 transition-colors ${
                        isCurrent
                          ? 'bg-[#1c1917] text-[#e8b931]'
                          : 'bg-[#fffdf8] text-[#1c1917] hover:bg-[#e8b931]/40'
                      }`}
                    >
                      S{scene.index}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="p-4 sm:p-5 bg-[#fffdf8] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#1c1917] leading-snug">
                    {flagship.title}
                  </h2>
                  <p className="text-xs font-mono text-[#57534e] mt-0.5">
                    7 Scene Apple UI · {flagship.aspectRatio} · {flagship.fps}fps · {flagship.durationSec} detik
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-xs line-through text-[#78716c] tabular-nums">
                    {formatIDR(flagship.originalPrice)}
                  </div>
                  <div className="font-mono text-lg font-extrabold text-[#c84312] tabular-nums">
                    {formatIDR(flagship.price)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#57534e]">
                  Klik S1–S7 atau arahkan kursor untuk tonton semua transisi
                </span>
                <button
                  type="button"
                  onClick={() =>
                    isFlagshipOwned
                      ? onEditFlagship(flagship)
                      : onBuyFlagship(flagship)
                  }
                  className="retro-btn-primary px-3.5 py-2 text-xs font-bold shrink-0"
                >
                  {isFlagshipOwned ? 'Buka Studio' : 'Checkout QRIS'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

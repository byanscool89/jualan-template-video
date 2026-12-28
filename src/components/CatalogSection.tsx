import { useState } from 'react';
import {
  Check,
  Music,
  Search,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  CategoryFilter,
  SortOption,
  VideoTemplate,
} from '../types/store';
import { filterAndSortTemplates, formatIDR } from '../utils/storeLogic';
import { LivePreviewCanvas } from './LivePreviewCanvas';

interface CatalogSectionProps {
  templates: VideoTemplate[];
  cartIds: string[];
  ownedIds: string[];
  onAddToCart: (template: VideoTemplate) => void;
  onQuickCheckout: (template: VideoTemplate) => void;
  onOpenStudio: (template: VideoTemplate) => void;
}

const CATEGORIES: CategoryFilter[] = [
  'Semua',
  'Jedag Jedug',
  'Lirik Lagu',
  'Retro VHS',
  'Ucapan & Kenangan',
  'Promo Bisnis',
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'popular', label: 'Terlaris' },
  { value: 'price-asc', label: 'Termurah' },
  { value: 'price-desc', label: 'Termahal' },
  { value: 'oldest', label: 'Terlama' },
];

export function CatalogSection({
  templates,
  cartIds,
  ownedIds,
  onAddToCart,
  onQuickCheckout,
  onOpenStudio,
}: CatalogSectionProps) {
  const [category, setCategory] = useState<CategoryFilter>('Semua');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visibleTemplates = filterAndSortTemplates(templates, {
    category,
    search,
    sort,
  });

  return (
    <section id="katalog" className="bg-[#f4efe4] py-14 sm:py-16 border-b-2 border-[#1c1917]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Heading + Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0f6e68]">
              KATALOG INTERAKTIF · HOVER UNTUK PREVIEW LANGSUNG
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1c1917]">
              Pilih Template Video Favoritmu
            </h2>
            <p className="text-base text-[#44403c] max-w-2xl">
              Arahkan kursor ke thumbnail template untuk melihat animasi jedag
              jedug, lirik, dan efek retro secara langsung sebelum membeli.
            </p>
          </div>

          <div className="w-full lg:w-80">
            <label htmlFor="catalog-search" className="sr-only">
              Cari template atau lagu
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#57534e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari template, Sal Priadi, VHS..."
                className="w-full min-h-[46px] pl-10 pr-4 py-2.5 bg-[#fffdf8] border-2 border-[#1c1917] text-sm font-medium text-[#1c1917] placeholder:text-[#78716c]"
              />
            </div>
          </div>
        </div>

        {/* Category Filter & 5-Mode Sort Bar */}
        <div className="retro-card-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter kategori template"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[40px] px-3.5 py-1.5 text-sm font-bold border-2 border-[#1c1917] transition-colors ${
                    active
                      ? 'bg-[#1c1917] text-[#fffdf8]'
                      : 'bg-[#f4efe4] text-[#1c1917] hover:bg-[#ebe3d2]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="font-mono text-xs font-bold uppercase text-[#57534e] mr-1">
              Urutkan:
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Urutkan katalog"
            >
              {SORT_OPTIONS.map((opt) => {
                const active = sort === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSort(opt.value)}
                    aria-pressed={active}
                    className={`min-h-[38px] px-3 py-1 text-xs sm:text-sm font-bold border-2 border-[#1c1917] transition-colors ${
                      active
                        ? 'bg-[#e8b931] text-[#1c1917]'
                        : 'bg-[#fffdf8] text-[#44403c] hover:bg-[#ebe3d2]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Catalog Grid */}
        {visibleTemplates.length === 0 ? (
          <div className="retro-card p-10 text-center space-y-3">
            <p className="font-display text-xl font-bold text-[#1c1917]">
              Template tidak ditemukan
            </p>
            <p className="text-sm text-[#57534e]">
              Coba hapus kata kunci pencarian atau pilih kategori &ldquo;Semua&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('Semua');
                setSearch('');
              }}
              className="retro-btn-secondary px-4 py-2.5 text-sm font-bold"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div
            className={
              visibleTemplates.length === 1
                ? 'grid grid-cols-1 max-w-2xl mx-auto gap-6'
                : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            }
            data-testid="catalog-grid"
          >
            {visibleTemplates.map((tpl) => {
              const isOwned = ownedIds.includes(tpl.id);
              const inCart = cartIds.includes(tpl.id);
              const isHovered = hoveredId === tpl.id;

              return (
                <article
                  key={tpl.id}
                  data-template-id={tpl.id}
                  onMouseEnter={() => setHoveredId(tpl.id)}
                  onMouseLeave={() =>
                    setHoveredId((prev) => (prev === tpl.id ? null : prev))
                  }
                  onFocus={() => setHoveredId(tpl.id)}
                  className="retro-card flex flex-col overflow-hidden"
                >
                  <LivePreviewCanvas
                    template={tpl}
                    isActive={isHovered}
                    aspectClass={
                      tpl.aspectRatio === '4:3'
                        ? 'aspect-[4/3]'
                        : tpl.aspectRatio === '16:9'
                          ? 'aspect-video'
                          : 'aspect-[4/4.2]'
                    }
                  />

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 font-mono text-xs text-[#57534e]">
                        <span className="font-bold text-[#0f6e68] uppercase">
                          {tpl.category}
                        </span>
                        <span className="tabular-nums">
                          {tpl.salesCount > 0 ? `${tpl.salesCount} terjual` : 'Edisi Baru'}
                        </span>
                      </div>

                      <h3 className="font-display text-xl font-extrabold text-[#1c1917] leading-snug">
                        {tpl.title}
                      </h3>

                      <p className="text-sm text-[#44403c] leading-relaxed line-clamp-3">
                        {tpl.subtitle}
                      </p>

                      <div className="flex items-center gap-2 text-xs font-mono text-[#57534e] pt-1">
                        <Music className="w-3.5 h-3.5 text-[#c84312] shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {tpl.aspectRatio} · {tpl.durationSec}s · {tpl.fps}fps · {tpl.songTitle}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t-2 border-[#1c1917]/15 space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs line-through text-[#78716c] mr-2 tabular-nums">
                            {formatIDR(tpl.originalPrice)}
                          </span>
                          <span className="font-mono text-xl font-extrabold text-[#1c1917] tabular-nums">
                            {formatIDR(tpl.price)}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#57534e]">
                          MP4 {tpl.fps}fps
                        </span>
                      </div>

                      {isOwned ? (
                        <button
                          type="button"
                          onClick={() => onOpenStudio(tpl)}
                          className="w-full retro-btn-teal min-h-[44px] px-4 py-2.5 text-sm font-bold flex items-center justify-center gap-2"
                        >
                          <Sparkles className="w-4 h-4" aria-hidden="true" />
                          <span>Sudah Dimiliki · Edit di Studio</span>
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => onAddToCart(tpl)}
                            disabled={inCart}
                            className={`min-h-[44px] px-3 py-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-2 border-[#1c1917] ${
                              inCart
                                ? 'bg-[#ebe3d2] text-[#0f6e68] cursor-default'
                                : 'retro-btn-secondary'
                            }`}
                          >
                            {inCart ? (
                              <>
                                <Check className="w-4 h-4" aria-hidden="true" />
                                <span>Di Keranjang</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                                <span>Keranjang</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onQuickCheckout(tpl)}
                            className="retro-btn-primary min-h-[44px] px-3 py-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5"
                          >
                            <Zap className="w-4 h-4" aria-hidden="true" />
                            <span>Bayar QRIS</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

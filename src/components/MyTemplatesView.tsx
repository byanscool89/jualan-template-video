import { useState } from 'react';
import {
  ArrowLeft,
  FolderHeart,
  Music,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { OrderRecord, UserAccount, VideoTemplate } from '../types/store';
import { formatIDR } from '../utils/storeLogic';
import { LivePreviewCanvas } from './LivePreviewCanvas';

interface MyTemplatesViewProps {
  templates: VideoTemplate[];
  ownedIds: string[];
  orders: OrderRecord[];
  currentUser: UserAccount | null;
  onOpenStudio: (template: VideoTemplate) => void;
  onBackToCatalog: () => void;
  onOpenAuth: () => void;
}

export function MyTemplatesView({
  templates,
  ownedIds,
  orders,
  currentUser,
  onOpenStudio,
  onBackToCatalog,
  onOpenAuth,
}: MyTemplatesViewProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const ownedTemplates = templates.filter((t) => ownedIds.includes(t.id));

  const userOrders = orders.filter((o) => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    return (
      o.buyerUid === currentUser.uid ||
      o.buyerEmail.toLowerCase() === currentUser.email.toLowerCase()
    );
  });

  return (
    <section className="retro-paper-bg min-h-[75vh] py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#1c1917] pb-6">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="font-mono text-xs font-bold uppercase text-[#57534e] hover:text-[#c84312] flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Katalog</span>
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1c1917] flex items-center gap-3">
              <FolderHeart className="w-8 h-8 text-[#c84312]" aria-hidden="true" />
              <span>Template Saya</span>
            </h1>
            <p className="text-sm sm:text-base text-[#44403c]">
              Tanpa download ZIP dan tanpa install aplikasi. Pilih template di bawah
              untuk ganti foto, lirik, lagu, lalu render MP4 60fps.
            </p>
          </div>

          {currentUser?.role === 'admin' && (
            <div className="retro-card-sm px-4 py-2.5 bg-[#e8b931]/25 flex items-center gap-2 shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#0f6e68]" aria-hidden="true" />
              <span className="font-mono text-xs font-extrabold uppercase text-[#1c1917]">
                ADMIN ALL ACCESS · SEMUA TEMPLATE TERBUKA
              </span>
            </div>
          )}
        </div>

        {ownedTemplates.length === 0 ? (
          <div className="retro-card p-8 sm:p-12 text-center space-y-4 max-w-2xl mx-auto">
            <h2 className="font-display text-2xl font-extrabold text-[#1c1917]">
              Belum ada template di akun ini
            </h2>
            <p className="text-sm sm:text-base text-[#44403c] leading-relaxed">
              Pilih template dari Katalog dan bayar cepat pakai QRIS agar langsung
              muncul di sini, atau masuk ke akun pembeli / admin untuk membuka
              koleksi template kamu.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onBackToCatalog}
                className="retro-btn-primary min-h-[46px] px-5 py-2.5 text-sm font-bold"
              >
                Pilih Template di Katalog
              </button>
              {!currentUser && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="retro-btn-secondary min-h-[46px] px-5 py-2.5 text-sm font-bold"
                >
                  Masuk / Daftar Akun
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ownedTemplates.map((tpl) => (
              <article
                key={tpl.id}
                onMouseEnter={() => setHoveredId(tpl.id)}
                onMouseLeave={() =>
                  setHoveredId((prev) => (prev === tpl.id ? null : prev))
                }
                className="retro-card flex flex-col overflow-hidden"
              >
                <LivePreviewCanvas
                  template={tpl}
                  isActive={hoveredId === tpl.id}
                  aspectClass={tpl.aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-[4/4]'}
                />
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="font-mono text-xs font-bold uppercase text-[#0f6e68]">
                      SIAP EDIT · {tpl.category} · {tpl.fps}FPS
                    </p>
                    <h2 className="font-display text-xl font-extrabold text-[#1c1917]">
                      {tpl.title}
                    </h2>
                    <p className="font-mono text-xs text-[#57534e] flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-[#c84312]" aria-hidden="true" />
                      <span>
                        {tpl.songTitle} — {tpl.artist}
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenStudio(tpl)}
                    className="w-full retro-btn-primary min-h-[46px] px-4 py-2.5 text-sm font-bold flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Buka Studio Editor &amp; Render MP4</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Order Payment History */}
        {userOrders.length > 0 && (
          <div className="retro-card p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl font-extrabold text-[#1c1917]">
              Riwayat Transaksi QRIS
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b-2 border-[#1c1917] font-mono text-xs uppercase text-[#57534e]">
                    <th className="py-2.5 pr-4">Kode</th>
                    <th className="py-2.5 pr-4">Template</th>
                    <th className="py-2.5 pr-4">Nominal</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1c1917]/15">
                  {userOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 pr-4 font-mono font-bold text-[#1c1917] whitespace-nowrap">
                        {order.orderCode}
                      </td>
                      <td className="py-3 pr-4 text-[#44403c]">
                        {order.templateTitles.join(', ')}
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold tabular-nums whitespace-nowrap">
                        {formatIDR(order.totalAmount)}
                      </td>
                      <td className="py-3 whitespace-nowrap font-mono text-xs font-extrabold uppercase">
                        {order.status === 'paid' && (
                          <span className="text-[#0f6e68]">LUNAS</span>
                        )}
                        {order.status === 'pending' && (
                          <span className="text-[#b45309]">MENUNGGU QRIS</span>
                        )}
                        {order.status === 'cancelled' && (
                          <span className="text-[#b91c1c]">DIBATALKAN</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

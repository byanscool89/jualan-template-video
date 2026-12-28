import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  PlusCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  AspectRatioOption,
  EffectPreset,
  OrderRecord,
  OrderStatus,
  TemplateCategory,
  VideoTemplate,
} from '../types/store';
import { SAL_PRIADI_AUDIO_URL } from '../data/templates';
import { formatIDR, validateNewTemplateForm } from '../utils/storeLogic';

interface AdminDashboardProps {
  templates: VideoTemplate[];
  orders: OrderRecord[];
  onAddTemplate: (template: VideoTemplate) => Promise<void> | void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void> | void;
  onBackToStore: () => void;
  onOpenStudio: (template: VideoTemplate) => void;
}

const COVER_OPTIONS = [
  {
    label: 'Poster Reels Retro',
    url: '/src/assets/images/tpl_reels_fashion_1798272218104.jpg',
  },
  {
    label: 'Film Dokumenter Hangat',
    url: '/src/assets/images/tpl_documentary_lut_1798272219153.jpg',
  },
  {
    label: 'Showreel Sinematik',
    url: '/src/assets/images/hero_cinema_showreel_1798272215243.jpg',
  },
  {
    label: 'Produk Komersial',
    url: '/src/assets/images/tpl_product_commercial_1798272217905.jpg',
  },
  {
    label: 'Opener Klasik',
    url: '/src/assets/images/tpl_cinematic_opener_1798272216537.jpg',
  },
];

export function AdminDashboard({
  templates,
  orders,
  onAddTemplate,
  onUpdateOrderStatus,
  onBackToStore,
  onOpenStudio,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'payments' | 'add-template'>('payments');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  // New template form state
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('Jedag Jedug');
  const [price, setPrice] = useState('29000');
  const [originalPrice, setOriginalPrice] = useState('59000');
  const [songTitle, setSongTitle] = useState('Foto Kita Blur');
  const [artist, setArtist] = useState('Sal Priadi');
  const [bpm, setBpm] = useState('120');
  const [durationSec, setDurationSec] = useState('20');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('9:16');
  const [effectPreset, setEffectPreset] = useState<EffectPreset>('jedag-jedug');
  const [coverImage, setCoverImage] = useState(COVER_OPTIONS[0].url);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const paidOrders = orders.filter((o) => o.status === 'paid');
  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const filteredOrders =
    statusFilter === 'all'
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const handlePublishTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    const parsedPrice = Number(price);
    const parsedOrig = Number(originalPrice);
    const parsedBpm = Number(bpm);
    const parsedDur = Number(durationSec);

    const errors = validateNewTemplateForm({
      title,
      subtitle,
      category,
      price: parsedPrice,
      originalPrice: parsedOrig,
      songTitle,
      artist,
      bpm: parsedBpm,
      durationSec: parsedDur,
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    const nowMs = Date.now();
    const id = `tpl-${nowMs}`;
    const newTemplate: VideoTemplate = {
      id,
      title: title.trim(),
      subtitle: subtitle.trim(),
      category,
      price: Math.round(parsedPrice),
      originalPrice: Math.round(parsedOrig),
      salesCount: 0,
      createdAtMs: nowMs,
      aspectRatio,
      durationSec: Math.round(parsedDur),
      fps: 60,
      songTitle: songTitle.trim(),
      artist: artist.trim(),
      audioUrl: SAL_PRIADI_AUDIO_URL,
      audioStartSec: 24.5,
      bpm: Math.round(parsedBpm),
      effectPreset,
      coverImage,
      samplePhotos: [coverImage, COVER_OPTIONS[1].url, COVER_OPTIONS[2].url],
      defaultHeadline: title.trim().slice(0, 26).toUpperCase(),
      defaultNames: 'Nama Kamu',
      defaultSceneCaption: `${songTitle.trim()} · ${artist.trim()}`,
      defaultPhotoStyle: effectPreset === 'jedag-jedug' ? 'retro-blur' : 'film-90s',
      defaultLyrics: [
        { id: `${id}-l1`, startSec: 0, endSec: 4, text: title.trim(), subtext: 'febyandev studio' },
        { id: `${id}-l2`, startSec: 4, endSec: 8, text: 'Foto kita blur tapi banyak yang kuingat', subtext: artist.trim() },
        { id: `${id}-l3`, startSec: 8, endSec: 13, text: 'Simpan momen terbaikmu di sini', subtext: 'Full HD 60fps' },
        { id: `${id}-l4`, startSec: 13, endSec: 20, text: 'Langsung edit di web tanpa watermark', subtext: 'febyandev' },
      ],
      accentHex: '#c84312',
    };

    await onAddTemplate(newTemplate);
    setSuccessMsg(`Template "${newTemplate.title}" berhasil ditambahkan ke katalog!`);
    setTitle('');
    setSubtitle('');
  };

  return (
    <section
      className="retro-paper-bg min-h-screen py-10 sm:py-12"
      data-testid="admin-dashboard"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#1c1917] pb-5">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onBackToStore}
              className="font-mono text-xs font-bold uppercase text-[#57534e] hover:text-[#c84312] flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Toko</span>
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1c1917] flex items-center gap-2.5">
              <ShieldCheck className="w-8 h-8 text-[#0f6e68]" aria-hidden="true" />
              <span>Panel Admin · All Access</span>
            </h1>
            <p className="text-sm sm:text-base text-[#44403c]">
              Kelola status pembayaran QRIS pembeli, tambah template baru ke katalog,
              dan akses seluruh Studio Editor tanpa batas.
            </p>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="retro-card-sm p-4">
            <p className="font-mono text-xs uppercase text-[#57534e]">
              Pendapatan Lunas
            </p>
            <p className="font-mono text-xl sm:text-2xl font-extrabold text-[#0f6e68] mt-1 tabular-nums">
              {formatIDR(totalRevenue)}
            </p>
          </div>
          <div className="retro-card-sm p-4">
            <p className="font-mono text-xs uppercase text-[#57534e]">
              Pesanan Lunas
            </p>
            <p className="font-mono text-xl sm:text-2xl font-extrabold text-[#1c1917] mt-1 tabular-nums">
              {paidOrders.length} transaksi
            </p>
          </div>
          <div className="retro-card-sm p-4">
            <p className="font-mono text-xs uppercase text-[#57534e]">
              Menunggu QRIS
            </p>
            <p className="font-mono text-xl sm:text-2xl font-extrabold text-[#b45309] mt-1 tabular-nums">
              {pendingOrders.length} transaksi
            </p>
          </div>
          <div className="retro-card-sm p-4">
            <p className="font-mono text-xs uppercase text-[#57534e]">
              Total Template
            </p>
            <p className="font-mono text-xl sm:text-2xl font-extrabold text-[#c84312] mt-1 tabular-nums">
              {templates.length} aktif
            </p>
          </div>
        </div>

        {/* Admin Tabs */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`min-h-[46px] px-5 py-2.5 text-sm font-bold flex items-center gap-2 border-2 border-[#1c1917] ${
              activeTab === 'payments'
                ? 'bg-[#1c1917] text-[#fffdf8]'
                : 'retro-btn-secondary'
            }`}
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            <span>Status Pembayaran QRIS ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('add-template')}
            className={`min-h-[46px] px-5 py-2.5 text-sm font-bold flex items-center gap-2 border-2 border-[#1c1917] ${
              activeTab === 'add-template'
                ? 'bg-[#1c1917] text-[#fffdf8]'
                : 'retro-btn-secondary'
            }`}
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Template Baru</span>
          </button>
        </div>

        {/* TAB 1: PAYMENT STATUS MANAGEMENT */}
        {activeTab === 'payments' && (
          <div className="retro-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-extrabold text-[#1c1917]">
                Daftar Transaksi &amp; Status Pembayaran
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { value: 'all', label: 'Semua' },
                    { value: 'paid', label: 'Lunas' },
                    { value: 'pending', label: 'Menunggu' },
                    { value: 'cancelled', label: 'Dibatalkan' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setStatusFilter(f.value)}
                    className={`min-h-[36px] px-3 py-1 text-xs font-bold border-2 border-[#1c1917] ${
                      statusFilter === f.value
                        ? 'bg-[#e8b931] text-[#1c1917]'
                        : 'bg-[#f4efe4] text-[#44403c]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-8 bg-[#f4efe4] border-2 border-[#1c1917] text-center space-y-1.5">
                <p className="font-display text-lg font-extrabold text-[#1c1917]">
                  Belum ada transaksi pesanan
                </p>
                <p className="text-sm text-[#57534e]">
                  Pesanan QRIS nyata dari pembeli akan muncul otomatis di sini secara real-time dari Firebase Firestore.
                </p>
              </div>
            ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b-2 border-[#1c1917] font-mono text-xs uppercase text-[#57534e]">
                    <th className="py-3 pr-4">Kode / QRIS</th>
                    <th className="py-3 pr-4">Pembeli</th>
                    <th className="py-3 pr-4">Template</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Aksi Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1c1917]/15">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} data-order-code={order.orderCode}>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-[#1c1917]">
                          {order.orderCode}
                        </p>
                        <p className="font-mono text-[11px] text-[#78716c]">
                          {order.qrisReference}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-bold text-[#1c1917]">
                          {order.buyerName}
                        </p>
                        <p className="font-mono text-xs text-[#57534e]">
                          {order.buyerEmail} · {order.buyerWhatsapp}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-[#44403c] max-w-xs">
                        {order.templateTitles.join(', ')}
                      </td>
                      <td className="py-3.5 pr-4 font-mono font-bold tabular-nums whitespace-nowrap">
                        {formatIDR(order.totalAmount)}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap font-mono text-xs font-extrabold uppercase">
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
                      <td className="py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {order.status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(order.id, 'paid')}
                              className="retro-btn-teal px-2.5 py-1.5 text-xs font-bold flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Tandai Lunas</span>
                            </button>
                          )}
                          {order.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateOrderStatus(order.id, 'cancelled')
                              }
                              className="retro-btn-secondary px-2.5 py-1.5 text-xs font-bold flex items-center gap-1 text-[#b91c1c]"
                            >
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Batalkan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </div>
        )}

        {/* TAB 2: ADD NEW TEMPLATE */}
        {activeTab === 'add-template' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handlePublishTemplate}
              className="lg:col-span-7 retro-card p-5 sm:p-6 space-y-4"
              noValidate
            >
              <h2 className="font-display text-xl font-extrabold text-[#1c1917]">
                Tambah Template Video ke Katalog
              </h2>

              {successMsg && (
                <div className="p-3.5 bg-[#fffdf8] border-2 border-[#0f6e68] text-sm font-bold text-[#0f6e68]">
                  {successMsg}
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-tpl-title"
                  className="block text-sm font-bold text-[#1c1917] mb-1"
                >
                  Judul Template
                </label>
                <input
                  id="admin-tpl-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Jedag Jedug Retro 90s — Edisi Liburan"
                  className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                />
                {formErrors.title && (
                  <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                    {formErrors.title}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-tpl-subtitle"
                  className="block text-sm font-bold text-[#1c1917] mb-1"
                >
                  Deskripsi Singkat
                </label>
                <textarea
                  id="admin-tpl-subtitle"
                  rows={3}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Jelaskan gaya efek, transisi, dan kecocokan template ini..."
                  className="w-full px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                />
                {formErrors.subtitle && (
                  <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                    {formErrors.subtitle}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="admin-tpl-category"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    Kategori
                  </label>
                  <select
                    id="admin-tpl-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as TemplateCategory)
                    }
                    className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm font-semibold"
                  >
                    <option value="Jedag Jedug">Jedag Jedug</option>
                    <option value="Lirik Lagu">Lirik Lagu</option>
                    <option value="Retro VHS">Retro VHS</option>
                    <option value="Ucapan & Kenangan">Ucapan &amp; Kenangan</option>
                    <option value="Promo Bisnis">Promo Bisnis</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-tpl-price"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    Harga Jual (Rp)
                  </label>
                  <input
                    id="admin-tpl-price"
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm font-mono"
                  />
                  {formErrors.price && (
                    <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                      {formErrors.price}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="admin-tpl-orig-price"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    Harga Coret (Rp)
                  </label>
                  <input
                    id="admin-tpl-orig-price"
                    type="number"
                    min={0}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm font-mono"
                  />
                  {formErrors.originalPrice && (
                    <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                      {formErrors.originalPrice}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-tpl-song"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    Judul Lagu
                  </label>
                  <input
                    id="admin-tpl-song"
                    type="text"
                    value={songTitle}
                    onChange={(e) => setSongTitle(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-tpl-artist"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    Penyanyi / Artis
                  </label>
                  <input
                    id="admin-tpl-artist"
                    type="text"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label
                    htmlFor="admin-tpl-bpm"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    BPM
                  </label>
                  <input
                    id="admin-tpl-bpm"
                    type="number"
                    min={60}
                    max={220}
                    value={bpm}
                    onChange={(e) => setBpm(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] font-mono text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-tpl-dur"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    Durasi (dtk)
                  </label>
                  <input
                    id="admin-tpl-dur"
                    type="number"
                    min={5}
                    max={180}
                    value={durationSec}
                    onChange={(e) => setDurationSec(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] font-mono text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-tpl-ratio"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    Rasio
                  </label>
                  <select
                    id="admin-tpl-ratio"
                    value={aspectRatio}
                    onChange={(e) =>
                      setAspectRatio(e.target.value as AspectRatioOption)
                    }
                    className="w-full min-h-[44px] px-2 py-2 bg-[#f4efe4] border-2 border-[#1c1917] font-mono text-sm"
                  >
                    <option value="4:3">4:3</option>
                    <option value="9:16">9:16</option>
                    <option value="16:9">16:9</option>
                    <option value="1:1">1:1</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="admin-tpl-preset"
                    className="block text-sm font-bold text-[#1c1917] mb-1"
                  >
                    Efek
                  </label>
                  <select
                    id="admin-tpl-preset"
                    value={effectPreset}
                    onChange={(e) =>
                      setEffectPreset(e.target.value as EffectPreset)
                    }
                    className="w-full min-h-[44px] px-2 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-xs font-semibold"
                  >
                    <option value="apple-ui-aesthetic">Apple UI 7-Scene</option>
                    <option value="jedag-jedug">Jedag Jedug</option>
                    <option value="retro-vhs">Retro VHS</option>
                    <option value="polaroid-90s">Polaroid 90s</option>
                    <option value="kinetic-cassette">Lirik Kaset</option>
                    <option value="film-warm">Film 35mm</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-sm font-bold text-[#1c1917] mb-2">
                  Pilih Cover Thumbnail
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {COVER_OPTIONS.map((opt) => (
                    <button
                      key={opt.url}
                      type="button"
                      onClick={() => setCoverImage(opt.url)}
                      className={`border-2 overflow-hidden aspect-square ${
                        coverImage === opt.url
                          ? 'border-[#c84312] ring-2 ring-[#c84312]'
                          : 'border-[#1c1917]'
                      }`}
                      aria-label={opt.label}
                    >
                      <img
                        src={opt.url}
                        alt={opt.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full retro-btn-primary min-h-[48px] px-5 py-3 text-base font-bold"
              >
                Terbitkan Template ke Katalog
              </button>
            </form>

            {/* Right: Active Catalog Quick List */}
            <div className="lg:col-span-5 retro-card p-5 space-y-4">
              <h3 className="font-display text-lg font-extrabold text-[#1c1917]">
                Katalog Aktif ({templates.length})
              </h3>
              <ul className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {templates.map((tpl) => (
                  <li
                    key={tpl.id}
                    className="p-3 bg-[#f4efe4] border-2 border-[#1c1917] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-extrabold text-[#1c1917] truncate">
                        {tpl.title}
                      </p>
                      <p className="font-mono text-xs text-[#57534e]">
                        {tpl.category} · {formatIDR(tpl.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenStudio(tpl)}
                      className="retro-btn-secondary px-2.5 py-1.5 text-xs font-bold shrink-0"
                    >
                      Buka Studio
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

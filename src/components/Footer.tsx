import type { AppView } from '../types/store';

interface FooterProps {
  onNavigate: (view: AppView, anchorId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#1c1917] text-[#f4efe4] border-t-2 border-[#1c1917] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 bg-[#f4efe4] border border-[#f4efe4]/50 overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/src/assets/images/febyandev_logo_1798449868027.jpg"
                alt="Logo febyandev"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-125"
              />
            </span>
            <span className="font-display text-xl font-extrabold">
              febyandev
            </span>
          </div>
          <p className="text-sm text-[#d6cfc0] leading-relaxed max-w-sm">
            Platform template video bergaya retro yang ramah untuk semua umur.
            Bayar cepat dengan QRIS, edit foto, teks, dan lagu langsung di web,
            lalu simpan video MP4 tanpa watermark.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#e8b931]">
            Navigasi Cepat
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('store', 'katalog')}
                className="text-[#d6cfc0] hover:text-[#fffdf8] underline-offset-4 hover:underline"
              >
                Katalog Template Video
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('store', 'cara-pakai')}
                className="text-[#d6cfc0] hover:text-[#fffdf8] underline-offset-4 hover:underline"
              >
                Cara Pemakaian (4 Langkah)
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('my-templates')}
                className="text-[#d6cfc0] hover:text-[#fffdf8] underline-offset-4 hover:underline"
              >
                Menu Template Saya
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#e8b931]">
            Standar Studio
          </p>
          <p className="text-sm text-[#d6cfc0] leading-relaxed">
            Pembayaran QRIS otomatis · Full HD 1080p 60fps · Tanpa install
            aplikasi · Tanpa watermark.
          </p>
          <p className="font-mono text-xs text-[#a8a29e] pt-2">
            © 2026 febyandev studio. Seluruh hak cipta dilindungi.
          </p>
        </div>
      </div>
    </footer>
  );
}

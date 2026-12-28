import { useState } from 'react';
import {
  FolderHeart,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import type { AppView, UserAccount } from '../types/store';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
  cartCount: number;
  ownedCount: number;
  onOpenCart: () => void;
  currentUser: UserAccount | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function Navbar({
  activeView,
  onNavigate,
  cartCount,
  ownedCount,
  onOpenCart,
  currentUser,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: AppView, anchorId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, anchorId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#f4efe4]/95 backdrop-blur-sm border-b-2 border-[#1c1917]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('store')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left group"
          aria-label="febyandev Beranda"
        >
          <span className="w-10 h-10 bg-[#f4efe4] border-2 border-[#1c1917] shadow-[2px_2px_0px_#1c1917] overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/src/assets/images/febyandev_logo_1798449868027.jpg"
              alt="Logo febyandev"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-125 group-hover:scale-135 transition-transform"
            />
          </span>
          <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#1c1917]">
            febyandev
          </span>
        </button>

        {/* Zone 2: Single-line Center Navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-6 lg:gap-7 whitespace-nowrap"
        >
          <button
            type="button"
            onClick={() => handleNav('store', 'katalog')}
            className={`text-sm font-semibold py-2 transition-colors ${
              activeView === 'store'
                ? 'text-[#c84312] underline underline-offset-8 decoration-2'
                : 'text-[#1c1917] hover:text-[#c84312]'
            }`}
          >
            Katalog
          </button>
          <button
            type="button"
            onClick={() => handleNav('store', 'cara-pakai')}
            className="text-sm font-semibold py-2 text-[#1c1917] hover:text-[#c84312] transition-colors"
          >
            Cara Pakai
          </button>
          <button
            type="button"
            onClick={() => handleNav('my-templates')}
            className={`text-sm font-semibold py-2 flex items-center gap-1.5 transition-colors ${
              activeView === 'my-templates' || activeView === 'studio'
                ? 'text-[#c84312] underline underline-offset-8 decoration-2'
                : 'text-[#1c1917] hover:text-[#c84312]'
            }`}
          >
            <FolderHeart className="w-4 h-4" aria-hidden="true" />
            <span>Template Saya</span>
            {ownedCount > 0 && (
              <span className="font-mono text-xs font-bold text-[#0f6e68]">
                ({ownedCount})
              </span>
            )}
          </button>
          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`text-sm font-semibold py-2 flex items-center gap-1.5 transition-colors ${
                activeView === 'admin'
                  ? 'text-[#0f6e68] underline underline-offset-8 decoration-2'
                  : 'text-[#1c1917] hover:text-[#0f6e68]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}
          {currentUser ? (
            <button
              type="button"
              onClick={onLogout}
              title={`Keluar dari ${currentUser.email}`}
              className="text-sm font-semibold py-2 flex items-center gap-1.5 text-[#57534e] hover:text-[#1c1917] transition-colors"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span className="max-w-[120px] truncate">
                {currentUser.displayName.split(' ')[0]}
              </span>
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-sm font-semibold py-2 flex items-center gap-1.5 text-[#1c1917] hover:text-[#c84312] transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Masuk / Daftar</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="retro-btn-primary min-h-[44px] px-4 py-2 text-sm font-bold flex items-center gap-2 whitespace-nowrap"
            aria-label={`Buka keranjang belanja, ${cartCount} item`}
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Keranjang</span>
            <span className="font-mono text-xs bg-[#1c1917] text-[#fffdf8] px-1.5 py-0.5 tabular-nums">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden retro-btn-secondary w-11 h-11 flex items-center justify-center"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#fffdf8] border-t-2 border-[#1c1917] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNav('store', 'katalog')}
            className="w-full min-h-[44px] px-3 text-left font-semibold text-base text-[#1c1917] hover:bg-[#ebe3d2]"
          >
            Katalog Template
          </button>
          <button
            type="button"
            onClick={() => handleNav('store', 'cara-pakai')}
            className="w-full min-h-[44px] px-3 text-left font-semibold text-base text-[#1c1917] hover:bg-[#ebe3d2]"
          >
            Cara Pemakaian
          </button>
          <button
            type="button"
            onClick={() => handleNav('my-templates')}
            className="w-full min-h-[44px] px-3 text-left font-semibold text-base text-[#1c1917] hover:bg-[#ebe3d2] flex items-center justify-between"
          >
            <span>Template Saya</span>
            <span className="font-mono text-sm font-bold text-[#0f6e68]">
              {ownedCount} siap edit
            </span>
          </button>
          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="w-full min-h-[44px] px-3 text-left font-semibold text-base text-[#0f6e68] hover:bg-[#ebe3d2]"
            >
              Dashboard Admin (All Access)
            </button>
          )}
          <div className="pt-2 border-t border-[#d6cfc0]">
            {currentUser ? (
              <div className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1c1917] truncate">
                    {currentUser.displayName}
                  </p>
                  <p className="text-xs text-[#57534e] truncate">
                    {currentUser.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="retro-btn-secondary px-3 py-2 text-xs font-bold shrink-0"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="w-full retro-btn-secondary min-h-[44px] font-bold text-sm"
              >
                Masuk / Daftar Akun
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

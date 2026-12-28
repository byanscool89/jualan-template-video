import { useState } from 'react';
import { CheckCircle2, LogIn, UserPlus, X } from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { validateAuthForm } from '../utils/storeLogic';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setGeneralError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code !== 'auth/popup-closed-by-user') {
        setGeneralError(
          'Gagal masuk dengan Google. Pastikan pop-up browser tidak diblokir lalu coba lagi.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setInfoMsg(null);

    const nextErrors = validateAuthForm(mode, { name, email, password });
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);

    const normalizedEmail = email.trim().toLowerCase();

    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(
          auth,
          normalizedEmail,
          password,
        );
        if (!cred.user.emailVerified) {
          setInfoMsg(
            'Akun berhasil masuk, namun email belum diverifikasi. Silakan cek kotak masuk email Anda untuk verifikasi agar transaksi Firestore aktif.',
          );
          return;
        }
        onClose();
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          normalizedEmail,
          password,
        );
        await updateProfile(cred.user, { displayName: name.trim() });
        await sendEmailVerification(cred.user).catch(() => {});
        setInfoMsg(
          'Pendaftaran berhasil! Tautan verifikasi sudah dikirim ke email Anda. Verifikasi email lalu muat ulang halaman untuk transaksi penuh.',
        );
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setGeneralError(
          'Login Email/Password belum diaktifkan di Firebase Console. Gunakan tombol Masuk dengan Google di atas, atau aktifkan provider Email/Password di Firebase Authentication Console.',
        );
      } else if (code === 'auth/email-already-in-use') {
        setGeneralError('Email ini sudah terdaftar. Silakan masuk.');
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setGeneralError('Email atau kata sandi tidak sesuai.');
      } else {
        setGeneralError(
          'Gagal memproses autentikasi Firebase. Silakan coba lagi atau gunakan Akun Google.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1c1917]/65"
      role="dialog"
      aria-modal="true"
      aria-label="Masuk atau Daftar Akun febyandev"
    >
      <div className="w-full max-w-md retro-card bg-[#fffdf8] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 bg-[#f4efe4] border-b-2 border-[#1c1917] flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold text-[#1c1917]">
            {mode === 'login' ? 'Masuk ke febyandev' : 'Daftar Akun Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 border-2 border-[#1c1917] bg-[#fffdf8] flex items-center justify-center hover:bg-[#ebe3d2]"
            aria-label="Tutup jendela akun"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Primary Real Firebase Google Sign-In */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleSignIn}
              className="w-full retro-btn-primary min-h-[48px] px-4 py-3 text-sm font-bold flex items-center justify-center gap-2"
            >
              <span>Lanjutkan dengan Akun Google</span>
            </button>
            <p className="text-xs text-[#57534e] text-center">
              Terverifikasi otomatis · Pesanan &amp; Template Saya tersimpan aman di
              Firebase Cloud.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-[#78716c]">
            <span className="flex-1 h-px bg-[#1c1917]/20" />
            <span>ATAU EMAIL &amp; SANDI</span>
            <span className="flex-1 h-px bg-[#1c1917]/20" />
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border-2 border-[#1c1917] bg-[#f4efe4]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrors({});
                setGeneralError(null);
                setInfoMsg(null);
              }}
              className={`min-h-[42px] text-sm font-bold flex items-center justify-center gap-1.5 ${
                mode === 'login'
                  ? 'bg-[#1c1917] text-[#fffdf8]'
                  : 'text-[#1c1917]'
              }`}
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Masuk</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrors({});
                setGeneralError(null);
                setInfoMsg(null);
              }}
              className={`min-h-[42px] text-sm font-bold flex items-center justify-center gap-1.5 ${
                mode === 'register'
                  ? 'bg-[#1c1917] text-[#fffdf8]'
                  : 'text-[#1c1917]'
              }`}
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Daftar</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-bold text-[#1c1917] mb-1"
                >
                  Nama Lengkap
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Raka Pratama"
                  className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
                />
                {errors.name && (
                  <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                    {errors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-bold text-[#1c1917] mb-1"
              >
                Alamat Email
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
              />
              {errors.email && (
                <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-bold text-[#1c1917] mb-1"
              >
                Kata Sandi
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full min-h-[44px] px-3 py-2 bg-[#f4efe4] border-2 border-[#1c1917] text-sm"
              />
              {errors.password && (
                <p className="text-xs font-semibold text-[#b91c1c] mt-1">
                  {errors.password}
                </p>
              )}
            </div>

            {generalError && (
              <p className="text-xs font-semibold text-[#b91c1c] bg-[#fee2e2] border border-[#b91c1c] p-3 leading-relaxed">
                {generalError}
              </p>
            )}

            {infoMsg && (
              <p className="text-xs font-semibold text-[#0f6e68] bg-[#f4efe4] border-2 border-[#0f6e68] p-3 leading-relaxed flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{infoMsg}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full retro-btn-secondary min-h-[46px] px-4 py-2.5 text-sm font-bold"
            >
              {submitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk dengan Email'
                  : 'Daftar dengan Email'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useHumas } from '../context/HumasContext';
import {
  OFFICIAL_APP_URL,
  PRIMARY_ADMIN_EMAIL,
  activeFirebaseConfig,
  isGoogleHostedStarterProject,
} from '../firebase';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const LOCKOUT_KEY = 'humasloka_login_lockout_until';
const FAIL_COUNT_KEY = 'humasloka_login_fail_count';
const REMEMBER_EMAIL_KEY = 'humasloka_remembered_email';

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const {
    user,
    staffRole,
    staffRoleLabel,
    isAuthorizedStaff,
    isAccountDisabled,
    needsVerification,
    myRoleRequest,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    resendVerification,
    refreshUserStatus,
    requestPasswordReset,
    submitRoleRequest,
    logout,
  } = useHumas();

  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
  });
  const [rememberEmail, setRememberEmail] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(REMEMBER_EMAIL_KEY) !== null;
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(!isGoogleHostedStarterProject);
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorKind, setErrorKind] = useState<'none' | 'unauthorized-domain' | 'email-disabled'>('none');
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');

  // Access request form for signed-in verified users without assigned role
  const [reqName, setReqName] = useState('');
  const [reqNote, setReqNote] = useState('');

  // Brute-force cooldown state
  const [lockSeconds, setLockSeconds] = useState(0);

  // Live check whether current hostname is in Firebase Auth authorizedDomains
  const [domainAllowed, setDomainAllowed] = useState<boolean | null>(null);
  const [suggestedPreviewUrl, setSuggestedPreviewUrl] = useState<string>(OFFICIAL_APP_URL);

  useEffect(() => {
    if (!isOpen) return;
    const syncLock = () => {
      const until = Number(window.localStorage.getItem(LOCKOUT_KEY) || '0');
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLockSeconds(remaining);
    };
    syncLock();
    const timer = window.setInterval(syncLock, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || user || !activeFirebaseConfig.apiKey) return;
    let cancelled = false;
    const host = window.location.hostname;
    fetch(`https://identitytoolkit.googleapis.com/v1/projects?key=${activeFirebaseConfig.apiKey}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authorizedDomains?: string[] } | null) => {
        if (cancelled || !data?.authorizedDomains) return;
        const list = data.authorizedDomains;
        const allowed = list.some(
          (d) => host === d || host.endsWith(`.${d}`)
        );
        setDomainAllowed(allowed);
        if (!allowed) {
          let officialHost = '';
          if (OFFICIAL_APP_URL) {
            try {
              const parsed = new URL(OFFICIAL_APP_URL).hostname;
              if (list.some((d) => parsed === d || parsed.endsWith(`.${d}`))) {
                officialHost = parsed;
              }
            } catch {
              // Ignore invalid URL
            }
          }
          if (!officialHost) {
            const reversed = [...list].reverse();
            officialHost =
              reversed.find((d) => d.startsWith('ais-dev-') && d.endsWith('.run.app')) ||
              reversed.find((d) => d.startsWith('ais-pre-') && d.endsWith('.run.app')) ||
              '';
          }
          setSuggestedPreviewUrl(
            officialHost ? `https://${officialHost}` : OFFICIAL_APP_URL
          );
        }
      })
      .catch(() => {
        // Ignore network check error
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, user]);

  useEffect(() => {
    if (user?.displayName && !reqName) {
      setReqName(user.displayName);
    }
  }, [user, reqName]);

  if (!isOpen) return null;

  const persistRememberedEmail = (targetEmail: string) => {
    if (rememberEmail && targetEmail.trim()) {
      window.localStorage.setItem(REMEMBER_EMAIL_KEY, targetEmail.trim());
    } else {
      window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
    }
  };

  const recordFailedAttempt = () => {
    const count = Number(window.localStorage.getItem(FAIL_COUNT_KEY) || '0') + 1;
    window.localStorage.setItem(FAIL_COUNT_KEY, String(count));
    if (count >= 5) {
      const lockUntil = Date.now() + 30_000;
      window.localStorage.setItem(LOCKOUT_KEY, String(lockUntil));
      window.localStorage.setItem(FAIL_COUNT_KEY, '0');
      setLockSeconds(30);
    }
  };

  const resetFailedAttempts = () => {
    window.localStorage.removeItem(FAIL_COUNT_KEY);
    window.localStorage.removeItem(LOCKOUT_KEY);
    setLockSeconds(0);
  };

  const currentHostname =
    typeof window !== 'undefined' ? window.location.hostname : '';

  const copyHostname = async () => {
    if (!currentHostname) return;
    await navigator.clipboard.writeText(currentHostname);
    setCopiedDomain(true);
    setTimeout(() => setCopiedDomain(false), 2000);
  };

  const mapAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    setErrorKind('none');

    if (msg.includes('auth/unauthorized-domain')) {
      setErrorKind('unauthorized-domain');
      return `Domain "${currentHostname || 'saat ini'}" belum terdaftar di daftar Authorized Domains Firebase untuk login Google.`;
    }
    if (msg.includes('auth/operation-not-allowed')) {
      setErrorKind('email-disabled');
      return isGoogleHostedStarterProject
        ? 'Proyek Firebase bawaan AI Studio hanya mengaktifkan login Google Sekolah. Klik tombol "Masuk dengan Google Sekolah Sekarang" di bawah, atau hubungkan proyek Firebase milik sekolah untuk mengaktifkan Email & Kata Sandi.'
        : 'Login dengan Email & Kata Sandi belum diaktifkan di Firebase Console sekolah. Aktifkan provider Email/Password di Firebase Console atau gunakan Masuk Cepat dengan Google Sekolah.';
    }
    if (msg.includes('auth/popup-blocked')) {
      setErrorKind('unauthorized-domain');
      return 'Jendela login Google diblokir oleh browser atau frame pratinjau. Klik "Buka di Tab Baru" di bawah atau izinkan pop-up pada browser Anda.';
    }
    if (
      msg.includes('auth/invalid-credential') ||
      msg.includes('auth/wrong-password') ||
      msg.includes('auth/invalid-email')
    ) {
      return 'Email atau kata sandi belum cocok. Periksa kembali penulisan atau gunakan "Lupa kata sandi?".';
    }
    if (msg.includes('auth/user-not-found')) {
      return 'Email tersebut belum terdaftar. Silakan masuk dengan Google atau buat akun staf terlebih dahulu.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'Email ini sudah memiliki akun. Silakan langsung masuk menggunakan Google atau Email & Sandi.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Kata sandi minimal harus 6 karakter agar aman.';
    }
    if (msg.includes('auth/too-many-requests')) {
      return 'Terlalu banyak percobaan login berturut-turut. Mohon tunggu sebentar lalu coba lagi.';
    }
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Jendela pilih akun Google ditutup sebelum selesai.';
    }
    return `Terjadi kendala saat masuk: ${msg}`;
  };

  const switchMode = (mode: 'login' | 'register' | 'reset') => {
    setAuthMode(mode);
    setErrorMsg('');
    setErrorKind('none');
    setInfoMsg('');
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockSeconds > 0) return;
    setErrorMsg('');
    setErrorKind('none');
    setInfoMsg('');
    setLoading(true);
    try {
      persistRememberedEmail(email);
      const authorized = await loginWithEmail(email, password);
      resetFailedAttempts();
      if (authorized) {
        onSuccess();
        onClose();
      }
    } catch (err) {
      recordFailedAttempt();
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setErrorKind('none');
    setInfoMsg('');
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal harus 6 karakter.');
      return;
    }
    setLoading(true);
    try {
      persistRememberedEmail(email);
      await registerWithEmail(name, email, password);
      setInfoMsg(
        'Akun berhasil didaftarkan. Cek kotak masuk email Anda untuk klik tautan verifikasi.'
      );
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setErrorKind('none');
    setInfoMsg('');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setInfoMsg(
        'Tautan atur ulang kata sandi sudah dikirim ke email Anda. Periksa kotak masuk atau folder spam.'
      );
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setErrorKind('none');
    setInfoMsg('');
    setLoading(true);
    try {
      const authorized = await loginWithGoogle();
      resetFailedAttempts();
      if (authorized) {
        onSuccess();
        onClose();
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await resendVerification();
      setInfoMsg('Email verifikasi baru telah dikirim. Silakan cek kotak masuk email Anda.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshStatus = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await refreshUserStatus();
      setInfoMsg('Status akun dan role berhasil diperbarui.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await submitRoleRequest(reqName || user?.email?.split('@')[0] || 'Staf Sekolah', reqNote);
      setInfoMsg(
        'Permintaan akses berhasil dikirim ke Admin Sekolah. Anda dapat masuk segera setelah Admin menyetujui role Anda.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim permintaan akses.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoggingOut(true);
    try {
      await logout();
      setPassword('');
    } finally {
      setLoggingOut(false);
    }
  };

  const statusText = isAuthorizedStaff
    ? staffRole === 'admin'
      ? 'Admin Sekolah (Akses Penuh)'
      : `${staffRoleLabel || 'Staf HUMAS'} (Aktif)`
    : needsVerification
      ? 'Menunggu Verifikasi Email'
      : isAccountDisabled
        ? 'Akun Dinonaktifkan'
        : 'Belum Memiliki Role Staf';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Portal Masuk Admin dan Staf HUMAS"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-900/60 flex items-center justify-center text-[#0284C7] dark:text-sky-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white leading-snug">
                {user
                  ? 'Status Akun Staf Sekolah'
                  : authMode === 'register'
                    ? 'Daftar Akun Staf Baru'
                    : authMode === 'reset'
                      ? 'Atur Ulang Kata Sandi'
                      : 'Masuk Portal Staf HumasLoka'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {user
                  ? 'Kelola sesi masuk dan verifikasi hak akses Admin atau HUMAS Anda.'
                  : authMode === 'register'
                    ? 'Buat akun terlebih dahulu, lalu ajukan akses ke Admin Sekolah.'
                    : authMode === 'reset'
                      ? 'Masukkan email sekolah Anda untuk menerima tautan sandi baru.'
                      : 'Khusus Admin Sekolah dan Tim HUMAS pengelola kemitraan.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog login"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            {/* Clean Authenticated Summary */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5">
              <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                {user.displayName || user.email?.split('@')[0] || 'Pengguna Sekolah'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">{user.email}</p>
              <p className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 pt-1">
                Status: {statusText}
              </p>
              <details className="pt-1">
                <summary className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer select-none">
                  Tampilkan ID Akun (UID)
                </summary>
                <p className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all select-all">
                  {user.uid}
                </p>
              </details>
            </div>

            {needsVerification && (
              <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 space-y-3">
                <p className="font-semibold">Langkah Berikutnya: Verifikasi Email Anda</p>
                <p className="leading-relaxed">
                  Klik tautan konfirmasi yang dikirim ke email Anda, atau jika Anda memakai akun Google sekolah, keluar lalu klik <strong>Masuk Cepat dengan Google Sekolah</strong> agar terverifikasi otomatis.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResendVerification}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold hover:bg-amber-800 cursor-pointer disabled:opacity-60"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Kirim Ulang Email</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleRefreshStatus}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400 dark:border-amber-700 font-semibold hover:bg-amber-100/60 dark:hover:bg-amber-900/40 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Saya Sudah Verifikasi</span>
                  </button>
                </div>
              </div>
            )}

            {user.emailVerified && isAccountDisabled && (
              <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-300 space-y-1.5">
                <p className="font-semibold">Akses Akun Dinonaktifkan</p>
                <p className="leading-relaxed">
                  Admin Sekolah sedang menonaktifkan akses akun Anda. Silakan hubungi Admin Utama sekolah untuk mengaktifkannya kembali.
                </p>
              </div>
            )}

            {user.emailVerified && !isAuthorizedStaff && !isAccountDisabled && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                    Akun Belum Memiliki Role Admin / HUMAS
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Untuk akses otomatis Admin Utama pertama kali, gunakan akun Google{' '}
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      {PRIMARY_ADMIN_EMAIL}
                    </span>
                    . Jika Anda masuk dengan email staf lain, kirim permintaan akses di bawah agar disetujui Admin Sekolah.
                  </p>
                </div>

                {myRoleRequest ? (
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs space-y-1.5">
                    <p className="font-semibold text-[#0F172A] dark:text-white">
                      Status Pengajuan: {myRoleRequest.status}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {myRoleRequest.status === 'Menunggu'
                        ? 'Menunggu persetujuan Admin Sekolah.'
                        : myRoleRequest.status === 'Ditolak'
                          ? 'Permintaan sebelumnya ditolak oleh Admin.'
                          : 'Disetujui — klik Periksa Ulang Status di bawah.'}
                    </p>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleRefreshStatus}
                      className="inline-flex items-center gap-1.5 text-[#0284C7] font-semibold hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Periksa Ulang Status</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleRequestAccess} className="space-y-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        value={reqName}
                        onChange={(e) => setReqName(e.target.value)}
                        placeholder="Contoh: Ibu Siti Rahmawati, S.Pd"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Jabatan / Tugas di Sekolah
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={300}
                        value={reqNote}
                        onChange={(e) => setReqNote(e.target.value)}
                        placeholder="Contoh: Staf HUMAS & Kemitraan DUDI"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer disabled:opacity-60"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{loading ? 'Mengirim Pengajuan...' : 'Ajukan Akses Staf'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {isAuthorizedStaff && (
              <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Akun aktif sebagai{' '}
                  <strong>{staffRoleLabel || (staffRole === 'admin' ? 'Admin Sekolah' : 'Staf HUMAS')}</strong>. Anda siap mengelola data kemitraan.
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {infoMsg && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={loggingOut || loading}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{loggingOut ? 'Sedang Keluar...' : 'Keluar Akun'}</span>
                </button>

                <button
                  type="button"
                  disabled={loggingOut || loading}
                  onClick={async () => {
                    await handleLogout();
                    await handleGoogleLogin();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>Ganti Akun Google</span>
                </button>
              </div>

              {isAuthorizedStaff && (
                <button
                  type="button"
                  onClick={() => {
                    onSuccess();
                    onClose();
                  }}
                  className="px-4 py-2.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer"
                >
                  {staffRole === 'admin' ? 'Masuk ke Panel Admin' : 'Masuk ke Panel Staf'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {authMode === 'login' && (
              <>
                {domainAllowed === false && currentHostname && errorKind !== 'unauthorized-domain' && (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 space-y-2.5">
                    <p className="font-semibold">
                      Domain &ldquo;{currentHostname}&rdquo; belum terdaftar di Firebase Auth
                    </p>
                    <p className="text-[11px] leading-relaxed">
                      {isGoogleHostedStarterProject
                        ? `Aplikasi ini masih memakai proyek Firebase bawaan AI Studio yang tidak mengizinkan domain luar (${currentHostname}). Hubungkan proyek Firebase milik Anda sendiri (via AI Studio atau Environment Variables Vercel) lalu tambahkan "${currentHostname}" ke Authorized domains di Firebase Console Anda.`
                        : `Tambahkan "${currentHostname}" ke Firebase Console → Authentication → Settings → Authorized domains.`}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={copyHostname}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[11px] font-semibold cursor-pointer"
                      >
                        {copiedDomain ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedDomain ? 'Domain Disalin' : 'Salin Domain'}</span>
                      </button>
                      <a
                        href={
                          !isGoogleHostedStarterProject && activeFirebaseConfig.projectId
                            ? `https://console.firebase.google.com/project/${activeFirebaseConfig.projectId}/authentication/settings`
                            : 'https://console.firebase.google.com/'
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-700 text-white text-[11px] font-semibold hover:bg-amber-800"
                      >
                        <span>Buka Firebase Console</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {suggestedPreviewUrl && !suggestedPreviewUrl.includes(currentHostname) && (
                        <a
                          href={suggestedPreviewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0284C7] text-white text-[11px] font-semibold hover:bg-[#0369A1]"
                        >
                          <span>Pratinjau AI Studio</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* 1-Click Google Login (Primary & Recommended) */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleLogin}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#0F172A] dark:bg-[#0284C7] hover:opacity-95 text-white text-sm font-semibold transition-opacity cursor-pointer disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4 text-sky-300 dark:text-white" />
                    <span>Masuk Cepat dengan Google Sekolah</span>
                  </button>
                  <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 leading-relaxed">
                    Admin Utama (<span className="font-mono">{PRIMARY_ADMIN_EMAIL}</span>) dan staf HUMAS dengan role terverifikasi langsung masuk dengan akun Google sekolah. Staf baru juga dapat masuk Google lalu klik <strong>Ajukan Akses Staf</strong>.
                  </p>
                  <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                    <span>
                      Proteksi aktif: verifikasi email, batas 5x percobaan gagal, &amp; kontrol role RBAC.
                    </span>
                  </div>
                </div>

                {isGoogleHostedStarterProject && !showEmailForm ? (
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2 text-xs">
                    <p className="font-semibold text-[#0F172A] dark:text-white">
                      Ingin masuk dengan Email &amp; Kata Sandi?
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      Proyek Firebase bawaan AI Studio saat ini hanya mengaktifkan <strong>Google Sign-In</strong>. Untuk memakai login Email &amp; Sandi, hubungkan proyek Firebase milik sekolah (<code className="font-mono">VITE_FIREBASE_*</code>) lalu aktifkan provider <strong>Email/Password</strong> di Firebase Console.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowEmailForm(true)}
                      className="text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Buka Form Email &amp; Sandi (Proyek Kustom)
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="relative flex items-center py-0.5">
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                      <span className="shrink mx-3 text-xs text-slate-400">
                        atau masuk dengan Email &amp; Sandi
                      </span>
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    </div>

                    {isGoogleHostedStarterProject && (
                      <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed flex items-start justify-between gap-2">
                        <span>
                          Proyek Firebase bawaan hanya mendukung <strong>Google Sekolah</strong>. Form Email &amp; Sandi hanya berjalan jika Anda memakai proyek Firebase sekolah dengan provider Email/Password aktif.
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowEmailForm(false)}
                          className="shrink-0 font-semibold underline cursor-pointer"
                        >
                          Sembunyikan
                        </button>
                      </div>
                    )}

                    <form onSubmit={handleEmailSubmit} className="space-y-4">
                      <div>
                        <label
                          htmlFor="admin-email"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                          Alamat Email Admin / Staf HUMAS
                        </label>
                        <input
                          id="admin-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="contoh: humas@sekolah.sch.id"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="admin-password"
                            className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Kata Sandi
                          </label>
                          <button
                            type="button"
                            onClick={() => switchMode('reset')}
                            className="text-xs font-medium text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                          >
                            Lupa kata sandi?
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            id="admin-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Masukkan kata sandi dari Admin"
                            className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberEmail}
                          onChange={(e) => setRememberEmail(e.target.checked)}
                          className="rounded border-slate-300 text-[#0284C7] focus:ring-[#0284C7]"
                        />
                        <span>Ingat alamat email saya di perangkat ini</span>
                      </label>

                      {lockSeconds > 0 && (
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          Terlalu banyak percobaan gagal. Silakan tunggu {lockSeconds} detik sebelum mencoba lagi.
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={loading || lockSeconds > 0}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] dark:bg-[#0284C7] hover:opacity-95 disabled:opacity-60 text-white text-sm font-semibold transition-opacity cursor-pointer"
                      >
                        <Lock className="w-4 h-4" />
                        <span>{loading ? 'Sedang Memeriksa...' : 'Masuk ke Workspace'}</span>
                      </button>
                    </form>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0284C7] dark:hover:text-sky-400 cursor-pointer"
                      >
                        Belum punya akun?{' '}
                        <span className="font-semibold text-[#0284C7] dark:text-sky-400 underline underline-offset-4">
                          Daftar &amp; Ajukan Akses Staf
                        </span>
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {authMode === 'register' && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0284C7] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Halaman Masuk</span>
                </button>

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Nama Lengkap Staf
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama lengkap sesuai SK tugas"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Sekolah
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staf@guru.sma.belajar.id"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Buat Kata Sandi (minimal 6 karakter)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Setelah mendaftar dan memverifikasi email, Admin Sekolah akan menetapkan role (Admin atau HUMAS) untuk akun Anda.
                  </p>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] dark:bg-[#0284C7] hover:opacity-95 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{loading ? 'Mendaftarkan Akun...' : 'Buat Akun & Kirim Verifikasi'}</span>
                  </button>
                </form>
              </div>
            )}

            {authMode === 'reset' && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0284C7] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Halaman Masuk</span>
                </button>

                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Akun Terdaftar
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Masukkan email akun Anda"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] dark:bg-[#0284C7] hover:opacity-95 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{loading ? 'Mengirim Tautan...' : 'Kirim Tautan Atur Ulang Sandi'}</span>
                  </button>
                </form>
              </div>
            )}

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300 leading-relaxed space-y-2.5">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>

                {errorKind === 'unauthorized-domain' && (
                  <div className="pt-2 border-t border-rose-200/80 dark:border-rose-900/60 space-y-2 text-[11px] text-rose-800 dark:text-rose-200">
                    <p className="font-semibold">Cara Mengatasi untuk Domain Ini:</p>
                    {isGoogleHostedStarterProject ? (
                      <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                        <li>
                          Aplikasi ini masih memakai proyek Firebase bawaan AI Studio yang tidak bisa diedit untuk domain luar (<code className="font-mono">{currentHostname}</code>).
                        </li>
                        <li>
                          Gunakan proyek Firebase milik sekolah Anda sendiri (pasang variabel <code className="font-mono">VITE_FIREBASE_*</code> di Vercel atau hubungkan lewat AI Studio), lalu tambahkan <code className="font-mono">{currentHostname}</code> di <strong>Authentication → Settings → Authorized domains</strong>.
                        </li>
                        <li>
                          Atau coba masuk sementara melalui tombol <strong>Pratinjau AI Studio</strong> di bawah.
                        </li>
                      </ol>
                    ) : (
                      <p className="leading-relaxed">
                        Tambahkan <code className="font-mono">{currentHostname}</code> ke Firebase Console → <strong>Authentication</strong> → <strong>Settings</strong> → <strong>Authorized domains</strong>, lalu coba masuk lagi.
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {currentHostname && (
                        <button
                          type="button"
                          onClick={copyHostname}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 font-semibold hover:bg-rose-100/60 cursor-pointer"
                        >
                          {copiedDomain ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedDomain ? 'Domain Disalin' : 'Salin Domain'}</span>
                        </button>
                      )}
                      <a
                        href={
                          !isGoogleHostedStarterProject && activeFirebaseConfig.projectId
                            ? `https://console.firebase.google.com/project/${activeFirebaseConfig.projectId}/authentication/settings`
                            : 'https://console.firebase.google.com/'
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-700 text-white font-semibold hover:bg-rose-800"
                      >
                        <span>Buka Firebase Console</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {(suggestedPreviewUrl || OFFICIAL_APP_URL) &&
                        !(suggestedPreviewUrl || OFFICIAL_APP_URL).includes(currentHostname) && (
                          <a
                            href={suggestedPreviewUrl || OFFICIAL_APP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0284C7] text-white font-semibold hover:bg-[#0369A1]"
                          >
                            <span>Pratinjau AI Studio</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                    </div>
                  </div>
                )}

                {errorKind === 'email-disabled' && (
                  <div className="pt-2 border-t border-rose-200/80 dark:border-rose-900/60 space-y-2.5 text-[11px] text-rose-800 dark:text-rose-200">
                    {isGoogleHostedStarterProject ? (
                      <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                        <li>
                          Klik tombol <strong>Masuk dengan Google Sekolah</strong> di bawah menggunakan akun Google Anda.
                        </li>
                        <li>
                          Jika ingin mengaktifkan login Email &amp; Sandi, hubungkan proyek Firebase milik sekolah Anda sendiri (<code className="font-mono">VITE_FIREBASE_*</code>) lalu aktifkan <strong>Authentication → Sign-in method → Email/Password</strong> di Firebase Console.
                        </li>
                      </ol>
                    ) : (
                      <p className="leading-relaxed">
                        Aktifkan provider <strong>Email/Password</strong> di Firebase Console sekolah, atau langsung masuk dengan akun Google sekolah Anda.
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleGoogleLogin}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] text-white text-[11px] font-semibold hover:bg-[#0369A1] cursor-pointer disabled:opacity-60"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Masuk dengan Google Sekolah</span>
                      </button>
                      {!isGoogleHostedStarterProject && activeFirebaseConfig.projectId && (
                        <a
                          href={`https://console.firebase.google.com/project/${activeFirebaseConfig.projectId}/authentication/providers`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-700 text-white text-[11px] font-semibold hover:bg-rose-800"
                        >
                          <span>Aktifkan Email/Password di Firebase Console</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {infoMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

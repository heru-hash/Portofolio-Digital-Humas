import React, { useState } from 'react';
import { Check, Copy, Database, Globe, KeyRound, RefreshCw } from 'lucide-react';
import { GAS_CODE_GS_TEMPLATE } from '../data/gasTemplate';
import {
  getGasWebAppUrl,
  isGasConfigured,
  setCustomGasWebAppUrl,
} from '../utils/driveUploader';
import { useHumas } from '../context/HumasContext';

export const SetupIntegrationPanel: React.FC = () => {
  const { seedSampleDataToFirestore } = useHumas();
  const [gasUrlInput, setGasUrlInput] = useState(getGasWebAppUrl());
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [testStatus, setTestStatus] = useState<{
    type: 'idle' | 'loading' | 'ok' | 'error';
    message: string;
  }>({ type: 'idle', message: '' });
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');

  const envSnippet = `# URL Google Apps Script Web App untuk unggah berkas ke Google Drive
VITE_GAS_WEBAPP_URL="${gasUrlInput || 'https://script.google.com/macros/s/AKfycb.../exec'}"

# Variabel Firebase (opsional jika menggunakan firebase-applet-config.json)
VITE_FIREBASE_API_KEY="YOUR_FIREBASE_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="YOUR_PROJECT.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
VITE_FIREBASE_STORAGE_BUCKET="YOUR_PROJECT.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="YOUR_SENDER_ID"
VITE_FIREBASE_APP_ID="YOUR_APP_ID"
VITE_FIREBASE_DATABASE_ID="(default)"`;

  const handleSaveGasUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomGasWebAppUrl(gasUrlInput);
    setTestStatus({
      type: 'ok',
      message: gasUrlInput.trim()
        ? 'URL Web App Google Apps Script disimpan pada browser ini.'
        : 'URL kustom dihapus. Aplikasi kembali menggunakan VITE_GAS_WEBAPP_URL atau mode simulasi.',
    });
  };

  const handleTestGas = async () => {
    const target = gasUrlInput.trim() || getGasWebAppUrl();
    if (!target) {
      setTestStatus({
        type: 'error',
        message: 'Masukkan URL Web App Google Apps Script terlebih dahulu.',
      });
      return;
    }
    setTestStatus({ type: 'loading', message: 'Menguji koneksi ke endpoint Google Apps Script...' });
    try {
      const res = await fetch(target);
      const data = await res.json();
      if (data?.status === 'ready') {
        setTestStatus({
          type: 'ok',
          message: `Terhubung: ${data.service || 'Google Apps Script Bridge'} siap menerima unggahan.`,
        });
      } else {
        setTestStatus({
          type: 'error',
          message: 'Endpoint merespons namun format tidak sesuai. Pastikan kode Code.gs sudah di-deploy ulang.',
        });
      }
    } catch (err) {
      setTestStatus({
        type: 'error',
        message: `Gagal terhubung: ${err instanceof Error ? err.message : 'CORS atau URL tidak valid'}`,
      });
    }
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(GAS_CODE_GS_TEMPLATE);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyEnv = async () => {
    await navigator.clipboard.writeText(envSnippet);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2000);
  };

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage('');
    try {
      const added = await seedSampleDataToFirestore();
      setSeedMessage(
        added > 0
          ? `Berhasil menambahkan ${added} dokumen contoh ke Cloud Firestore.`
          : 'Koleksi Firestore Anda sudah memiliki data aktif.'
      );
    } catch (err) {
      setSeedMessage(
        err instanceof Error ? err.message : 'Gagal memuat data contoh ke Firestore.'
      );
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Endpoint Google Apps Script Configuration */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#0284C7]" />
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                Koneksi Google Apps Script Web App
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Status saat ini:{' '}
                <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                  {isGasConfigured() ? 'Terhubung ke Google Drive Sekolah' : 'Mode Simulasi Lokal'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <Database className="w-4 h-4 text-[#0284C7]" />
            <span>{seeding ? 'Memuat...' : 'Muat Data Contoh ke Firestore'}</span>
          </button>
        </div>

        {seedMessage && (
          <p className="mb-4 text-xs font-medium text-[#0284C7] dark:text-sky-400">
            {seedMessage}
          </p>
        )}

        <form onSubmit={handleSaveGasUrl} className="space-y-3">
          <label
            htmlFor="gas-url-input"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            URL Web App Google Apps Script (`VITE_GAS_WEBAPP_URL`)
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="gas-url-input"
              type="url"
              value={gasUrlInput}
              onChange={(e) => setGasUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 whitespace-nowrap cursor-pointer"
            >
              Simpan URL
            </button>
            <button
              type="button"
              onClick={handleTestGas}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Uji Koneksi</span>
            </button>
          </div>
        </form>

        {testStatus.message && (
          <p
            className={`mt-3 text-xs font-medium ${
              testStatus.type === 'error'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {testStatus.message}
          </p>
        )}
      </div>

      {/* 2. Code.gs Template */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Kode Google Apps Script (`Code.gs`)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Salin skrip berikut ke script.google.com, ganti <code className="font-mono">ROOT_FOLDER_ID</code>, lalu Deploy sebagai Web App (Execute as: Me, Access: Anyone).
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-[#0F172A] dark:text-white whitespace-nowrap cursor-pointer"
          >
            {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copiedCode ? 'Tersalin' : 'Salin Code.gs'}</span>
          </button>
        </div>

        <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-96 leading-relaxed border border-slate-800">
          <code>{GAS_CODE_GS_TEMPLATE}</code>
        </pre>
      </div>

      {/* 3. .env & Firebase Auth Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              Panduan Variabel `.env`
            </h3>
            <button
              type="button"
              onClick={handleCopyEnv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-[#0F172A] dark:text-white cursor-pointer"
            >
              {copiedEnv ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedEnv ? 'Tersalin' : 'Salin .env'}</span>
            </button>
          </div>
          <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed border border-slate-800">
            <code>{envSnippet}</code>
          </pre>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center gap-2 mb-3">
            <KeyRound className="w-4 h-4 text-[#0284C7]" />
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              Aktivasi Login Staf Email &amp; Password
            </h3>
          </div>
          <ol className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-decimal list-inside">
            <li>
              Jika aplikasi masih memakai proyek Firebase bawaan AI Studio (<code className="font-mono">gen-lang-client-*</code>), hanya login <strong>Google Sekolah</strong> yang aktif. Hubungkan proyek Firebase milik sekolah Anda melalui variabel <code className="font-mono">VITE_FIREBASE_*</code> agar memiliki kendali penuh di Firebase Console.
            </li>
            <li>
              Buka <strong>Firebase Console</strong> proyek sekolah Anda → <strong>Authentication</strong> → tab <strong>Sign-in method</strong>.
            </li>
            <li>
              Klik <strong>Add new provider</strong> dan aktifkan <strong>Email/Password</strong> (selain Google Sign-In yang sudah aktif).
            </li>
            <li>
              Staf HUMAS dapat langsung login dengan Google Sekolah atau Email &amp; Kata Sandi, lalu atur role mereka di tab <strong>Pengaturan Role</strong>.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};

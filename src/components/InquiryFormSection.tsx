import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { useHumas } from '../context/HumasContext';
import { CollaborationType } from '../types/humas';

const COLLAB_TYPES: CollaborationType[] = [
  'Prakerin / Magang Siswa',
  'Guru Tamu & Kurikulum',
  'Beasiswa & Rekrutmen',
  'Riset & Pengabdian',
  'Sponsor Kegiatan',
];

export const InquiryFormSection: React.FC = () => {
  const { submitPartnershipInquiry } = useHumas();
  const [organizationName, setOrganizationName] = useState('');
  const [picName, setPicName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [collaborationType, setCollaborationType] = useState<CollaborationType>(
    'Prakerin / Magang Siswa'
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedOrg, setSubmittedOrg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (organizationName.trim().length < 2) {
      setErrorMsg('Nama perusahaan atau instansi minimal 2 karakter.');
      return;
    }
    if (picName.trim().length < 2) {
      setErrorMsg('Nama penanggung jawab (PIC) minimal 2 karakter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Format alamat email tidak valid.');
      return;
    }
    if (phone.trim().length < 6) {
      setErrorMsg('Nomor telepon atau WhatsApp minimal 6 karakter.');
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg('Rincian usulan kerja sama minimal 10 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      await submitPartnershipInquiry({
        organizationName,
        picName,
        email,
        phone,
        collaborationType,
        message,
      });
      setSubmittedOrg(organizationName.trim());
      setOrganizationName('');
      setPicName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Pengajuan belum dapat dikirim. Silakan periksa koneksi Anda.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="ajukan-kerjasama"
      className="py-14 lg:py-20 border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/30"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Summary */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#0284C7] dark:text-sky-400 mb-2">
                Pengajuan Kemitraan Baru
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white text-balance">
                Jalin Kolaborasi Strategis Bersama Sekolah Kami
              </h2>
              <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Kami mengundang perusahaan, instansi pemerintah, perguruan tinggi, dan komunitas untuk membangun program kemitraan berkelanjutan. Seluruh usulan masuk langsung ke meja tindak lanjut Tim HUMAS.
              </p>

              <div className="mt-8 space-y-4 border-t border-slate-200 dark:border-slate-800 pt-6">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Bidang Kerja Sama yang Tersedia
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  <li>01. Praktik Kerja Industri (Prakerin) &amp; Pemagangan Siswa</li>
                  <li>02. Kelas Industri, Guru Tamu &amp; Penyelarasan Kurikulum</li>
                  <li>03. Rekrutmen Lulusan &amp; Dukungan Beasiswa Pendidikan</li>
                  <li>04. Riset Terapan, CSR Pendidikan &amp; Pengabdian Masyarakat</li>
                </ul>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Kerahasiaan data kontak PIC dijamin oleh kebijakan perlindungan data HumasLoka dan hanya dapat diakses oleh Admin HUMAS terverifikasi.
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 h-full">
              {submittedOrg ? (
                <div className="py-10 text-center max-w-md mx-auto">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto mb-4" />
                  <h3 className="font-display text-xl font-bold text-[#0F172A] dark:text-white">
                    Pengajuan Kerja Sama Diterima
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Terima kasih, usulan kemitraan dari <strong>{submittedOrg}</strong> telah tercatat di sistem HUMAS sekolah dan akan segera ditinjau oleh tim kami.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedOrg('')}
                    className="mt-6 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                  >
                    Kirim Pengajuan Lainnya
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="orgName"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Nama Perusahaan / Instansi
                      </label>
                      <input
                        id="orgName"
                        type="text"
                        required
                        maxLength={150}
                        value={organizationName}
                        onChange={(e) => setOrganizationName(e.target.value)}
                        placeholder="PT / Instansi / Kampus"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="picName"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Nama Penanggung Jawab (PIC)
                      </label>
                      <input
                        id="picName"
                        type="text"
                        required
                        maxLength={120}
                        value={picName}
                        onChange={(e) => setPicName(e.target.value)}
                        placeholder="Nama lengkap PIC"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="picEmail"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Email Resmi
                      </label>
                      <input
                        id="picEmail"
                        type="email"
                        required
                        maxLength={150}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@instansi.co.id"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="picPhone"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Nomor Telepon / WhatsApp
                      </label>
                      <input
                        id="picPhone"
                        type="tel"
                        required
                        maxLength={30}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+62 812-xxxx-xxxx"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="collabType"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Bentuk Kerja Sama yang Diusulkan
                    </label>
                    <select
                      id="collabType"
                      value={collaborationType}
                      onChange={(e) => setCollaborationType(e.target.value as CollaborationType)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
                    >
                      {COLLAB_TYPES.map((ct) => (
                        <option key={ct} value={ct}>
                          {ct}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="collabMsg"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Deskripsi Rencana Kolaborasi
                    </label>
                    <textarea
                      id="collabMsg"
                      rows={4}
                      required
                      maxLength={2000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tuliskan tujuan, estimasi jadwal, atau kebutuhan program kemitraan..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>

                  {errorMsg && (
                    <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {errorMsg}
                    </p>
                  )}

                  <div className="pt-2 flex items-center justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] hover:opacity-90 disabled:opacity-60 text-white text-sm font-semibold transition-opacity whitespace-nowrap cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>{submitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Kerja Sama'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

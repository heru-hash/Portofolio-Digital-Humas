import React, { useState } from 'react';
import { ArrowRight, Building2, Camera, FileText, Moon, Newspaper, Sun } from 'lucide-react';
import { useHumas } from '../context/HumasContext';
import { HERO_BANNER_IMAGE } from '../data/seedData';

export const HeroAndStats: React.FC = () => {
  const { mouList, galleryList, publicationList, isDark, toggleDark, loadingData } = useHumas();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const activePartnerCount = mouList.filter((m) => m.status === 'Aktif').length;
  const archivedMouCount = mouList.length;
  const totalPhotosCount = galleryList.reduce((acc, item) => acc + item.images.length, 0);
  const totalPublicationsCount = publicationList.length;

  const stats = [
    {
      label: 'Mitra Aktif',
      value: activePartnerCount,
      detail: 'Kerja sama berjalan',
      icon: Building2,
    },
    {
      label: 'Berkas MoU Terarsip',
      value: archivedMouCount,
      detail: 'Dokumen dapat dipratinjau',
      icon: FileText,
    },
    {
      label: 'Foto Dokumentasi',
      value: totalPhotosCount,
      detail: 'Arsip kegiatan resmi',
      icon: Camera,
    },
    {
      label: 'Bukti Publikasi',
      value: totalPublicationsCount,
      detail: 'Liputan media terverifikasi',
      icon: Newspaper,
    },
  ];

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="beranda" className="pt-8 pb-14 lg:pt-12 lg:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Utility Toolbar: Theme Mode Switch & Institutional Identifier */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span>Divisi Hubungan Masyarakat &amp; Kemitraan Sekolah</span>
            <span aria-hidden="true">·</span>
            <span>Arsip Terbuka Google Drive &amp; Firestore</span>
          </div>

          <button
            type="button"
            onClick={toggleDark}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
            <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
        </div>

        {/* Hero Split Grid: Balanced Height */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#0284C7] dark:text-sky-400 mb-3">
                Portal Transparansi Kemitraan
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#0F172A] dark:text-white leading-[1.14] text-balance">
                Portofolio Kerja Sama Sekolah yang Akuntabel dan Terbuka
              </h1>
              <p className="mt-5 text-base sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                HumasLoka menghimpun arsip Nota Kesepahaman (MoU), dokumentasi kegiatan kolaborasi industri maupun perguruan tinggi, serta bukti liputan publikasi secara transparan untuk publik dan pemangku kepentingan.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => scrollTo('ajukan-kerjasama')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]"
              >
                <span>Ajukan Kerja Sama</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollTo('repositori-mou')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-[#0F172A] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Telusuri Arsip MoU
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[340px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              {!heroImgFailed ? (
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="Penandatanganan resmi nota kesepahaman kemitraan sekolah dan industri di aula sekolah"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#0F172A] to-[#1E3A8A] text-white">
                  <Building2 className="w-12 h-12 mb-3 text-sky-300" />
                  <p className="font-display font-semibold text-lg text-center">
                    Portal Kemitraan HUMAS Sekolah
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent">
                <p className="text-xs font-medium text-sky-300">
                  Dokumentasi Resmi
                </p>
                <p className="text-sm font-medium text-white mt-0.5">
                  Sinergi Kurikulum, Penyerapan Talenta, dan Pengabdian Masyarakat
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Bento Statistics Strip (Full-Width Row Below Hero Split) */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                  <span className="text-xs font-medium">{stat.label}</span>
                  <Icon className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0" />
                </div>
                <div className="mt-3">
                  <p className="font-display text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white tabular-nums">
                    {loadingData ? '—' : stat.value}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {stat.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

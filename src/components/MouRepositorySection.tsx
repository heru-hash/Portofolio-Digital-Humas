import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { useHumas } from '../context/HumasContext';
import { MouPartner, MouStatus, PartnerCategory } from '../types/humas';

const CATEGORIES: Array<'Semua' | PartnerCategory> = [
  'Semua',
  'DUDI / Perusahaan',
  'Instansi Pemerintah',
  'Perguruan Tinggi',
  'Komunitas',
];

const STATUSES: Array<'Semua Status' | MouStatus> = [
  'Semua Status',
  'Aktif',
  'Segera Berakhir',
  'Berakhir',
];

const StatusDisplay: React.FC<{ status: MouStatus }> = ({ status }) => {
  if (status === 'Aktif') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Aktif</span>
      </span>
    );
  }
  if (status === 'Segera Berakhir') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Segera Berakhir</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
      <Archive className="w-3.5 h-3.5 shrink-0" />
      <span>Berakhir</span>
    </span>
  );
};

export const MouRepositorySection: React.FC = () => {
  const { mouList, usingFallbackMou } = useHumas();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | PartnerCategory>('Semua');
  const [selectedStatus, setSelectedStatus] = useState<'Semua Status' | MouStatus>('Semua Status');
  const [previewMou, setPreviewMou] = useState<MouPartner | null>(null);
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});

  const filteredMou = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return mouList.filter((item) => {
      const matchCat = selectedCategory === 'Semua' || item.category === selectedCategory;
      const matchStatus = selectedStatus === 'Semua Status' || item.status === selectedStatus;
      const matchQuery =
        !q ||
        item.partnerName.toLowerCase().includes(q) ||
        item.mouNumber.toLowerCase().includes(q) ||
        item.scope.toLowerCase().includes(q);
      return matchCat && matchStatus && matchQuery;
    });
  }, [mouList, searchTerm, selectedCategory, selectedStatus]);

  return (
    <section
      id="repositori-mou"
      className="py-14 lg:py-20 border-t border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white text-balance">
              Repositori &amp; Arsip Dokumen MoU
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
              Telusuri daftar mitra resmi sekolah beserta nomor registrasi, ruang lingkup kerja sama, masa berlaku, dan pratinjau dokumen PDF tersimpan di Google Drive.
            </p>
          </div>
          {usingFallbackMou && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan arsip contoh hingga Admin mengunggah data MoU pertama.
            </p>
          )}
        </div>

        {/* Search & Segmented Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          {/* Category Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl w-fit">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari mitra atau nomor MoU..."
                aria-label="Cari mitra atau nomor MoU"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as 'Semua Status' | MouStatus)}
              aria-label="Filter status MoU"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#0284C7] cursor-pointer"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cards Grid */}
        {filteredMou.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
            <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
              Tidak ada dokumen MoU yang cocok
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Sesuaikan kata kunci pencarian atau pilih kategori mitra yang lain.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredMou.map((partner) => {
              const showLogoImg = Boolean(partner.logoUrl && !brokenLogos[partner.id]);
              return (
                <article
                  key={partner.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between transition-colors hover:border-slate-300 dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                          {showLogoImg ? (
                            <img
                              src={partner.logoUrl}
                              alt={`Logo ${partner.partnerName}`}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenLogos((prev) => ({ ...prev, [partner.id]: true }))
                              }
                              className="w-full h-full object-contain p-1.5"
                            />
                          ) : (
                            <Building2 className="w-5 h-5 text-[#0284C7] dark:text-sky-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>{partner.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums truncate">
                              {partner.mouNumber}
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white mt-1 leading-snug">
                            {partner.partnerName}
                          </h3>
                        </div>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        <StatusDisplay status={partner.status} />
                      </div>
                    </div>

                    <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {partner.scope}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Berlaku: {partner.startDate} s.d. {partner.endDate}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewMou(partner)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Lihat Dokumen MoU</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* PDF Viewer Modal */}
      {previewMou && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau Dokumen MoU ${previewMou.partnerName}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setPreviewMou(null)}
        >
          <div
            className="w-full max-w-4xl h-[85vh] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{previewMou.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{previewMou.mouNumber}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white truncate mt-0.5">
                  {previewMou.partnerName}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {previewMou.pdfDriveId && !previewMou.pdfDriveId.startsWith('sim_') && (
                  <a
                    href={`https://drive.google.com/file/d/${encodeURIComponent(
                      previewMou.pdfDriveId
                    )}/view`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <span>Buka di Drive</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewMou(null)}
                  aria-label="Tutup pratinjau dokumen"
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 dark:bg-slate-950 overflow-auto">
              {previewMou.pdfPreviewUrl && !previewMou.pdfDriveId.startsWith('sim_') ? (
                <iframe
                  title={`Pratinjau PDF MoU ${previewMou.partnerName}`}
                  src={previewMou.pdfPreviewUrl}
                  className="w-full h-full border-0"
                  allow="autoplay"
                />
              ) : (
                <div className="max-w-2xl mx-auto my-8 p-8 sm:p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                  <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-[#0284C7] dark:text-sky-400">
                        Lembar Ringkasan Arsip MoU
                      </p>
                      <h4 className="font-display text-xl font-bold text-[#0F172A] dark:text-white mt-1">
                        Nota Kesepahaman Bersama
                      </h4>
                    </div>
                    <StatusDisplay status={previewMou.status} />
                  </div>

                  <dl className="space-y-4 text-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-2 border-b border-slate-100 dark:border-slate-800">
                      <dt className="text-slate-500 dark:text-slate-400 font-medium">Pihak Mitra</dt>
                      <dd className="sm:col-span-2 font-semibold text-[#0F172A] dark:text-white">
                        {previewMou.partnerName}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-2 border-b border-slate-100 dark:border-slate-800">
                      <dt className="text-slate-500 dark:text-slate-400 font-medium">Nomor Surat</dt>
                      <dd className="sm:col-span-2 font-mono tabular-nums text-[#0F172A] dark:text-slate-200">
                        {previewMou.mouNumber}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-2 border-b border-slate-100 dark:border-slate-800">
                      <dt className="text-slate-500 dark:text-slate-400 font-medium">Kategori Mitra</dt>
                      <dd className="sm:col-span-2 text-[#0F172A] dark:text-slate-200">
                        {previewMou.category}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-2 border-b border-slate-100 dark:border-slate-800">
                      <dt className="text-slate-500 dark:text-slate-400 font-medium">Masa Berlaku</dt>
                      <dd className="sm:col-span-2 font-mono tabular-nums text-[#0F172A] dark:text-slate-200">
                        {previewMou.startDate} — {previewMou.endDate}
                      </dd>
                    </div>
                    <div className="py-2">
                      <dt className="text-slate-500 dark:text-slate-400 font-medium mb-1.5">
                        Ruang Lingkup Kerja Sama
                      </dt>
                      <dd className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {previewMou.scope}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    Catatan: Entri ini adalah data pratinjau awal. Saat Admin HUMAS mengunggah berkas PDF resmi melalui Google Apps Script Web App, penampil PDF Google Drive interaktif akan dimuat otomatis di area ini.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

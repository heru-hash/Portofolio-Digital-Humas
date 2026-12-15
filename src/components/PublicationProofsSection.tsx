import React, { useState } from 'react';
import { ExternalLink, Image as ImageIcon, Newspaper, X } from 'lucide-react';
import { useHumas } from '../context/HumasContext';
import { PublicationProof } from '../types/humas';

export const PublicationProofsSection: React.FC = () => {
  const { publicationList, usingFallbackPublications } = useHumas();
  const [selectedProof, setSelectedProof] = useState<PublicationProof | null>(null);
  const [brokenShots, setBrokenShots] = useState<Record<string, boolean>>({});

  return (
    <section
      id="bukti-publikasi"
      className="py-14 lg:py-20 border-t border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white text-balance">
              Bukti Publikasi &amp; Liputan Media Transparan
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
              Arsip publikasi pers dan kanal media resmi sekolah dilengkapi tautan berita asli serta tangkapan layar bukti tayang di Google Drive.
            </p>
          </div>
          {usingFallbackPublications && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan arsip contoh publikasi.
            </p>
          )}
        </div>

        {publicationList.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
            <Newspaper className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <p className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
              Belum ada bukti publikasi tercatat
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publicationList.map((item) => {
              const showShot = Boolean(item.screenshotUrl && !brokenShots[item.id]);
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div
                      onClick={() => setSelectedProof(item)}
                      className="aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden cursor-pointer border-b border-slate-200 dark:border-slate-800"
                    >
                      {showShot ? (
                        <img
                          src={item.screenshotUrl}
                          alt={`Arsip tangkapan layar ${item.mediaName}: ${item.title}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenShots((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-400">
                          <Newspaper className="w-8 h-8 mb-2" />
                          <span className="text-xs text-center">{item.mediaName}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-[#0284C7] dark:text-sky-400">
                          {item.mediaName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.publishedDate}</span>
                      </div>

                      <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white mt-2 leading-snug">
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={item.articleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:text-[#0284C7] dark:hover:text-sky-400 transition-colors whitespace-nowrap"
                    >
                      <span>Baca Berita Asli</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setSelectedProof(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-[#0F172A] dark:text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                      <span>Lihat Arsip Screenshot</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Screenshot Proof Modal */}
      {selectedProof && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Arsip Screenshot ${selectedProof.mediaName}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
          onClick={() => setSelectedProof(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-[#0284C7] dark:text-sky-400">
                    {selectedProof.mediaName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{selectedProof.publishedDate}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white truncate mt-0.5">
                  {selectedProof.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProof(null)}
                aria-label="Tutup arsip screenshot"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 bg-slate-100 dark:bg-slate-950 max-h-[70vh] overflow-auto flex items-center justify-center">
              {selectedProof.screenshotUrl && !brokenShots[selectedProof.id] ? (
                <img
                  src={selectedProof.screenshotUrl}
                  alt={selectedProof.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full rounded-lg border border-slate-200 dark:border-slate-800"
                />
              ) : (
                <div className="p-12 text-center text-slate-500">
                  <ImageIcon className="w-10 h-10 mx-auto mb-2" />
                  <p className="text-sm">Arsip tangkapan layar tidak dapat dimuat.</p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                {selectedProof.screenshotDriveId
                  ? `Drive ID: ${selectedProof.screenshotDriveId}`
                  : 'Arsip Lokal Sekolah'}
              </span>
              <a
                href={selectedProof.articleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 whitespace-nowrap"
              >
                <span>Baca Berita Asli</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

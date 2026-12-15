import React, { useEffect, useMemo, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { useHumas } from '../context/HumasContext';
import { ActivityGallery, GalleryCategory } from '../types/humas';

const GALLERY_CATEGORIES: Array<'Semua' | GalleryCategory> = [
  'Semua',
  'Penandatanganan MoU',
  'Kunjungan Industri',
  'Expo & Karier',
  'Pengabdian Masyarakat',
  'Lainnya',
];

export const ActivityGallerySection: React.FC = () => {
  const { galleryList, usingFallbackGallery } = useHumas();
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | GalleryCategory>('Semua');
  const [lightboxItem, setLightboxItem] = useState<ActivityGallery | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredGallery = useMemo(() => {
    return galleryList.filter(
      (item) => selectedCategory === 'Semua' || item.category === selectedCategory
    );
  }, [galleryList, selectedCategory]);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxItem(null);
      } else if (e.key === 'ArrowRight' && lightboxItem.images.length > 1) {
        setActiveImageIndex((idx) => (idx + 1) % lightboxItem.images.length);
      } else if (e.key === 'ArrowLeft' && lightboxItem.images.length > 1) {
        setActiveImageIndex(
          (idx) => (idx - 1 + lightboxItem.images.length) % lightboxItem.images.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  const openLightbox = (item: ActivityGallery) => {
    setLightboxItem(item);
    setActiveImageIndex(0);
  };

  return (
    <section
      id="galeri-kegiatan"
      className="py-14 lg:py-20 border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/30"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white text-balance">
              Galeri Foto Dokumentasi Kegiatan
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
              Rekam jejak visual pelaksanaan kemitraan sekolah mulai dari penandatanganan MoU, kunjungan industri, hingga pengabdian masyarakat.
            </p>
          </div>
          {usingFallbackGallery && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan dokumentasi awal.
            </p>
          )}
        </div>

        {/* Filter Segmented Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl w-fit mb-8">
          {GALLERY_CATEGORIES.map((cat) => {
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

        {/* Masonry Grid */}
        {filteredGallery.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
            <Camera className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <p className="font-display font-semibold text-base text-[#0F172A] dark:text-white">
              Belum ada dokumentasi pada kategori ini
            </p>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
            {filteredGallery.map((item) => {
              const cover = item.images[0];
              const isBroken = !cover?.url || brokenImages[item.id];
              return (
                <article
                  key={item.id}
                  onClick={() => openLightbox(item)}
                  className="break-inside-avoid rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden cursor-pointer group transition-colors hover:border-[#0284C7]/60"
                >
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    {!isBroken ? (
                      <img
                        src={cover.url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-500">
                        <Camera className="w-8 h-8 mb-2" />
                        <span className="text-xs text-center font-medium">{item.title}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-[#0284C7] dark:text-sky-400">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.eventDate}</span>
                      {item.images.length > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.images.length} foto</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white mt-2 leading-snug">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-slate-950 aspect-[16/10] flex items-center justify-center">
              {lightboxItem.images[activeImageIndex]?.url ? (
                <img
                  src={lightboxItem.images[activeImageIndex].url}
                  alt={`${lightboxItem.title} - foto ${activeImageIndex + 1}`}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="text-slate-400 flex flex-col items-center gap-2">
                  <Camera className="w-10 h-10" />
                  <span className="text-sm">Pratinjau foto tidak tersedia</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Tutup lightbox"
                className="absolute top-4 right-4 p-2 rounded-lg bg-slate-900/75 text-white hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {lightboxItem.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex(
                        (idx) =>
                          (idx - 1 + lightboxItem.images.length) % lightboxItem.images.length
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-slate-900/75 text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex((idx) => (idx + 1) % lightboxItem.images.length)
                    }
                    aria-label="Foto berikutnya"
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-slate-900/75 text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#0284C7] dark:text-sky-400">
                    {lightboxItem.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{lightboxItem.eventDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lightboxItem.location}</span>
                </div>
                {lightboxItem.images.length > 1 && (
                  <span className="font-mono tabular-nums">
                    Foto {activeImageIndex + 1} / {lightboxItem.images.length}
                  </span>
                )}
              </div>

              <h3 className="font-display text-xl font-bold text-[#0F172A] dark:text-white mt-2">
                {lightboxItem.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lightboxItem.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

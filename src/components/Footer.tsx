import React from 'react';

interface FooterProps {
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAdmin }) => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="font-display text-base font-bold text-[#0F172A] dark:text-white">
            HumasLoka
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            © 2026 HumasLoka · Portal Portofolio &amp; Transparansi Kemitraan Sekolah
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
          <a href="#repositori-mou" className="hover:text-[#0F172A] dark:hover:text-white">
            Repositori MoU
          </a>
          <a href="#galeri-kegiatan" className="hover:text-[#0F172A] dark:hover:text-white">
            Galeri Kegiatan
          </a>
          <a href="#bukti-publikasi" className="hover:text-[#0F172A] dark:hover:text-white">
            Bukti Publikasi
          </a>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-[#0284C7] dark:hover:text-sky-400 cursor-pointer"
          >
            Login Staf HUMAS
          </button>
        </div>
      </div>
    </footer>
  );
};

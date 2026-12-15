import React, { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { useHumas } from '../context/HumasContext';

interface NavbarProps {
  viewMode: 'public' | 'admin';
  onSetViewMode: (mode: 'public' | 'admin') => void;
  onOpenLogin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  viewMode,
  onSetViewMode,
  onOpenLogin,
}) => {
  const { isAuthorizedStaff, staffRole, user, logout } = useHumas();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handlePrimaryAction = () => {
    if (isAuthorizedStaff) {
      onSetViewMode(viewMode === 'admin' ? 'public' : 'admin');
    } else {
      onOpenLogin();
    }
    setMobileOpen(false);
  };

  const handleMobileLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      onSetViewMode('public');
      setMobileOpen(false);
    } finally {
      setLoggingOut(false);
    }
  };

  const scrollToSection = (id: string) => {
    if (viewMode !== 'public') {
      onSetViewMode('public');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
    setMobileOpen(false);
  };

  const primaryLabel = isAuthorizedStaff
    ? viewMode === 'admin'
      ? 'Lihat Portal Publik'
      : staffRole === 'admin'
        ? 'Panel Admin'
        : 'Panel Staf'
    : user
      ? 'Status Akses'
      : 'Portal Staf';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 glass-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#beranda"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('beranda');
          }}
          className="font-display text-xl font-bold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap shrink-0"
        >
          HumasLoka
        </a>

        {/* Zone 2: 4 Concise Single-Line Navigation Links */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <button
            type="button"
            onClick={() => scrollToSection('repositori-mou')}
            className="hover:text-[#0F172A] dark:hover:text-white hover:underline underline-offset-8 decoration-[#0284C7] decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Repositori MoU
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('galeri-kegiatan')}
            className="hover:text-[#0F172A] dark:hover:text-white hover:underline underline-offset-8 decoration-[#0284C7] decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Galeri
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('bukti-publikasi')}
            className="hover:text-[#0F172A] dark:hover:text-white hover:underline underline-offset-8 decoration-[#0284C7] decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Publikasi
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('ajukan-kerjasama')}
            className="hover:text-[#0F172A] dark:hover:text-white hover:underline underline-offset-8 decoration-[#0284C7] decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ajukan Kerja Sama
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-[#0F172A] text-white hover:bg-[#1E293B] dark:bg-[#0284C7] dark:hover:bg-[#0369A1] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]"
          >
            {primaryLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => scrollToSection('repositori-mou')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Repositori MoU
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('galeri-kegiatan')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Galeri
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('bukti-publikasi')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Publikasi
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('ajukan-kerjasama')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Ajukan Kerja Sama
          </button>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="w-full px-4 py-2.5 rounded-lg text-sm font-medium bg-[#0F172A] dark:bg-[#0284C7] text-white text-center cursor-pointer"
            >
              {primaryLabel}
            </button>
            {user && (
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleMobileLogout}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                <span>{loggingOut ? 'Sedang Keluar...' : 'Keluar Akun'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

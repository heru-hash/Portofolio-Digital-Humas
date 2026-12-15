import React, { useState } from 'react';
import {
  Camera,
  ExternalLink,
  FileText,
  Inbox,
  Lock,
  LogOut,
  Moon,
  Newspaper,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  UploadCloud,
  UserCog,
  X,
} from 'lucide-react';
import { useHumas } from '../context/HumasContext';
import {
  ActivityGallery,
  AdminTab,
  GalleryCategory,
  InquiryStatus,
  MouPartner,
  MouStatus,
  PartnerCategory,
  PartnershipInquiry,
  PermissionKey,
  PublicationProof,
} from '../types/humas';
import { isGasConfigured, uploadFileToDrive } from '../utils/driveUploader';
import { SetupIntegrationPanel } from './SetupIntegrationPanel';
import { RoleManagementPanel } from './RoleManagementPanel';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const PARTNER_CATEGORIES: PartnerCategory[] = [
  'DUDI / Perusahaan',
  'Instansi Pemerintah',
  'Perguruan Tinggi',
  'Komunitas',
];

const MOU_STATUSES: MouStatus[] = ['Aktif', 'Segera Berakhir', 'Berakhir'];

const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Penandatanganan MoU',
  'Kunjungan Industri',
  'Expo & Karier',
  'Pengabdian Masyarakat',
  'Lainnya',
];

const INQUIRY_STATUSES: InquiryStatus[] = ['Baru', 'Ditinjau', 'Ditindaklanjuti', 'Selesai'];

type DeleteTarget =
  | { kind: 'mou'; item: MouPartner; title: string; label: string; description: string }
  | { kind: 'galeri'; item: ActivityGallery; title: string; label: string; description: string }
  | { kind: 'publikasi'; item: PublicationProof; title: string; label: string; description: string }
  | { kind: 'inbox'; item: PartnershipInquiry; title: string; label: string; description: string };

export const AdminWorkspace: React.FC<{ onBackToPublic: () => void }> = ({
  onBackToPublic,
}) => {
  const {
    user,
    staffRole,
    staffRoleLabel,
    hasPermission,
    isAuthorizedStaff,
    isDark,
    toggleDark,
    logout,
    isSessionLocked,
    lockSessionNow,
    unlockSessionWithReauth,
    mouList,
    galleryList,
    publicationList,
    inquiryList,
    roleRequests,
    saveMouPartner,
    removeMouPartner,
    addActivityGallery,
    removeActivityGallery,
    addPublicationProof,
    removePublicationProof,
    updateInquiryStatus,
    removeInquiry,
  } = useHumas();

  const [activeTab, setActiveTab] = useState<AdminTab>('mou');
  const [loggingOut, setLoggingOut] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  // --- Confirm Delete State ---
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // --- MoU Modal State ---
  const [mouModalOpen, setMouModalOpen] = useState(false);
  const [editingMou, setEditingMou] = useState<MouPartner | null>(null);
  const [partnerName, setPartnerName] = useState('');
  const [mouCategory, setMouCategory] = useState<PartnerCategory>('DUDI / Perusahaan');
  const [mouNumber, setMouNumber] = useState('');
  const [scope, setScope] = useState('');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2029-01-01');
  const [mouStatus, setMouStatus] = useState<MouStatus>('Aktif');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  // --- Gallery Modal State ---
  const [galModalOpen, setGalModalOpen] = useState(false);
  const [galTitle, setGalTitle] = useState('');
  const [galCategory, setGalCategory] = useState<GalleryCategory>('Penandatanganan MoU');
  const [galDate, setGalDate] = useState('2026-11-15');
  const [galLocation, setGalLocation] = useState('');
  const [galDesc, setGalDesc] = useState('');
  const [galFiles, setGalFiles] = useState<File[]>([]);

  // --- Publication Modal State ---
  const [pubModalOpen, setPubModalOpen] = useState(false);
  const [pubTitle, setPubTitle] = useState('');
  const [pubMedia, setPubMedia] = useState('');
  const [pubDate, setPubDate] = useState('2026-11-18');
  const [pubUrl, setPubUrl] = useState('');
  const [pubFile, setPubFile] = useState<File | null>(null);

  // Shared upload progress state
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadStep, setUploadStep] = useState('');
  const [formError, setFormError] = useState('');

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      onBackToPublic();
    } finally {
      setLoggingOut(false);
    }
  };

  const hasPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );

  const handleUnlock = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setUnlockError('');
    setUnlocking(true);
    try {
      await unlockSessionWithReauth(hasPasswordProvider ? unlockPassword : undefined);
      setUnlockPassword('');
    } catch (err) {
      setUnlockError(
        err instanceof Error ? err.message : 'Gagal memverifikasi ulang identitas Anda.'
      );
    } finally {
      setUnlocking(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      if (deleteTarget.kind === 'mou') {
        await removeMouPartner(deleteTarget.item);
      } else if (deleteTarget.kind === 'galeri') {
        await removeActivityGallery(deleteTarget.item);
      } else if (deleteTarget.kind === 'publikasi') {
        await removePublicationProof(deleteTarget.item);
      } else if (deleteTarget.kind === 'inbox') {
        await removeInquiry(deleteTarget.item.id);
      }
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus data.');
    } finally {
      setDeleting(false);
    }
  };

  if (!isAuthorizedStaff) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">
          Akses Terbatas Admin &amp; Staf HUMAS
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
          Silakan masuk dengan akun yang telah ditetapkan role-nya oleh Admin Sekolah.
        </p>
        <button
          type="button"
          onClick={onBackToPublic}
          className="mt-6 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-sm font-semibold cursor-pointer"
        >
          Kembali ke Portal Publik
        </button>
      </div>
    );
  }

  const openNewMouModal = () => {
    setEditingMou(null);
    setPartnerName('');
    setMouCategory('DUDI / Perusahaan');
    setMouNumber('');
    setScope('');
    setStartDate('2026-01-01');
    setEndDate('2029-01-01');
    setMouStatus('Aktif');
    setLogoFile(null);
    setPdfFile(null);
    setFormError('');
    setUploadPercent(0);
    setUploadStep('');
    setMouModalOpen(true);
  };

  const openEditMouModal = (item: MouPartner) => {
    setEditingMou(item);
    setPartnerName(item.partnerName);
    setMouCategory(item.category);
    setMouNumber(item.mouNumber);
    setScope(item.scope);
    setStartDate(item.startDate);
    setEndDate(item.endDate);
    setMouStatus(item.status);
    setLogoFile(null);
    setPdfFile(null);
    setFormError('');
    setUploadPercent(0);
    setUploadStep('');
    setMouModalOpen(true);
  };

  const handleSaveMou = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setUploading(true);
    setUploadPercent(5);
    setUploadStep('Mempersiapkan dokumen MoU...');

    try {
      let logoDriveId = editingMou?.logoDriveId || '';
      let logoUrl = editingMou?.logoUrl || '';
      let pdfDriveId = editingMou?.pdfDriveId || '';
      let pdfPreviewUrl = editingMou?.pdfPreviewUrl || '';

      if (logoFile) {
        const resLogo = await uploadFileToDrive(logoFile, 'partner_logos', (p, msg) => {
          setUploadPercent(Math.round(p * 0.45));
          setUploadStep(msg);
        });
        logoDriveId = resLogo.fileId;
        logoUrl = resLogo.imageUrl;
      }

      if (pdfFile) {
        const resPdf = await uploadFileToDrive(pdfFile, 'mou_pdf', (p, msg) => {
          setUploadPercent(45 + Math.round(p * 0.45));
          setUploadStep(msg);
        });
        pdfDriveId = resPdf.fileId;
        pdfPreviewUrl = resPdf.previewUrl;
      }

      setUploadPercent(95);
      setUploadStep('Menyimpan metadata MoU ke Cloud Firestore...');
      await saveMouPartner(
        {
          partnerName,
          category: mouCategory,
          mouNumber,
          scope,
          startDate,
          endDate,
          status: mouStatus,
          logoDriveId,
          logoUrl,
          pdfDriveId,
          pdfPreviewUrl,
        },
        editingMou?.id
      );

      setUploadPercent(100);
      setMouModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data MoU.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (galFiles.length === 0) {
      setFormError('Pilih minimal 1 foto dokumentasi kegiatan.');
      return;
    }

    setUploading(true);
    setUploadPercent(5);
    setUploadStep('Memulai unggahan foto ke Google Drive...');

    try {
      const uploadedImages: Array<{ driveId: string; url: string }> = [];
      for (let i = 0; i < galFiles.length; i++) {
        const file = galFiles[i];
        const res = await uploadFileToDrive(file, 'activity_gallery', (p, msg) => {
          const base = (i / galFiles.length) * 90;
          const span = (1 / galFiles.length) * 90;
          setUploadPercent(Math.round(base + (p / 100) * span));
          setUploadStep(`(${i + 1}/${galFiles.length}) ${msg}`);
        });
        const finalUrl =
          res.imageUrl || res.previewUrl || `${window.location.origin}/src/assets/images/gallery_mou_signing_1797340941374.jpg`;
        uploadedImages.push({
          driveId: res.fileId,
          url: finalUrl,
        });
      }

      setUploadPercent(95);
      setUploadStep('Menyimpan metadata galeri ke Cloud Firestore...');
      await addActivityGallery({
        title: galTitle,
        category: galCategory,
        eventDate: galDate,
        location: galLocation,
        description: galDesc,
        images: uploadedImages,
      });

      setGalTitle('');
      setGalLocation('');
      setGalDesc('');
      setGalFiles([]);
      setGalModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mengunggah foto kegiatan.');
    } finally {
      setUploading(false);
    }
  };

  const handleSavePublication = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setUploading(true);
    setUploadPercent(5);
    setUploadStep('Memproses bukti publikasi...');

    try {
      let screenshotDriveId = '';
      let screenshotUrl = '';

      if (pubFile) {
        const res = await uploadFileToDrive(pubFile, 'publication_proofs', (p, msg) => {
          setUploadPercent(Math.round(p * 0.9));
          setUploadStep(msg);
        });
        screenshotDriveId = res.fileId;
        screenshotUrl = res.imageUrl || res.previewUrl;
      }

      setUploadPercent(95);
      setUploadStep('Menyimpan metadata publikasi ke Cloud Firestore...');
      await addPublicationProof({
        title: pubTitle,
        mediaName: pubMedia,
        publishedDate: pubDate,
        articleUrl: pubUrl,
        screenshotDriveId,
        screenshotUrl,
      });

      setPubTitle('');
      setPubMedia('');
      setPubUrl('');
      setPubFile(null);
      setPubModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan bukti publikasi.');
    } finally {
      setUploading(false);
    }
  };

  const pendingRoleCount = roleRequests.filter((r) => r.status === 'Menunggu').length;

  const allTabs: Array<{
    id: AdminTab;
    permission: PermissionKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'mou', permission: 'mou', label: 'Kelola MoU', icon: FileText },
    { id: 'galeri', permission: 'galeri', label: 'Kelola Galeri', icon: Camera },
    { id: 'publikasi', permission: 'publikasi', label: 'Kelola Publikasi', icon: Newspaper },
    { id: 'inbox', permission: 'inbox', label: `Kotak Masuk Mitra (${inquiryList.length})`, icon: Inbox },
    {
      id: 'roles',
      permission: 'roles',
      label:
        pendingRoleCount > 0
          ? `Pengaturan User & Role (${pendingRoleCount})`
          : 'Pengaturan User & Role',
      icon: UserCog,
    },
    {
      id: 'integrasi',
      permission: 'integrasi',
      label: 'Pengaturan & Integrasi',
      icon: Settings,
    },
  ];

  const tabs = allTabs.filter((tab) => hasPermission(tab.permission));
  const resolvedTab: AdminTab = tabs.some((t) => t.id === activeTab)
    ? activeTab
    : tabs[0]?.id || 'mou';

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 min-h-[80vh]">
      {/* Workspace Header Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0284C7] dark:text-sky-400">
            {staffRole === 'admin'
              ? 'Dashboard Admin Sekolah'
              : `Dashboard ${staffRoleLabel || 'Staf HUMAS'}`}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white mt-0.5">
            Manajemen Kemitraan &amp; Arsip Google Drive
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            <span>Akun: {user?.email}</span>
            <span aria-hidden="true">·</span>
            <span>Role: {staffRoleLabel || staffRole}</span>
            <span aria-hidden="true">·</span>
            <span>
              Penyimpanan Drive:{' '}
              {isGasConfigured() ? 'Aktif (Apps Script)' : 'Mode Simulasi'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToPublic}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Lihat Portal Publik</span>
          </button>

          <button
            type="button"
            onClick={toggleDark}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>

          <button
            type="button"
            onClick={lockSessionNow}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>Kunci Sesi</span>
          </button>

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{loggingOut ? 'Sedang Keluar...' : 'Keluar Akun'}</span>
          </button>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-xl w-fit mb-8">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = resolvedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: KELOLA MOU */}
      {resolvedTab === 'mou' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Daftar Dokumen MoU Kemitraan
            </h2>
            <button
              type="button"
              onClick={openNewMouModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Dokumen MoU</span>
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Mitra &amp; Nomor MoU</th>
                  <th className="px-5 py-3.5 font-semibold">Kategori</th>
                  <th className="px-5 py-3.5 font-semibold">Masa Berlaku</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {mouList.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0F172A] dark:text-white">
                        {m.partnerName}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {m.mouNumber}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                      {m.category}
                    </td>
                    <td className="px-5 py-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {m.startDate} — {m.endDate}
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                      {m.status}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditMouModal(m)}
                          aria-label={`Ubah ${m.partnerName}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0284C7] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget({
                              kind: 'mou',
                              item: m,
                              title: 'Hapus Dokumen MoU?',
                              label: `${m.partnerName} (${m.mouNumber})`,
                              description: m.isDemo
                                ? 'Data pratinjau demo ini akan disembunyikan dari daftar kerja Anda.'
                                : 'Metadata MoU akan dihapus dari Firestore beserta arsip berkasnya di Google Drive.',
                            });
                          }}
                          aria-label={`Hapus ${m.partnerName}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: KELOLA GALERI */}
      {resolvedTab === 'galeri' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Dokumentasi Foto Kegiatan
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setUploadPercent(0);
                setUploadStep('');
                setGalModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Unggah Dokumentasi</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {galleryList.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800">
                    {g.images[0]?.url && (
                      <img
                        src={g.images[0].url}
                        alt={g.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {g.category} · <span className="font-mono tabular-nums">{g.eventDate}</span>
                    </p>
                    <h3 className="font-display font-bold text-sm text-[#0F172A] dark:text-white mt-1">
                      {g.title}
                    </h3>
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                  <span>{g.images.length} foto</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError('');
                      setDeleteTarget({
                        kind: 'galeri',
                        item: g,
                        title: 'Hapus Dokumentasi Kegiatan?',
                        label: g.title,
                        description: g.isDemo
                          ? 'Album pratinjau demo ini akan disembunyikan dari daftar.'
                          : 'Album foto dan berkas dokumentasi di Google Drive akan dihapus.',
                      });
                    }}
                    className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: KELOLA PUBLIKASI */}
      {resolvedTab === 'publikasi' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Arsip Bukti Publikasi Media
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setUploadPercent(0);
                setUploadStep('');
                setPubModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Bukti Publikasi</span>
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {publicationList.map((p) => (
              <div
                key={p.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-[#0284C7] dark:text-sky-400">
                      {p.mediaName}
                    </span>{' '}
                    · <span className="font-mono tabular-nums">{p.publishedDate}</span>
                  </div>
                  <p className="font-display font-bold text-sm text-[#0F172A] dark:text-white mt-1">
                    {p.title}
                  </p>
                  <a
                    href={p.articleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-slate-500 hover:underline truncate block mt-0.5"
                  >
                    {p.articleUrl}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError('');
                    setDeleteTarget({
                      kind: 'publikasi',
                      item: p,
                      title: 'Hapus Bukti Publikasi?',
                      label: `${p.title} (${p.mediaName})`,
                      description: p.isDemo
                        ? 'Contoh publikasi demo ini akan disembunyikan dari daftar.'
                        : 'Arsip bukti publikasi beserta tangkapan layar di Google Drive akan dihapus.',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: KOTAK MASUK MITRA */}
      {resolvedTab === 'inbox' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
            Kotak Masuk Pengajuan Kerja Sama Mitra
          </h2>

          <div className="space-y-4">
            {inquiryList.map((inq) => (
              <div
                key={inq.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#0284C7] dark:text-sky-400">
                        {inq.collaborationType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>PIC: {inq.picName}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white mt-1">
                      {inq.organizationName}
                    </h3>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
                      {inq.email} · {inq.phone}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={inq.status}
                      disabled={Boolean(inq.isDemo)}
                      onChange={(e) =>
                        updateInquiryStatus(inq.id, e.target.value as InquiryStatus)
                      }
                      aria-label={`Status pengajuan ${inq.organizationName}`}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-[#0F172A] dark:text-white cursor-pointer"
                    >
                      {INQUIRY_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('');
                        setDeleteTarget({
                          kind: 'inbox',
                          item: inq,
                          title: 'Hapus Pengajuan Kerja Sama?',
                          label: `${inq.organizationName} (PIC: ${inq.picName})`,
                          description: inq.isDemo
                            ? 'Contoh pengajuan mitra demo ini akan disembunyikan.'
                            : 'Data pengajuan kemitraan akan dihapus permanen dari Kotak Masuk.',
                        });
                      }}
                      aria-label={`Hapus pengajuan ${inq.organizationName}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-4 border-t border-slate-100 dark:border-slate-800">
                  {inq.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PENGATURAN ROLE (ROLE ADMIN) */}
      {resolvedTab === 'roles' && hasPermission('roles') && <RoleManagementPanel />}

      {/* TAB 6: PENGATURAN & INTEGRASI (INTEGRASI ADMIN) */}
      {resolvedTab === 'integrasi' && hasPermission('integrasi') && <SetupIntegrationPanel />}

      {/* MODAL: TAMBAH / EDIT MOU */}
      {mouModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => !uploading && setMouModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                {editingMou ? 'Perbarui Dokumen MoU' : 'Unggah Dokumen MoU Baru'}
              </h3>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setMouModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMou} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Mitra
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nomor MoU
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={mouNumber}
                    onChange={(e) => setMouNumber(e.target.value)}
                    placeholder="421.5/MOU-HUMAS/..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori Mitra
                  </label>
                  <select
                    value={mouCategory}
                    onChange={(e) => setMouCategory(e.target.value as PartnerCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {PARTNER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Perjanjian
                  </label>
                  <select
                    value={mouStatus}
                    onChange={(e) => setMouStatus(e.target.value as MouStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {MOU_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal Berakhir
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ruang Lingkup Kerja Sama
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={600}
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Logo Mitra (PNG/JPG/WEBP)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:text-xs file:font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Berkas Dokumen MoU (PDF)
                  </label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:text-xs file:font-semibold"
                  />
                </div>
              </div>

              {uploading && (
                <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#0284C7] dark:text-sky-400">
                    <span>{uploadStep}</span>
                    <span className="font-mono tabular-nums">{uploadPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#0284C7] transition-all duration-200"
                      style={{ width: `${uploadPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>
              )}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setMouModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{uploading ? 'Mengunggah...' : 'Simpan MoU'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: UNGGAH GALERI */}
      {galModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => !uploading && setGalModalOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                Unggah Foto Dokumentasi Kegiatan
              </h3>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setGalModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGallery} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Judul Kegiatan</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Kategori</label>
                  <select
                    value={galCategory}
                    onChange={(e) => setGalCategory(e.target.value as GalleryCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {GALLERY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal Kegiatan</label>
                  <input
                    type="date"
                    required
                    value={galDate}
                    onChange={(e) => setGalDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Lokasi</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={galLocation}
                  onChange={(e) => setGalLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Deskripsi Singkat</label>
                <textarea
                  rows={3}
                  required
                  maxLength={1000}
                  value={galDesc}
                  onChange={(e) => setGalDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Pilih Foto Kegiatan (maks. 10 foto)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  required
                  onChange={(e) => setGalFiles(Array.from(e.target.files || []).slice(0, 10))}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:text-xs file:font-semibold"
                />
              </div>

              {uploading && (
                <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#0284C7] dark:text-sky-400">
                    <span>{uploadStep}</span>
                    <span className="font-mono tabular-nums">{uploadPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#0284C7] transition-all duration-200"
                      style={{ width: `${uploadPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>
              )}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setGalModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{uploading ? 'Mengunggah...' : 'Simpan Dokumentasi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH PUBLIKASI */}
      {pubModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => !uploading && setPubModalOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                Tambah Bukti Publikasi Media
              </h3>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setPubModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePublication} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Judul Berita / Liputan</label>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={pubTitle}
                  onChange={(e) => setPubTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Media</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={pubMedia}
                    onChange={(e) => setPubMedia(e.target.value)}
                    placeholder="Kompas / Antara / Web Sekolah"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tanggal Tayang</label>
                  <input
                    type="date"
                    required
                    value={pubDate}
                    onChange={(e) => setPubDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Tautan Berita Asli (URL)</label>
                <input
                  type="url"
                  required
                  maxLength={500}
                  value={pubUrl}
                  onChange={(e) => setPubUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Tangkapan Layar Bukti Tayang (Screenshot)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPubFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:text-xs file:font-semibold"
                />
              </div>

              {uploading && (
                <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/50 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#0284C7] dark:text-sky-400">
                    <span>{uploadStep}</span>
                    <span className="font-mono tabular-nums">{uploadPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#0284C7] transition-all duration-200"
                      style={{ width: `${uploadPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>
              )}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setPubModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{uploading ? 'Mengunggah...' : 'Simpan Publikasi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={deleteTarget?.title || 'Konfirmasi Hapus'}
        itemName={deleteTarget?.label || ''}
        description={deleteTarget?.description}
        loading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteError('');
            setDeleteTarget(null);
          }
        }}
      />

      {/* SESSION LOCK OVERLAY */}
      {isSessionLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sesi Admin Terkunci"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-900/60 flex items-center justify-center text-[#0284C7] shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Sesi Workspace Terkunci
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Untuk keamanan data kemitraan sekolah, verifikasi ulang identitas{' '}
                  <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                    {user?.email}
                  </span>{' '}
                  sebelum melanjutkan.
                </p>
              </div>
            </div>

            {hasPasswordProvider ? (
              <form onSubmit={handleUnlock} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Kata Sandi Akun
                  </label>
                  <input
                    type="password"
                    required
                    value={unlockPassword}
                    onChange={(e) => setUnlockPassword(e.target.value)}
                    placeholder="Masukkan kata sandi Anda"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                {unlockError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {unlockError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={unlocking}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] dark:bg-[#0284C7] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{unlocking ? 'Memverifikasi...' : 'Buka Kunci Sesi'}</span>
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                {unlockError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {unlockError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={unlocking}
                  onClick={() => handleUnlock()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] dark:bg-[#0284C7] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {unlocking ? 'Memverifikasi Google...' : 'Verifikasi Ulang dengan Google'}
                  </span>
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">Role: {staffRoleLabel}</span>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Keluar Akun
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

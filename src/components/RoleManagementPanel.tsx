import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Lock,
  MailPlus,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { PERMISSION_DEFINITIONS, useHumas } from '../context/HumasContext';
import { PRIMARY_ADMIN_EMAIL, isGoogleHostedStarterProject } from '../firebase';
import {
  CustomRole,
  PermissionKey,
  SecurityLogAction,
  StaffAccount,
  StaffRole,
} from '../types/humas';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

type PanelSection = 'workspace' | 'security';

const ACTION_LABELS: Record<SecurityLogAction, string> = {
  LOGIN_SUCCESS: 'Login Staf',
  ROLE_CREATED: 'Role Dibuat',
  ROLE_UPDATED: 'Role Diperbarui',
  ROLE_DELETED: 'Role Dihapus',
  USER_CREATED: 'User Ditambahkan',
  USER_UPDATED: 'User Diperbarui',
  USER_REMOVED: 'User Dihapus',
  INVITE_CREATED: 'Undangan Dibuat',
  INVITE_REVOKED: 'Undangan Dibatalkan',
  REQUEST_APPROVED: 'Akses Disetujui',
  REQUEST_REJECTED: 'Akses Ditolak',
};

function slugifyRoleName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 50);
}

function formatLogTime(ts: unknown): string {
  if (!ts) return 'Baru saja';
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    return (ts as { toDate: () => Date }).toDate().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return 'Baru saja';
}

export const RoleManagementPanel: React.FC = () => {
  const {
    user,
    isFullAdmin,
    availableRoles,
    staffAccounts,
    adminCredentials,
    roleInvites,
    roleRequests,
    securityLogs,
    idleTimeoutMinutes,
    setIdleTimeoutMinutes,
    lockSessionNow,
    saveCustomRole,
    deleteCustomRole,
    createStaffUserByAdmin,
    inviteStaffByEmail,
    assignStaffByUid,
    updateStaffAccount,
    updateStaffCredential,
    clearStaffCredential,
    requestPasswordReset,
    removeStaffAccount,
    revokeRoleInvite,
    approveRoleRequest,
    rejectRoleRequest,
  } = useHumas();

  const [activeSection, setActiveSection] = useState<PanelSection>('workspace');

  // --- Custom Role Creator / Editor State ---
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleNameInput, setRoleNameInput] = useState('');
  const [roleSlugInput, setRoleSlugInput] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [roleDescInput, setRoleDescInput] = useState('');
  const [rolePermsInput, setRolePermsInput] = useState<PermissionKey[]>(['mou', 'galeri']);
  const [roleActiveInput, setRoleActiveInput] = useState(true);
  const [savingRole, setSavingRole] = useState(false);
  const [roleFeedback, setRoleFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // --- User Provisioning State ---
  const [provisionMode, setProvisionMode] = useState<'create' | 'email' | 'uid'>(
    isGoogleHostedStarterProject ? 'email' : 'create'
  );
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showCreatePass, setShowCreatePass] = useState(true);
  const [uidInput, setUidInput] = useState('');
  const [roleInput, setRoleInput] = useState<StaffRole>('humas');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Selected approval role per request UID
  const [approvalRoleMap, setApprovalRoleMap] = useState<Record<string, StaffRole>>({});

  // Per-row & global password visibility & copy feedback
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [showAllPasswords, setShowAllPasswords] = useState(false);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  // Dedicated "Lihat & Kelola Sandi" Modal
  const [passwordModalAccount, setPasswordModalAccount] = useState<StaffAccount | null>(null);
  const [modalRevealPassword, setModalRevealPassword] = useState(true);
  const [modalNewPassword, setModalNewPassword] = useState('');
  const [modalSavingPass, setModalSavingPass] = useState(false);
  const [modalPassMsg, setModalPassMsg] = useState('');

  // Edit User & Password Modal
  const [editingAccount, setEditingAccount] = useState<StaffAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<StaffRole>('humas');
  const [editActive, setEditActive] = useState(true);
  const [editPassword, setEditPassword] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editMsg, setEditMsg] = useState('');

  // Confirm Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'staff' | 'invite' | 'reject' | 'custom_role';
    id: string;
    label: string;
    description: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const pendingRequests = roleRequests.filter((r) => r.status === 'Menunggu');

  const assignableRoles = useMemo(() => {
    return availableRoles.filter((r) => {
      if (!r.isActive) return false;
      if (r.id === 'admin' && !isFullAdmin) return false;
      return true;
    });
  }, [availableRoles, isFullAdmin]);

  const roleNameById = useMemo(() => {
    const map: Record<string, string> = {};
    availableRoles.forEach((r) => {
      map[r.id] = r.name;
    });
    return map;
  }, [availableRoles]);

  const filteredStaffAccounts = useMemo(() => {
    if (roleFilter === 'all') return staffAccounts;
    return staffAccounts.filter((acc) => acc.role === roleFilter);
  }, [staffAccounts, roleFilter]);

  const resetRoleForm = () => {
    setEditingRoleId(null);
    setRoleNameInput('');
    setRoleSlugInput('');
    setSlugTouched(false);
    setRoleDescInput('');
    setRolePermsInput(['mou', 'galeri']);
    setRoleActiveInput(true);
  };

  const startEditCustomRole = (role: CustomRole) => {
    setEditingRoleId(role.id);
    setRoleNameInput(role.name);
    setRoleSlugInput(role.id);
    setSlugTouched(true);
    setRoleDescInput(role.description);
    setRolePermsInput(role.permissions);
    setRoleActiveInput(role.isActive);
    setRoleFeedback(null);
  };

  const togglePermission = (perm: PermissionKey) => {
    setRolePermsInput((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSaveRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleFeedback(null);
    setSavingRole(true);
    try {
      const targetId = editingRoleId || roleSlugInput || slugifyRoleName(roleNameInput);
      await saveCustomRole(
        {
          id: targetId,
          name: roleNameInput,
          description: roleDescInput,
          permissions: rolePermsInput,
          isActive: roleActiveInput,
        },
        Boolean(editingRoleId)
      );
      setRoleFeedback({
        type: 'ok',
        text: editingRoleId
          ? `Role "${roleNameInput}" berhasil diperbarui.`
          : `Role baru "${roleNameInput}" (${targetId}) berhasil dibuat dan siap digunakan pada penugasan user.`,
      });
      resetRoleForm();
    } catch (err) {
      setRoleFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan role.',
      });
    } finally {
      setSavingRole(false);
    }
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#';
    let pass = 'Humas';
    for (let i = 0; i < 6; i++) {
      pass += chars[Math.floor(Math.random() * chars.length)];
    }
    setPasswordInput(pass);
    setShowCreatePass(true);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    const roleLabel = roleNameById[roleInput] || roleInput;
    try {
      if (provisionMode === 'create') {
        await createStaffUserByAdmin(nameInput, emailInput, passwordInput, roleInput);
        setFeedback({
          type: 'ok',
          text: `Akun ${nameInput} (${emailInput.trim().toLowerCase()}) berhasil dibuat dengan role ${roleLabel}. Sandi awal tersimpan di tabel pengguna dan email verifikasi telah dikirim.`,
        });
      } else if (provisionMode === 'email') {
        await inviteStaffByEmail(emailInput, nameInput, roleInput);
        setFeedback({
          type: 'ok',
          text: `Undangan role ${roleLabel} untuk ${emailInput
            .trim()
            .toLowerCase()} telah disimpan. Role aktif otomatis saat login dengan Google/Email terverifikasi.`,
        });
      } else {
        await assignStaffByUid(uidInput, emailInput, nameInput, roleInput, passwordInput);
        setFeedback({
          type: 'ok',
          text: `Role ${roleLabel} untuk ${nameInput} berhasil ditetapkan.`,
        });
      }
      setNameInput('');
      setEmailInput('');
      setPasswordInput('');
      setUidInput('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan pengguna.',
      });
    } finally {
      setSaving(false);
    }
  };

  const openPasswordModal = (acc: StaffAccount) => {
    setPasswordModalAccount(acc);
    setModalRevealPassword(true);
    setModalNewPassword(adminCredentials[acc.uid]?.initialPassword || '');
    setModalPassMsg('');
  };

  const handleSavePasswordFromModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalAccount) return;
    setModalSavingPass(true);
    setModalPassMsg('');
    try {
      await updateStaffCredential(
        passwordModalAccount.uid,
        passwordModalAccount.email,
        modalNewPassword.trim()
      );
      setModalPassMsg('Catatan sandi awal berhasil diperbarui.');
    } catch (err) {
      setModalPassMsg(err instanceof Error ? err.message : 'Gagal menyimpan catatan sandi.');
    } finally {
      setModalSavingPass(false);
    }
  };

  const openEditModal = (acc: StaffAccount) => {
    setEditingAccount(acc);
    setEditName(acc.name);
    setEditRole(acc.role);
    setEditActive(acc.isActive);
    setEditPassword(adminCredentials[acc.uid]?.initialPassword || '');
    setEditMsg('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setEditSaving(true);
    setEditMsg('');
    try {
      await updateStaffAccount(editingAccount.uid, {
        name: editName,
        role: editRole,
        isActive: editActive,
      });
      if (isFullAdmin && editPassword.trim().length >= 6) {
        await updateStaffCredential(
          editingAccount.uid,
          editingAccount.email,
          editPassword.trim()
        );
      }
      setEditingAccount(null);
    } catch (err) {
      setEditMsg(err instanceof Error ? err.message : 'Gagal memperbarui data pengguna.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleClearPasswordFromModal = async () => {
    if (!passwordModalAccount) return;
    setModalSavingPass(true);
    setModalPassMsg('');
    try {
      await clearStaffCredential(passwordModalAccount.uid);
      setModalNewPassword('');
      setModalPassMsg('Catatan sandi awal berhasil dihapus dari database.');
    } catch (err) {
      setModalPassMsg(err instanceof Error ? err.message : 'Gagal menghapus catatan sandi.');
    } finally {
      setModalSavingPass(false);
    }
  };

  const handleSendResetForUser = async (
    email: string,
    setMessage: (msg: string) => void
  ) => {
    setMessage('');
    try {
      await requestPasswordReset(email);
      setMessage(`Tautan ubah sandi resmi telah dikirim ke ${email}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal mengirim email reset sandi.');
    }
  };

  const handleCopyCredentials = async (acc: StaffAccount, pass: string) => {
    const text = `Portal HumasLoka\nNama: ${acc.name}\nEmail: ${acc.email}\nRole: ${
      roleNameById[acc.role] || acc.role
    }\nSandi Awal: ${pass || '(Login Google / belum dicatat)'}`;
    await navigator.clipboard.writeText(text);
    setCopiedUid(acc.uid);
    setTimeout(() => setCopiedUid(null), 2000);
  };

  const executeConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      if (deleteTarget.type === 'staff') {
        await removeStaffAccount(deleteTarget.id);
      } else if (deleteTarget.type === 'invite') {
        await revokeRoleInvite(deleteTarget.id);
      } else if (deleteTarget.type === 'custom_role') {
        await deleteCustomRole(deleteTarget.id);
      } else {
        await rejectRoleRequest(deleteTarget.id);
      }
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus data.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Switcher: Manajemen Role & User vs Keamanan & Audit */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveSection('workspace')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'workspace'
                ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>
              Buat Role, User &amp; Sandi ({availableRoles.length} role · {staffAccounts.length} user)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('security')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'security'
                ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Keamanan Login &amp; Log Audit</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: WORKSPACE ROLE, USER & AKSI (HAPUS, EDIT, LIHAT SANDI) */}
      {activeSection === 'workspace' && (
        <div className="space-y-8">
          {/* 1. Permintaan Akses Masuk */}
          {pendingRequests.length > 0 && (
            <div className="rounded-2xl border border-sky-200 dark:border-sky-900/50 bg-sky-50/40 dark:bg-sky-950/20 p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                    Permintaan Akses Staf Menunggu Persetujuan
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Pilih role yang sesuai untuk guru atau staf yang mengajukan akses.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#0284C7] dark:text-sky-400">
                  {pendingRequests.length} menunggu
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                {pendingRequests.map((req) => {
                  const chosenRole = approvalRoleMap[req.uid] || 'humas';
                  return (
                    <div
                      key={req.uid}
                      className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0F172A] dark:text-white">
                          {req.name}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {req.email}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                          Catatan: {req.requestedNote}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={chosenRole}
                          aria-label={`Pilih role untuk ${req.email}`}
                          onChange={(e) =>
                            setApprovalRoleMap((prev) => ({ ...prev, [req.uid]: e.target.value }))
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                        >
                          {assignableRoles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name} ({r.id})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => approveRoleRequest(req, chosenRole)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Setujui Role</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget({
                              type: 'reject',
                              id: req.uid,
                              label: req.name,
                              description: `Permintaan akses dari ${req.email} akan ditolak.`,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Form Buat / Edit Role Kustom */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-[#0284C7]" />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                    {editingRoleId ? `Edit Role: ${editingRoleId}` : 'Buat Role Baru'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Buat role khusus (mis. Operator MoU, Editor Galeri) dan tentukan hak akses modulnya.
                  </p>
                </div>
              </div>
              {editingRoleId && (
                <button
                  type="button"
                  onClick={() => {
                    resetRoleForm();
                    setRoleFeedback(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Batal Edit</span>
                </button>
              )}
            </div>

            <form onSubmit={handleSaveRoleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Role
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={roleNameInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRoleNameInput(val);
                      if (!editingRoleId && !slugTouched) {
                        setRoleSlugInput(slugifyRoleName(val));
                      }
                    }}
                    placeholder="Contoh: Editor Galeri & Media"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kode ID Role (slug)
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingRoleId)}
                    minLength={2}
                    maxLength={50}
                    pattern="^[a-z0-9_\-]+$"
                    value={roleSlugInput}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setRoleSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''));
                    }}
                    placeholder="contoh: editor_galeri"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Role
                  </label>
                  <select
                    value={roleActiveInput ? 'aktif' : 'nonaktif'}
                    onChange={(e) => setRoleActiveInput(e.target.value === 'aktif')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="aktif">Aktif (Dapat Digunakan)</option>
                    <option value="nonaktif">Nonaktif (Tangguhkan Akses)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi Tugas Role
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={250}
                  value={roleDescInput}
                  onChange={(e) => setRoleDescInput(e.target.value)}
                  placeholder="Contoh: Mengelola dokumentasi foto kegiatan dan arsip publikasi media sekolah."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Hak Akses Modul ({rolePermsInput.length} dipilih)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PERMISSION_DEFINITIONS.map((perm) => {
                    const checked = rolePermsInput.includes(perm.key);
                    const restricted = Boolean(perm.adminOnly && !isFullAdmin);
                    return (
                      <label
                        key={perm.key}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors ${
                          restricted
                            ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                            : checked
                              ? 'border-[#0284C7] bg-sky-50/60 dark:bg-sky-950/25 cursor-pointer'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={restricted}
                          checked={checked}
                          onChange={() => togglePermission(perm.key)}
                          className="mt-0.5 rounded border-slate-300 text-[#0284C7] focus:ring-[#0284C7]"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                            {perm.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {perm.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {roleFeedback ? (
                  <p
                    className={`text-xs font-medium ${
                      roleFeedback.type === 'error'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {roleFeedback.text}
                  </p>
                ) : (
                  <span className="text-xs text-slate-400">
                    Role baru otomatis tersedia pada form Tambah User &amp; Daftar Role di bawah.
                  </span>
                )}

                <button
                  type="submit"
                  disabled={savingRole}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {savingRole
                      ? 'Menyimpan...'
                      : editingRoleId
                        ? 'Simpan Perubahan Role'
                        : 'Buat Role Baru'}
                  </span>
                </button>
              </div>
            </form>

            {/* Daftar Role Sistem & Role Kustom dengan Aksi Edit, Hapus, & Filter User */}
            <div className="mt-7 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Daftar Role Tersedia ({availableRoles.length})
                </h4>
                {roleFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setRoleFilter('all')}
                    className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                  >
                    Tampilkan Semua User
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {availableRoles.map((role) => {
                  const assignedUsers = staffAccounts.filter((a) => a.role === role.id);
                  const isFiltered = roleFilter === role.id;
                  return (
                    <div
                      key={role.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                        isFiltered
                          ? 'border-[#0284C7] bg-sky-50/40 dark:bg-sky-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display font-bold text-sm text-[#0F172A] dark:text-white">
                                {role.name}
                              </span>
                              <code className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                                {role.id}
                              </code>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                              {role.isSystem ? 'Role Bawaan Sistem' : 'Role Kustom'} ·{' '}
                              <span className="font-mono tabular-nums">
                                {assignedUsers.length} pengguna
                              </span>{' '}
                              ·{' '}
                              <span
                                className={
                                  role.isActive
                                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                    : 'text-rose-600 dark:text-rose-400 font-semibold'
                                }
                              >
                                {role.isActive ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </p>
                          </div>
                        </div>

                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {role.description}
                        </p>

                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {role.permissions.map((perm) => {
                            const def = PERMISSION_DEFINITIONS.find((d) => d.key === perm);
                            return (
                              <span
                                key={perm}
                                className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200"
                              >
                                {def?.label || perm}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            setRoleFilter(isFiltered ? 'all' : role.id);
                            document
                              .getElementById('daftar-user-sandi')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:border-[#0284C7] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#0284C7]" />
                          <span>
                            {isFiltered ? 'Tampilkan Semua' : `Lihat User & Sandi (${assignedUsers.length})`}
                          </span>
                        </button>

                        {!role.isSystem ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditCustomRole(role)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#0284C7] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget({
                                  type: 'custom_role',
                                  id: role.id,
                                  label: `${role.name} (${role.id})`,
                                  description:
                                    'Role kustom ini akan dihapus permanen. Pastikan tidak ada pengguna yang masih memakai role ini.',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-400">
                            Role Inti Terlindungi
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Tambah User & Sandi Baru / Undang Email / Tetapkan UID */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Tambah User &amp; Penugasan Role
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Buat akun login lengkap dengan kata sandi, atau undang melalui email Google sekolah.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => {
                    setProvisionMode('create');
                    setFeedback(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    provisionMode === 'create'
                      ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Buat User &amp; Sandi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProvisionMode('email');
                    setFeedback(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    provisionMode === 'email'
                      ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Undang Email Google
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProvisionMode('uid');
                    setFeedback(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    provisionMode === 'uid'
                      ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Via UID Langsung
                </button>
              </div>
            </div>

            {isGoogleHostedStarterProject && provisionMode === 'create' && (
              <div className="mb-4 p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="leading-relaxed">
                  <strong>Catatan Proyek Firebase Bawaan:</strong> Pembuatan akun Email &amp; Kata Sandi hanya aktif jika aplikasi memakai proyek Firebase sekolah sendiri dengan provider Email/Password aktif. Untuk langsung menambahkan Staf HUMAS saat ini, gunakan mode <strong>Undang Email Google</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setProvisionMode('email');
                    setFeedback(null);
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-[#0284C7] text-white font-semibold hover:bg-[#0369A1] cursor-pointer"
                >
                  Pakai Undang Email Google
                </button>
              </div>
            )}

            <form
              onSubmit={handleAssignSubmit}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap Staf
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Contoh: Siti Rahma, S.Pd"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Login Staf
                </label>
                <input
                  type="email"
                  required
                  maxLength={150}
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="humas@sekolah.sch.id"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              {provisionMode === 'uid' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Firebase Auth UID
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={128}
                    value={uidInput}
                    onChange={(e) => setUidInput(e.target.value)}
                    placeholder="UID dari Firebase Auth"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
              )}

              {(provisionMode === 'create' || provisionMode === 'uid') && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {provisionMode === 'create' ? 'Kata Sandi Awal' : 'Catatan Sandi (Opsional)'}
                    </label>
                    <button
                      type="button"
                      onClick={generateRandomPassword}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Buat Otomatis</span>
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showCreatePass ? 'text' : 'password'}
                      required={provisionMode === 'create'}
                      minLength={6}
                      maxLength={128}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Min. 6 karakter"
                      className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePass((p) => !p)}
                      aria-label="Lihat/Sembunyikan sandi"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showCreatePass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tetapkan Role
                </label>
                <select
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {assignableRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end md:col-span-2 lg:col-span-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer h-[38px]"
                >
                  {provisionMode === 'create' ? (
                    <UserPlus className="w-4 h-4" />
                  ) : (
                    <MailPlus className="w-4 h-4" />
                  )}
                  <span>
                    {saving
                      ? 'Menyimpan...'
                      : provisionMode === 'create'
                        ? 'Buat Akun User'
                        : 'Simpan Role'}
                  </span>
                </button>
              </div>
            </form>

            {feedback && (
              <p
                className={`mt-4 text-xs font-medium ${
                  feedback.type === 'error'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {feedback.text}
              </p>
            )}

            {/* Daftar Undangan Email Tertunda */}
            {roleInvites.length > 0 && (
              <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                  Undangan Email Menunggu Login Pertama ({roleInvites.length})
                </h4>
                <div className="space-y-2">
                  {roleInvites.map((inv) => (
                    <div
                      key={inv.email}
                      className="flex items-center justify-between gap-4 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0F172A] dark:text-white">
                          {inv.name}
                        </span>{' '}
                        · <span className="font-mono text-slate-500">{inv.email}</span> ·{' '}
                        <span className="font-semibold text-[#0284C7] dark:text-sky-400">
                          {roleNameById[inv.role] || inv.role}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('');
                          setDeleteTarget({
                            type: 'invite',
                            id: inv.email,
                            label: inv.email,
                            description: `Undangan role ${inv.role} untuk ${inv.name} akan dibatalkan.`,
                          });
                        }}
                        className="text-rose-600 hover:underline shrink-0 cursor-pointer"
                      >
                        Batalkan
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 4. Daftar Akun Terdaftar dengan Aksi Lengkap: Lihat Sandi, Edit, Hapus */}
          <div
            id="daftar-user-sandi"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <UserCog className="w-4 h-4 text-[#0284C7]" />
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                    Daftar User, Role &amp; Sandi (Khusus Admin)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Gunakan tombol <strong>Lihat Sandi</strong>, <strong>Edit</strong>, atau <strong>Hapus</strong> pada setiap akun staf dan admin.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isFullAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowAllPasswords((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/30 cursor-pointer"
                  >
                    {showAllPasswords ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Sembunyikan Semua Sandi</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Perlihatkan Semua Sandi</span>
                      </>
                    )}
                  </button>
                )}

                <select
                  value={roleFilter}
                  aria-label="Filter daftar user berdasarkan role"
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                >
                  <option value="all">Semua Role ({staffAccounts.length})</option>
                  {availableRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({staffAccounts.filter((a) => a.role === r.id).length})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Nama &amp; Email</th>
                  {isFullAdmin && (
                    <th className="px-5 py-3.5 font-semibold">Sandi Awal (Admin)</th>
                  )}
                  <th className="px-5 py-3.5 font-semibold">Role</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">
                    {isFullAdmin ? 'Aksi (Lihat Sandi · Edit · Hapus)' : 'Aksi (Edit · Hapus)'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredStaffAccounts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isFullAdmin ? 5 : 4}
                      className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      Belum ada pengguna pada filter role ini.
                    </td>
                  </tr>
                ) : (
                  filteredStaffAccounts.map((acc) => {
                    const isRootAdmin = acc.email === PRIMARY_ADMIN_EMAIL;
                    const isSelf = acc.uid === user?.uid;
                    const protectedAccount =
                      isRootAdmin || isSelf || (acc.role === 'admin' && !isFullAdmin);
                    const cred = adminCredentials[acc.uid];
                    const isShown = showAllPasswords || Boolean(visiblePasswords[acc.uid]);

                    return (
                      <tr key={acc.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#0F172A] dark:text-white">
                            {acc.name} {isRootAdmin && '(Admin Utama)'}
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {acc.email}
                          </p>
                        </td>

                        {isFullAdmin && (
                          <td className="px-5 py-4">
                            {cred?.initialPassword ? (
                              <div className="flex items-center gap-2">
                                <code className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono text-[#0F172A] dark:text-slate-100">
                                  {isShown ? cred.initialPassword : '••••••••'}
                                </code>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setVisiblePasswords((prev) => ({
                                      ...prev,
                                      [acc.uid]: !prev[acc.uid],
                                    }))
                                  }
                                  aria-label={isShown ? 'Sembunyikan sandi' : 'Lihat sandi'}
                                  className="p-1 rounded text-slate-500 hover:text-[#0284C7] cursor-pointer"
                                >
                                  {isShown ? (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  ) : (
                                    <Eye className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCredentials(acc, cred.initialPassword)}
                                  aria-label={`Salin kredensial ${acc.email}`}
                                  className="p-1 rounded text-slate-500 hover:text-[#0284C7] cursor-pointer"
                                >
                                  {copiedUid === acc.uid ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">
                                Login Google / belum dicatat
                              </span>
                            )}
                          </td>
                        )}

                        <td className="px-5 py-4">
                          <select
                            value={acc.role}
                            disabled={protectedAccount}
                            aria-label={`Ubah role untuk ${acc.email}`}
                            onChange={(e) =>
                              updateStaffAccount(acc.uid, {
                                name: acc.name,
                                role: e.target.value,
                                isActive: acc.isActive,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            {!availableRoles.some((r) => r.id === acc.role) && (
                              <option value={acc.role}>{acc.role}</option>
                            )}
                            {availableRoles.map((r) => (
                              <option
                                key={r.id}
                                value={r.id}
                                disabled={r.id === 'admin' && !isFullAdmin}
                              >
                                {r.name} ({r.id})
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            disabled={protectedAccount}
                            onClick={() =>
                              updateStaffAccount(acc.uid, {
                                name: acc.name,
                                role: acc.role,
                                isActive: !acc.isActive,
                              })
                            }
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-60 cursor-pointer ${
                              acc.isActive
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {acc.isActive ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Aktif</span>
                              </>
                            ) : (
                              <>
                                <UserX className="w-3.5 h-3.5" />
                                <span>Nonaktif</span>
                              </>
                            )}
                          </button>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {isFullAdmin && (
                              <button
                                type="button"
                                onClick={() => openPasswordModal(acc)}
                                aria-label={`Lihat sandi ${acc.email}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/30 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Lihat Sandi</span>
                              </button>
                            )}

                            {protectedAccount ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-slate-400">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                <span>Terlindungi</span>
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(acc)}
                                  aria-label={`Ubah user ${acc.name}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0284C7] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteError('');
                                    setDeleteTarget({
                                      type: 'staff',
                                      id: acc.uid,
                                      label: `${acc.name} (${acc.email})`,
                                      description:
                                        'Akun akan langsung kehilangan akses masuk ke Portal Admin/HUMAS dan catatan sandinya akan dihapus.',
                                    });
                                  }}
                                  aria-label={`Hapus user ${acc.email}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Hapus</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 2: KEAMANAN LOGIN & LOG AUDIT */}
      {activeSection === 'security' && (
        <div className="space-y-6">
          {/* Kebijakan Keamanan & Kunci Sesi */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#0284C7]" />
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                    Lapisan Keamanan Login Admin &amp; Staf HUMAS
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Proteksi aktif pada autentikasi &amp; aturan akses Firestore
                  </p>
                </div>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Admin Utama Terverifikasi:</strong>{' '}
                    <code className="font-mono text-[#0F172A] dark:text-slate-100">
                      {PRIMARY_ADMIN_EMAIL}
                    </code>{' '}
                    wajib lolos verifikasi email Google sebelum akses penuh diberikan.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Anti Brute-Force Login:</strong> Percobaan masuk gagal 5 kali berturut-turut otomatis mengunci form login selama 30 detik.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Validasi RBAC Sisi Server:</strong> Setiap modul (MoU, Galeri, Publikasi, Inbox, Role) divalidasi langsung di Firestore Security Rules dengan pencegahan eskalasi hak akses.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Jejak Audit Permanen:</strong> Catatan login dan perubahan role disimpan append-only (tidak dapat diubah atau dihapus).
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <Lock className="w-5 h-5 text-[#0284C7]" />
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                      Kunci Sesi Otomatis (Idle Lock)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Kunci layar Admin jika tidak ada aktivitas di perangkat ini
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Batas Waktu Tidak Aktif
                  </label>
                  <select
                    value={idleTimeoutMinutes}
                    onChange={(e) => setIdleTimeoutMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value={0}>Nonaktif (Tetap Terbuka)</option>
                    <option value={15}>15 Menit (Ketat)</option>
                    <option value={30}>30 Menit (Direkomendasikan)</option>
                    <option value={60}>60 Menit</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Meninggalkan meja kerja? Kunci sesi secara instan.
                </span>
                <button
                  type="button"
                  onClick={lockSessionNow}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Kunci Sesi Sekarang</span>
                </button>
              </div>
            </div>
          </div>

          {/* Log Audit Keamanan */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#0284C7]" />
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                    Log Aktivitas Keamanan &amp; Perubahan Role
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Menampilkan 40 aktivitas keamanan terbaru (append-only).
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {securityLogs.length} catatan
              </span>
            </div>

            {securityLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada catatan audit tersimpan. Aktivitas login dan perubahan role akan otomatis tercatat di sini.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Waktu</th>
                    <th className="px-5 py-3 font-semibold">Aktivitas</th>
                    <th className="px-5 py-3 font-semibold">Pelaku</th>
                    <th className="px-5 py-3 font-semibold">Target &amp; Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {securityLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3 font-mono whitespace-nowrap text-slate-500 dark:text-slate-400">
                        {formatLogTime(log.createdAt)}
                      </td>
                      <td className="px-5 py-3 font-semibold text-[#0284C7] dark:text-sky-400 whitespace-nowrap">
                        {ACTION_LABELS[log.action] || log.action}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-700 dark:text-slate-300">
                        {log.actorEmail}
                      </td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                        <span className="font-semibold text-[#0F172A] dark:text-white">
                          {log.target}
                        </span>{' '}
                        — {log.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* MODAL: LIHAT & KELOLA SANDI AKUN */}
      {passwordModalAccount && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
          onClick={() => !modalSavingPass && setPasswordModalAccount(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Detail Kredensial &amp; Sandi Akun
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {passwordModalAccount.name} ·{' '}
                  <span className="font-mono">{passwordModalAccount.email}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalAccount(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Role Aktif</span>
                <span className="font-semibold text-[#0F172A] dark:text-white">
                  {roleNameById[passwordModalAccount.role] || passwordModalAccount.role}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">UID Akun</span>
                <code className="font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-[220px]">
                  {passwordModalAccount.uid}
                </code>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-slate-500">Sandi Awal Tercatat</span>
                <div className="flex items-center gap-1.5">
                  <code className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs text-[#0F172A] dark:text-white">
                    {adminCredentials[passwordModalAccount.uid]?.initialPassword
                      ? modalRevealPassword
                        ? adminCredentials[passwordModalAccount.uid].initialPassword
                        : '••••••••'
                      : 'Belum dicatat (Google)'}
                  </code>
                  {adminCredentials[passwordModalAccount.uid]?.initialPassword && (
                    <button
                      type="button"
                      onClick={() => setModalRevealPassword((prev) => !prev)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-[#0284C7] cursor-pointer"
                      aria-label={modalRevealPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    >
                      {modalRevealPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyCredentials(
                        passwordModalAccount,
                        adminCredentials[passwordModalAccount.uid]?.initialPassword || ''
                      )
                    }
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-[#0284C7] cursor-pointer"
                    aria-label="Salin kredensial"
                  >
                    {copiedUid === passwordModalAccount.uid ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <form onSubmit={handleSavePasswordFromModal} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Perbarui / Catat Sandi Awal (Min. 6 karakter)
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  maxLength={128}
                  value={modalNewPassword}
                  onChange={(e) => setModalNewPassword(e.target.value)}
                  placeholder="Masukkan catatan sandi awal staf"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleSendResetForUser(passwordModalAccount.email, setModalPassMsg)
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Kirim Email Reset Sandi</span>
                  </button>

                  {adminCredentials[passwordModalAccount.uid]?.initialPassword && (
                    <button
                      type="button"
                      disabled={modalSavingPass}
                      onClick={handleClearPasswordFromModal}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Catatan</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={modalSavingPass}
                  className="px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {modalSavingPass ? 'Menyimpan...' : 'Simpan Catatan Sandi'}
                </button>
              </div>
            </form>

            {modalPassMsg && (
              <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
                {modalPassMsg}
              </p>
            )}
          </div>
        </div>
      )}

      {/* MODAL EDIT USER & CATATAN SANDI */}
      {editingAccount && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
          onClick={() => !editSaving && setEditingAccount(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Edit User &amp; Sandi
                </h3>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  {editingAccount.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {!availableRoles.some((r) => r.id === editRole) && (
                      <option value={editRole}>{editRole}</option>
                    )}
                    {availableRoles.map((r) => (
                      <option
                        key={r.id}
                        value={r.id}
                        disabled={r.id === 'admin' && !isFullAdmin}
                      >
                        {r.name} ({r.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status Akun</label>
                  <select
                    value={editActive ? 'aktif' : 'nonaktif'}
                    onChange={(e) => setEditActive(e.target.value === 'aktif')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              {isFullAdmin && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Catatan Sandi Awal (Terlihat Admin)
                  </label>
                  <input
                    type="text"
                    minLength={6}
                    maxLength={128}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Isi min. 6 karakter untuk mencatat sandi"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendResetForUser(editingAccount.email, setEditMsg)}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Kirim Email Reset Sandi Resmi ke Staf</span>
                  </button>
                </div>
              )}

              {editMsg && (
                <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">{editMsg}</p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
                >
                  {editSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* KONFIRMASI HAPUS USER / UNDANGAN / PENOLAKAN / ROLE */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'staff'
            ? 'Hapus Akses User'
            : deleteTarget?.type === 'invite'
              ? 'Batalkan Undangan Role'
              : deleteTarget?.type === 'custom_role'
                ? 'Hapus Role Kustom'
                : 'Tolak Permintaan Akses'
        }
        itemName={deleteTarget?.label || ''}
        description={deleteTarget?.description}
        loading={deleting}
        error={deleteError}
        confirmLabel={deleteTarget?.type === 'reject' ? 'Ya, Tolak' : 'Ya, Hapus'}
        onConfirm={executeConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  auth,
  db,
  getSecondaryAuth,
  googleProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from '../firebase';
import {
  ActivityGallery,
  AdminCredential,
  CustomRole,
  InquiryStatus,
  MouPartner,
  PartnershipInquiry,
  PermissionKey,
  PublicationProof,
  RoleInvite,
  RoleRequest,
  SecurityLog,
  SecurityLogAction,
  StaffAccount,
  StaffRole,
} from '../types/humas';
import {
  INITIAL_ACTIVITY_GALLERY,
  INITIAL_INQUIRIES,
  INITIAL_MOU_PARTNERS,
  INITIAL_PUBLICATION_PROOFS,
} from '../data/seedData';
import { deleteDriveFile } from '../utils/driveUploader';

export const PERMISSION_DEFINITIONS: Array<{
  key: PermissionKey;
  label: string;
  description: string;
  adminOnly?: boolean;
}> = [
  {
    key: 'mou',
    label: 'Kelola Dokumen MoU',
    description: 'Tambah, ubah, dan hapus dokumen MoU kemitraan.',
  },
  {
    key: 'galeri',
    label: 'Kelola Galeri Kegiatan',
    description: 'Unggah dan hapus album foto dokumentasi kegiatan.',
  },
  {
    key: 'publikasi',
    label: 'Kelola Bukti Publikasi',
    description: 'Tambah dan hapus arsip berita serta tangkapan layar media.',
  },
  {
    key: 'inbox',
    label: 'Kotak Masuk Mitra',
    description: 'Lihat, tindak lanjuti status, dan kelola pengajuan mitra.',
  },
  {
    key: 'roles',
    label: 'Pengaturan User & Role',
    description: 'Buat role, kelola akun staf, setujui akses, dan lihat log keamanan.',
    adminOnly: true,
  },
  {
    key: 'integrasi',
    label: 'Pengaturan & Integrasi',
    description: 'Konfigurasi Google Apps Script Drive dan seed data Firestore.',
    adminOnly: true,
  },
];

export const SYSTEM_ROLES: CustomRole[] = [
  {
    id: 'admin',
    name: 'Admin Sekolah',
    description:
      'Akses penuh seluruh modul kemitraan, manajemen user & pembuatan role, log keamanan, serta integrasi Google Drive.',
    permissions: ['mou', 'galeri', 'publikasi', 'inbox', 'roles', 'integrasi'],
    isActive: true,
    isSystem: true,
    createdBy: 'system',
    createdAt: null,
  },
  {
    id: 'humas',
    name: 'Staf HUMAS Sekolah',
    description:
      'Mengelola dokumen MoU, galeri dokumentasi, bukti publikasi media, dan kotak masuk mitra.',
    permissions: ['mou', 'galeri', 'publikasi', 'inbox'],
    isActive: true,
    isSystem: true,
    createdBy: 'system',
    createdAt: null,
  },
];

const IDLE_TIMEOUT_KEY = 'humasloka_idle_timeout_min';

interface HumasContextValue {
  // Theme
  isDark: boolean;
  toggleDark: () => void;

  // Auth & RBAC
  user: User | null;
  authReady: boolean;
  staffRole: StaffRole | null;
  staffRoleLabel: string;
  staffPermissions: PermissionKey[];
  hasPermission: (perm: PermissionKey) => boolean;
  isFullAdmin: boolean;
  isAdmin: boolean; // True for role === 'admin' or custom role with 'roles' permission
  isAuthorizedStaff: boolean;
  isAccountDisabled: boolean;
  needsVerification: boolean;
  myRoleRequest: RoleRequest | null;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<boolean>;
  resendVerification: () => Promise<void>;
  refreshUserStatus: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  submitRoleRequest: (name: string, requestedNote: string) => Promise<void>;

  // Session Security
  idleTimeoutMinutes: number;
  setIdleTimeoutMinutes: (minutes: number) => void;
  isSessionLocked: boolean;
  lockSessionNow: () => void;
  unlockSessionWithReauth: (password?: string) => Promise<void>;

  // Public & Staff Data
  mouList: MouPartner[];
  galleryList: ActivityGallery[];
  publicationList: PublicationProof[];
  inquiryList: PartnershipInquiry[];
  usingFallbackMou: boolean;
  usingFallbackGallery: boolean;
  usingFallbackPublications: boolean;
  loadingData: boolean;
  firestoreConnected: boolean;

  // Admin Role & Security Management Data
  availableRoles: CustomRole[];
  customRoles: CustomRole[];
  staffAccounts: StaffAccount[];
  adminCredentials: Record<string, AdminCredential>;
  roleInvites: RoleInvite[];
  roleRequests: RoleRequest[];
  securityLogs: SecurityLog[];

  // Content Mutations (Permission-gated)
  saveMouPartner: (
    data: Omit<MouPartner, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
    existingId?: string
  ) => Promise<void>;
  removeMouPartner: (partner: MouPartner) => Promise<void>;

  addActivityGallery: (
    data: Omit<ActivityGallery, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ) => Promise<void>;
  removeActivityGallery: (item: ActivityGallery) => Promise<void>;

  addPublicationProof: (
    data: Omit<PublicationProof, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ) => Promise<void>;
  removePublicationProof: (item: PublicationProof) => Promise<void>;

  submitPartnershipInquiry: (
    data: Omit<PartnershipInquiry, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateInquiryStatus: (id: string, status: InquiryStatus) => Promise<void>;
  removeInquiry: (id: string) => Promise<void>;

  // Custom Role Management Mutations
  saveCustomRole: (
    input: {
      id: string;
      name: string;
      description: string;
      permissions: PermissionKey[];
      isActive: boolean;
    },
    isEdit?: boolean
  ) => Promise<void>;
  deleteCustomRole: (roleId: string) => Promise<void>;

  // Role & User Management Mutations
  createStaffUserByAdmin: (
    name: string,
    email: string,
    password: string,
    role: StaffRole
  ) => Promise<void>;
  inviteStaffByEmail: (email: string, name: string, role: StaffRole) => Promise<void>;
  assignStaffByUid: (
    uid: string,
    email: string,
    name: string,
    role: StaffRole,
    initialPassword?: string
  ) => Promise<void>;
  updateStaffAccount: (
    uid: string,
    updates: { name: string; role: StaffRole; isActive: boolean }
  ) => Promise<void>;
  updateStaffCredential: (uid: string, email: string, initialPassword: string) => Promise<void>;
  clearStaffCredential: (uid: string) => Promise<void>;
  removeStaffAccount: (uid: string) => Promise<void>;
  revokeRoleInvite: (email: string) => Promise<void>;
  approveRoleRequest: (request: RoleRequest, role: StaffRole) => Promise<void>;
  rejectRoleRequest: (uid: string) => Promise<void>;

  seedSampleDataToFirestore: () => Promise<number>;
}

const HumasContext = createContext<HumasContextValue | null>(null);

export const HumasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('humasloka_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem('humasloka_theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('humasloka_theme', 'light');
    }
  }, [isDark]);

  const toggleDark = () => setIsDark((prev) => !prev);

  // Auth & RBAC state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);
  const [activeCustomRole, setActiveCustomRole] = useState<CustomRole | null>(null);
  const [isAccountDisabled, setIsAccountDisabled] = useState(false);
  const [myRoleRequest, setMyRoleRequest] = useState<RoleRequest | null>(null);
  const [firestoreConnected, setFirestoreConnected] = useState(true);
  const bootstrapInFlightRef = useRef<Record<string, Promise<boolean>>>({});
  const resolveInFlightRef = useRef<Record<string, Promise<boolean>>>({});

  // Session lock state
  const [idleTimeoutMinutes, setIdleTimeoutMinutesState] = useState<number>(() => {
    if (typeof window === 'undefined') return 30;
    const saved = window.localStorage.getItem(IDLE_TIMEOUT_KEY);
    const parsed = saved === null ? 30 : Number(saved);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 30;
  });
  const [isSessionLocked, setIsSessionLocked] = useState(false);

  const setIdleTimeoutMinutes = useCallback((minutes: number) => {
    const safe = Math.max(0, Math.min(120, Math.round(minutes)));
    setIdleTimeoutMinutesState(safe);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(IDLE_TIMEOUT_KEY, String(safe));
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection().then((ok) => setFirestoreConnected(ok));
  }, []);

  const recordSecurityLog = useCallback(
    async (
      action: SecurityLogAction,
      target: string,
      detail: string,
      actorOverride?: User | null
    ) => {
      const actor = actorOverride ?? auth.currentUser;
      const email = (
        actor?.email ||
        actor?.providerData?.find((p) => Boolean(p?.email))?.email ||
        ''
      )
        .trim()
        .toLowerCase();
      if (!actor || !email) return;

      try {
        await addDoc(collection(db, 'security_logs'), {
          actorUid: actor.uid,
          actorEmail: email.slice(0, 150),
          action,
          target: target.trim().slice(0, 160) || '-',
          detail: detail.trim().slice(0, 300) || '-',
          createdAt: serverTimestamp(),
        });
      } catch {
        // Never block auth or management actions if audit logging hits quota/rules edge case
      }
    },
    []
  );

  const resolveUserRoleInternal = useCallback(async (firebaseUser: User | null): Promise<boolean> => {
    if (!firebaseUser) {
      setStaffRole(null);
      setActiveCustomRole(null);
      setIsAccountDisabled(false);
      setMyRoleRequest(null);
      return false;
    }

    const normalizedEmail = (
      firebaseUser.email ||
      firebaseUser.providerData?.find((p) => Boolean(p?.email))?.email ||
      ''
    )
      .trim()
      .toLowerCase();

    try {
      const roleRef = doc(db, 'admins', firebaseUser.uid);
      const roleSnap = await getDoc(roleRef);

      if (roleSnap.exists()) {
        const data = roleSnap.data() as Omit<StaffAccount, 'uid'>;
        if (normalizedEmail === PRIMARY_ADMIN_EMAIL && firebaseUser.emailVerified) {
          setStaffRole('admin');
          setActiveCustomRole(null);
          setIsAccountDisabled(false);
          setMyRoleRequest(null);
          return true;
        }
        if (data.isActive === false) {
          setStaffRole(null);
          setActiveCustomRole(null);
          setIsAccountDisabled(true);
          setMyRoleRequest(null);
          return false;
        }
        const resolvedRole: StaffRole = (data.role || 'humas').trim();
        if (resolvedRole !== 'admin' && resolvedRole !== 'humas') {
          try {
            const customSnap = await getDoc(doc(db, 'roles', resolvedRole));
            if (customSnap.exists()) {
              const customData = customSnap.data() as Omit<CustomRole, 'id'>;
              if (customData.isActive === false) {
                setStaffRole(null);
                setActiveCustomRole(null);
                setIsAccountDisabled(true);
                setMyRoleRequest(null);
                return false;
              }
              setActiveCustomRole({ id: customSnap.id, ...customData });
            } else {
              setActiveCustomRole(null);
            }
          } catch {
            setActiveCustomRole(null);
          }
        } else {
          setActiveCustomRole(null);
        }
        setStaffRole(resolvedRole);
        setIsAccountDisabled(false);
        setMyRoleRequest(null);
        return true;
      }

      if (!firebaseUser.emailVerified) {
        setStaffRole(null);
        setActiveCustomRole(null);
        setIsAccountDisabled(false);
        setMyRoleRequest(null);
        return false;
      }

      // Primary admin bootstrap if record doesn't exist yet (verified email required)
      if (normalizedEmail === PRIMARY_ADMIN_EMAIL) {
        const key = firebaseUser.uid;
        if (!bootstrapInFlightRef.current[key]) {
          bootstrapInFlightRef.current[key] = setDoc(roleRef, {
            email: normalizedEmail,
            name: firebaseUser.displayName || 'Admin Utama Sekolah',
            role: 'admin',
            isActive: true,
            assignedBy: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
            .then(() => true)
            .catch(() => true)
            .finally(() => {
              delete bootstrapInFlightRef.current[key];
            });
        }
        await bootstrapInFlightRef.current[key];
        setStaffRole('admin');
        setActiveCustomRole(null);
        setIsAccountDisabled(false);
        setMyRoleRequest(null);
        return true;
      }

      // Check if Admin pre-authorized this email via role_invites
      if (normalizedEmail) {
        try {
          const inviteRef = doc(db, 'role_invites', normalizedEmail);
          const inviteSnap = await getDoc(inviteRef);
          if (inviteSnap.exists()) {
            const invite = inviteSnap.data() as RoleInvite;
            const batch = writeBatch(db);
            batch.set(roleRef, {
              email: normalizedEmail,
              name: invite.name || firebaseUser.displayName || normalizedEmail.split('@')[0],
              role: invite.role,
              isActive: true,
              assignedBy: invite.createdBy,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            batch.delete(inviteRef);
            await batch.commit();
            if (invite.role !== 'admin' && invite.role !== 'humas') {
              const customSnap = await getDoc(doc(db, 'roles', invite.role)).catch(() => null);
              if (customSnap && customSnap.exists()) {
                setActiveCustomRole({
                  id: customSnap.id,
                  ...(customSnap.data() as Omit<CustomRole, 'id'>),
                });
              }
            } else {
              setActiveCustomRole(null);
            }
            setStaffRole(invite.role);
            setIsAccountDisabled(false);
            setMyRoleRequest(null);
            return true;
          }
        } catch {
          // No invite or not claimable
        }
      }

      // Check existing role request if user already asked for access
      try {
        const reqSnap = await getDoc(doc(db, 'role_requests', firebaseUser.uid));
        if (reqSnap.exists()) {
          setMyRoleRequest(reqSnap.data() as RoleRequest);
        } else {
          setMyRoleRequest(null);
        }
      } catch {
        setMyRoleRequest(null);
      }

      setStaffRole(null);
      setActiveCustomRole(null);
      setIsAccountDisabled(false);
      return false;
    } catch {
      const fallbackAdmin =
        normalizedEmail === PRIMARY_ADMIN_EMAIL && firebaseUser.emailVerified;
      setStaffRole(fallbackAdmin ? 'admin' : null);
      setActiveCustomRole(null);
      setIsAccountDisabled(false);
      return fallbackAdmin;
    }
  }, []);

  const resolveUserRole = useCallback(
    async (firebaseUser: User | null): Promise<boolean> => {
      if (!firebaseUser) {
        return resolveUserRoleInternal(null);
      }
      const uid = firebaseUser.uid;
      if (!resolveInFlightRef.current[uid]) {
        resolveInFlightRef.current[uid] = resolveUserRoleInternal(firebaseUser).finally(() => {
          delete resolveInFlightRef.current[uid];
        });
      }
      return resolveInFlightRef.current[uid];
    },
    [resolveUserRoleInternal]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await resolveUserRole(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [resolveUserRole]);

  // Live role watcher for logged-in staff so role edits or revocations take effect immediately
  useEffect(() => {
    if (!authReady || !user) return;
    const unsubRole = onSnapshot(
      doc(db, 'admins', user.uid),
      async (snap) => {
        const normalizedEmail = (
          user.email ||
          user.providerData?.find((p) => Boolean(p?.email))?.email ||
          ''
        )
          .trim()
          .toLowerCase();
        if (normalizedEmail === PRIMARY_ADMIN_EMAIL && user.emailVerified) {
          setStaffRole('admin');
          setActiveCustomRole(null);
          setIsAccountDisabled(false);
          return;
        }
        if (snap.exists()) {
          const data = snap.data() as Omit<StaffAccount, 'uid'>;
          if (data.isActive === false) {
            setStaffRole(null);
            setActiveCustomRole(null);
            setIsAccountDisabled(true);
            return;
          }
          const nextRole = (data.role || 'humas').trim();
          if (nextRole !== 'admin' && nextRole !== 'humas') {
            try {
              const customSnap = await getDoc(doc(db, 'roles', nextRole));
              if (customSnap.exists()) {
                const customData = customSnap.data() as Omit<CustomRole, 'id'>;
                if (customData.isActive === false) {
                  setStaffRole(null);
                  setActiveCustomRole(null);
                  setIsAccountDisabled(true);
                  return;
                }
                setActiveCustomRole({ id: customSnap.id, ...customData });
              }
            } catch {
              // Ignore custom role pre-fetch error; dedicated watcher will retry
            }
          } else {
            setActiveCustomRole(null);
          }
          setStaffRole(nextRole);
          setIsAccountDisabled(false);
        } else if (!resolveInFlightRef.current[user.uid] && !bootstrapInFlightRef.current[user.uid]) {
          setStaffRole(null);
          setActiveCustomRole(null);
          setIsAccountDisabled(false);
        }
      },
      () => {
        // Ignore read error when user has no role record yet
      }
    );
    return unsubRole;
  }, [authReady, user]);

  // Live custom role watcher when user holds a custom role
  useEffect(() => {
    if (!authReady || !user || !staffRole || staffRole === 'admin' || staffRole === 'humas') {
      if (staffRole === 'admin' || staffRole === 'humas' || !staffRole) {
        setActiveCustomRole(null);
      }
      return;
    }
    const unsubCustomRole = onSnapshot(
      doc(db, 'roles', staffRole),
      (snap) => {
        if (!snap.exists()) {
          setActiveCustomRole(null);
          return;
        }
        const data = snap.data() as Omit<CustomRole, 'id'>;
        if (data.isActive === false) {
          setActiveCustomRole(null);
          setIsAccountDisabled(true);
        } else {
          setActiveCustomRole({ id: snap.id, ...data });
          setIsAccountDisabled(false);
        }
      },
      () => {
        setActiveCustomRole(null);
      }
    );
    return unsubCustomRole;
  }, [authReady, user, staffRole]);

  const staffPermissions = useMemo<PermissionKey[]>(() => {
    if (!user || isAccountDisabled || !staffRole) return [];
    if (staffRole === 'admin') {
      return ['mou', 'galeri', 'publikasi', 'inbox', 'roles', 'integrasi'];
    }
    if (staffRole === 'humas') {
      return ['mou', 'galeri', 'publikasi', 'inbox'];
    }
    if (activeCustomRole && activeCustomRole.id === staffRole && activeCustomRole.isActive) {
      return activeCustomRole.permissions || [];
    }
    return [];
  }, [user, isAccountDisabled, staffRole, activeCustomRole]);

  const hasPermission = useCallback(
    (perm: PermissionKey) => staffPermissions.includes(perm),
    [staffPermissions]
  );

  const isFullAdmin = Boolean(user && staffRole === 'admin' && !isAccountDisabled);
  const isAdmin = Boolean(isFullAdmin || (user && !isAccountDisabled && hasPermission('roles')));
  const isAuthorizedStaff = Boolean(
    user && staffRole && staffPermissions.length > 0 && !isAccountDisabled
  );
  const needsVerification = Boolean(
    user && !user.emailVerified && !isAuthorizedStaff && !isAccountDisabled
  );

  // Idle auto-lock watcher for active staff
  useEffect(() => {
    if (!isAuthorizedStaff || idleTimeoutMinutes <= 0 || isSessionLocked) return;

    let timerId: number | null = null;
    let lastReset = 0;

    const resetIdleTimer = () => {
      const now = Date.now();
      if (now - lastReset < 1000) return;
      lastReset = now;
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        setIsSessionLocked(true);
      }, idleTimeoutMinutes * 60 * 1000);
    };

    resetIdleTimer();
    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
    };
  }, [isAuthorizedStaff, idleTimeoutMinutes, isSessionLocked]);

  // Collections state
  const [liveMou, setLiveMou] = useState<MouPartner[]>([]);
  const [liveGallery, setLiveGallery] = useState<ActivityGallery[]>([]);
  const [livePublications, setLivePublications] = useState<PublicationProof[]>([]);
  const [liveInquiries, setLiveInquiries] = useState<PartnershipInquiry[]>([]);
  const [customRoles, setCustomRoles] = useState<CustomRole[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);
  const [adminCredentials, setAdminCredentials] = useState<Record<string, AdminCredential>>({});
  const [roleInvites, setRoleInvites] = useState<RoleInvite[]>([]);
  const [roleRequests, setRoleRequests] = useState<RoleRequest[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
  const [dismissedDemoIds, setDismissedDemoIds] = useState<Record<string, boolean>>({});
  const [loadedFlags, setLoadedFlags] = useState({
    mou: false,
    gallery: false,
    pubs: false,
  });

  const availableRoles = useMemo<CustomRole[]>(() => {
    return [...SYSTEM_ROLES, ...customRoles];
  }, [customRoles]);

  const staffRoleLabel = useMemo(() => {
    if (!staffRole) return '';
    const match = availableRoles.find((r) => r.id === staffRole);
    if (match) return match.name;
    if (activeCustomRole?.id === staffRole) return activeCustomRole.name;
    return staffRole;
  }, [staffRole, availableRoles, activeCustomRole]);

  // Public bounded one-time reads (Free Tier friendly: avoids 3 idle real-time listeners for public visitors)
  const refreshPublicData = useCallback(async (scope: 'all' | 'mou' | 'gallery' | 'pubs' = 'all') => {
    const tasks: Promise<void>[] = [];

    if (scope === 'all' || scope === 'mou') {
      tasks.push(
        getDocs(query(collection(db, 'mou_partners'), orderBy('createdAt', 'desc'), limit(50)))
          .then((snap) => {
            setLiveMou(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MouPartner, 'id'>) })));
          })
          .catch(() => {})
          .finally(() => setLoadedFlags((prev) => ({ ...prev, mou: true })))
      );
    }

    if (scope === 'all' || scope === 'gallery') {
      tasks.push(
        getDocs(query(collection(db, 'activity_gallery'), orderBy('eventDate', 'desc'), limit(50)))
          .then((snap) => {
            setLiveGallery(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityGallery, 'id'>) }))
            );
          })
          .catch(() => {})
          .finally(() => setLoadedFlags((prev) => ({ ...prev, gallery: true })))
      );
    }

    if (scope === 'all' || scope === 'pubs') {
      tasks.push(
        getDocs(
          query(collection(db, 'publication_proofs'), orderBy('publishedDate', 'desc'), limit(50))
        )
          .then((snap) => {
            setLivePublications(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PublicationProof, 'id'>) }))
            );
          })
          .catch(() => {})
          .finally(() => setLoadedFlags((prev) => ({ ...prev, pubs: true })))
      );
    }

    await Promise.all(tasks);
  }, []);

  useEffect(() => {
    void refreshPublicData('all');
  }, [refreshPublicData]);

  // Staff-only real-time listener for partnership inquiries (requires 'inbox' permission)
  const canReadInbox = isAuthorizedStaff && hasPermission('inbox');
  useEffect(() => {
    if (!authReady || !canReadInbox) {
      setLiveInquiries([]);
      return;
    }

    const qInq = query(
      collection(db, 'partnership_inquiries'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubInq = onSnapshot(
      qInq,
      (snap) => {
        setLiveInquiries(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PartnershipInquiry, 'id'>) }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'partnership_inquiries');
      }
    );
    return unsubInq;
  }, [authReady, canReadInbox]);

  // Admin directory one-time bounded loader (Free Tier friendly + refreshes after admin mutations)
  const refreshAdminData = useCallback(async () => {
    if (!authReady || !isAdmin) return;

    const tasks: Promise<void>[] = [
      getDocs(query(collection(db, 'roles'), limit(50)))
        .then((snap) => {
          setCustomRoles(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomRole, 'id'>) }))
          );
        })
        .catch((error) => handleFirestoreError(error, OperationType.LIST, 'roles')),
      getDocs(query(collection(db, 'admins'), limit(50)))
        .then((snap) => {
          setStaffAccounts(
            snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<StaffAccount, 'uid'>) }))
          );
        })
        .catch((error) => handleFirestoreError(error, OperationType.LIST, 'admins')),
      getDocs(query(collection(db, 'role_invites'), limit(50)))
        .then((snap) => {
          setRoleInvites(snap.docs.map((d) => d.data() as RoleInvite));
        })
        .catch((error) => handleFirestoreError(error, OperationType.LIST, 'role_invites')),
      getDocs(query(collection(db, 'security_logs'), orderBy('createdAt', 'desc'), limit(40)))
        .then((snap) => {
          setSecurityLogs(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SecurityLog, 'id'>) }))
          );
        })
        .catch((error) => handleFirestoreError(error, OperationType.LIST, 'security_logs')),
    ];

    if (isFullAdmin) {
      tasks.push(
        getDocs(query(collection(db, 'admin_credentials'), limit(50)))
          .then((snap) => {
            const map: Record<string, AdminCredential> = {};
            snap.docs.forEach((d) => {
              map[d.id] = { uid: d.id, ...(d.data() as Omit<AdminCredential, 'uid'>) };
            });
            setAdminCredentials(map);
          })
          .catch((error) => handleFirestoreError(error, OperationType.LIST, 'admin_credentials'))
      );
    } else {
      setAdminCredentials({});
    }

    await Promise.all(tasks);
  }, [authReady, isAdmin, isFullAdmin]);

  // Admin / Role-Manager listeners (live sync reserved for incoming role_requests)
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setCustomRoles([]);
      setStaffAccounts([]);
      setAdminCredentials({});
      setRoleInvites([]);
      setRoleRequests([]);
      setSecurityLogs([]);
      return;
    }

    void refreshAdminData();

    const unsubRequests = onSnapshot(
      query(collection(db, 'role_requests'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        setRoleRequests(snap.docs.map((d) => d.data() as RoleRequest));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'role_requests')
    );

    return () => {
      unsubRequests();
    };
  }, [authReady, isAdmin, refreshAdminData]);

  // Auth actions
  const loginWithEmail = async (email: string, password: string): Promise<boolean> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    setUser(cred.user);
    setIsSessionLocked(false);
    const authorized = await resolveUserRole(cred.user);
    if (authorized) {
      await recordSecurityLog(
        'LOGIN_SUCCESS',
        cred.user.email || cred.user.uid,
        'Login berhasil menggunakan Email & Kata Sandi.',
        cred.user
      );
    }
    return authorized;
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await sendEmailVerification(cred.user).catch(() => {});
    setUser(cred.user);
    await resolveUserRole(cred.user);
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    const cred = await signInWithPopup(auth, googleProvider);
    setUser(cred.user);
    setIsSessionLocked(false);
    const authorized = await resolveUserRole(cred.user);
    if (authorized) {
      await recordSecurityLog(
        'LOGIN_SUCCESS',
        cred.user.email || cred.user.uid,
        'Login berhasil menggunakan Google Terverifikasi.',
        cred.user
      );
    }
    return authorized;
  };

  const resendVerification = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const refreshUserStatus = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    await resolveUserRole(auth.currentUser);
  };

  const requestPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    await signOut(auth);
    setStaffRole(null);
    setActiveCustomRole(null);
    setIsAccountDisabled(false);
    setMyRoleRequest(null);
    setIsSessionLocked(false);
  };

  const lockSessionNow = useCallback(() => {
    if (isAuthorizedStaff) {
      setIsSessionLocked(true);
    }
  }, [isAuthorizedStaff]);

  const unlockSessionWithReauth = useCallback(
    async (password?: string) => {
      if (!auth.currentUser) {
        throw new Error('Sesi pengguna tidak ditemukan. Silakan masuk ulang.');
      }
      const hasPasswordProvider = auth.currentUser.providerData.some(
        (p) => p.providerId === 'password'
      );
      if (password && auth.currentUser.email) {
        await signInWithEmailAndPassword(auth, auth.currentUser.email, password);
        setIsSessionLocked(false);
        return;
      }
      if (!hasPasswordProvider) {
        const cred = await signInWithPopup(auth, googleProvider);
        if (cred.user.uid !== auth.currentUser.uid) {
          await resolveUserRole(cred.user);
        }
        setIsSessionLocked(false);
        return;
      }
      throw new Error('Masukkan kata sandi akun Anda untuk membuka kunci sesi.');
    },
    [resolveUserRole]
  );

  const submitRoleRequest = async (name: string, requestedNote: string) => {
    if (!auth.currentUser || !auth.currentUser.emailVerified) {
      throw new Error('Akun harus login dan terverifikasi email terlebih dahulu.');
    }
    const uid = auth.currentUser.uid;
    const email = (auth.currentUser.email || '').trim().toLowerCase();
    const payload: RoleRequest = {
      uid,
      email,
      name: name.trim().slice(0, 100),
      requestedNote: requestedNote.trim().slice(0, 300),
      status: 'Menunggu',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'role_requests', uid), payload);
      setMyRoleRequest(payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `role_requests/${uid}`);
    }
  };

  // Content Mutations (Permission-gated)
  const saveMouPartner = async (
    data: Omit<MouPartner, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
    existingId?: string
  ) => {
    if (!auth.currentUser || !hasPermission('mou')) {
      throw new Error('Role Anda tidak memiliki izin untuk mengelola dokumen MoU.');
    }
    const cleanPayload = {
      partnerName: data.partnerName.trim().slice(0, 150),
      category: data.category,
      mouNumber: data.mouNumber.trim().slice(0, 80),
      scope: data.scope.trim().slice(0, 600),
      startDate: data.startDate,
      endDate: data.endDate,
      status: data.status,
      logoDriveId: data.logoDriveId.slice(0, 128),
      logoUrl: data.logoUrl.slice(0, 500),
      pdfDriveId: data.pdfDriveId.slice(0, 128),
      pdfPreviewUrl: data.pdfPreviewUrl.slice(0, 500),
    };

    try {
      if (existingId && !existingId.startsWith('demo-')) {
        await updateDoc(doc(db, 'mou_partners', existingId), {
          ...cleanPayload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'mou_partners'), {
          ...cleanPayload,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await refreshPublicData('mou');
    } catch (error) {
      handleFirestoreError(
        error,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        'mou_partners'
      );
    }
  };

  const removeMouPartner = async (partner: MouPartner) => {
    if (!hasPermission('mou')) throw new Error('Role Anda tidak memiliki izin menghapus MoU.');
    if (partner.isDemo) {
      setDismissedDemoIds((prev) => ({ ...prev, [partner.id]: true }));
      return;
    }
    try {
      await deleteDoc(doc(db, 'mou_partners', partner.id));
      await Promise.all([
        deleteDriveFile(partner.pdfDriveId),
        deleteDriveFile(partner.logoDriveId),
      ]);
      await refreshPublicData('mou');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `mou_partners/${partner.id}`);
    }
  };

  const addActivityGallery = async (
    data: Omit<ActivityGallery, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ) => {
    if (!auth.currentUser || !hasPermission('galeri')) {
      throw new Error('Role Anda tidak memiliki izin mengunggah dokumentasi galeri.');
    }
    try {
      await addDoc(collection(db, 'activity_gallery'), {
        title: data.title.trim().slice(0, 160),
        category: data.category,
        eventDate: data.eventDate,
        location: data.location.trim().slice(0, 120),
        description: data.description.trim().slice(0, 1000),
        images: data.images.slice(0, 10),
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData('gallery');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'activity_gallery');
    }
  };

  const removeActivityGallery = async (item: ActivityGallery) => {
    if (!hasPermission('galeri')) throw new Error('Role Anda tidak memiliki izin menghapus galeri.');
    if (item.isDemo) {
      setDismissedDemoIds((prev) => ({ ...prev, [item.id]: true }));
      return;
    }
    try {
      await deleteDoc(doc(db, 'activity_gallery', item.id));
      await Promise.all(item.images.map((img) => deleteDriveFile(img.driveId)));
      await refreshPublicData('gallery');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `activity_gallery/${item.id}`);
    }
  };

  const addPublicationProof = async (
    data: Omit<PublicationProof, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ) => {
    if (!auth.currentUser || !hasPermission('publikasi')) {
      throw new Error('Role Anda tidak memiliki izin menambah bukti publikasi.');
    }
    try {
      await addDoc(collection(db, 'publication_proofs'), {
        title: data.title.trim().slice(0, 180),
        mediaName: data.mediaName.trim().slice(0, 100),
        publishedDate: data.publishedDate,
        articleUrl: data.articleUrl.trim().slice(0, 500),
        screenshotDriveId: data.screenshotDriveId.slice(0, 128),
        screenshotUrl: data.screenshotUrl.slice(0, 500),
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshPublicData('pubs');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'publication_proofs');
    }
  };

  const removePublicationProof = async (item: PublicationProof) => {
    if (!hasPermission('publikasi')) {
      throw new Error('Role Anda tidak memiliki izin menghapus publikasi.');
    }
    if (item.isDemo) {
      setDismissedDemoIds((prev) => ({ ...prev, [item.id]: true }));
      return;
    }
    try {
      await deleteDoc(doc(db, 'publication_proofs', item.id));
      await deleteDriveFile(item.screenshotDriveId);
      await refreshPublicData('pubs');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `publication_proofs/${item.id}`);
    }
  };

  const submitPartnershipInquiry = async (
    data: Omit<PartnershipInquiry, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ) => {
    try {
      await addDoc(collection(db, 'partnership_inquiries'), {
        organizationName: data.organizationName.trim().slice(0, 150),
        picName: data.picName.trim().slice(0, 120),
        email: data.email.trim().slice(0, 150),
        phone: data.phone.trim().slice(0, 30),
        collaborationType: data.collaborationType,
        message: data.message.trim().slice(0, 2000),
        status: 'Baru',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'partnership_inquiries');
    }
  };

  const updateInquiryStatus = async (id: string, status: InquiryStatus) => {
    if (!hasPermission('inbox')) throw new Error('Role Anda tidak memiliki izin mengelola kotak masuk.');
    if (id.startsWith('demo-')) return;
    try {
      await updateDoc(doc(db, 'partnership_inquiries', id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `partnership_inquiries/${id}`);
    }
  };

  const removeInquiry = async (id: string) => {
    if (!hasPermission('inbox')) throw new Error('Role Anda tidak memiliki izin menghapus kotak masuk.');
    if (id.startsWith('demo-')) {
      setDismissedDemoIds((prev) => ({ ...prev, [id]: true }));
      return;
    }
    try {
      await deleteDoc(doc(db, 'partnership_inquiries', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `partnership_inquiries/${id}`);
    }
  };

  // --- Custom Role CRUD ---
  const saveCustomRole = async (
    input: {
      id: string;
      name: string;
      description: string;
      permissions: PermissionKey[];
      isActive: boolean;
    },
    isEdit = false
  ) => {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Hanya Admin yang berhak membuat atau mengubah role.');
    }
    const cleanId = input.id.trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,50}$/.test(cleanId)) {
      throw new Error(
        'Kode role harus 2-50 karakter huruf kecil, angka, garis bawah (_), atau tanda hubung (-).'
      );
    }
    if (cleanId === 'admin' || cleanId === 'humas') {
      throw new Error('Kode "admin" dan "humas" adalah role bawaan sistem dan tidak dapat ditimpa.');
    }
    const uniquePerms = Array.from(new Set(input.permissions));
    if (uniquePerms.length === 0) {
      throw new Error('Pilih minimal 1 hak akses modul untuk role ini.');
    }
    if (!isFullAdmin && (uniquePerms.includes('roles') || uniquePerms.includes('integrasi'))) {
      throw new Error('Hanya Admin Utama / Full Admin yang dapat memberikan hak akses Pengaturan Role atau Integrasi.');
    }

    const roleRef = doc(db, 'roles', cleanId);
    const cleanName = input.name.trim().slice(0, 80);
    const cleanDesc = input.description.trim().slice(0, 250);

    try {
      if (isEdit) {
        await updateDoc(roleRef, {
          name: cleanName,
          description: cleanDesc,
          permissions: uniquePerms,
          isActive: input.isActive,
          updatedAt: serverTimestamp(),
        });
        await recordSecurityLog(
          'ROLE_UPDATED',
          `${cleanName} (${cleanId})`,
          `Hak akses diperbarui: ${uniquePerms.join(', ')}`
        );
      } else {
        const existingSnap = await getDoc(roleRef);
        if (existingSnap.exists()) {
          throw new Error(`Kode role "${cleanId}" sudah ada. Gunakan kode role yang berbeda.`);
        }
        await setDoc(roleRef, {
          name: cleanName,
          description: cleanDesc,
          permissions: uniquePerms,
          isActive: input.isActive,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await recordSecurityLog(
          'ROLE_CREATED',
          `${cleanName} (${cleanId})`,
          `Role baru dibuat dengan izin: ${uniquePerms.join(', ')}`
        );
      }
      await refreshAdminData();
    } catch (error) {
      if (error instanceof Error && error.message.includes('Kode role')) {
        throw error;
      }
      handleFirestoreError(
        error,
        isEdit ? OperationType.UPDATE : OperationType.CREATE,
        `roles/${cleanId}`
      );
    }
  };

  const deleteCustomRole = async (roleId: string) => {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Hanya Admin yang berhak menghapus role.');
    }
    if (roleId === 'admin' || roleId === 'humas') {
      throw new Error('Role bawaan sistem tidak dapat dihapus.');
    }
    const assignedUsers = staffAccounts.filter((acc) => acc.role === roleId);
    if (assignedUsers.length > 0) {
      throw new Error(
        `Role ini masih digunakan oleh ${assignedUsers.length} pengguna (${assignedUsers
          .map((u) => u.email)
          .slice(0, 2)
          .join(', ')}). Pindahkan role mereka terlebih dahulu.`
      );
    }
    try {
      await deleteDoc(doc(db, 'roles', roleId));
      await recordSecurityLog('ROLE_DELETED', roleId, 'Role kustom dihapus oleh Admin.');
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `roles/${roleId}`);
    }
  };

  // --- Admin-Only Role & User Management Actions ---
  const createStaffUserByAdmin = async (
    name: string,
    email: string,
    password: string,
    role: StaffRole
  ) => {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Hanya Admin Sekolah yang berhak membuat akun staf.');
    }
    if (role === 'admin' && !isFullAdmin) {
      throw new Error('Hanya Full Admin yang berhak menetapkan role Admin Sekolah.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim().slice(0, 100);
    if (password.length < 6) {
      throw new Error('Kata sandi minimal harus 6 karakter.');
    }

    const secondaryAuth = getSecondaryAuth();
    let newUid = '';
    try {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, password);
      newUid = cred.user.uid;
      await updateProfile(cred.user, { displayName: cleanName });
      await sendEmailVerification(cred.user).catch(() => {});
      await signOut(secondaryAuth);
    } catch (err) {
      await signOut(secondaryAuth).catch(() => {});
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('auth/operation-not-allowed')) {
        throw new Error(
          'Provider Email & Password belum aktif pada proyek Firebase saat ini. Gunakan tab "Undang Email Google" agar staf langsung masuk dengan akun Google sekolah tanpa sandi terpisah.'
        );
      }
      if (msg.includes('auth/email-already-in-use')) {
        throw new Error(
          'Email ini sudah terdaftar di Firebase Auth. Gunakan mode "Undang Email Google" atau "Via UID Langsung" untuk menetapkan role-nya.'
        );
      }
      throw new Error(`Gagal membuat akun Firebase Auth: ${msg}`);
    }

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'admins', newUid), {
        email: cleanEmail,
        name: cleanName,
        role,
        isActive: true,
        assignedBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (isFullAdmin) {
        batch.set(doc(db, 'admin_credentials', newUid), {
          email: cleanEmail,
          initialPassword: password.slice(0, 128),
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await recordSecurityLog(
        'USER_CREATED',
        cleanEmail,
        `Akun baru dibuat dengan role "${role}".`
      );
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${newUid}`);
    }
  };

  const inviteStaffByEmail = async (email: string, name: string, role: StaffRole) => {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Hanya Admin Sekolah yang berhak mengatur role.');
    }
    if (role === 'admin' && !isFullAdmin) {
      throw new Error('Hanya Full Admin yang berhak mengundang role Admin Sekolah.');
    }
    const cleanEmail = email.trim().toLowerCase();
    try {
      await setDoc(doc(db, 'role_invites', cleanEmail), {
        email: cleanEmail,
        name: name.trim().slice(0, 100),
        role,
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      });
      await recordSecurityLog(
        'INVITE_CREATED',
        cleanEmail,
        `Undangan email dibuat untuk role "${role}".`
      );
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `role_invites/${cleanEmail}`);
    }
  };

  const assignStaffByUid = async (
    uid: string,
    email: string,
    name: string,
    role: StaffRole,
    initialPassword?: string
  ) => {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Hanya Admin Sekolah yang berhak menetapkan role.');
    }
    if (role === 'admin' && !isFullAdmin) {
      throw new Error('Hanya Full Admin yang berhak menetapkan role Admin Sekolah.');
    }
    const cleanUid = uid.trim();
    const cleanEmail = email.trim().toLowerCase();
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'admins', cleanUid), {
        email: cleanEmail,
        name: name.trim().slice(0, 100),
        role,
        isActive: true,
        assignedBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (isFullAdmin && initialPassword && initialPassword.trim().length >= 6) {
        batch.set(doc(db, 'admin_credentials', cleanUid), {
          email: cleanEmail,
          initialPassword: initialPassword.trim().slice(0, 128),
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await recordSecurityLog(
        'USER_CREATED',
        cleanEmail,
        `Role "${role}" ditetapkan langsung ke UID ${cleanUid}.`
      );
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${cleanUid}`);
    }
  };

  const updateStaffAccount = async (
    uid: string,
    updates: { name: string; role: StaffRole; isActive: boolean }
  ) => {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Hanya Admin Sekolah yang berhak mengubah role.');
    }
    if (updates.role === 'admin' && !isFullAdmin) {
      throw new Error('Hanya Full Admin yang berhak menaikkan role menjadi Admin Sekolah.');
    }
    try {
      await updateDoc(doc(db, 'admins', uid), {
        name: updates.name.trim().slice(0, 100),
        role: updates.role,
        isActive: updates.isActive,
        assignedBy: auth.currentUser.uid,
        updatedAt: serverTimestamp(),
      });
      await recordSecurityLog(
        'USER_UPDATED',
        updates.name.trim(),
        `Role diubah ke "${updates.role}", status: ${updates.isActive ? 'Aktif' : 'Nonaktif'}.`
      );
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `admins/${uid}`);
    }
  };

  const updateStaffCredential = async (
    uid: string,
    email: string,
    initialPassword: string
  ) => {
    if (!auth.currentUser || !isFullAdmin) {
      throw new Error('Hanya Admin Utama / Full Admin yang berhak melihat atau mengubah catatan sandi.');
    }
    if (initialPassword.trim().length < 6) {
      throw new Error('Sandi minimal 6 karakter.');
    }
    const credRef = doc(db, 'admin_credentials', uid);
    try {
      const existingSnap = await getDoc(credRef);
      if (existingSnap.exists()) {
        await updateDoc(credRef, {
          initialPassword: initialPassword.trim().slice(0, 128),
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(credRef, {
          email: email.trim().toLowerCase(),
          initialPassword: initialPassword.trim().slice(0, 128),
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admin_credentials/${uid}`);
    }
  };

  const clearStaffCredential = async (uid: string) => {
    if (!auth.currentUser || !isFullAdmin) {
      throw new Error('Hanya Admin Utama / Full Admin yang berhak menghapus catatan sandi.');
    }
    try {
      await deleteDoc(doc(db, 'admin_credentials', uid));
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `admin_credentials/${uid}`);
    }
  };

  const removeStaffAccount = async (uid: string) => {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Hanya Admin Sekolah yang berhak mencabut akses.');
    }
    if (uid === auth.currentUser.uid) {
      throw new Error('Anda tidak dapat menghapus akun Anda sendiri.');
    }
    const targetAcc = staffAccounts.find((a) => a.uid === uid);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'admins', uid));
      if (isFullAdmin) {
        batch.delete(doc(db, 'admin_credentials', uid));
      }
      await batch.commit();
      await recordSecurityLog(
        'USER_REMOVED',
        targetAcc?.email || uid,
        'Akses staf dicabut dan akun dihapus dari direktori.'
      );
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
    }
  };

  const revokeRoleInvite = async (email: string) => {
    if (!isAdmin) throw new Error('Akses ditolak.');
    const cleanEmail = email.trim().toLowerCase();
    try {
      await deleteDoc(doc(db, 'role_invites', cleanEmail));
      await recordSecurityLog('INVITE_REVOKED', cleanEmail, 'Undangan email dibatalkan.');
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `role_invites/${cleanEmail}`);
    }
  };

  const approveRoleRequest = async (req: RoleRequest, role: StaffRole) => {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Hanya Admin Sekolah yang dapat menyetujui akses.');
    }
    if (role === 'admin' && !isFullAdmin) {
      throw new Error('Hanya Full Admin yang berhak menyetujui akses menjadi Admin Sekolah.');
    }
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'admins', req.uid), {
        email: req.email.trim().toLowerCase(),
        name: req.name.trim().slice(0, 100),
        role,
        isActive: true,
        assignedBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'role_requests', req.uid), {
        status: 'Disetujui',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await recordSecurityLog(
        'REQUEST_APPROVED',
        req.email,
        `Pengajuan akses disetujui dengan role "${role}".`
      );
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `approve_role/${req.uid}`);
    }
  };

  const rejectRoleRequest = async (uid: string) => {
    if (!isAdmin) throw new Error('Akses ditolak.');
    const reqTarget = roleRequests.find((r) => r.uid === uid);
    try {
      await updateDoc(doc(db, 'role_requests', uid), {
        status: 'Ditolak',
        updatedAt: serverTimestamp(),
      });
      await recordSecurityLog(
        'REQUEST_REJECTED',
        reqTarget?.email || uid,
        'Pengajuan akses ditolak oleh Admin.'
      );
      await refreshAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `role_requests/${uid}`);
    }
  };

  const seedSampleDataToFirestore = async (): Promise<number> => {
    if (!auth.currentUser || !hasPermission('integrasi')) {
      throw new Error('Hanya Admin atau role dengan izin Integrasi yang dapat memuat data contoh.');
    }
    const uid = auth.currentUser.uid;
    const batch = writeBatch(db);
    let count = 0;

    if (liveMou.length === 0) {
      for (const item of INITIAL_MOU_PARTNERS) {
        const ref = doc(collection(db, 'mou_partners'));
        batch.set(ref, {
          partnerName: item.partnerName,
          category: item.category,
          mouNumber: item.mouNumber,
          scope: item.scope,
          startDate: item.startDate,
          endDate: item.endDate,
          status: item.status,
          logoDriveId: item.logoDriveId,
          logoUrl: item.logoUrl,
          pdfDriveId: item.pdfDriveId,
          pdfPreviewUrl: item.pdfPreviewUrl,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }

    if (liveGallery.length === 0) {
      for (const gal of INITIAL_ACTIVITY_GALLERY.slice(0, 3)) {
        const ref = doc(collection(db, 'activity_gallery'));
        batch.set(ref, {
          title: gal.title,
          category: gal.category,
          eventDate: gal.eventDate,
          location: gal.location,
          description: gal.description,
          images: gal.images.map((img) => ({
            driveId: img.driveId,
            url: img.url.startsWith('/') ? `${window.location.origin}${img.url}` : img.url,
          })),
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }

    if (livePublications.length === 0) {
      for (const pub of INITIAL_PUBLICATION_PROOFS.slice(0, 2)) {
        const ref = doc(collection(db, 'publication_proofs'));
        batch.set(ref, {
          title: pub.title,
          mediaName: pub.mediaName,
          publishedDate: pub.publishedDate,
          articleUrl: pub.articleUrl,
          screenshotDriveId: pub.screenshotDriveId,
          screenshotUrl: pub.screenshotUrl.startsWith('/')
            ? `${window.location.origin}${pub.screenshotUrl}`
            : pub.screenshotUrl,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }

    if (count > 0) {
      try {
        await batch.commit();
        await refreshPublicData('all');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
      }
    }
    return count;
  };

  const usingFallbackMou = loadedFlags.mou && liveMou.length === 0;
  const usingFallbackGallery = loadedFlags.gallery && liveGallery.length === 0;
  const usingFallbackPublications = loadedFlags.pubs && livePublications.length === 0;

  const mouList = useMemo(
    () =>
      liveMou.length > 0
        ? liveMou
        : INITIAL_MOU_PARTNERS.filter((item) => !dismissedDemoIds[item.id]),
    [liveMou, dismissedDemoIds]
  );
  const galleryList = useMemo(
    () =>
      liveGallery.length > 0
        ? liveGallery
        : INITIAL_ACTIVITY_GALLERY.filter((item) => !dismissedDemoIds[item.id]),
    [liveGallery, dismissedDemoIds]
  );
  const publicationList = useMemo(
    () =>
      livePublications.length > 0
        ? livePublications
        : INITIAL_PUBLICATION_PROOFS.filter((item) => !dismissedDemoIds[item.id]),
    [livePublications, dismissedDemoIds]
  );
  const inquiryList = useMemo(
    () =>
      liveInquiries.length > 0
        ? liveInquiries
        : INITIAL_INQUIRIES.filter((item) => !dismissedDemoIds[item.id]),
    [liveInquiries, dismissedDemoIds]
  );

  const loadingData = !loadedFlags.mou || !loadedFlags.gallery || !loadedFlags.pubs;

  return (
    <HumasContext.Provider
      value={{
        isDark,
        toggleDark,
        user,
        authReady,
        staffRole,
        staffRoleLabel,
        staffPermissions,
        hasPermission,
        isFullAdmin,
        isAdmin,
        isAuthorizedStaff,
        isAccountDisabled,
        needsVerification,
        myRoleRequest,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resendVerification,
        refreshUserStatus,
        requestPasswordReset,
        logout,
        submitRoleRequest,
        idleTimeoutMinutes,
        setIdleTimeoutMinutes,
        isSessionLocked,
        lockSessionNow,
        unlockSessionWithReauth,
        mouList,
        galleryList,
        publicationList,
        inquiryList,
        usingFallbackMou,
        usingFallbackGallery,
        usingFallbackPublications,
        loadingData,
        firestoreConnected,
        availableRoles,
        customRoles,
        staffAccounts,
        adminCredentials,
        roleInvites,
        roleRequests,
        securityLogs,
        saveMouPartner,
        removeMouPartner,
        addActivityGallery,
        removeActivityGallery,
        addPublicationProof,
        removePublicationProof,
        submitPartnershipInquiry,
        updateInquiryStatus,
        removeInquiry,
        saveCustomRole,
        deleteCustomRole,
        createStaffUserByAdmin,
        inviteStaffByEmail,
        assignStaffByUid,
        updateStaffAccount,
        updateStaffCredential,
        clearStaffCredential,
        removeStaffAccount,
        revokeRoleInvite,
        approveRoleRequest,
        rejectRoleRequest,
        seedSampleDataToFirestore,
      }}
    >
      {children}
    </HumasContext.Provider>
  );
};

export function useHumas(): HumasContextValue {
  const ctx = useContext(HumasContext);
  if (!ctx) {
    throw new Error('useHumas harus dipanggil di dalam HumasProvider.');
  }
  return ctx;
}

export type PartnerCategory =
  | 'DUDI / Perusahaan'
  | 'Instansi Pemerintah'
  | 'Perguruan Tinggi'
  | 'Komunitas';

export type MouStatus = 'Aktif' | 'Segera Berakhir' | 'Berakhir';

export interface MouPartner {
  id: string;
  partnerName: string;
  category: PartnerCategory;
  mouNumber: string;
  scope: string;
  startDate: string;
  endDate: string;
  status: MouStatus;
  logoDriveId: string;
  logoUrl: string;
  pdfDriveId: string;
  pdfPreviewUrl: string;
  createdAt: unknown;
  updatedAt?: unknown;
  createdBy?: string;
  isDemo?: boolean;
}

export type GalleryCategory =
  | 'Penandatanganan MoU'
  | 'Kunjungan Industri'
  | 'Expo & Karier'
  | 'Pengabdian Masyarakat'
  | 'Lainnya';

export interface DriveImageRef {
  driveId: string;
  url: string;
}

export interface ActivityGallery {
  id: string;
  title: string;
  category: GalleryCategory;
  eventDate: string;
  location: string;
  description: string;
  images: DriveImageRef[];
  createdAt: unknown;
  updatedAt?: unknown;
  createdBy?: string;
  isDemo?: boolean;
}

export interface PublicationProof {
  id: string;
  title: string;
  mediaName: string;
  publishedDate: string;
  articleUrl: string;
  screenshotDriveId: string;
  screenshotUrl: string;
  createdAt: unknown;
  updatedAt?: unknown;
  createdBy?: string;
  isDemo?: boolean;
}

export type CollaborationType =
  | 'Prakerin / Magang Siswa'
  | 'Guru Tamu & Kurikulum'
  | 'Beasiswa & Rekrutmen'
  | 'Riset & Pengabdian'
  | 'Sponsor Kegiatan';

export type InquiryStatus = 'Baru' | 'Ditinjau' | 'Ditindaklanjuti' | 'Selesai';

export interface PartnershipInquiry {
  id: string;
  organizationName: string;
  picName: string;
  email: string;
  phone: string;
  collaborationType: CollaborationType;
  message: string;
  status: InquiryStatus;
  createdAt: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export type PermissionKey =
  | 'mou'
  | 'galeri'
  | 'publikasi'
  | 'inbox'
  | 'roles'
  | 'integrasi';

export type StaffRole = string;

export interface CustomRole {
  id: string;
  name: string;
  description: string;
  permissions: PermissionKey[];
  isActive: boolean;
  isSystem?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt?: unknown;
}

export interface StaffAccount {
  uid: string;
  email: string;
  name: string;
  role: StaffRole;
  isActive: boolean;
  assignedBy: string;
  createdAt: unknown;
  updatedAt?: unknown;
}

export interface AdminCredential {
  uid: string;
  email: string;
  initialPassword: string;
  updatedBy: string;
  updatedAt: unknown;
}

export interface RoleInvite {
  email: string;
  name: string;
  role: StaffRole;
  createdBy: string;
  createdAt: unknown;
}

export type RoleRequestStatus = 'Menunggu' | 'Disetujui' | 'Ditolak';

export interface RoleRequest {
  uid: string;
  email: string;
  name: string;
  requestedNote: string;
  status: RoleRequestStatus;
  createdAt: unknown;
  updatedAt?: unknown;
}

export type SecurityLogAction =
  | 'LOGIN_SUCCESS'
  | 'ROLE_CREATED'
  | 'ROLE_UPDATED'
  | 'ROLE_DELETED'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'USER_REMOVED'
  | 'INVITE_CREATED'
  | 'INVITE_REVOKED'
  | 'REQUEST_APPROVED'
  | 'REQUEST_REJECTED';

export interface SecurityLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: SecurityLogAction;
  target: string;
  detail: string;
  createdAt: unknown;
}

export type PublicTab = 'mou' | 'galeri' | 'publikasi' | 'ajukan';
export type AdminTab = 'mou' | 'galeri' | 'publikasi' | 'inbox' | 'roles' | 'integrasi';

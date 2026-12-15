import {
  ActivityGallery,
  MouPartner,
  PartnershipInquiry,
  PublicationProof,
} from '../types/humas';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_school_partnership_1797340941379.jpg';

export const INITIAL_MOU_PARTNERS: MouPartner[] = [
  {
    id: 'demo-mou-1',
    partnerName: 'PT Nusantara Otomasi Industri',
    category: 'DUDI / Perusahaan',
    mouNumber: '421.5/MOU-HUMAS/018/2026',
    scope:
      'Penyelarasan kurikulum teknik mekatronika, praktik kerja industri (Prakerin) bagi 45 siswa kelas XI, serta sertifikasi kompetensi teknis berstandar industri.',
    startDate: '2026-01-15',
    endDate: '2029-01-15',
    status: 'Aktif',
    logoDriveId: '',
    logoUrl: '',
    pdfDriveId: '',
    pdfPreviewUrl: '',
    createdAt: '2026-01-15T08:00:00Z',
    isDemo: true,
  },
  {
    id: 'demo-mou-2',
    partnerName: 'Politeknik Teknologi Terapan Negeri',
    category: 'Perguruan Tinggi',
    mouNumber: '421.5/MOU-HUMAS/024/2026',
    scope:
      'Jalur penerimaan mahasiswa baru tanpa tes bagi lulusan berprestasi, pendampingan riset terapan guru dan siswa, serta penggunaan laboratorium bersama.',
    startDate: '2025-09-01',
    endDate: '2028-09-01',
    status: 'Aktif',
    logoDriveId: '',
    logoUrl: '',
    pdfDriveId: '',
    pdfPreviewUrl: '',
    createdAt: '2025-09-01T09:30:00Z',
    isDemo: true,
  },
  {
    id: 'demo-mou-3',
    partnerName: 'Dinas Komunikasi & Informatika Daerah',
    category: 'Instansi Pemerintah',
    mouNumber: '421.5/MOU-HUMAS/011/2025',
    scope:
      'Program literasi keamanan siber bagi pelajar, dukungan infrastruktur jaringan sekolah, dan pelibatan siswa dalam proyek digitalisasi pelayanan publik.',
    startDate: '2024-03-10',
    endDate: '2027-02-28',
    status: 'Segera Berakhir',
    logoDriveId: '',
    logoUrl: '',
    pdfDriveId: '',
    pdfPreviewUrl: '',
    createdAt: '2024-03-10T10:15:00Z',
    isDemo: true,
  },
  {
    id: 'demo-mou-4',
    partnerName: 'Forum Ekosistem Hijau & Literasi Kota',
    category: 'Komunitas',
    mouNumber: '421.5/MOU-HUMAS/007/2024',
    scope:
      'Pengembangan bank sampah digital sekolah, pelatihan jurnalisme warga bagi tim ekstrakurikuler, serta kampanye edukasi lingkungan di tingkat kecamatan.',
    startDate: '2024-02-01',
    endDate: '2026-02-01',
    status: 'Berakhir',
    logoDriveId: '',
    logoUrl: '',
    pdfDriveId: '',
    pdfPreviewUrl: '',
    createdAt: '2024-02-01T07:45:00Z',
    isDemo: true,
  },
];

export const INITIAL_ACTIVITY_GALLERY: ActivityGallery[] = [
  {
    id: 'demo-gal-1',
    title: 'Penandatanganan Nota Kesepahaman Kurikulum Industri 2026',
    category: 'Penandatanganan MoU',
    eventDate: '2026-10-24',
    location: 'Aula Utama Sekolah & Ruang Rapat Direksi',
    description:
      'Penandatanganan resmi kerja sama strategis antara Kepala Sekolah bersama jajaran direksi mitra industri untuk pembukaan kelas binaan dan penyaluran magang siswa.',
    images: [
      {
        driveId: 'local-mou-signing',
        url: '/src/assets/images/gallery_mou_signing_1797340941374.jpg',
      },
    ],
    createdAt: '2026-10-24T11:00:00Z',
    isDemo: true,
  },
  {
    id: 'demo-gal-2',
    title: 'Kunjungan Industri & Observasi Lini Otomasi Manufaktur',
    category: 'Kunjungan Industri',
    eventDate: '2026-09-18',
    location: 'Kawasan Industri Terpadu Cikarang',
    description:
      'Siswa-siswi jurusan teknik didampingi guru pembimbing mengikuti sesi pengenalan mesin otomasi industri dan standar keselamatan kerja (K3) secara langsung.',
    images: [
      {
        driveId: 'local-industrial-visit',
        url: '/src/assets/images/gallery_industrial_visit_1797340941025.jpg',
      },
    ],
    createdAt: '2026-09-18T14:20:00Z',
    isDemo: true,
  },
  {
    id: 'demo-gal-3',
    title: 'Pameran Kemitraan Perguruan Tinggi & Bursa Karier Siswa',
    category: 'Expo & Karier',
    eventDate: '2026-08-12',
    location: 'Selasar Gedung Serbaguna Sekolah',
    description:
      'Sebanyak 14 perguruan tinggi mitra dan perwakilan HRD perusahaan hadir memberikan konsultasi beasiswa, portofolio karier, dan simulasi wawancara kerja.',
    images: [
      {
        driveId: 'local-campus-expo',
        url: '/src/assets/images/gallery_campus_expo_1797340941523.jpg',
      },
    ],
    createdAt: '2026-08-12T13:10:00Z',
    isDemo: true,
  },
  {
    id: 'demo-gal-4',
    title: 'Lokakarya Literasi Digital & Kolaborasi Warga Sekitar',
    category: 'Pengabdian Masyarakat',
    eventDate: '2026-07-05',
    location: 'Balai Kemitraan Komunitas Kecamatan',
    description:
      'Tim HUMAS dan duta siswa menggelar pelatihan pemanfaatan perangkat lunak perkantoran dan keamanan digital bagi pelaku UMKM serta perangkat warga sekitar.',
    images: [
      {
        driveId: 'local-community-workshop',
        url: '/src/assets/images/gallery_community_workshop_1797340941635.jpg',
      },
    ],
    createdAt: '2026-07-05T16:00:00Z',
    isDemo: true,
  },
];

export const INITIAL_PUBLICATION_PROOFS: PublicationProof[] = [
  {
    id: 'demo-pub-1',
    title: 'Sekolah Jalin Kemitraan Strategis Bersama Industri Otomasi untuk Penyerapan Lulusan',
    mediaName: 'Portal Pendidikan Nasional',
    publishedDate: '2026-10-26',
    articleUrl: 'https://www.kemdikbud.go.id/',
    screenshotDriveId: 'local-press-cover',
    screenshotUrl: '/src/assets/images/press_archive_cover_1797340943994.jpg',
    createdAt: '2026-10-26T09:00:00Z',
    isDemo: true,
  },
  {
    id: 'demo-pub-2',
    title: 'Bursa Karier & Expo Perguruan Tinggi Mitra Buka Akses 120 Kuota Beasiswa',
    mediaName: 'Harian Edukasi Nusantara',
    publishedDate: '2026-08-14',
    articleUrl: 'https://www.kompas.com/edu',
    screenshotDriveId: 'local-campus-expo',
    screenshotUrl: '/src/assets/images/gallery_campus_expo_1797340941523.jpg',
    createdAt: '2026-08-14T10:30:00Z',
    isDemo: true,
  },
  {
    id: 'demo-pub-3',
    title: 'Sinergi Sekolah dan Diskominfo Gelar Edukasi Keamanan Siber untuk Pelajar',
    mediaName: 'Kanal Berita HUMAS Resmi',
    publishedDate: '2026-06-21',
    articleUrl: 'https://www.antaranews.com/',
    screenshotDriveId: 'local-community-workshop',
    screenshotUrl: '/src/assets/images/gallery_community_workshop_1797340941635.jpg',
    createdAt: '2026-06-21T15:45:00Z',
    isDemo: true,
  },
];

export const INITIAL_INQUIRIES: PartnershipInquiry[] = [
  {
    id: 'demo-inq-1',
    organizationName: 'PT Sinar Energi Terbarukan',
    picName: 'Ratna Kusumawardhani',
    email: 'ratna.hrd@sinarenergi.co.id',
    phone: '+62 812-8890-1124',
    collaborationType: 'Prakerin / Magang Siswa',
    message:
      'Kami berencana membuka kuota magang 15 siswa jurusan teknik untuk periode semester genap 2027 beserta program guru tamu instalasi panel surya.',
    status: 'Ditinjau',
    createdAt: '2026-11-28T08:30:00Z',
    isDemo: true,
  },
];

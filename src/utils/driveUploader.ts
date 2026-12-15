export type DriveFileFolder = 'mou_pdf' | 'partner_logos' | 'activity_gallery' | 'publication_proofs';

export interface DriveUploadResult {
  success: boolean;
  fileId: string;
  fileName: string;
  mimeType: string;
  previewUrl: string;
  imageUrl: string;
  simulated?: boolean;
}

const GAS_STORAGE_KEY = 'humasloka_gas_webapp_url';

export function getGasWebAppUrl(): string {
  const fromEnv = (import.meta.env.VITE_GAS_WEBAPP_URL as string | undefined)?.trim() || '';
  if (fromEnv) return fromEnv;
  if (typeof window !== 'undefined') {
    return (window.localStorage.getItem(GAS_STORAGE_KEY) || '').trim();
  }
  return '';
}

export function setCustomGasWebAppUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = url.trim();
  if (trimmed) {
    window.localStorage.setItem(GAS_STORAGE_KEY, trimmed);
  } else {
    window.localStorage.removeItem(GAS_STORAGE_KEY);
  }
}

export function isGasConfigured(): boolean {
  const url = getGasWebAppUrl();
  return Boolean(url && /^https:\/\/script\.google\.com\/macros\/s\/.+/.test(url));
}

/**
 * Mengubah Google Drive File ID menjadi URL pratinjau PDF yang valid untuk <iframe>.
 */
export function getDrivePdfPreviewUrl(fileId: string): string {
  if (!fileId) return '';
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
}

/**
 * Mengubah Google Drive File ID menjadi URL gambar langsung via lh3.googleusercontent.com
 * untuk menghindari blokir CORS / ORB pada tag <img> di browser modern.
 */
export function getDriveImageViewUrl(fileId: string): string {
  if (!fileId) return '';
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}`;
}

/**
 * Membaca berkas lokal (File) menjadi string Base64 murni (tanpa prefix data URI).
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Gagal membaca berkas sebagai data URL.'));
        return;
      }
      const commaIndex = result.indexOf(',');
      if (commaIndex === -1) {
        reject(new Error('Format Base64 berkas tidak valid.'));
        return;
      }
      resolve(result.slice(commaIndex + 1));
    };
    reader.onerror = () => {
      reject(new Error(`Tidak dapat membaca berkas "${file.name}".`));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Mengunggah berkas ke Google Drive melalui Google Apps Script Web App.
 * Menggunakan mode simulasi aman jika VITE_GAS_WEBAPP_URL belum dikonfigurasi
 * sehingga aplikasi tetap dapat diuji coba secara penuh di lingkungan pratinjau.
 */
export async function uploadFileToDrive(
  file: File,
  folder: DriveFileFolder,
  onProgress?: (percent: number, label: string) => void
): Promise<DriveUploadResult> {
  const maxBytes = 15 * 1024 * 1024; // 15 MB batas aman payload Base64 GAS
  if (file.size > maxBytes) {
    throw new Error(`Ukuran berkas "${file.name}" melebihi batas maksimal 15 MB.`);
  }

  onProgress?.(15, `Mengonversi ${file.name} ke Base64...`);
  const base64Data = await fileToBase64(file);

  const gasUrl = getGasWebAppUrl();
  if (!gasUrl) {
    onProgress?.(60, 'Mode simulasi: Menyiapkan referensi berkas pratinjau...');
    const simulatedId = `sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const fallbackImageUrl =
      folder === 'activity_gallery'
        ? `${origin}/src/assets/images/gallery_mou_signing_1797340941374.jpg`
        : folder === 'publication_proofs'
          ? `${origin}/src/assets/images/press_archive_cover_1797340943994.jpg`
          : '';
    onProgress?.(100, 'Berkas siap (Mode Simulasi Lokal).');
    return {
      success: true,
      fileId: simulatedId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      previewUrl: '',
      imageUrl: fallbackImageUrl,
      simulated: true,
    };
  }

  onProgress?.(45, `Mengirim ${file.name} ke Google Drive Sekolah...`);

  const payload = {
    action: 'upload',
    folder,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    base64Data,
  };

  let response: Response;
  try {
    response = await fetch(gasUrl, {
      method: 'POST',
      headers: {
        // Menggunakan text/plain agar terhindar dari CORS preflight OPTIONS pada Google Apps Script
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new Error(
      `Gagal menghubungi endpoint Google Apps Script: ${
        err instanceof Error ? err.message : 'Koneksi jaringan terputus'
      }`
    );
  }

  if (!response.ok) {
    throw new Error(`Server Google Apps Script mengembalikan status HTTP ${response.status}.`);
  }

  onProgress?.(85, 'Memverifikasi izin akses publik Google Drive...');

  let json: {
    status?: string;
    fileId?: string;
    fileName?: string;
    mimeType?: string;
    error?: string;
  };
  try {
    json = await response.json();
  } catch {
    throw new Error('Respons Google Apps Script bukan JSON yang valid. Pastikan Web App di-deploy dengan akses "Anyone".');
  }

  if (json.status !== 'success' || !json.fileId) {
    throw new Error(json.error || 'Google Apps Script gagal menyimpan berkas ke Google Drive.');
  }

  onProgress?.(100, 'Berhasil diunggah ke Google Drive.');

  return {
    success: true,
    fileId: json.fileId,
    fileName: json.fileName || file.name,
    mimeType: json.mimeType || file.type,
    previewUrl: getDrivePdfPreviewUrl(json.fileId),
    imageUrl: getDriveImageViewUrl(json.fileId),
    simulated: false,
  };
}

/**
 * Menghapus berkas di Google Drive via Google Apps Script (opsional saat admin menghapus entri).
 */
export async function deleteDriveFile(fileId: string): Promise<void> {
  if (!fileId || fileId.startsWith('sim_')) return;
  const gasUrl = getGasWebAppUrl();
  if (!gasUrl) return;

  try {
    await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'delete', fileId }),
    });
  } catch (err) {
    console.warn('Gagal menghapus file fisik di Drive (non-blocking):', err);
  }
}

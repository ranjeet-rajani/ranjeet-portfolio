import type { MouseEvent } from 'react';

const RESUME_FILENAME = 'Ranjeet_Kumar_Rajani_Resume.pdf';

function isValidPdfBytes(bytes: Uint8Array): boolean {
  // Must be reasonably sized and begin with the exact ASCII header "%PDF-"
  if (bytes.byteLength < 1024) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function triggerBlobDownload(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Delay revoking the object URL so the browser finishes streaming the download
  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 10000);
}

async function fetchValidResumeBytes(): Promise<Uint8Array | null> {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

  const candidates = Array.from(
    new Set([
      `${normalizedBase}${RESUME_FILENAME}`,
      `/${RESUME_FILENAME}`,
      `${normalizedBase}assets/aistudio/Ranjeet_Kumar_Rajani_Resume_46bf29f0.pdf`,
    ])
  );

  for (const url of candidates) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) continue;
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (isValidPdfBytes(bytes)) {
        return bytes;
      }
    } catch {
      // Try next candidate URL or embedded fallback
    }
  }

  return null;
}

export async function downloadExactResumePdf(filename = RESUME_FILENAME): Promise<boolean> {
  try {
    let bytes = await fetchValidResumeBytes();

    if (!bytes) {
      // Fallback to exact bundled copy if a proxy, iframe, or subpath returns non-PDF bytes
      const { RESUME_PDF_BASE64 } = await import('../assets/resumePdfBase64');
      const fallbackBytes = decodeBase64ToBytes(RESUME_PDF_BASE64);
      if (isValidPdfBytes(fallbackBytes)) {
        bytes = fallbackBytes;
      }
    }

    if (!bytes) {
      return false;
    }

    triggerBlobDownload(bytes, filename);
    return true;
  } catch (err) {
    console.error('Failed to download resume PDF:', err);
    return false;
  }
}

export function handleResumeDownloadClick(
  e: MouseEvent<HTMLAnchorElement>,
  onComplete?: (ok: boolean) => void
): void {
  e.preventDefault();
  void downloadExactResumePdf(RESUME_FILENAME).then((ok) => {
    onComplete?.(ok);
  });
}

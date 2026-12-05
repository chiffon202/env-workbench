import JSZip from 'jszip';
import type { ProcessedProp } from '../types/prop';
import { rawImageToPngBlob } from './canvasUtils';
import { deduplicateExportFilenames, sanitizeBaseName } from './naming';

/**
 * Delay revoking download Object URLs by 3 seconds so iPadOS Safari never
 * aborts an in-flight download before the OS download sheet grabs the blob.
 */
export const SAFARI_REVOKE_DELAY_MS = 3000;

export function triggerSafeBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, SAFARI_REVOKE_DELAY_MS);
}

export async function exportSinglePropPng(prop: ProcessedProp): Promise<void> {
  const blob = await rawImageToPngBlob(prop.outputRaw);
  const fileName = `${sanitizeBaseName(prop.displayName)}.png`;
  triggerSafeBlobDownload(blob, fileName);
}

export async function exportPropsZip(
  props: ProcessedProp[],
  archiveBaseName = 'props_unity_export'
): Promise<string[]> {
  if (props.length === 0) return [];

  const zip = new JSZip();
  const uniqueFileNames = deduplicateExportFilenames(props.map((p) => p.displayName));

  // Encode sequentially to keep peak canvas memory minimal on iPadOS Safari
  for (let i = 0; i < props.length; i++) {
    const pngBlob = await rawImageToPngBlob(props[i].outputRaw);
    zip.file(uniqueFileNames[i], pngBlob, { compression: 'STORE' });
  }

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'STORE',
  });

  const safeZipName = `${sanitizeBaseName(archiveBaseName)}.zip`;
  triggerSafeBlobDownload(zipBlob, safeZipName);
  return uniqueFileNames;
}

import type { ImportMode, NamingSettings, PropNameOverride } from '../types/prop';

export function sanitizeBaseName(rawName: string): string {
  const withoutExt = rawName.trim().replace(/\.png$/i, '');
  const cleaned = withoutExt
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.length > 0 ? cleaned : 'prop';
}

export function formatBatchPatternName(
  naming: NamingSettings,
  indexZeroBased: number
): string {
  const safePrefix = sanitizeBaseName(naming.prefix || 'prop');
  const num = Math.max(0, Math.floor(naming.startIndex)) + indexZeroBased;
  const digits = Math.max(1, Math.min(6, Math.floor(naming.zeroPad)));
  const padded = String(num).padStart(digits, '0');
  return `${safePrefix}_${padded}`;
}

export function resolvePropName(
  id: string,
  originalName: string,
  indexZeroBased: number,
  mode: ImportMode,
  naming: NamingSettings,
  overrides: Record<string, PropNameOverride>
): { displayName: string; isCustomName: boolean } {
  const override = overrides[id];
  if (override?.locked && override.customName.trim().length > 0) {
    return {
      displayName: override.customName.trim(),
      isCustomName: true,
    };
  }

  if (mode === 'multi' && naming.useOriginalFilename) {
    return {
      displayName: sanitizeBaseName(originalName),
      isCustomName: false,
    };
  }

  return {
    displayName: formatBatchPatternName(naming, indexZeroBased),
    isCustomName: false,
  };
}

/**
 * Guarantees unique case-insensitive filenames for ZIP export by automatically
 * appending _2, _3, ... whenever collisions occur.
 */
export function deduplicateExportFilenames(displayNames: string[]): string[] {
  const usedLower = new Set<string>();
  const result: string[] = [];

  for (const raw of displayNames) {
    const base = sanitizeBaseName(raw);
    let candidate = base;
    let suffix = 2;

    while (usedLower.has(candidate.toLowerCase())) {
      candidate = `${base}_${suffix}`;
      suffix++;
    }

    usedLower.add(candidate.toLowerCase());
    result.push(`${candidate}.png`);
  }

  return result;
}

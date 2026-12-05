import type { RawImageData } from '../types/prop';

export const SAFE_MAX_DIMENSION = 4096;
export const SAFE_MAX_PIXELS = 4096 * 4096; // 16,777,216 (~16.7 MP)

export type DownscaleStrategy = 'full' | 'half' | 'fit4096';

export interface DecodedImageResult {
  raw: RawImageData;
  originalWidth: number;
  originalHeight: number;
  scaleFactor: number;
}

export function isOversizedForSafari(width: number, height: number): boolean {
  return (
    width > SAFE_MAX_DIMENSION ||
    height > SAFE_MAX_DIMENSION ||
    width * height > SAFE_MAX_PIXELS
  );
}

/**
 * Releases a temporary HTMLCanvasElement's backing store immediately to stay
 * well under iPadOS Safari's GPU/canvas memory cap.
 */
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Reads PNG IHDR header bytes directly without decoding the full bitmap,
 * so giant Procreate sheets (e.g. 6000x6000) can be checked before allocating memory.
 */
export async function probeImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  try {
    const headerBuf = await file.slice(0, 32).arrayBuffer();
    const view = new DataView(headerBuf);
    // PNG signature: 89 50 4E 47 0D 0A 1A 0A, IHDR chunk starts at byte 12 ("IHDR")
    if (
      headerBuf.byteLength >= 24 &&
      view.getUint32(0) === 0x89504e47 &&
      view.getUint32(4) === 0x0d0a1a0a &&
      view.getUint32(12) === 0x49484452
    ) {
      const width = view.getUint32(16);
      const height = view.getUint32(20);
      if (width > 0 && height > 0) {
        return { width, height };
      }
    }
  } catch {
    // Fallback to Image element below
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to read image dimensions for ${file.name}`));
    };
    img.src = url;
  });
}

export function computeTargetScale(
  width: number,
  height: number,
  strategy: DownscaleStrategy
): number {
  if (strategy === 'half') {
    return 0.5;
  }
  if (strategy === 'fit4096') {
    const dimScale = Math.min(SAFE_MAX_DIMENSION / width, SAFE_MAX_DIMENSION / height, 1);
    const areaScale = Math.min(Math.sqrt(SAFE_MAX_PIXELS / (width * height)), 1);
    return Math.min(dimScale, areaScale);
  }
  return 1;
}

function getSrgb2DContext(
  canvas: HTMLCanvasElement,
  willReadFrequently = false
): CanvasRenderingContext2D {
  const ctx =
    canvas.getContext('2d', {
      willReadFrequently,
      colorSpace: 'srgb',
    } as CanvasRenderingContext2DSettings) ??
    canvas.getContext('2d', { willReadFrequently });
  if (!ctx) {
    throw new Error('2D canvas context is unavailable in this browser.');
  }
  return ctx;
}

export async function decodeFileToRawImage(
  file: File,
  strategy: DownscaleStrategy = 'full'
): Promise<DecodedImageResult> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Failed to decode image: ${file.name}`));
      el.src = url;
    });

    const originalWidth = img.naturalWidth;
    const originalHeight = img.naturalHeight;
    const scaleFactor = computeTargetScale(originalWidth, originalHeight, strategy);
    const targetW = Math.max(1, Math.round(originalWidth * scaleFactor));
    const targetH = Math.max(1, Math.round(originalHeight * scaleFactor));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    try {
      const ctx = getSrgb2DContext(canvas, true);
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.imageSmoothingEnabled = scaleFactor < 1;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const imageData = ctx.getImageData(0, 0, targetW, targetH);
      return {
        raw: {
          width: targetW,
          height: targetH,
          data: new Uint8ClampedArray(imageData.data),
        },
        originalWidth,
        originalHeight,
        scaleFactor,
      };
    } finally {
      releaseCanvas(canvas);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function rawImageToPngBlob(raw: RawImageData): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = raw.width;
  canvas.height = raw.height;
  try {
    const ctx = getSrgb2DContext(canvas, false);
    const clamped = new Uint8ClampedArray(raw.data.length);
    clamped.set(raw.data);
    const imgData = new ImageData(clamped, raw.width, raw.height);
    ctx.putImageData(imgData, 0, 0);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to encode lossless PNG blob.'));
          }
        },
        'image/png'
      );
    });
  } finally {
    releaseCanvas(canvas);
  }
}

export async function rawImageToObjectUrl(raw: RawImageData): Promise<string> {
  const blob = await rawImageToPngBlob(raw);
  return URL.createObjectURL(blob);
}

export function stripPngExtension(fileName: string): string {
  return fileName.replace(/\.png$/i, '');
}

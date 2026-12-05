export type ImportMode = 'multi' | 'sheet';
export type WorkspaceView = 'sheet' | 'inspector';
export type Language = 'en' | 'th';
export type HorizontalCenterMode = 'bbox' | 'bottom-band';
export type CanvasSizingMode = 'tight' | 'uniform-auto' | 'uniform-custom';
export type PreviewBackground = 'checker' | 'dark' | 'light';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Plain RGBA pixel buffer independent of browser ImageData constructor
 * so the image engine runs identically in both Browser and Vitest/Node.
 */
export interface RawImageData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface SliceBox {
  id: string;
  rect: Rect;
  /** Connected-component IDs from rawLabelMap owned by this slice (multiple if manually merged). */
  componentIds: number[];
  deleted: boolean;
}

export interface SlicerResult {
  boxes: SliceBox[];
  /** Per-pixel component ID (0 = background / below threshold, >=1 = component ID). */
  rawLabelMap: Int32Array;
  width: number;
  height: number;
}

export interface ProcessingSettings {
  alphaThreshold: number;
  eraseBelowThreshold: boolean;
  gapMergeRadius: number;
  minSliceSize: number;
  paddingSide: number;
  paddingTop: number;
  paddingBottom: number;
  horizontalCenterMode: HorizontalCenterMode;
  bottomBandRatio: number;
  canvasSizingMode: CanvasSizingMode;
  customCanvasWidth: number;
  customCanvasHeight: number;
  multipleOf4: boolean;
}

export interface NamingSettings {
  useOriginalFilename: boolean;
  prefix: string;
  startIndex: number;
  zeroPad: number;
}

export interface SheetAsset {
  fileName: string;
  originalWidth: number;
  originalHeight: number;
  scaleFactor: number;
  raw: RawImageData;
  previewUrl: string;
}

export interface MultiFileAsset {
  id: string;
  fileName: string;
  baseName: string;
  originalWidth: number;
  originalHeight: number;
  scaleFactor: number;
  raw: RawImageData;
  deleted: boolean;
}

export interface PropNameOverride {
  customName: string;
  locked: boolean;
}

export interface TrimmedPropData {
  id: string;
  originalName: string;
  trimmed: RawImageData;
  trimRect: Rect;
  trimWidth: number;
  trimHeight: number;
  pivotOffsetX: number;
  /** Symmetric width around pivotOffsetX plus side padding (used for Uniform Auto Max Size). */
  baseWidth: number;
  /** trimHeight + padTop + padBottom. */
  baseHeight: number;
  isEmpty: boolean;
}

export interface ProcessedPropMetrics {
  trimWidth: number;
  trimHeight: number;
  pivotOffsetX: number;
  baseWidth: number;
  baseHeight: number;
  outputWidth: number;
  outputHeight: number;
  drawX: number;
  drawY: number;
  effectivePaddingBottom: number;
  groundLineY: number;
  pivotX: number;
  pivotY: number;
  unityPivotX: number;
  unityPivotY: number;
  contentBBox: Rect;
  isOverflowing: boolean;
  isEmpty: boolean;
}

export interface ProcessedProp {
  id: string;
  originalName: string;
  displayName: string;
  isCustomName: boolean;
  metrics: ProcessedPropMetrics;
  outputRaw: RawImageData;
  previewUrl: string;
}

export interface HighResWarningPayload {
  mode: ImportMode;
  files: File[];
  oversizedFiles: Array<{
    name: string;
    width: number;
    height: number;
    megapixels: number;
  }>;
}

export const DEFAULT_PROCESSING_SETTINGS: ProcessingSettings = {
  alphaThreshold: 12,
  eraseBelowThreshold: false,
  gapMergeRadius: 6,
  minSliceSize: 24,
  paddingSide: 8,
  paddingTop: 8,
  paddingBottom: 0,
  horizontalCenterMode: 'bbox',
  bottomBandRatio: 0.15,
  canvasSizingMode: 'tight',
  customCanvasWidth: 512,
  customCanvasHeight: 512,
  multipleOf4: false,
};

export const DEFAULT_NAMING_SETTINGS: NamingSettings = {
  useOriginalFilename: true,
  prefix: 'prop',
  startIndex: 1,
  zeroPad: 2,
};

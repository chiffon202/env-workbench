import type {
  ProcessedPropMetrics,
  ProcessingSettings,
  RawImageData,
  TrimmedPropData,
} from '../types/prop';

/**
 * Step 1 of the alignment pipeline:
 * Trims transparent margins using alphaThreshold, optionally hard-clips sub-threshold
 * pixels (OFF by default), computes Horizontal Center (BBox or Bottom-Band 15%),
 * and calculates the pivot-compensated symmetric baseWidth & baseHeight.
 */
export function trimAndMeasureProp(
  id: string,
  originalName: string,
  raw: RawImageData,
  settings: ProcessingSettings
): TrimmedPropData {
  const { width, height, data } = raw;
  const threshold = settings.alphaThreshold;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const rowOff = y * width * 4;
    for (let x = 0; x < width; x++) {
      if (data[rowOff + x * 4 + 3] >= threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return {
      id,
      originalName,
      trimmed: { width: 1, height: 1, data: new Uint8ClampedArray(4) },
      trimRect: { x: 0, y: 0, width: 0, height: 0 },
      trimWidth: 0,
      trimHeight: 0,
      pivotOffsetX: 0,
      baseWidth: Math.max(1, settings.paddingSide * 2),
      baseHeight: Math.max(1, settings.paddingTop + settings.paddingBottom),
      isEmpty: true,
    };
  }

  const trimWidth = maxX - minX + 1;
  const trimHeight = maxY - minY + 1;
  const trimmedData = new Uint8ClampedArray(trimWidth * trimHeight * 4);

  for (let y = 0; y < trimHeight; y++) {
    const srcRow = ((minY + y) * width + minX) * 4;
    const dstRow = y * trimWidth * 4;
    if (!settings.eraseBelowThreshold) {
      // Preserve full original RGBA including soft hand-painted anti-alias strokes
      trimmedData.set(data.subarray(srcRow, srcRow + trimWidth * 4), dstRow);
    } else {
      // Hard-clip pixels below alphaThreshold to completely transparent
      for (let x = 0; x < trimWidth; x++) {
        const sOff = srcRow + x * 4;
        const alpha = data[sOff + 3];
        if (alpha >= threshold) {
          const dOff = dstRow + x * 4;
          trimmedData[dOff] = data[sOff];
          trimmedData[dOff + 1] = data[sOff + 1];
          trimmedData[dOff + 2] = data[sOff + 2];
          trimmedData[dOff + 3] = alpha;
        }
      }
    }
  }

  // Horizontal center calculation
  let pivotOffsetX = trimWidth / 2;

  if (settings.horizontalCenterMode === 'bottom-band') {
    const bandHeight = Math.max(1, Math.ceil(trimHeight * settings.bottomBandRatio));
    const bandStartY = Math.max(0, trimHeight - bandHeight);
    let bandMinX = trimWidth;
    let bandMaxX = -1;

    for (let y = bandStartY; y < trimHeight; y++) {
      const rowOff = y * trimWidth * 4;
      for (let x = 0; x < trimWidth; x++) {
        if (trimmedData[rowOff + x * 4 + 3] >= threshold) {
          if (x < bandMinX) bandMinX = x;
          if (x > bandMaxX) bandMaxX = x;
        }
      }
    }

    if (bandMaxX >= bandMinX) {
      pivotOffsetX = (bandMinX + bandMaxX + 1) / 2;
    }
  }

  // Symmetric compensation around pivotOffsetX so Unity Pivot X = 0.5 lands directly on pivotOffsetX
  const distLeft = pivotOffsetX;
  const distRight = trimWidth - pivotOffsetX;
  const halfWidth = Math.ceil(Math.max(distLeft, distRight)) + Math.max(0, Math.round(settings.paddingSide));
  const baseWidth = Math.max(1, halfWidth * 2);
  const baseHeight = Math.max(
    1,
    trimHeight + Math.max(0, Math.round(settings.paddingTop)) + Math.max(0, Math.round(settings.paddingBottom))
  );

  return {
    id,
    originalName,
    trimmed: { width: trimWidth, height: trimHeight, data: trimmedData },
    trimRect: { x: minX, y: minY, width: trimWidth, height: trimHeight },
    trimWidth,
    trimHeight,
    pivotOffsetX,
    baseWidth,
    baseHeight,
    isEmpty: false,
  };
}

/**
 * Computes Uniform Canvas Auto Max Size across all active props.
 * Uses each prop's pivot-compensated symmetric baseWidth (NOT raw trimWidth)
 * so leaning props centered with Bottom-Band Center are never clipped.
 */
export function computeUniformAutoSize(
  items: TrimmedPropData[]
): { maxBaseWidth: number; maxBaseHeight: number } {
  let maxBaseWidth = 1;
  let maxBaseHeight = 1;

  for (const item of items) {
    if (item.isEmpty) continue;
    if (item.baseWidth > maxBaseWidth) maxBaseWidth = item.baseWidth;
    if (item.baseHeight > maxBaseHeight) maxBaseHeight = item.baseHeight;
  }

  return { maxBaseWidth, maxBaseHeight };
}

export function roundUpMultipleOf4(value: number): number {
  const v = Math.max(1, Math.ceil(value));
  return Math.ceil(v / 4) * 4;
}

/**
 * Step 2 of the alignment pipeline:
 * Places the trimmed prop onto its final Tight or Uniform Canvas with Unity Bottom-Center Pivot.
 * - Multiple-of-4 horizontal extra pixels are split evenly left/right around outputWidth / 2
 * - Multiple-of-4 vertical extra pixels are added STRICTLY to the TOP edge,
 *   never changing effectivePaddingBottom (keeping Bottom Padding = 0 flush on the ground).
 */
export function alignAndRenderProp(
  item: TrimmedPropData,
  settings: ProcessingSettings,
  uniformAutoSize?: { maxBaseWidth: number; maxBaseHeight: number }
): { metrics: ProcessedPropMetrics; outputRaw: RawImageData } {
  const padBottom = Math.max(0, Math.round(settings.paddingBottom));

  let rawTargetW: number;
  let rawTargetH: number;

  if (settings.canvasSizingMode === 'uniform-auto' && uniformAutoSize) {
    rawTargetW = uniformAutoSize.maxBaseWidth;
    rawTargetH = uniformAutoSize.maxBaseHeight;
  } else if (settings.canvasSizingMode === 'uniform-custom') {
    rawTargetW = Math.max(1, Math.round(settings.customCanvasWidth));
    rawTargetH = Math.max(1, Math.round(settings.customCanvasHeight));
  } else {
    rawTargetW = item.baseWidth;
    rawTargetH = item.baseHeight;
  }

  const outputWidth = settings.multipleOf4 ? roundUpMultipleOf4(rawTargetW) : Math.max(1, Math.ceil(rawTargetW));
  const outputHeight = settings.multipleOf4 ? roundUpMultipleOf4(rawTargetH) : Math.max(1, Math.ceil(rawTargetH));

  // Center pivotOffsetX at outputWidth / 2 (splits any horizontal Multiple-of-4 extra pixels L/R)
  const drawX = Math.round(outputWidth / 2 - item.pivotOffsetX);
  // Anchor bottom of artwork to outputHeight - padBottom (vertical Multiple-of-4 extra pixels go strictly to TOP)
  const drawY = outputHeight - padBottom - item.trimHeight;

  const isOverflowing =
    !item.isEmpty &&
    (drawX < 0 ||
      drawX + item.trimWidth > outputWidth ||
      drawY < 0 ||
      drawY + item.trimHeight > outputHeight);

  const outData = new Uint8ClampedArray(outputWidth * outputHeight * 4);

  if (!item.isEmpty) {
    const src = item.trimmed.data;
    const srcW = item.trimWidth;
    const srcH = item.trimHeight;

    const copyStartY = Math.max(0, -drawY);
    const copyEndY = Math.min(srcH, outputHeight - drawY);
    const copyStartX = Math.max(0, -drawX);
    const copyEndX = Math.min(srcW, outputWidth - drawX);

    if (copyEndX > copyStartX && copyEndY > copyStartY) {
      const spanBytes = (copyEndX - copyStartX) * 4;
      for (let sy = copyStartY; sy < copyEndY; sy++) {
        const dy = drawY + sy;
        const srcOff = (sy * srcW + copyStartX) * 4;
        const dstOff = (dy * outputWidth + (drawX + copyStartX)) * 4;
        outData.set(src.subarray(srcOff, srcOff + spanBytes), dstOff);
      }
    }
  }

  const groundLineY = outputHeight - padBottom;
  const pivotX = outputWidth / 2;
  const pivotY = groundLineY;

  const metrics: ProcessedPropMetrics = {
    trimWidth: item.trimWidth,
    trimHeight: item.trimHeight,
    pivotOffsetX: item.pivotOffsetX,
    baseWidth: item.baseWidth,
    baseHeight: item.baseHeight,
    outputWidth,
    outputHeight,
    drawX,
    drawY,
    effectivePaddingBottom: padBottom,
    groundLineY,
    pivotX,
    pivotY,
    unityPivotX: 0.5,
    unityPivotY: outputHeight > 0 ? padBottom / outputHeight : 0,
    contentBBox: {
      x: drawX,
      y: drawY,
      width: item.trimWidth,
      height: item.trimHeight,
    },
    isOverflowing,
    isEmpty: item.isEmpty,
  };

  return {
    metrics,
    outputRaw: {
      width: outputWidth,
      height: outputHeight,
      data: outData,
    },
  };
}

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NAMING_SETTINGS,
  DEFAULT_PROCESSING_SETTINGS,
  type RawImageData,
  type SliceBox,
} from '../../types/prop';
import {
  detectSheetSlices,
  extractSliceWithComponentMask,
  mergeSliceBoxes,
  sortBoxesRowMajor,
} from '../slicer';
import {
  alignAndRenderProp,
  computeUniformAutoSize,
  trimAndMeasureProp,
} from '../processor';
import {
  deduplicateExportFilenames,
  resolvePropName,
} from '../naming';

function createBlankImage(width: number, height: number): RawImageData {
  return {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
  };
}

function fillRect(
  img: RawImageData,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  g: number,
  b: number,
  a: number
): void {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      if (px < 0 || px >= img.width || py < 0 || py >= img.height) continue;
      const off = (py * img.width + px) * 4;
      img.data[off] = r;
      img.data[off + 1] = g;
      img.data[off + 2] = b;
      img.data[off + 3] = a;
    }
  }
}

function getAlpha(img: RawImageData, x: number, y: number): number {
  return img.data[(y * img.width + x) * 4 + 3];
}

describe('2.5D Prop Slicer & Aligner Engine', () => {
  it('merges nearby strokes via Gap Merge Radius without inflating bounding box', () => {
    const sheet = createBlankImage(120, 80);
    // Main trunk: x 10..29, y 20..59
    fillRect(sheet, 10, 20, 20, 40, 120, 80, 40, 255);
    // Floating leaf 6px to the right: x 36..45, y 20..29
    fillRect(sheet, 36, 20, 10, 10, 40, 180, 60, 255);

    // With radius 2 -> separate (leaf is 10x10, passes minSize 8)
    const splitRes = detectSheetSlices(sheet, 12, 2, 8);
    expect(splitRes.boxes).toHaveLength(2);

    // With radius 8 -> merged into 1 prop with exact non-dilated bounds [10..45, 20..59]
    const mergedRes = detectSheetSlices(sheet, 12, 8, 8);
    expect(mergedRes.boxes).toHaveLength(1);
    expect(mergedRes.boxes[0].rect).toEqual({
      x: 10,
      y: 20,
      width: 36,
      height: 40,
    });
  });

  it('sorts hand-painted staggered rows in Y-overlap row-major order', () => {
    const boxes: SliceBox[] = [
      // Row 2 right
      { id: 'r2c2', rect: { x: 200, y: 140, width: 40, height: 50 }, componentIds: [1], deleted: false },
      // Row 1 right (slightly lower Y than row 1 left)
      { id: 'r1c3', rect: { x: 220, y: 32, width: 40, height: 50 }, componentIds: [2], deleted: false },
      // Row 1 left
      { id: 'r1c1', rect: { x: 15, y: 20, width: 40, height: 55 }, componentIds: [3], deleted: false },
      // Row 2 left (slightly higher Y than row 2 right)
      { id: 'r2c1', rect: { x: 20, y: 128, width: 45, height: 55 }, componentIds: [4], deleted: false },
      // Row 1 middle (slightly higher Y than row 1 left)
      { id: 'r1c2', rect: { x: 110, y: 12, width: 45, height: 60 }, componentIds: [5], deleted: false },
    ];

    const sorted = sortBoxesRowMajor(boxes);
    expect(sorted.map((b) => b.id)).toEqual(['r1c1', 'r1c2', 'r1c3', 'r2c1', 'r2c2']);
  });

  it('masks out overlapping foreign components while preserving main prop anti-alias fringe', () => {
    const sheet = createBlankImage(100, 100);

    // Leaning tree (L-shape): trunk at x 10..19, y 10..79; overhanging branch at x 20..69, y 10..19
    fillRect(sheet, 10, 10, 10, 70, 50, 140, 60, 255);
    fillRect(sheet, 20, 10, 50, 10, 50, 140, 60, 255);
    // Soft anti-alias fringe (alpha = 6 < threshold 12) right below the tree's branch (y = 20)
    fillRect(sheet, 20, 20, 40, 1, 50, 140, 60, 6);

    // Independent rock tucked underneath the tree's branch inside the tree's bounding box: x 45..64, y 55..74
    fillRect(sheet, 45, 55, 20, 20, 130, 130, 130, 255);
    // Soft anti-alias halo (alpha = 6 < threshold 12) around the rock at y = 54
    fillRect(sheet, 45, 54, 20, 1, 130, 130, 130, 6);

    const sliced = detectSheetSlices(sheet, 12, 0, 10);
    expect(sliced.boxes).toHaveLength(2);

    // Identify the larger box (leaning tree)
    const treeBox = sliced.boxes.find((b) => b.rect.width === 60)!;
    expect(treeBox).toBeDefined();

    const extractedTree = extractSliceWithComponentMask(sheet, sliced.rawLabelMap, treeBox);

    // Tree's own solid pixel at local (0, 0) [sheet (10,10)] is preserved
    expect(getAlpha(extractedTree, 0, 0)).toBe(255);
    // Tree's soft anti-alias fringe at local (15, 10) [sheet (25,20)] is preserved!
    expect(getAlpha(extractedTree, 15, 10)).toBe(6);

    // Foreign rock solid pixel at local (40, 50) [sheet (50,60)] is masked out!
    expect(getAlpha(extractedTree, 40, 50)).toBe(0);
    // Foreign rock soft anti-alias halo at local (40, 44) [sheet (50,54)] is masked out!
    expect(getAlpha(extractedTree, 40, 44)).toBe(0);
  });

  it('supports manual merging of separate SliceBoxes', () => {
    const boxes: SliceBox[] = [
      { id: 'a', rect: { x: 10, y: 10, width: 20, height: 20 }, componentIds: [1], deleted: false },
      { id: 'b', rect: { x: 40, y: 15, width: 15, height: 25 }, componentIds: [2], deleted: false },
      { id: 'c', rect: { x: 100, y: 10, width: 20, height: 20 }, componentIds: [3], deleted: false },
    ];
    const merged = mergeSliceBoxes(boxes, new Set(['a', 'b']));
    expect(merged).toHaveLength(2);
    expect(merged[0].rect).toEqual({ x: 10, y: 10, width: 45, height: 30 });
    expect(merged[0].componentIds).toEqual([1, 2]);
  });

  it('keeps Erase Below Threshold OFF by default and hard-clips when ON', () => {
    const img = createBlankImage(20, 20);
    // Solid core x 5..14, y 5..14
    fillRect(img, 5, 5, 10, 10, 200, 100, 50, 255);
    // Low-alpha dust inside bounding box corner (at x=5, y=5 overwrite? No, put hollow corner)
    fillRect(img, 5, 5, 2, 2, 200, 100, 50, 5);

    expect(DEFAULT_PROCESSING_SETTINGS.eraseBelowThreshold).toBe(false);

    const keepSoft = trimAndMeasureProp('1', 'a', img, {
      ...DEFAULT_PROCESSING_SETTINGS,
      alphaThreshold: 12,
      eraseBelowThreshold: false,
    });
    expect(getAlpha(keepSoft.trimmed, 0, 0)).toBe(5);

    const hardClip = trimAndMeasureProp('1', 'a', img, {
      ...DEFAULT_PROCESSING_SETTINGS,
      alphaThreshold: 12,
      eraseBelowThreshold: true,
    });
    expect(getAlpha(hardClip.trimmed, 0, 0)).toBe(0);
  });

  it('computes Uniform Auto Max Size from symmetric Bottom-Band baseWidth so leaning props never clip', () => {
    // Leaning tree: trunk on left (x 0..9, y 0..39), canopy reaching far right (x 0..49, y 0..19)
    const leaningTree = createBlankImage(60, 50);
    fillRect(leaningTree, 5, 5, 10, 40, 110, 70, 30, 255); // trunk x 5..14, y 5..44
    fillRect(leaningTree, 5, 5, 50, 20, 40, 160, 50, 255); // canopy x 5..54, y 5..24

    // Compact wide bush (wider raw trimWidth=52, symmetric)
    const bush = createBlankImage(60, 30);
    fillRect(bush, 2, 5, 52, 20, 40, 140, 60, 255);

    const settings = {
      ...DEFAULT_PROCESSING_SETTINGS,
      paddingSide: 8,
      paddingTop: 8,
      paddingBottom: 0,
      horizontalCenterMode: 'bottom-band' as const,
      canvasSizingMode: 'uniform-auto' as const,
    };

    const mTree = trimAndMeasureProp('tree', 'tree', leaningTree, settings);
    const mBush = trimAndMeasureProp('bush', 'bush', bush, settings);

    // Tree trunk is x 0..9 in trimmed space -> pivotOffsetX = 5, distRight = 45 -> baseWidth = (45 + 8) * 2 = 106
    expect(mTree.trimWidth).toBe(50);
    expect(mTree.pivotOffsetX).toBe(5);
    expect(mTree.baseWidth).toBe(106);

    // Bush raw trimWidth is 52 (larger than tree's 50!), symmetric -> baseWidth = (26 + 8) * 2 = 68
    expect(mBush.trimWidth).toBe(52);
    expect(mBush.baseWidth).toBe(68);

    // Uniform Auto Max Size MUST use max(baseWidth) = 106 (not max(trimWidth) = 52)
    const uniformSize = computeUniformAutoSize([mTree, mBush]);
    expect(uniformSize.maxBaseWidth).toBe(106);

    const renderedTree = alignAndRenderProp(mTree, settings, uniformSize);
    expect(renderedTree.metrics.outputWidth).toBe(106);
    expect(renderedTree.metrics.isOverflowing).toBe(false);
    // Rightmost canopy pixel at trimmed x=49 sits at drawX + 49 = (53 - 5) + 49 = 97 (< 106)
    expect(getAlpha(renderedTree.outputRaw, renderedTree.metrics.drawX + 49, renderedTree.metrics.drawY)).toBe(255);
  });

  it('adds Multiple-of-4 vertical padding strictly to TOP edge (keeping Bottom Padding = 0 flush)', () => {
    const img = createBlankImage(40, 40);
    // 25x25 square
    fillRect(img, 5, 5, 25, 25, 255, 0, 0, 255);

    const settings = {
      ...DEFAULT_PROCESSING_SETTINGS,
      paddingSide: 8,
      paddingTop: 8,
      paddingBottom: 0,
      canvasSizingMode: 'tight' as const,
      multipleOf4: true,
    };

    const measured = trimAndMeasureProp('p1', 'p1', img, settings);
    // baseHeight = 25 + 8 + 0 = 33 -> Multiple of 4 = 36 (+3px must go strictly to TOP!)
    // baseWidth = ceil(12.5 + 8) * 2 = 42 -> Multiple of 4 = 44 (+2px split 1 left, 1 right)
    expect(measured.baseHeight).toBe(33);
    expect(measured.baseWidth).toBe(42);

    const { metrics, outputRaw } = alignAndRenderProp(measured, settings);
    expect(metrics.outputWidth).toBe(44);
    expect(metrics.outputHeight).toBe(36);
    expect(metrics.outputWidth % 4).toBe(0);
    expect(metrics.outputHeight % 4).toBe(0);

    // Vertical: drawY = 36 - 0 - 25 = 11 (top padding became 8 + 3 = 11, bottom remained 0!)
    expect(metrics.drawY).toBe(11);
    expect(metrics.effectivePaddingBottom).toBe(0);
    expect(metrics.groundLineY).toBe(36);
    expect(metrics.unityPivotY).toBe(0);
    // Bottom-most row of output image (y = 35) has artwork pixel flush to ground!
    expect(getAlpha(outputRaw, metrics.drawX, 35)).toBe(255);
    // Top-most row (y = 10) is transparent top padding
    expect(getAlpha(outputRaw, metrics.drawX, 10)).toBe(0);

    // Horizontal: drawX = round(44/2 - 12.5) = round(9.5) = 10 -> 10px left, 9px right (centered around 22)
    expect(metrics.drawX).toBe(10);
  });

  it('deduplicates ZIP export filenames and respects locked custom names', () => {
    const deduped = deduplicateExportFilenames(['rock', 'rock', 'Rock', 'rock_2', '  ']);
    expect(deduped).toEqual(['rock.png', 'rock_2.png', 'Rock_3.png', 'rock_2_2.png', 'prop.png']);

    const resolvedLocked = resolvePropName(
      'p1',
      'orig_rock',
      0,
      'sheet',
      { ...DEFAULT_NAMING_SETTINGS, prefix: 'boat_prop' },
      { p1: { customName: 'hero_pillar', locked: true } }
    );
    expect(resolvedLocked).toEqual({ displayName: 'hero_pillar', isCustomName: true });

    const resolvedPattern = resolvePropName(
      'p2',
      'orig_rock',
      1,
      'sheet',
      { ...DEFAULT_NAMING_SETTINGS, prefix: 'boat_prop', startIndex: 1, zeroPad: 2 },
      {}
    );
    expect(resolvedPattern).toEqual({ displayName: 'boat_prop_02', isCustomName: false });
  });
});

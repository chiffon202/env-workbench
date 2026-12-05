import type { RawImageData, SliceBox, SlicerResult } from '../types/prop';

const INF_DIST = 1_000_000_000;

/**
 * Exact 1D squared Euclidean Distance Transform (Felzenszwalb-Huttenlocher).
 * Runs in strict O(n) time using reusable scratch arrays.
 */
function edt1d(
  f: Int32Array,
  n: number,
  out: Int32Array,
  v: Int32Array,
  z: Float64Array
): void {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;

  for (let q = 1; q < n; q++) {
    const fq = f[q];
    if (fq >= INF_DIST) continue;

    let s = ((fq + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = ((fq + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }

  let j = 0;
  for (let q = 0; q < n; q++) {
    while (z[j + 1] < q) {
      j++;
    }
    const dx = q - v[j];
    const fv = f[v[j]];
    out[q] = fv >= INF_DIST ? INF_DIST : dx * dx + fv;
  }
}

/**
 * Exact O(W * H) circular morphological dilation via 2D squared Euclidean Distance Transform.
 * Keeps runtime constant regardless of gapMergeRadius (0..80px+).
 */
function buildDilatedMask(
  fgMask: Uint8Array,
  width: number,
  height: number,
  radius: number
): Uint8Array {
  if (radius <= 0) {
    return new Uint8Array(fgMask);
  }

  const total = width * height;
  const colSq = new Int32Array(total);
  const maxStep = width + height + 1;

  // Pass 1: exact vertical distance squared per column (two linear sweeps)
  for (let x = 0; x < width; x++) {
    let d = maxStep;
    for (let y = 0; y < height; y++) {
      const idx = y * width + x;
      if (fgMask[idx] === 1) {
        d = 0;
      } else if (d < maxStep) {
        d++;
      }
      colSq[idx] = d;
    }

    d = maxStep;
    for (let y = height - 1; y >= 0; y--) {
      const idx = y * width + x;
      if (fgMask[idx] === 1) {
        d = 0;
      } else if (d < maxStep) {
        d++;
      }
      const best = d < colSq[idx] ? d : colSq[idx];
      colSq[idx] = best >= maxStep ? INF_DIST : best * best;
    }
  }

  // Pass 2: exact horizontal 1D squared EDT per row
  const radiusSq = radius * radius;
  const dilated = new Uint8Array(total);
  const rowIn = new Int32Array(width);
  const rowOut = new Int32Array(width);
  const v = new Int32Array(width);
  const z = new Float64Array(width + 1);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    let hasFinite = false;
    for (let x = 0; x < width; x++) {
      const val = colSq[rowOffset + x];
      rowIn[x] = val;
      if (val < INF_DIST) hasFinite = true;
    }
    if (!hasFinite) continue;

    // Ensure v[0] starts at the first finite entry to keep parabola math finite
    let firstFinite = 0;
    while (firstFinite < width && rowIn[firstFinite] >= INF_DIST) {
      firstFinite++;
    }
    if (firstFinite === width) continue;

    if (firstFinite === 0) {
      edt1d(rowIn, width, rowOut, v, z);
    } else {
      // Shift slice starting at firstFinite
      const sliceLen = width - firstFinite;
      const subIn = rowIn.subarray(firstFinite);
      const subOut = rowOut.subarray(firstFinite);
      edt1d(subIn, sliceLen, subOut, v, z);
      const anchorVal = rowIn[firstFinite];
      for (let x = 0; x < firstFinite; x++) {
        const dx = firstFinite - x;
        rowOut[x] = dx * dx + anchorVal;
      }
    }

    for (let x = 0; x < width; x++) {
      if (rowOut[x] <= radiusSq) {
        dilated[rowOffset + x] = 1;
      }
    }
  }

  return dilated;
}

/**
 * Y-Overlap Row-Major Sorting:
 * Hand-painted props on a sheet rarely sit on exact pixel rows.
 * Groups boxes whose vertical bands overlap and whose centers stay close to the
 * row's average center, then sorts left-to-right within each row and top-to-bottom across rows.
 */
export function sortBoxesRowMajor(boxes: SliceBox[]): SliceBox[] {
  if (boxes.length <= 1) return [...boxes];

  const byCenterY = [...boxes].sort((a, b) => {
    const cyA = a.rect.y + a.rect.height / 2;
    const cyB = b.rect.y + b.rect.height / 2;
    if (cyA !== cyB) return cyA - cyB;
    return a.rect.x - b.rect.x;
  });

  interface RowGroup {
    items: SliceBox[];
    sumCy: number;
    sumTop: number;
    sumBottom: number;
    sumHeight: number;
  }

  const rows: RowGroup[] = [];

  for (const box of byCenterY) {
    const top = box.rect.y;
    const bottom = box.rect.y + box.rect.height;
    const cy = top + box.rect.height / 2;

    let bestRow: RowGroup | null = null;
    let bestScore = Infinity;

    for (const row of rows) {
      const count = row.items.length;
      const avgTop = row.sumTop / count;
      const avgBottom = row.sumBottom / count;
      const avgCy = row.sumCy / count;
      const avgHeight = row.sumHeight / count;

      const overlap = Math.min(bottom, avgBottom) - Math.max(top, avgTop);
      const centerDelta = Math.abs(cy - avgCy);
      const maxTolerance = Math.max(avgHeight, box.rect.height) * 0.5;

      if (overlap > 0 && centerDelta <= maxTolerance && centerDelta < bestScore) {
        bestScore = centerDelta;
        bestRow = row;
      }
    }

    if (bestRow) {
      bestRow.items.push(box);
      bestRow.sumCy += cy;
      bestRow.sumTop += top;
      bestRow.sumBottom += bottom;
      bestRow.sumHeight += box.rect.height;
    } else {
      rows.push({
        items: [box],
        sumCy: cy,
        sumTop: top,
        sumBottom: bottom,
        sumHeight: box.rect.height,
      });
    }
  }

  rows.sort((a, b) => a.sumCy / a.items.length - b.sumCy / b.items.length);

  const result: SliceBox[] = [];
  for (const row of rows) {
    row.items.sort((a, b) => {
      if (a.rect.x !== b.rect.x) return a.rect.x - b.rect.x;
      return a.rect.y - b.rect.y;
    });
    result.push(...row.items);
  }

  return result;
}

/**
 * Detects independent props on a transparent PNG sheet.
 * - Uses O(W*H) exact circular dilation for Gap Merge Radius
 * - Computes tight bounding boxes STRICTLY from original (non-dilated) foreground pixels
 * - Stores rawLabelMap for component-masked cropping when bounding boxes overlap
 * - Sorts results in Y-overlap row-major order
 */
export function detectSheetSlices(
  raw: RawImageData,
  alphaThreshold: number,
  gapMergeRadius: number,
  minSliceSize: number
): SlicerResult {
  const { width, height, data } = raw;
  const total = width * height;
  const fgMask = new Uint8Array(total);

  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] >= alphaThreshold) {
      fgMask[i] = 1;
    }
  }

  // Dilated mask is mutated in-place (1 -> 2 when visited) to save memory on iPadOS
  const dilated = buildDilatedMask(fgMask, width, height, Math.max(0, Math.round(gapMergeRadius)));
  const rawLabelMap = new Int32Array(total);
  const queue = new Int32Array(total);
  const detected: SliceBox[] = [];
  let nextCompId = 1;

  // 8-connected neighbor offsets
  const dx = [-1, 0, 1, -1, 1, -1, 0, 1];
  const dy = [-1, -1, -1, 0, 0, 1, 1, 1];

  for (let startIdx = 0; startIdx < total; startIdx++) {
    if (dilated[startIdx] !== 1) continue;

    let head = 0;
    let tail = 0;
    queue[tail++] = startIdx;
    dilated[startIdx] = 2;

    const compId = nextCompId++;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    while (head < tail) {
      const curr = queue[head++];
      const cy = Math.floor(curr / width);
      const cx = curr - cy * width;

      if (fgMask[curr] === 1) {
        rawLabelMap[curr] = compId;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
      }

      for (let d = 0; d < 8; d++) {
        const nx = cx + dx[d];
        const ny = cy + dy[d];
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const nIdx = ny * width + nx;
        if (dilated[nIdx] === 1) {
          dilated[nIdx] = 2;
          queue[tail++] = nIdx;
        }
      }
    }

    if (maxX < minX || maxY < minY) continue;

    const boxW = maxX - minX + 1;
    const boxH = maxY - minY + 1;

    if (Math.max(boxW, boxH) < minSliceSize) {
      // Clear tiny filtered dust from label map so it doesn't act as a foreign component
      for (let y = minY; y <= maxY; y++) {
        const rowOff = y * width;
        for (let x = minX; x <= maxX; x++) {
          if (rawLabelMap[rowOff + x] === compId) {
            rawLabelMap[rowOff + x] = 0;
          }
        }
      }
      continue;
    }

    detected.push({
      id: `slice-${compId}`,
      rect: { x: minX, y: minY, width: boxW, height: boxH },
      componentIds: [compId],
      deleted: false,
    });
  }

  return {
    boxes: sortBoxesRowMajor(detected),
    rawLabelMap,
    width,
    height,
  };
}

/**
 * Merges two or more selected SliceBoxes into a single combined SliceBox,
 * unioning both their bounding rectangles and their owned component IDs.
 */
export function mergeSliceBoxes(boxes: SliceBox[], selectedIds: Set<string>): SliceBox[] {
  const toMerge = boxes.filter((b) => !b.deleted && selectedIds.has(b.id));
  if (toMerge.length < 2) return boxes;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const mergedCompIds = new Set<number>();

  for (const box of toMerge) {
    minX = Math.min(minX, box.rect.x);
    minY = Math.min(minY, box.rect.y);
    maxX = Math.max(maxX, box.rect.x + box.rect.width);
    maxY = Math.max(maxY, box.rect.y + box.rect.height);
    for (const cid of box.componentIds) {
      mergedCompIds.add(cid);
    }
  }

  const mergedBox: SliceBox = {
    id: `slice-merged-${Array.from(mergedCompIds).sort((a, b) => a - b).join('_')}`,
    rect: {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    },
    componentIds: Array.from(mergedCompIds),
    deleted: false,
  };

  const remaining = boxes.filter((b) => !selectedIds.has(b.id));
  const active = sortBoxesRowMajor([...remaining.filter((b) => !b.deleted), mergedBox]);
  const deleted = remaining.filter((b) => b.deleted);
  return [...active, ...deleted];
}

/**
 * Extracts a slice's RGBA buffer from the full sheet while masking out pixels
 * belonging to OTHER components if bounding boxes overlap (e.g. a rock under a leaning tree branch).
 * Preserves smooth anti-aliasing around the target prop via local nearest-component Voronoi BFS.
 */
export function extractSliceWithComponentMask(
  sheetRaw: RawImageData,
  rawLabelMap: Int32Array,
  slice: SliceBox
): RawImageData {
  const { x: rx, y: ry, width: rw, height: rh } = slice.rect;
  const out = new Uint8ClampedArray(rw * rh * 4);
  const allowed = new Set<number>(slice.componentIds);

  // Inspect a small halo around the rect too so foreign anti-alias edges touching the rect border are detected
  const halo = 4;
  const wx0 = Math.max(0, rx - halo);
  const wy0 = Math.max(0, ry - halo);
  const wx1 = Math.min(sheetRaw.width, rx + rw + halo);
  const wy1 = Math.min(sheetRaw.height, ry + rh + halo);

  let hasForeignComponent = false;
  outer: for (let sy = wy0; sy < wy1; sy++) {
    const rowOff = sy * sheetRaw.width;
    for (let sx = wx0; sx < wx1; sx++) {
      const lbl = rawLabelMap[rowOff + sx];
      if (lbl !== 0 && !allowed.has(lbl)) {
        hasForeignComponent = true;
        break outer;
      }
    }
  }

  // Fast path: no other component overlaps or borders this bounding box
  if (!hasForeignComponent) {
    for (let ly = 0; ly < rh; ly++) {
      const srcOff = ((ry + ly) * sheetRaw.width + rx) * 4;
      const dstOff = ly * rw * 4;
      out.set(sheetRaw.data.subarray(srcOff, srcOff + rw * 4), dstOff);
    }
    return { width: rw, height: rh, data: out };
  }

  // Overlap path: multi-source BFS on the padded local window to separate
  // target prop (+ its anti-alias fringe) from foreign components (+ their anti-alias fringes)
  const ww = wx1 - wx0;
  const wh = wy1 - wy0;
  const wTotal = ww * wh;

  // owner: 0 = unassigned, 1 = target prop, 2 = foreign component
  const owner = new Uint8Array(wTotal);
  const dist = new Int32Array(wTotal);
  dist.fill(-1);
  const queue = new Int32Array(wTotal);
  let head = 0;
  let tail = 0;

  // Enqueue target pixels (owner 1) first so exact ties favor preserving the target prop's anti-alias edge
  for (let wy = 0; wy < wh; wy++) {
    const sy = wy0 + wy;
    const sRow = sy * sheetRaw.width;
    const wRow = wy * ww;
    for (let wx = 0; wx < ww; wx++) {
      const lbl = rawLabelMap[sRow + (wx0 + wx)];
      if (lbl !== 0 && allowed.has(lbl)) {
        const wIdx = wRow + wx;
        owner[wIdx] = 1;
        dist[wIdx] = 0;
        queue[tail++] = wIdx;
      }
    }
  }

  for (let wy = 0; wy < wh; wy++) {
    const sy = wy0 + wy;
    const sRow = sy * sheetRaw.width;
    const wRow = wy * ww;
    for (let wx = 0; wx < ww; wx++) {
      const lbl = rawLabelMap[sRow + (wx0 + wx)];
      if (lbl !== 0 && !allowed.has(lbl)) {
        const wIdx = wRow + wx;
        owner[wIdx] = 2;
        dist[wIdx] = 0;
        queue[tail++] = wIdx;
      }
    }
  }

  const ndx = [-1, 1, 0, 0, -1, 1, -1, 1];
  const ndy = [0, 0, -1, 1, -1, -1, 1, 1];

  while (head < tail) {
    const curr = queue[head++];
    const cy = Math.floor(curr / ww);
    const cx = curr - cy * ww;
    const curOwner = owner[curr];
    const nextDist = dist[curr] + 1;

    for (let d = 0; d < 8; d++) {
      const nx = cx + ndx[d];
      const ny = cy + ndy[d];
      if (nx < 0 || nx >= ww || ny < 0 || ny >= wh) continue;
      const nIdx = ny * ww + nx;
      if (dist[nIdx] === -1) {
        dist[nIdx] = nextDist;
        owner[nIdx] = curOwner;
        queue[tail++] = nIdx;
      } else if (dist[nIdx] === nextDist && curOwner === 1 && owner[nIdx] === 2) {
        // Prefer main prop on exact equidistant tie
        owner[nIdx] = 1;
      }
    }
  }

  for (let ly = 0; ly < rh; ly++) {
    const sy = ry + ly;
    const wy = sy - wy0;
    const sRow = sy * sheetRaw.width;
    const wRow = wy * ww;
    const dRow = ly * rw;

    for (let lx = 0; lx < rw; lx++) {
      const sx = rx + lx;
      const wx = sx - wx0;
      if (owner[wRow + wx] === 2) {
        // Foreign component or its anti-alias halo: leave transparent (0,0,0,0)
        continue;
      }
      const sOff = (sRow + sx) * 4;
      const dOff = (dRow + lx) * 4;
      out[dOff] = sheetRaw.data[sOff];
      out[dOff + 1] = sheetRaw.data[sOff + 1];
      out[dOff + 2] = sheetRaw.data[sOff + 2];
      out[dOff + 3] = sheetRaw.data[sOff + 3];
    }
  }

  return { width: rw, height: rh, data: out };
}

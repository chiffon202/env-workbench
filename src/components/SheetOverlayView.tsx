import { useMemo, useState } from 'react';
import {
  CheckSquare,
  Combine,
  Eye,
  Maximize2,
  RotateCcw,
  Square,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { PreviewBackground, SheetAsset, SliceBox } from '../types/prop';

interface SheetOverlayViewProps {
  t: TranslationDict;
  sheet: SheetAsset;
  boxes: SliceBox[];
  background: PreviewBackground;
  onChangeBackground: (bg: PreviewBackground) => void;
  onMergeBoxes: (selectedIds: Set<string>) => void;
  onDeleteBoxes: (selectedIds: Set<string>) => void;
  onRestoreDeleted: () => void;
  onGoToInspector: () => void;
}

export function SheetOverlayView({
  t,
  sheet,
  boxes,
  background,
  onChangeBackground,
  onMergeBoxes,
  onDeleteBoxes,
  onRestoreDeleted,
  onGoToInspector,
}: SheetOverlayViewProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState<number>(1);
  const [fitMode, setFitMode] = useState<boolean>(true);

  const activeBoxes = useMemo(() => boxes.filter((b) => !b.deleted), [boxes]);
  const deletedCount = boxes.length - activeBoxes.length;

  const validSelected = useMemo(() => {
    const activeSet = new Set(activeBoxes.map((b) => b.id));
    const next = new Set<string>();
    for (const id of selectedIds) {
      if (activeSet.has(id)) next.add(id);
    }
    return next;
  }, [activeBoxes, selectedIds]);

  const toggleBox = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleMerge = () => {
    if (validSelected.size < 2) return;
    onMergeBoxes(validSelected);
    setSelectedIds(new Set());
  };

  const handleDelete = () => {
    if (validSelected.size < 1) return;
    onDeleteBoxes(validSelected);
    setSelectedIds(new Set());
  };

  const bgClass =
    background === 'checker'
      ? 'bg-checker'
      : background === 'dark'
        ? 'bg-[#111113]'
        : 'bg-[#e6e6e8]';

  const strokeScale = Math.max(1, Math.min(sheet.raw.width, sheet.raw.height) / 500);
  const labelFontSize = Math.max(12, Math.round(14 * strokeScale));

  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0 bg-[#161618]">
      {/* Sheet Overlay Toolbar */}
      <div className="px-3 py-2 border-b border-[#2b2b31] bg-[#1c1c20] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#8e8e98] mr-1 hidden md:inline">
            {t.sheetToolbarHint}
          </span>

          <button
            type="button"
            id="btn-sheet-merge"
            disabled={validSelected.size < 2}
            onClick={handleMerge}
            className="h-8 px-2.5 rounded-md bg-[#4fa69c]/18 border border-[#4fa69c]/45 text-[#9fe2d9] hover:bg-[#4fa69c]/28 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Combine className="w-3.5 h-3.5" />
            <span>{t.mergeSelected}</span>
            {validSelected.size >= 2 && (
              <span className="font-mono-num text-[11px] bg-[#4fa69c]/25 px-1 rounded">
                {validSelected.size}
              </span>
            )}
          </button>

          <button
            type="button"
            id="btn-sheet-delete"
            disabled={validSelected.size === 0}
            onClick={handleDelete}
            className="h-8 px-2.5 rounded-md bg-rose-500/12 border border-rose-400/35 text-rose-200 hover:bg-rose-500/22 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.deleteSelected}</span>
          </button>

          {validSelected.size > 0 ? (
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="h-8 px-2 rounded-md border border-[#323239] bg-[#232328] text-[#c8c8d0] hover:text-white text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              <span>{t.deselectAll}</span>
            </button>
          ) : (
            activeBoxes.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds(new Set(activeBoxes.map((b) => b.id)))}
                className="h-8 px-2 rounded-md border border-[#323239] bg-[#232328] text-[#c8c8d0] hover:text-white text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{t.selectAll}</span>
              </button>
            )
          )}

          {deletedCount > 0 && (
            <button
              type="button"
              id="btn-sheet-restore"
              onClick={onRestoreDeleted}
              className="h-8 px-2.5 rounded-md border border-amber-500/35 bg-amber-500/12 text-amber-200 hover:bg-amber-500/20 text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {t.restoreDeleted} ({deletedCount})
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Background Switcher */}
          <div className="inline-flex rounded-md border border-[#303037] bg-[#141416] p-0.5">
            {(
              [
                ['checker', t.bgChecker],
                ['dark', t.bgDark],
                ['light', t.bgLight],
              ] as Array<[PreviewBackground, string]>
            ).map(([bg, label]) => (
              <button
                key={bg}
                type="button"
                onClick={() => onChangeBackground(bg)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition cursor-pointer ${
                  background === bg
                    ? 'bg-[#2a2a31] text-[#e8e8ec]'
                    : 'text-[#8c8c96] hover:text-[#d0d0d6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Zoom Controls */}
          <div className="inline-flex items-center rounded-md border border-[#303037] bg-[#141416] p-0.5">
            <button
              type="button"
              onClick={() => {
                setFitMode(false);
                setZoom((z) => Math.max(0.2, +(z / 1.25).toFixed(2)));
              }}
              className="w-7 h-7 flex items-center justify-center text-[#c8c8d0] hover:text-white cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setFitMode(true);
                setZoom(1);
              }}
              className={`px-2 h-7 text-[11px] font-mono-num rounded transition cursor-pointer ${
                fitMode ? 'bg-[#2a2a31] text-[#e8e8ec]' : 'text-[#c8c8d0] hover:text-white'
              }`}
            >
              {fitMode ? t.zoomFit : `${Math.round(zoom * 100)}%`}
            </button>
            <button
              type="button"
              onClick={() => {
                setFitMode(false);
                setZoom((z) => Math.min(4, +(z * 1.25).toFixed(2)));
              }}
              className="w-7 h-7 flex items-center justify-center text-[#c8c8d0] hover:text-white cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Go To Props Inspector */}
          <button
            type="button"
            id="btn-go-inspector"
            onClick={onGoToInspector}
            className="h-8 px-3 rounded-md bg-[#4fa69c] hover:bg-[#5fb6ac] text-[#0c1816] font-semibold text-xs inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {t.inspectProps} ({activeBoxes.length})
            </span>
          </button>
        </div>
      </div>

      {/* Sheet Viewport */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center bg-[#131315]">
        <div
          className={`relative rounded-lg border border-[#33333b] shadow-2xl overflow-hidden ${bgClass}`}
          style={
            fitMode
              ? {
                  maxWidth: '100%',
                  maxHeight: '100%',
                  aspectRatio: `${sheet.raw.width} / ${sheet.raw.height}`,
                }
              : {
                  width: `${Math.round(sheet.raw.width * zoom)}px`,
                  height: `${Math.round(sheet.raw.height * zoom)}px`,
                  flexShrink: 0,
                }
          }
        >
          <img
            src={sheet.previewUrl}
            alt={sheet.fileName}
            draggable={false}
            className="block w-full h-full object-contain select-none pointer-events-none"
          />

          {/* Interactive SVG Overlay */}
          <svg
            viewBox={`0 0 ${sheet.raw.width} ${sheet.raw.height}`}
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="xMidYMid meet"
          >
            {activeBoxes.map((box, index) => {
              const isSelected = validSelected.has(box.id);
              const { x, y, width, height } = box.rect;
              const badgeH = labelFontSize * 1.45;
              const badgeW = Math.max(badgeH * 1.35, labelFontSize * (String(index + 1).length * 0.8 + 0.8));
              const badgeY = y - badgeH >= 0 ? y - badgeH : y;

              return (
                <g
                  key={box.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBox(box.id);
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    fill={isSelected ? 'rgba(95, 182, 172, 0.22)' : 'rgba(95, 182, 172, 0.03)'}
                    stroke={isSelected ? '#6ec2b7' : '#58b384'}
                    strokeWidth={isSelected ? 2.6 * strokeScale : 1.5 * strokeScale}
                    strokeDasharray={isSelected ? undefined : `${6 * strokeScale} ${3 * strokeScale}`}
                  />
                  {/* Index Tag */}
                  <rect
                    x={x}
                    y={badgeY}
                    width={badgeW}
                    height={badgeH}
                    rx={3 * strokeScale}
                    fill={isSelected ? '#55ab9f' : '#1b1b20'}
                    fillOpacity={0.92}
                  />
                  <text
                    x={x + badgeW / 2}
                    y={badgeY + badgeH * 0.72}
                    textAnchor="middle"
                    fill={isSelected ? '#0b1514' : '#e2e2e6'}
                    fontSize={labelFontSize}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                    style={{ userSelect: 'none' }}
                  >
                    {index + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Footer Info Strip */}
      <div className="px-4 py-1.5 border-t border-[#2b2b31] bg-[#1c1c20] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9898a2] shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-[#e2e2e6] font-medium truncate max-w-[220px]">
            {sheet.fileName}
          </span>
          <span className="font-mono-num">
            {sheet.raw.width} × {sheet.raw.height} px
          </span>
          {sheet.scaleFactor < 1 && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono-num">
              {t.sheetScaleNotice} {Math.round(sheet.scaleFactor * 100)}% ({sheet.originalWidth}×
              {sheet.originalHeight})
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono-num">
          <span>
            {activeBoxes.length} {t.propsCount}
          </span>
          {validSelected.size > 0 && (
            <span className="text-[#7fd1c7]">
              {validSelected.size} {t.selectedCount}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[#787882]">
            <Maximize2 className="w-3 h-3" />
            Row-Major Y-Overlap
          </span>
        </div>
      </div>
    </div>
  );
}

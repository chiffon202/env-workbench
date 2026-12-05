import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Download,
  Minus,
  SquareDashed,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { PreviewBackground, ProcessedProp } from '../types/prop';

interface PropInspectorProps {
  t: TranslationDict;
  prop: ProcessedProp | null;
  background: PreviewBackground;
  onChangeBackground: (bg: PreviewBackground) => void;
  onDownloadSingle: (prop: ProcessedProp) => void;
  onDeleteProp: (id: string) => void;
}

export function PropInspector({
  t,
  prop,
  background,
  onChangeBackground,
  onDownloadSingle,
  onDeleteProp,
}: PropInspectorProps) {
  const [showBBox, setShowBBox] = useState(true);
  const [showGround, setShowGround] = useState(true);
  const [showPivot, setShowPivot] = useState(true);
  const [zoom, setZoom] = useState<number>(1);
  const [fitMode, setFitMode] = useState<boolean>(true);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 600,
    height: 440,
  });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      // Leave breathing room around the canvas box so Ground Line & Pivot marker stay comfortably visible
      setViewportSize({
        width: Math.max(120, el.clientWidth - 48),
        height: Math.max(120, el.clientHeight - 48),
      });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [prop?.id]);

  if (!prop) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center bg-[#0f1115]">
        <p className="text-sm text-slate-400 max-w-sm">{t.inspectorEmpty}</p>
      </div>
    );
  }

  const { metrics } = prop;
  const bgClass =
    background === 'checker'
      ? 'bg-checker'
      : background === 'dark'
        ? 'bg-[#0b0d11]'
        : 'bg-[#e6e9ef]';

  const svgUnit = Math.max(1, Math.max(metrics.outputWidth, metrics.outputHeight) / 360);
  const resetView = () => {
    setFitMode(true);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const fitScale = Math.min(
    viewportSize.width / Math.max(1, metrics.outputWidth),
    viewportSize.height / Math.max(1, metrics.outputHeight)
  );
  const activeScale = fitMode ? fitScale : zoom;
  const displayWidth = Math.max(1, Math.round(metrics.outputWidth * activeScale));
  const displayHeight = Math.max(1, Math.round(metrics.outputHeight * activeScale));

  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0 bg-[#0f1115]">
      {/* Inspector Toolbar */}
      <div className="px-3 py-2 border-b border-[#262b35] bg-[#14171d] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Background Switch */}
          <div className="inline-flex rounded-md border border-[#2b313d] bg-[#0f1115] p-0.5">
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
                id={`btn-bg-${bg}`}
                onClick={() => onChangeBackground(bg)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition cursor-pointer ${
                  background === bg
                    ? 'bg-[#252c38] text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Visual Guide Toggles */}
          <button
            type="button"
            id="toggle-overlay-bbox"
            onClick={() => setShowBBox((v) => !v)}
            className={`h-7 px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 transition cursor-pointer ${
              showBBox
                ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                : 'border-[#2b313d] bg-[#0f1115] text-slate-400 hover:text-slate-200'
            }`}
          >
            <SquareDashed className="w-3.5 h-3.5" />
            <span>{t.overlayBBox}</span>
          </button>

          <button
            type="button"
            id="toggle-overlay-ground"
            onClick={() => setShowGround((v) => !v)}
            className={`h-7 px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 transition cursor-pointer ${
              showGround
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-[#2b313d] bg-[#0f1115] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Minus className="w-3.5 h-3.5" />
            <span>{t.overlayGround}</span>
          </button>

          <button
            type="button"
            id="toggle-overlay-pivot"
            onClick={() => setShowPivot((v) => !v)}
            className={`h-7 px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 transition cursor-pointer ${
              showPivot
                ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                : 'border-[#2b313d] bg-[#0f1115] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{t.overlayPivot}</span>
          </button>
        </div>

        {/* Zoom + Single Actions */}
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-md border border-[#2b313d] bg-[#0f1115] p-0.5">
            <button
              type="button"
              onClick={() => {
                setFitMode(false);
                setZoom((z) => Math.max(0.25, +((fitMode ? fitScale : z) / 1.25).toFixed(2)));
              }}
              className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className={`px-2 h-7 text-[11px] font-mono-num rounded transition cursor-pointer ${
                fitMode ? 'bg-[#252c38] text-sky-300' : 'text-slate-300 hover:text-white'
              }`}
            >
              {fitMode ? t.zoomFit : `${Math.round(zoom * 100)}%`}
            </button>
            <button
              type="button"
              onClick={() => {
                setFitMode(false);
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="px-2 h-7 text-[11px] font-mono-num text-slate-400 hover:text-white cursor-pointer"
            >
              {t.zoom100}
            </button>
            <button
              type="button"
              onClick={() => {
                setFitMode(false);
                setZoom((z) => Math.min(8, +((fitMode ? fitScale : z) * 1.25).toFixed(2)));
              }}
              className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            id="btn-inspector-download"
            onClick={() => onDownloadSingle(prop)}
            className="h-8 px-2.5 rounded-md border border-[#323a48] bg-[#1c222d] hover:bg-[#262e3c] text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">{t.downloadPng}</span>
          </button>

          <button
            type="button"
            id="btn-inspector-delete"
            onClick={() => onDeleteProp(prop.id)}
            className="h-8 w-8 rounded-md border border-[#323a48] bg-[#1c222d] hover:bg-rose-500/20 hover:border-rose-400/40 text-slate-300 hover:text-rose-200 flex items-center justify-center transition cursor-pointer"
            title={t.deleteProp}
            aria-label={t.deleteProp}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Overflow Warning Banner */}
      {metrics.isOverflowing && (
        <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-500/30 text-amber-200 text-xs flex items-center gap-2 shrink-0">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{t.overflowWarning}</span>
        </div>
      )}

      {/* Main Zoom/Pan Canvas Viewport */}
      <div
        ref={viewportRef}
        className="flex-1 relative overflow-hidden flex items-center justify-center p-6 select-none cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none' }}
        onWheel={(e) => {
          e.preventDefault();
          const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
          const base = fitMode ? fitScale : zoom;
          setFitMode(false);
          setZoom(Math.max(0.25, Math.min(8, +(base * factor).toFixed(2))));
        }}
        onPointerDown={(e) => {
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: pan.x,
            origY: pan.y,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          setPan({
            x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
            y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
          });
        }}
        onPointerUp={(e) => {
          dragRef.current.active = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onDoubleClick={resetView}
      >
        <div
          className="relative flex items-center justify-center"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px)`,
          }}
        >
          <div
            className={`relative border border-[#3a4252] shadow-2xl ${bgClass}`}
            style={{
              width: `${displayWidth}px`,
              height: `${displayHeight}px`,
            }}
          >
            <img
              src={prop.previewUrl}
              alt={prop.displayName}
              draggable={false}
              className="block w-full h-full pointer-events-none select-none"
              style={{ imageRendering: activeScale >= 3 ? 'pixelated' : 'auto' }}
            />

            {/* Crisp Vector Overlays: Content Bounding Box, Ground Line & Red Bottom-Center Pivot */}
            <svg
              viewBox={`0 0 ${metrics.outputWidth} ${metrics.outputHeight}`}
              className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Content Bounding Box */}
              {showBBox && !metrics.isEmpty && (
                <rect
                  x={metrics.contentBBox.x}
                  y={metrics.contentBBox.y}
                  width={metrics.contentBBox.width}
                  height={metrics.contentBBox.height}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.3 * svgUnit}
                  strokeDasharray={`${5 * svgUnit} ${3 * svgUnit}`}
                />
              )}

              {/* Center X Guide Line (subtle vertical axis through Pivot X) */}
              {showPivot && (
                <line
                  x1={metrics.pivotX}
                  y1={0}
                  x2={metrics.pivotX}
                  y2={metrics.outputHeight}
                  stroke="rgba(239, 68, 68, 0.32)"
                  strokeWidth={1 * svgUnit}
                  strokeDasharray={`${4 * svgUnit} ${4 * svgUnit}`}
                />
              )}

              {/* Ground Line */}
              {showGround && (
                <line
                  x1={-12 * svgUnit}
                  y1={metrics.groundLineY}
                  x2={metrics.outputWidth + 12 * svgUnit}
                  y2={metrics.groundLineY}
                  stroke="#34d399"
                  strokeWidth={2 * svgUnit}
                />
              )}

              {/* Red Bottom-Center Pivot Marker */}
              {showPivot && (
                <g>
                  <circle
                    cx={metrics.pivotX}
                    cy={metrics.pivotY}
                    r={6.5 * svgUnit}
                    fill="rgba(239, 68, 68, 0.2)"
                    stroke="#ef4444"
                    strokeWidth={1.6 * svgUnit}
                  />
                  <line
                    x1={metrics.pivotX - 10 * svgUnit}
                    y1={metrics.pivotY}
                    x2={metrics.pivotX + 10 * svgUnit}
                    y2={metrics.pivotY}
                    stroke="#ef4444"
                    strokeWidth={1.4 * svgUnit}
                  />
                  <line
                    x1={metrics.pivotX}
                    y1={metrics.pivotY - 10 * svgUnit}
                    x2={metrics.pivotX}
                    y2={metrics.pivotY + 10 * svgUnit}
                    stroke="#ef4444"
                    strokeWidth={1.4 * svgUnit}
                  />
                  <circle
                    cx={metrics.pivotX}
                    cy={metrics.pivotY}
                    r={3 * svgUnit}
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth={0.9 * svgUnit}
                  />
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Numeric Unity Inspector Status Bar */}
      <div className="px-4 py-2 border-t border-[#262b35] bg-[#14171d] flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-[11px] shrink-0">
        <span className="font-mono-num font-semibold text-slate-100 truncate max-w-[240px]">
          {prop.displayName}.png
        </span>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-num">
          <span className="text-slate-400">
            {t.outputSizeLabel}:{' '}
            <strong className="text-slate-100">
              {metrics.outputWidth} × {metrics.outputHeight}
            </strong>
            {metrics.outputWidth % 4 === 0 && metrics.outputHeight % 4 === 0 && (
              <span className="ml-1.5 px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px]">
                ÷4
              </span>
            )}
          </span>

          <span className="text-slate-400">
            {t.trimmedSizeLabel}:{' '}
            <strong className="text-slate-200">
              {metrics.trimWidth} × {metrics.trimHeight}
            </strong>
          </span>

          <span className="text-slate-400">
            {t.unityPivotLabel}:{' '}
            <strong className="text-rose-300">
              ({metrics.unityPivotX.toFixed(3)}, {metrics.unityPivotY.toFixed(3)})
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}

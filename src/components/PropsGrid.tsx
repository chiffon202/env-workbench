import { AlertTriangle, Download, Lock, Trash2, Unlock } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { PreviewBackground, ProcessedProp } from '../types/prop';

interface PropsGridProps {
  t: TranslationDict;
  propsList: ProcessedProp[];
  selectedId: string | null;
  background: PreviewBackground;
  onSelect: (id: string) => void;
  onRename: (id: string, newName: string) => void;
  onUnlockName: (id: string) => void;
  onDelete: (id: string) => void;
  onDownloadSingle: (prop: ProcessedProp) => void;
}

export function PropsGrid({
  t,
  propsList,
  selectedId,
  background,
  onSelect,
  onRename,
  onUnlockName,
  onDelete,
  onDownloadSingle,
}: PropsGridProps) {
  const thumbBg =
    background === 'checker'
      ? 'bg-checker-sm'
      : background === 'dark'
        ? 'bg-[#0b0d11]'
        : 'bg-[#e6e9ef]';

  if (propsList.length === 0) {
    return (
      <div className="w-full md:w-[310px] xl:w-[340px] shrink-0 border-b md:border-b-0 md:border-r border-[#262b35] bg-[#12151b] p-6 flex flex-col items-center justify-center text-center">
        <p className="text-sm font-medium text-slate-300">{t.noPropsDetected}</p>
        <p className="text-xs text-slate-500 mt-1">{t.noPropsHint}</p>
      </div>
    );
  }

  return (
    <div className="w-full md:w-[310px] xl:w-[340px] shrink-0 max-h-[38vh] md:max-h-none border-b md:border-b-0 md:border-r border-[#262b35] bg-[#12151b] flex flex-col min-h-0">
      <div className="px-3 py-2 border-b border-[#222732] flex items-center justify-between text-xs shrink-0">
        <span className="font-semibold text-slate-300">
          {t.propsCount}{' '}
          <span className="font-mono-num text-sky-400">({propsList.length})</span>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 gap-2 content-start">
        {propsList.map((prop, idx) => {
          const isSelected = prop.id === selectedId;
          return (
            <div
              key={prop.id}
              data-prop-card={prop.id}
              onClick={() => onSelect(prop.id)}
              className={`group rounded-lg border transition flex flex-col overflow-hidden cursor-pointer ${
                isSelected
                  ? 'border-sky-400 bg-[#1a2230] ring-1 ring-sky-400/40'
                  : 'border-[#262b35] bg-[#171b23] hover:border-[#3a4354]'
              }`}
            >
              {/* Thumbnail */}
              <div
                className={`relative h-24 w-full flex items-center justify-center p-2 overflow-hidden ${thumbBg}`}
              >
                <img
                  src={prop.previewUrl}
                  alt={prop.displayName}
                  draggable={false}
                  className="max-w-full max-h-full object-contain select-none"
                />

                {/* Index chip */}
                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono-num text-slate-200">
                  #{idx + 1}
                </span>

                {/* Overflow badge */}
                {prop.metrics.isOverflowing && (
                  <span
                    className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-bold inline-flex items-center gap-0.5"
                    title={t.overflowWarning}
                  >
                    <AlertTriangle className="w-2.5 h-2.5" />
                    {t.overflowBadge}
                  </span>
                )}

                {/* Hover/touch quick actions */}
                <div className="absolute bottom-1 right-1 flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDownloadSingle(prop);
                    }}
                    className="w-6 h-6 rounded bg-slate-900/85 hover:bg-sky-500 text-slate-200 hover:text-slate-950 flex items-center justify-center transition cursor-pointer"
                    title={t.downloadPng}
                    aria-label={t.downloadPng}
                  >
                    <Download className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(prop.id);
                    }}
                    className="w-6 h-6 rounded bg-slate-900/85 hover:bg-rose-500 text-slate-200 hover:text-white flex items-center justify-center transition cursor-pointer"
                    title={t.deleteProp}
                    aria-label={t.deleteProp}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Name & Dimensions */}
              <div className="p-2 space-y-1 bg-[#151921] border-t border-[#222732]">
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    value={prop.displayName}
                    onChange={(e) => onRename(prop.id, e.target.value)}
                    placeholder={t.renamePlaceholder}
                    aria-label={`Rename ${prop.displayName}`}
                    className="w-full min-w-0 bg-[#0e1116] border border-[#2a313e] focus:border-sky-400 rounded px-1.5 py-0.5 text-[11px] font-mono-num text-slate-100 focus:outline-none"
                  />
                  {prop.isCustomName && (
                    <button
                      type="button"
                      onClick={() => onUnlockName(prop.id)}
                      className="w-5 h-5 rounded text-amber-300 hover:bg-amber-500/15 flex items-center justify-center shrink-0 cursor-pointer"
                      title={t.unlockName}
                      aria-label={t.unlockName}
                    >
                      <Lock className="w-3 h-3" />
                    </button>
                  )}
                  {!prop.isCustomName && (
                    <span
                      className="w-5 h-5 text-slate-600 flex items-center justify-center shrink-0"
                      title="Pattern-controlled"
                    >
                      <Unlock className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400">
                  <span>
                    {prop.metrics.outputWidth}×{prop.metrics.outputHeight}
                  </span>
                  {prop.metrics.outputWidth % 4 === 0 && prop.metrics.outputHeight % 4 === 0 && (
                    <span className="text-emerald-400/90">÷4</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import {
  Download,
  Layers,
  Grid2x2,
  SlidersHorizontal,
  Trash2,
  Scissors,
  Eye,
  Loader2,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { ImportMode, Language, WorkspaceView } from '../types/prop';

interface HeaderBarProps {
  t: TranslationDict;
  lang: Language;
  onToggleLang: () => void;
  mode: ImportMode;
  onChangeMode: (mode: ImportMode) => void;
  view: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  hasSheet: boolean;
  propCount: number;
  isExporting: boolean;
  isProcessing: boolean;
  onExportZip: () => void;
  onClearAll: () => void;
  onToggleMobileControls: () => void;
}

export function HeaderBar({
  t,
  lang,
  onToggleLang,
  mode,
  onChangeMode,
  view,
  onChangeView,
  hasSheet,
  propCount,
  isExporting,
  isProcessing,
  onExportZip,
  onClearAll,
  onToggleMobileControls,
}: HeaderBarProps) {
  return (
    <header className="h-14 shrink-0 border-b border-[#2b2b31] bg-[#1c1c20] px-3 sm:px-4 flex items-center justify-between gap-2 select-none z-20">
      {/* Left: Mobile Sidebar Toggle + Brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          id="btn-toggle-sidebar"
          onClick={onToggleMobileControls}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#323239] bg-[#232328] text-[#dcdce0] hover:bg-[#2b2b32] active:scale-95 transition"
          aria-label={t.controls}
          title={t.controls}
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-[#4fa69c]/15 border border-[#4fa69c]/30 flex items-center justify-center shrink-0">
            <Scissors className="w-4 h-4 text-[#6ec2b7]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-[15px] font-semibold tracking-tight text-[#e8e8ec] truncate leading-tight">
              {t.appTitle}
            </h1>
            <p className="hidden md:block text-[11px] text-[#8e8e98] truncate leading-tight">
              {t.appSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Center: Mode Switch & Sheet/Inspector View Switch */}
      <div className="flex items-center gap-2 overflow-x-auto">
        <div
          className="inline-flex rounded-lg bg-[#141416] p-0.5 border border-[#2b2b31]"
          role="tablist"
          aria-label="Import Mode"
        >
          <button
            type="button"
            id="mode-multi"
            role="tab"
            aria-selected={mode === 'multi'}
            onClick={() => onChangeMode('multi')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition whitespace-nowrap cursor-pointer ${
              mode === 'multi'
                ? 'bg-[#28282e] text-[#e8e8ec] shadow-sm'
                : 'text-[#8c8c96] hover:text-[#d0d0d6]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#6ec2b7]" />
            <span>{t.modeMulti}</span>
          </button>
          <button
            type="button"
            id="mode-sheet"
            role="tab"
            aria-selected={mode === 'sheet'}
            onClick={() => onChangeMode('sheet')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition whitespace-nowrap cursor-pointer ${
              mode === 'sheet'
                ? 'bg-[#28282e] text-[#e8e8ec] shadow-sm'
                : 'text-[#8c8c96] hover:text-[#d0d0d6]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5 text-[#6ec2b7]" />
            <span>{t.modeSheet}</span>
          </button>
        </div>

        {mode === 'sheet' && hasSheet && (
          <div
            className="hidden sm:inline-flex rounded-lg bg-[#141416] p-0.5 border border-[#2b2b31]"
            role="tablist"
            aria-label="Workspace View"
          >
            <button
              type="button"
              id="view-sheet"
              role="tab"
              aria-selected={view === 'sheet'}
              onClick={() => onChangeView('sheet')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                view === 'sheet'
                  ? 'bg-[#4fa69c]/18 text-[#92dcd3]'
                  : 'text-[#8c8c96] hover:text-[#d0d0d6]'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>{t.viewSheet}</span>
            </button>
            <button
              type="button"
              id="view-inspector"
              role="tab"
              aria-selected={view === 'inspector'}
              onClick={() => onChangeView('inspector')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                view === 'inspector'
                  ? 'bg-[#4fa69c]/18 text-[#92dcd3]'
                  : 'text-[#8c8c96] hover:text-[#d0d0d6]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {t.viewInspector} ({propCount})
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Right: Status, Lang Toggle, Clear, Export ZIP */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {isProcessing && (
          <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-[#92dcd3] px-2 py-1 rounded bg-[#4fa69c]/12 border border-[#4fa69c]/25">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {t.processing}
          </span>
        )}

        <button
          type="button"
          id="btn-lang-toggle"
          onClick={onToggleLang}
          className="h-9 px-2.5 rounded-md border border-[#323239] bg-[#232328] text-xs font-semibold font-mono-num text-[#d8d8de] hover:bg-[#2b2b32] active:scale-95 transition cursor-pointer"
          title="Switch Language (EN / TH)"
        >
          {lang === 'en' ? 'EN / TH' : 'TH / EN'}
        </button>

        {(propCount > 0 || hasSheet) && (
          <button
            type="button"
            id="btn-clear-all"
            onClick={onClearAll}
            className="h-9 px-2.5 rounded-md border border-[#323239] bg-[#232328] text-xs font-medium text-[#b8b8c2] hover:text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/10 active:scale-95 transition inline-flex items-center gap-1.5 cursor-pointer"
            title={t.clearAll}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{t.clearAll}</span>
          </button>
        )}

        <button
          type="button"
          id="btn-export-zip"
          disabled={propCount === 0 || isExporting || isProcessing}
          onClick={onExportZip}
          className="h-9 px-3 sm:px-3.5 rounded-md bg-[#4fa69c] hover:bg-[#5fb6ac] disabled:bg-[#26262c] disabled:text-[#666670] text-[#0c1816] font-semibold text-xs inline-flex items-center gap-1.5 shadow-sm active:scale-[0.98] transition cursor-pointer disabled:cursor-not-allowed"
        >
          {isExporting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          <span>{isExporting ? t.exporting : t.exportZip}</span>
          {propCount > 0 && !isExporting && (
            <span className="font-mono-num bg-black/15 px-1.5 py-0.5 rounded text-[11px]">
              {propCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

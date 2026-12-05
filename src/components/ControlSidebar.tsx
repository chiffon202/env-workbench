import { useRef } from 'react';
import {
  Plus,
  RotateCcw,
  Scissors,
  Sliders,
  AlignHorizontalJustifyCenter,
  Tag,
  X,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { formatBatchPatternName } from '../engine/naming';
import type {
  CanvasSizingMode,
  HorizontalCenterMode,
  ImportMode,
  NamingSettings,
  ProcessingSettings,
} from '../types/prop';

interface ControlSidebarProps {
  t: TranslationDict;
  mode: ImportMode;
  settings: ProcessingSettings;
  onUpdateSettings: (patch: Partial<ProcessingSettings>) => void;
  onFlushHeavySliders: () => void;
  naming: NamingSettings;
  onUpdateNaming: (patch: Partial<NamingSettings>) => void;
  hasCustomNameLocks: boolean;
  onResetCustomNames: () => void;
  hasManualSliceEdits: boolean;
  onResetManualSlices: () => void;
  onAddFiles: (files: File[]) => void;
  hasContent: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function ControlSidebar({
  t,
  mode,
  settings,
  onUpdateSettings,
  onFlushHeavySliders,
  naming,
  onUpdateNaming,
  hasCustomNameLocks,
  onResetCustomNames,
  hasManualSliceEdits,
  onResetManualSlices,
  onAddFiles,
  hasContent,
  mobileOpen,
  onCloseMobile,
}: ControlSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const patternExample = `${formatBatchPatternName(naming, 0)}.png`;

  const handleFileChange = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const pngs = Array.from(list).filter(
      (f) => f.type === 'image/png' || f.name.toLowerCase().endsWith('.png')
    );
    if (pngs.length === 0) {
      window.alert(t.invalidFileAlert);
      return;
    }
    onAddFiles(mode === 'sheet' ? [pngs[0]] : pngs);
  };

  const sidebarBody = (
    <div className="h-full flex flex-col bg-[#1b1b1f] border-r border-[#2b2b31]">
      {/* Mobile Header */}
      <div className="lg:hidden h-12 px-4 border-b border-[#2b2b31] flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#c8c8d0]">
          {t.controls}
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="w-8 h-8 rounded-md text-[#9898a2] hover:text-[#e2e2e6] hover:bg-[#26262c] flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Add / Replace PNG Action */}
      <div className="p-3 border-b border-[#2b2b31] shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,.png"
          multiple={mode === 'multi'}
          className="hidden"
          onChange={(e) => {
            handleFileChange(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          id="btn-sidebar-upload"
          onClick={() => fileInputRef.current?.click()}
          className="w-full h-9 px-3 rounded-lg border border-[#35353d] bg-[#232328] hover:bg-[#2b2b32] text-[#e2e2e6] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#6ec2b7]" />
          <span>
            {mode === 'sheet'
              ? hasContent
                ? t.replaceSheet
                : t.uploadButton
              : hasContent
                ? t.addMoreFiles
                : t.uploadButton}
          </span>
        </button>
      </div>

      {/* Scrollable Parameter Sections */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#26262c]">
        {/* Section 1: Sheet Auto-Slicer (Sheet Mode only) */}
        {mode === 'sheet' && (
          <section className="p-3.5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9898a2] flex items-center gap-1.5">
                <Scissors className="w-3.5 h-3.5 text-[#6ec2b7]" />
                {t.sectionSlicer}
              </h2>
              {hasManualSliceEdits && (
                <button
                  type="button"
                  onClick={onResetManualSlices}
                  className="text-[11px] text-amber-300/90 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                  title={t.reDetectSlices}
                >
                  <RotateCcw className="w-3 h-3" />
                  {t.reDetectSlices}
                </button>
              )}
            </div>

            {/* Gap Merge Radius */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-gap-merge" className="text-[#dcdce0] font-medium">
                  {t.gapMergeRadius}
                </label>
                <span className="font-mono-num text-[#7fd1c7] text-[11px]">
                  {settings.gapMergeRadius} px
                </span>
              </div>
              <input
                id="slider-gap-merge"
                type="range"
                min={0}
                max={64}
                step={1}
                value={settings.gapMergeRadius}
                onChange={(e) => onUpdateSettings({ gapMergeRadius: Number(e.target.value) })}
                onPointerUp={onFlushHeavySliders}
                onTouchEnd={onFlushHeavySliders}
                className="studio-slider"
              />
              <p className="text-[11px] text-[#787882] leading-snug">{t.gapMergeHelp}</p>
            </div>

            {/* Min Size Filter */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-min-size" className="text-[#dcdce0] font-medium">
                  {t.minSizeFilter}
                </label>
                <span className="font-mono-num text-[#7fd1c7] text-[11px]">
                  {settings.minSliceSize} px
                </span>
              </div>
              <input
                id="slider-min-size"
                type="range"
                min={2}
                max={200}
                step={2}
                value={settings.minSliceSize}
                onChange={(e) => onUpdateSettings({ minSliceSize: Number(e.target.value) })}
                onPointerUp={onFlushHeavySliders}
                onTouchEnd={onFlushHeavySliders}
                className="studio-slider"
              />
              <p className="text-[11px] text-[#787882] leading-snug">{t.minSizeHelp}</p>
            </div>
          </section>
        )}

        {/* Section 2: Alpha & Pixel Trimming */}
        <section className="p-3.5 space-y-3.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9898a2] flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[#6ec2b7]" />
            {t.sectionPixel}
          </h2>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-alpha-threshold" className="text-[#dcdce0] font-medium">
                {t.alphaThreshold}
              </label>
              <span className="font-mono-num text-[#7fd1c7] text-[11px]">
                {settings.alphaThreshold} / 255
              </span>
            </div>
            <input
              id="slider-alpha-threshold"
              type="range"
              min={1}
              max={250}
              step={1}
              value={settings.alphaThreshold}
              onChange={(e) => onUpdateSettings({ alphaThreshold: Number(e.target.value) })}
              onPointerUp={onFlushHeavySliders}
              onTouchEnd={onFlushHeavySliders}
              className="studio-slider"
            />
            <p className="text-[11px] text-[#787882] leading-snug">{t.alphaThresholdHelp}</p>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer group">
            <input
              id="chk-erase-below-threshold"
              type="checkbox"
              checked={settings.eraseBelowThreshold}
              onChange={(e) => onUpdateSettings({ eraseBelowThreshold: e.target.checked })}
              className="mt-0.5 w-4 h-4 rounded border-[#3d3d46] bg-[#141416] accent-[#55ab9f] cursor-pointer shrink-0"
            />
            <div className="space-y-0.5">
              <span className="block text-xs font-medium text-[#dcdce0] group-hover:text-white">
                {t.eraseBelowThreshold}
              </span>
              <span className="block text-[11px] text-[#787882] leading-snug">
                {t.eraseBelowThresholdHelp}
              </span>
            </div>
          </label>
        </section>

        {/* Section 3: Padding, Horizontal Center & Canvas Sizing */}
        <section className="p-3.5 space-y-3.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9898a2] flex items-center gap-1.5">
            <AlignHorizontalJustifyCenter className="w-3.5 h-3.5 text-[#6ec2b7]" />
            {t.sectionAlignment}
          </h2>

          {/* Padding Grid */}
          <div className="grid grid-cols-3 gap-2 items-end">
            <div className="space-y-1">
              <label htmlFor="input-pad-side" className="block text-[11px] text-[#9898a2]">
                {t.paddingSide}
              </label>
              <input
                id="input-pad-side"
                type="number"
                min={0}
                max={256}
                value={settings.paddingSide}
                onChange={(e) =>
                  onUpdateSettings({ paddingSide: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full h-8 px-2 rounded-md border border-[#32323a] bg-[#141416] text-xs font-mono-num text-[#e2e2e6] focus:border-[#55ab9f] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="input-pad-top" className="block text-[11px] text-[#9898a2]">
                {t.paddingTop}
              </label>
              <input
                id="input-pad-top"
                type="number"
                min={0}
                max={256}
                value={settings.paddingTop}
                onChange={(e) =>
                  onUpdateSettings({ paddingTop: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full h-8 px-2 rounded-md border border-[#32323a] bg-[#141416] text-xs font-mono-num text-[#e2e2e6] focus:border-[#55ab9f] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="input-pad-bottom" className="block text-[11px] text-[#6cc494]">
                {t.paddingBottom}
              </label>
              <input
                id="input-pad-bottom"
                type="number"
                min={0}
                max={256}
                value={settings.paddingBottom}
                onChange={(e) =>
                  onUpdateSettings({ paddingBottom: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full h-8 px-2 rounded-md border border-[#4ea877]/45 bg-[#141416] text-xs font-mono-num text-[#a3e6c1] focus:border-[#6cc494] focus:outline-none"
              />
            </div>
          </div>
          <p className="text-[11px] text-[#787882] leading-snug -mt-1">{t.paddingBottomHelp}</p>

          {/* Horizontal Center Mode */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#dcdce0]">{t.horizontalCenter}</span>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  ['bbox', t.centerBBox],
                  ['bottom-band', t.centerBottomBand],
                ] as Array<[HorizontalCenterMode, string]>
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  id={`btn-center-${value}`}
                  onClick={() => onUpdateSettings({ horizontalCenterMode: value })}
                  className={`w-full px-2.5 py-2 rounded-md border text-left text-xs font-medium transition cursor-pointer ${
                    settings.horizontalCenterMode === value
                      ? 'border-[#55ab9f]/65 bg-[#4fa69c]/14 text-[#b4eae2]'
                      : 'border-[#2e2e35] bg-[#151518] text-[#9898a2] hover:text-[#dcdce0] hover:border-[#3c3c45]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {settings.horizontalCenterMode === 'bottom-band' && (
              <p className="text-[11px] text-[#787882] leading-snug">{t.centerBottomBandHelp}</p>
            )}
          </div>

          {/* Canvas Sizing Mode */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#dcdce0]">{t.canvasMode}</span>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  ['tight', t.tightCrop],
                  ['uniform-auto', t.uniformAuto],
                  ['uniform-custom', t.uniformCustom],
                ] as Array<[CanvasSizingMode, string]>
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  id={`btn-canvas-${value}`}
                  onClick={() => onUpdateSettings({ canvasSizingMode: value })}
                  className={`w-full px-2.5 py-2 rounded-md border text-left text-xs font-medium transition cursor-pointer ${
                    settings.canvasSizingMode === value
                      ? 'border-[#55ab9f]/65 bg-[#4fa69c]/14 text-[#b4eae2]'
                      : 'border-[#2e2e35] bg-[#151518] text-[#9898a2] hover:text-[#dcdce0] hover:border-[#3c3c45]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {settings.canvasSizingMode === 'uniform-custom' && (
              <div className="grid grid-cols-2 gap-2 pt-1.5">
                <div className="space-y-1">
                  <label htmlFor="input-custom-w" className="block text-[11px] text-[#9898a2]">
                    {t.customWidth}
                  </label>
                  <input
                    id="input-custom-w"
                    type="number"
                    min={16}
                    max={4096}
                    step={4}
                    value={settings.customCanvasWidth}
                    onChange={(e) =>
                      onUpdateSettings({
                        customCanvasWidth: Math.max(16, Math.min(4096, Number(e.target.value) || 16)),
                      })
                    }
                    className="w-full h-8 px-2 rounded-md border border-[#32323a] bg-[#141416] text-xs font-mono-num text-[#e2e2e6] focus:border-[#55ab9f] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="input-custom-h" className="block text-[11px] text-[#9898a2]">
                    {t.customHeight}
                  </label>
                  <input
                    id="input-custom-h"
                    type="number"
                    min={16}
                    max={4096}
                    step={4}
                    value={settings.customCanvasHeight}
                    onChange={(e) =>
                      onUpdateSettings({
                        customCanvasHeight: Math.max(16, Math.min(4096, Number(e.target.value) || 16)),
                      })
                    }
                    className="w-full h-8 px-2 rounded-md border border-[#32323a] bg-[#141416] text-xs font-mono-num text-[#e2e2e6] focus:border-[#55ab9f] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Multiple of 4 */}
          <label className="flex items-start gap-2.5 cursor-pointer group pt-0.5">
            <input
              id="chk-multiple-of-4"
              type="checkbox"
              checked={settings.multipleOf4}
              onChange={(e) => onUpdateSettings({ multipleOf4: e.target.checked })}
              className="mt-0.5 w-4 h-4 rounded border-[#3d3d46] bg-[#141416] accent-[#55ab9f] cursor-pointer shrink-0"
            />
            <div className="space-y-0.5">
              <span className="block text-xs font-medium text-[#dcdce0] group-hover:text-white">
                {t.multipleOf4}
              </span>
              <span className="block text-[11px] text-[#787882] leading-snug">
                {t.multipleOf4Help}
              </span>
            </div>
          </label>
        </section>

        {/* Section 4: Batch Naming */}
        <section className="p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9898a2] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#6ec2b7]" />
              {t.sectionNaming}
            </h2>
            {hasCustomNameLocks && (
              <button
                type="button"
                id="btn-reset-custom-names"
                onClick={onResetCustomNames}
                className="text-[11px] text-[#7fd1c7] hover:text-[#a6ebe2] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {t.resetCustomNames}
              </button>
            )}
          </div>

          {mode === 'multi' && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="chk-keep-original-name"
                type="checkbox"
                checked={naming.useOriginalFilename}
                onChange={(e) => onUpdateNaming({ useOriginalFilename: e.target.checked })}
                className="w-4 h-4 rounded border-[#3d3d46] bg-[#141416] accent-[#55ab9f] cursor-pointer"
              />
              <span className="text-xs font-medium text-[#dcdce0]">{t.keepOriginalName}</span>
            </label>
          )}

          {(mode === 'sheet' || !naming.useOriginalFilename) && (
            <div className="space-y-2.5">
              <div className="space-y-1">
                <label htmlFor="input-naming-prefix" className="block text-[11px] text-[#9898a2]">
                  {t.batchPrefix}
                </label>
                <input
                  id="input-naming-prefix"
                  type="text"
                  value={naming.prefix}
                  onChange={(e) => onUpdateNaming({ prefix: e.target.value })}
                  placeholder="prop"
                  className="w-full h-8 px-2.5 rounded-md border border-[#32323a] bg-[#141416] text-xs font-mono-num text-[#e2e2e6] focus:border-[#55ab9f] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label htmlFor="input-naming-start" className="block text-[11px] text-[#9898a2]">
                    {t.startNumber}
                  </label>
                  <input
                    id="input-naming-start"
                    type="number"
                    min={0}
                    max={9999}
                    value={naming.startIndex}
                    onChange={(e) =>
                      onUpdateNaming({ startIndex: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full h-8 px-2 rounded-md border border-[#32323a] bg-[#141416] text-xs font-mono-num text-[#e2e2e6] focus:border-[#55ab9f] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="input-naming-digits" className="block text-[11px] text-[#9898a2]">
                    {t.zeroDigits}
                  </label>
                  <select
                    id="input-naming-digits"
                    value={naming.zeroPad}
                    onChange={(e) => onUpdateNaming({ zeroPad: Number(e.target.value) })}
                    className="w-full h-8 px-2 rounded-md border border-[#32323a] bg-[#141416] text-xs font-mono-num text-[#e2e2e6] focus:border-[#55ab9f] focus:outline-none"
                  >
                    <option value={1}>1 (1, 2)</option>
                    <option value={2}>2 (01, 02)</option>
                    <option value={3}>3 (001, 002)</option>
                    <option value={4}>4 (0001)</option>
                  </select>
                </div>
              </div>

              <div className="px-2.5 py-1.5 rounded-md bg-[#141416] border border-[#2b2b31] flex items-center justify-between text-[11px]">
                <span className="text-[#787882]">{t.patternPreview}</span>
                <span className="font-mono-num text-[#7fd1c7] truncate ml-2">{patternExample}</span>
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#787882] leading-snug">{t.dedupeNotice}</p>
        </section>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Rail */}
      <aside className="hidden lg:block w-[296px] shrink-0 h-full overflow-hidden">
        {sidebarBody}
      </aside>

      {/* Mobile / Portrait iPad Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[300px] max-w-[85vw] h-full shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}

import { useRef, useState } from 'react';
import { AlertTriangle, FileImage, Upload, X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { DownscaleStrategy } from '../engine/canvasUtils';
import type { HighResWarningPayload, ImportMode } from '../types/prop';

interface UploadDropzoneProps {
  t: TranslationDict;
  mode: ImportMode;
  onFilesSelected: (files: File[]) => void;
}

export function UploadDropzone({ t, mode, onFilesSelected }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileList = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const pngFiles = Array.from(list).filter(
      (f) => f.type === 'image/png' || f.name.toLowerCase().endsWith('.png')
    );
    if (pngFiles.length === 0) {
      window.alert(t.invalidFileAlert);
      return;
    }
    onFilesSelected(mode === 'sheet' ? [pngFiles[0]] : pngFiles);
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-auto">
      <div
        id="upload-dropzone"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFileList(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`w-full max-w-xl rounded-xl border-2 border-dashed p-8 sm:p-12 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-sky-400 bg-sky-500/10 scale-[1.01]'
            : 'border-[#2f3644] bg-[#15181f] hover:border-slate-500 hover:bg-[#191d25]'
        }`}
      >
        <input
          ref={inputRef}
          id="file-upload-input"
          type="file"
          accept="image/png,.png"
          multiple={mode === 'multi'}
          className="hidden"
          onChange={(e) => {
            handleFileList(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="mx-auto w-14 h-14 rounded-xl bg-[#1f2530] border border-[#313847] flex items-center justify-center mb-5">
          {mode === 'sheet' ? (
            <FileImage className="w-7 h-7 text-sky-400" />
          ) : (
            <Upload className="w-7 h-7 text-sky-400" />
          )}
        </div>

        <h2 className="text-lg font-semibold text-slate-100 mb-2">
          {mode === 'sheet' ? t.uploadTitleSheet : t.uploadTitleMulti}
        </h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
          {mode === 'sheet' ? t.uploadSubtitleSheet : t.uploadSubtitleMulti}
        </p>

        <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm shadow-sm transition">
          <Upload className="w-4 h-4" />
          {t.uploadButton}
        </span>

        <p className="mt-6 text-[11px] text-slate-500 font-medium">{t.dropzoneHint}</p>
      </div>
    </div>
  );
}

interface HighResModalProps {
  t: TranslationDict;
  payload: HighResWarningPayload | null;
  onSelectStrategy: (strategy: DownscaleStrategy) => void;
  onCancel: () => void;
}

export function HighResWarningModal({
  t,
  payload,
  onSelectStrategy,
  onCancel,
}: HighResModalProps) {
  if (!payload) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="highres-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#323946] bg-[#161a22] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#262b35] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <h3 id="highres-modal-title" className="text-sm font-semibold text-slate-100">
              {t.highResTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-md text-slate-400 hover:text-slate-100 hover:bg-[#232834] flex items-center justify-center"
            aria-label={t.cancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{t.highResDesc}</p>

          <div className="max-h-36 overflow-y-auto rounded-lg border border-[#262b35] bg-[#101319] divide-y divide-[#1f242e]">
            {payload.oversizedFiles.map((item) => (
              <div
                key={item.name}
                className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
              >
                <span className="truncate text-slate-200 font-medium">{item.name}</span>
                <span className="font-mono-num text-amber-300 shrink-0">
                  {item.width}×{item.height} ({item.megapixels.toFixed(1)} MP)
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 pt-1">
            <button
              type="button"
              id="btn-highres-half"
              onClick={() => onSelectStrategy('half')}
              className="w-full py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs sm:text-sm transition text-left flex items-center justify-between"
            >
              <span>{t.highResScaleHalf}</span>
              <span className="font-mono-num text-[11px] bg-slate-950/15 px-1.5 py-0.5 rounded">
                0.5×
              </span>
            </button>

            <button
              type="button"
              id="btn-highres-fit"
              onClick={() => onSelectStrategy('fit4096')}
              className="w-full py-2.5 px-4 rounded-lg border border-[#333b49] bg-[#1e232d] hover:bg-[#272d3a] text-slate-100 font-medium text-xs sm:text-sm transition text-left flex items-center justify-between"
            >
              <span>{t.highResFit4096}</span>
              <span className="font-mono-num text-[11px] text-slate-400">≤ 4096px</span>
            </button>

            <button
              type="button"
              id="btn-highres-full"
              onClick={() => onSelectStrategy('full')}
              className="w-full py-2.5 px-4 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 font-medium text-xs sm:text-sm transition text-left flex items-center justify-between"
            >
              <span>{t.highResKeepFull}</span>
              <span className="font-mono-num text-[11px] text-amber-300">100%</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

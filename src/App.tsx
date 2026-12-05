import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Scissors } from 'lucide-react';
import { TRANSLATIONS } from './i18n/translations';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import {
  decodeFileToRawImage,
  isOversizedForSafari,
  probeImageDimensions,
  rawImageToObjectUrl,
  stripPngExtension,
  type DownscaleStrategy,
} from './engine/canvasUtils';
import {
  detectSheetSlices,
  extractSliceWithComponentMask,
  mergeSliceBoxes,
} from './engine/slicer';
import {
  alignAndRenderProp,
  computeUniformAutoSize,
  trimAndMeasureProp,
} from './engine/processor';
import { resolvePropName } from './engine/naming';
import { exportPropsZip, exportSinglePropPng } from './engine/exporter';
import { HeaderBar } from './components/HeaderBar';
import { HighResWarningModal, UploadDropzone } from './components/UploadDropzone';
import { ControlSidebar } from './components/ControlSidebar';
import { SheetOverlayView } from './components/SheetOverlayView';
import { PropsGrid } from './components/PropsGrid';
import { PropInspector } from './components/PropInspector';
import {
  DEFAULT_NAMING_SETTINGS,
  DEFAULT_PROCESSING_SETTINGS,
  type HighResWarningPayload,
  type ImportMode,
  type Language,
  type MultiFileAsset,
  type NamingSettings,
  type PreviewBackground,
  type ProcessedProp,
  type ProcessedPropMetrics,
  type ProcessingSettings,
  type PropNameOverride,
  type RawImageData,
  type SheetAsset,
  type SlicerResult,
  type WorkspaceView,
} from './types/prop';

interface ProcessedPropCore {
  id: string;
  originalName: string;
  metrics: ProcessedPropMetrics;
  outputRaw: RawImageData;
  previewUrl: string;
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [mode, setMode] = useState<ImportMode>('sheet');
  const [view, setView] = useState<WorkspaceView>('sheet');
  const [background, setBackground] = useState<PreviewBackground>('checker');
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const [settings, setSettings] = useState<ProcessingSettings>(DEFAULT_PROCESSING_SETTINGS);
  const [naming, setNaming] = useState<NamingSettings>(DEFAULT_NAMING_SETTINGS);
  const [nameOverrides, setNameOverrides] = useState<Record<string, PropNameOverride>>({});

  // Assets
  const [sheetAsset, setSheetAsset] = useState<SheetAsset | null>(null);
  const [multiAssets, setMultiAssets] = useState<MultiFileAsset[]>([]);
  const [slicerResult, setSlicerResult] = useState<SlicerResult | null>(null);
  const [hasManualSliceEdits, setHasManualSliceEdits] = useState(false);
  const [sliceResetNonce, setSliceResetNonce] = useState(0);

  // Processed props (decoupled from naming so typing names never re-encodes PNGs)
  const [processedCores, setProcessedCores] = useState<ProcessedPropCore[]>([]);
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [highResWarning, setHighResWarning] = useState<HighResWarningPayload | null>(null);

  // Memory safety refs for Object URL revocation (iPadOS Safari)
  const propPreviewUrlsRef = useRef<string[]>([]);
  const sheetPreviewUrlRef = useRef<string | null>(null);
  const assetIdCounterRef = useRef<number>(1);

  const t = TRANSLATIONS[lang];

  // Debounce heavy slider parameters (200ms) with instant flush on pointer/touch release
  const heavyParams = useMemo(
    () => ({
      alphaThreshold: settings.alphaThreshold,
      gapMergeRadius: settings.gapMergeRadius,
      minSliceSize: settings.minSliceSize,
    }),
    [settings.alphaThreshold, settings.gapMergeRadius, settings.minSliceSize]
  );

  const [debouncedHeavy, flushHeavy] = useDebouncedValue(heavyParams, 200);

  // Cleanup all Object URLs on unmount
  useEffect(() => {
    return () => {
      for (const url of propPreviewUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      propPreviewUrlsRef.current = [];
      if (sheetPreviewUrlRef.current) {
        URL.revokeObjectURL(sheetPreviewUrlRef.current);
        sheetPreviewUrlRef.current = null;
      }
    };
  }, []);

  // Re-run Sheet Auto-Slicer whenever sheetAsset or debounced slicer parameters change
  useEffect(() => {
    if (!sheetAsset) {
      setSlicerResult(null);
      setHasManualSliceEdits(false);
      return;
    }
    const detected = detectSheetSlices(
      sheetAsset.raw,
      debouncedHeavy.alphaThreshold,
      debouncedHeavy.gapMergeRadius,
      debouncedHeavy.minSliceSize
    );
    setSlicerResult(detected);
    setHasManualSliceEdits(false);
  }, [
    sheetAsset,
    debouncedHeavy.alphaThreshold,
    debouncedHeavy.gapMergeRadius,
    debouncedHeavy.minSliceSize,
    sliceResetNonce,
  ]);

  // Core processing pipeline: trim -> compute Uniform Auto Max -> align -> render PNG Object URLs
  useEffect(() => {
    let cancelled = false;

    const runPipeline = async () => {
      const effectiveSettings: ProcessingSettings = {
        ...settings,
        alphaThreshold: debouncedHeavy.alphaThreshold,
        gapMergeRadius: debouncedHeavy.gapMergeRadius,
        minSliceSize: debouncedHeavy.minSliceSize,
      };

      const sourceEntries: Array<{ id: string; originalName: string; raw: RawImageData }> = [];

      if (mode === 'sheet') {
        if (sheetAsset && slicerResult) {
          const activeBoxes = slicerResult.boxes.filter((b) => !b.deleted);
          for (let i = 0; i < activeBoxes.length; i++) {
            const box = activeBoxes[i];
            const maskedRaw = extractSliceWithComponentMask(
              sheetAsset.raw,
              slicerResult.rawLabelMap,
              box
            );
            sourceEntries.push({
              id: box.id,
              originalName: `${stripPngExtension(sheetAsset.fileName)}_${i + 1}`,
              raw: maskedRaw,
            });
          }
        }
      } else {
        for (const asset of multiAssets) {
          if (asset.deleted) continue;
          sourceEntries.push({
            id: asset.id,
            originalName: asset.baseName,
            raw: asset.raw,
          });
        }
      }

      if (sourceEntries.length === 0) {
        for (const oldUrl of propPreviewUrlsRef.current) {
          URL.revokeObjectURL(oldUrl);
        }
        propPreviewUrlsRef.current = [];
        setProcessedCores([]);
        setIsProcessing(false);
        return;
      }

      setIsProcessing(true);

      const trimmedList = sourceEntries.map((entry) =>
        trimAndMeasureProp(entry.id, entry.originalName, entry.raw, effectiveSettings)
      );

      // Uses pivot-compensated symmetric baseWidth so leaning props never clip in Uniform Auto Max
      const uniformAutoSize = computeUniformAutoSize(trimmedList);

      const newCores: ProcessedPropCore[] = [];
      const createdUrls: string[] = [];

      try {
        for (const item of trimmedList) {
          if (cancelled) break;
          const { metrics, outputRaw } = alignAndRenderProp(
            item,
            effectiveSettings,
            uniformAutoSize
          );
          const previewUrl = await rawImageToObjectUrl(outputRaw);
          if (cancelled) {
            URL.revokeObjectURL(previewUrl);
            break;
          }
          createdUrls.push(previewUrl);
          newCores.push({
            id: item.id,
            originalName: item.originalName,
            metrics,
            outputRaw,
            previewUrl,
          });
        }

        if (cancelled) {
          for (const url of createdUrls) {
            URL.revokeObjectURL(url);
          }
          return;
        }

        // Revoke previous batch Object URLs right before committing new batch
        const prevUrls = propPreviewUrlsRef.current;
        propPreviewUrlsRef.current = createdUrls;
        setProcessedCores(newCores);
        for (const oldUrl of prevUrls) {
          URL.revokeObjectURL(oldUrl);
        }
      } finally {
        if (!cancelled) {
          setIsProcessing(false);
        }
      }
    };

    void runPipeline();

    return () => {
      cancelled = true;
    };
  }, [
    mode,
    sheetAsset,
    slicerResult,
    multiAssets,
    debouncedHeavy.alphaThreshold,
    debouncedHeavy.gapMergeRadius,
    debouncedHeavy.minSliceSize,
    settings.eraseBelowThreshold,
    settings.paddingSide,
    settings.paddingTop,
    settings.paddingBottom,
    settings.horizontalCenterMode,
    settings.bottomBandRatio,
    settings.canvasSizingMode,
    settings.customCanvasWidth,
    settings.customCanvasHeight,
    settings.multipleOf4,
  ]);

  // Apply naming rules instantaneously without re-encoding canvases
  const resolvedProps: ProcessedProp[] = useMemo(() => {
    return processedCores.map((core, idx) => {
      const { displayName, isCustomName } = resolvePropName(
        core.id,
        core.originalName,
        idx,
        mode,
        naming,
        nameOverrides
      );
      return {
        ...core,
        displayName,
        isCustomName,
      };
    });
  }, [processedCores, mode, naming, nameOverrides]);

  // Keep selectedPropId valid
  useEffect(() => {
    if (resolvedProps.length === 0) {
      setSelectedPropId(null);
      return;
    }
    if (!selectedPropId || !resolvedProps.some((p) => p.id === selectedPropId)) {
      setSelectedPropId(resolvedProps[0].id);
    }
  }, [resolvedProps, selectedPropId]);

  const selectedProp = useMemo(
    () => resolvedProps.find((p) => p.id === selectedPropId) ?? null,
    [resolvedProps, selectedPropId]
  );

  // Decode & ingest uploaded PNG files
  const ingestFilesWithStrategy = useCallback(
    async (files: File[], targetMode: ImportMode, strategy: DownscaleStrategy) => {
      setIsProcessing(true);
      try {
        if (targetMode === 'sheet') {
          const file = files[0];
          const decoded = await decodeFileToRawImage(file, strategy);
          const previewUrl = await rawImageToObjectUrl(decoded.raw);

          if (sheetPreviewUrlRef.current) {
            URL.revokeObjectURL(sheetPreviewUrlRef.current);
          }
          sheetPreviewUrlRef.current = previewUrl;

          setSheetAsset({
            fileName: file.name,
            originalWidth: decoded.originalWidth,
            originalHeight: decoded.originalHeight,
            scaleFactor: decoded.scaleFactor,
            raw: decoded.raw,
            previewUrl,
          });
          setView('sheet');
          setNameOverrides({});
        } else {
          const added: MultiFileAsset[] = [];
          for (const file of files) {
            const decoded = await decodeFileToRawImage(file, strategy);
            const id = `multi-${assetIdCounterRef.current++}`;
            added.push({
              id,
              fileName: file.name,
              baseName: stripPngExtension(file.name),
              originalWidth: decoded.originalWidth,
              originalHeight: decoded.originalHeight,
              scaleFactor: decoded.scaleFactor,
              raw: decoded.raw,
              deleted: false,
            });
          }
          setMultiAssets((prev) => [...prev, ...added]);
          setView('inspector');
        }
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      const oversized: HighResWarningPayload['oversizedFiles'] = [];
      for (const file of files) {
        try {
          const { width, height } = await probeImageDimensions(file);
          if (isOversizedForSafari(width, height)) {
            oversized.push({
              name: file.name,
              width,
              height,
              megapixels: (width * height) / 1_000_000,
            });
          }
        } catch {
          // Proceed and let decoder report if corrupt
        }
      }

      if (oversized.length > 0) {
        setHighResWarning({
          mode,
          files,
          oversizedFiles: oversized,
        });
        return;
      }

      await ingestFilesWithStrategy(files, mode, 'full');
    },
    [mode, ingestFilesWithStrategy]
  );

  const handleHighResChoice = async (strategy: DownscaleStrategy) => {
    if (!highResWarning) return;
    const { files, mode: warnMode } = highResWarning;
    setHighResWarning(null);
    await ingestFilesWithStrategy(files, warnMode, strategy);
  };

  const handleChangeMode = (nextMode: ImportMode) => {
    setMode(nextMode);
    if (nextMode === 'multi') {
      setView('inspector');
    } else if (sheetAsset) {
      setView('sheet');
    }
  };

  const handleClearAll = () => {
    if (mode === 'sheet') {
      if (sheetPreviewUrlRef.current) {
        URL.revokeObjectURL(sheetPreviewUrlRef.current);
        sheetPreviewUrlRef.current = null;
      }
      setSheetAsset(null);
      setSlicerResult(null);
      setHasManualSliceEdits(false);
    } else {
      setMultiAssets([]);
    }
    setNameOverrides({});
    setSelectedPropId(null);
  };

  const handleMergeBoxes = (selectedIds: Set<string>) => {
    setSlicerResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        boxes: mergeSliceBoxes(prev.boxes, selectedIds),
      };
    });
    setHasManualSliceEdits(true);
  };

  const handleDeleteBoxes = (selectedIds: Set<string>) => {
    setSlicerResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        boxes: prev.boxes.map((b) => (selectedIds.has(b.id) ? { ...b, deleted: true } : b)),
      };
    });
    setHasManualSliceEdits(true);
  };

  const handleRestoreDeletedBoxes = () => {
    setSlicerResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        boxes: prev.boxes.map((b) => ({ ...b, deleted: false })),
      };
    });
  };

  const handleDeleteSingleProp = (id: string) => {
    if (mode === 'sheet') {
      handleDeleteBoxes(new Set([id]));
    } else {
      setMultiAssets((prev) =>
        prev.map((a) => (a.id === id ? { ...a, deleted: true } : a))
      );
    }
  };

  const handleRenameProp = (id: string, newName: string) => {
    setNameOverrides((prev) => ({
      ...prev,
      [id]: {
        customName: newName,
        locked: true,
      },
    }));
  };

  const handleUnlockPropName = (id: string) => {
    setNameOverrides((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleExportZip = async () => {
    if (resolvedProps.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      const archiveName =
        mode === 'sheet' && sheetAsset
          ? `${stripPngExtension(sheetAsset.fileName)}_props`
          : `${naming.prefix || 'props'}_unity_export`;
      await exportPropsZip(resolvedProps, archiveName);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadSingle = async (prop: ProcessedProp) => {
    await exportSinglePropPng(prop);
  };

  const hasContent =
    mode === 'sheet'
      ? Boolean(sheetAsset)
      : multiAssets.some((a) => !a.deleted);

  const hasCustomNameLocks = Object.keys(nameOverrides).length > 0;

  return (
    <div className="h-full w-full flex flex-col bg-[#161618] text-[#e2e2e6] overflow-hidden">
      <HeaderBar
        t={t}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'th' : 'en'))}
        mode={mode}
        onChangeMode={handleChangeMode}
        view={view}
        onChangeView={setView}
        hasSheet={Boolean(sheetAsset)}
        propCount={resolvedProps.length}
        isExporting={isExporting}
        isProcessing={isProcessing}
        onExportZip={handleExportZip}
        onClearAll={handleClearAll}
        onToggleMobileControls={() => setMobileControlsOpen((v) => !v)}
      />

      {/* Mobile Sheet/Inspector Switcher Strip */}
      {mode === 'sheet' && sheetAsset && (
        <div className="sm:hidden px-3 py-1.5 border-b border-[#2b2b31] bg-[#1c1c20] flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setView('sheet')}
            className={`flex-1 py-1.5 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 ${
              view === 'sheet'
                ? 'bg-[#4fa69c]/18 text-[#92dcd3] border border-[#4fa69c]/45'
                : 'bg-[#232328] text-[#9898a2] border border-transparent'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            {t.viewSheet}
          </button>
          <button
            type="button"
            onClick={() => setView('inspector')}
            className={`flex-1 py-1.5 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 ${
              view === 'inspector'
                ? 'bg-[#4fa69c]/18 text-[#92dcd3] border border-[#4fa69c]/45'
                : 'bg-[#232328] text-[#9898a2] border border-transparent'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {t.viewInspector} ({resolvedProps.length})
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <ControlSidebar
          t={t}
          mode={mode}
          settings={settings}
          onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
          onFlushHeavySliders={() => flushHeavy()}
          naming={naming}
          onUpdateNaming={(patch) => setNaming((prev) => ({ ...prev, ...patch }))}
          hasCustomNameLocks={hasCustomNameLocks}
          onResetCustomNames={() => setNameOverrides({})}
          hasManualSliceEdits={hasManualSliceEdits}
          onResetManualSlices={() => setSliceResetNonce((n) => n + 1)}
          onAddFiles={handleFilesSelected}
          hasContent={hasContent}
          mobileOpen={mobileControlsOpen}
          onCloseMobile={() => setMobileControlsOpen(false)}
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {!hasContent ? (
            <UploadDropzone
              t={t}
              mode={mode}
              onFilesSelected={handleFilesSelected}
            />
          ) : mode === 'sheet' && view === 'sheet' && sheetAsset && slicerResult ? (
            <SheetOverlayView
              t={t}
              sheet={sheetAsset}
              boxes={slicerResult.boxes}
              background={background}
              onChangeBackground={setBackground}
              onMergeBoxes={handleMergeBoxes}
              onDeleteBoxes={handleDeleteBoxes}
              onRestoreDeleted={handleRestoreDeletedBoxes}
              onGoToInspector={() => setView('inspector')}
            />
          ) : (
            <div className="flex-1 flex flex-col md:flex-row min-h-0 min-w-0 overflow-hidden">
              <PropsGrid
                t={t}
                propsList={resolvedProps}
                selectedId={selectedPropId}
                background={background}
                onSelect={setSelectedPropId}
                onRename={handleRenameProp}
                onUnlockName={handleUnlockPropName}
                onDelete={handleDeleteSingleProp}
                onDownloadSingle={handleDownloadSingle}
              />
              <PropInspector
                t={t}
                prop={selectedProp}
                background={background}
                onChangeBackground={setBackground}
                onDownloadSingle={handleDownloadSingle}
                onDeleteProp={handleDeleteSingleProp}
              />
            </div>
          )}
        </main>
      </div>

      <HighResWarningModal
        t={t}
        payload={highResWarning}
        onSelectStrategy={handleHighResChoice}
        onCancel={() => setHighResWarning(null)}
      />
    </div>
  );
}

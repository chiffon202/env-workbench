import type { Language } from '../types/prop';

export interface TranslationDict {
  appTitle: string;
  appSubtitle: string;
  modeMulti: string;
  modeSheet: string;
  viewSheet: string;
  viewInspector: string;
  exportZip: string;
  exporting: string;
  clearAll: string;
  controls: string;
  uploadTitleMulti: string;
  uploadTitleSheet: string;
  uploadSubtitleMulti: string;
  uploadSubtitleSheet: string;
  uploadButton: string;
  addMoreFiles: string;
  replaceSheet: string;
  dropzoneHint: string;
  sectionSlicer: string;
  gapMergeRadius: string;
  gapMergeHelp: string;
  minSizeFilter: string;
  minSizeHelp: string;
  reDetectSlices: string;
  sectionPixel: string;
  alphaThreshold: string;
  alphaThresholdHelp: string;
  eraseBelowThreshold: string;
  eraseBelowThresholdHelp: string;
  sectionAlignment: string;
  paddingSide: string;
  paddingTop: string;
  paddingBottom: string;
  paddingBottomHelp: string;
  horizontalCenter: string;
  centerBBox: string;
  centerBottomBand: string;
  centerBottomBandHelp: string;
  canvasMode: string;
  tightCrop: string;
  uniformAuto: string;
  uniformCustom: string;
  customWidth: string;
  customHeight: string;
  multipleOf4: string;
  multipleOf4Help: string;
  sectionNaming: string;
  keepOriginalName: string;
  batchPrefix: string;
  startNumber: string;
  zeroDigits: string;
  patternPreview: string;
  resetCustomNames: string;
  sheetToolbarHint: string;
  selectedCount: string;
  mergeSelected: string;
  deleteSelected: string;
  selectAll: string;
  deselectAll: string;
  restoreDeleted: string;
  inspectProps: string;
  propsCount: string;
  noPropsDetected: string;
  noPropsHint: string;
  inspectorEmpty: string;
  bgChecker: string;
  bgDark: string;
  bgLight: string;
  overlayBBox: string;
  overlayGround: string;
  overlayPivot: string;
  zoomFit: string;
  zoom100: string;
  downloadPng: string;
  deleteProp: string;
  overflowBadge: string;
  overflowWarning: string;
  customNameLocked: string;
  unlockName: string;
  renamePlaceholder: string;
  unityPivotLabel: string;
  outputSizeLabel: string;
  trimmedSizeLabel: string;
  highResTitle: string;
  highResDesc: string;
  highResScaleHalf: string;
  highResFit4096: string;
  highResKeepFull: string;
  cancel: string;
  processing: string;
  sheetScaleNotice: string;
  dedupeNotice: string;
  invalidFileAlert: string;
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en: {
    appTitle: '2.5D Prop Slicer & Aligner',
    appSubtitle: 'Procreate to Unity Bottom-Center PNG Workbench',
    modeMulti: 'Multi-File Batch',
    modeSheet: 'Sheet Auto-Slicer',
    viewSheet: 'Sheet Overlay',
    viewInspector: 'Props Inspector',
    exportZip: 'Export ZIP',
    exporting: 'Exporting...',
    clearAll: 'Clear',
    controls: 'Settings',
    uploadTitleMulti: 'Drop Procreate PNG Props Here',
    uploadTitleSheet: 'Drop a Multi-Prop PNG Sheet Here',
    uploadSubtitleMulti: 'Upload multiple transparent PNGs at once for batch trimming & Unity Bottom-Center alignment.',
    uploadSubtitleSheet: 'Upload a single PNG sheet with multiple hand-painted props to auto-detect, merge, trim & align.',
    uploadButton: 'Choose PNG Files',
    addMoreFiles: 'Add PNGs',
    replaceSheet: 'Replace Sheet',
    dropzoneHint: '100% client-side • Lossless sRGB PNG • PC & iPadOS Safari ready',
    sectionSlicer: 'Sheet Auto-Slicer',
    gapMergeRadius: 'Gap Merge Radius',
    gapMergeHelp: 'Bridges nearby floating strokes, leaves, or shadows into one prop without inflating crop bounds.',
    minSizeFilter: 'Min Size Filter',
    minSizeHelp: 'Ignores stray brush dust smaller than this max dimension.',
    reDetectSlices: 'Reset Manual Edits',
    sectionPixel: 'Alpha & Trimming',
    alphaThreshold: 'Alpha Threshold',
    alphaThresholdHelp: 'Pixels below this alpha are ignored when finding crop bounds.',
    eraseBelowThreshold: 'Erase pixels below threshold',
    eraseBelowThresholdHelp: 'Off preserves soft brush anti-aliasing inside the trimmed box; On hard-clips low-alpha dust to 0.',
    sectionAlignment: 'Padding & Unity Pivot',
    paddingSide: 'Side Padding (L/R)',
    paddingTop: 'Top Padding',
    paddingBottom: 'Bottom Padding',
    paddingBottomHelp: 'Default 0px keeps Unity Pivot (0.5, 0) flush on the ground.',
    horizontalCenter: 'Horizontal Alignment',
    centerBBox: 'Bounding Box Center',
    centerBottomBand: 'Bottom-Band Center (15%)',
    centerBottomBandHelp: 'Centers X on the bottom 15% base (ideal for leaning trees & asymmetric props).',
    canvasMode: 'Canvas Sizing',
    tightCrop: 'Tight Crop',
    uniformAuto: 'Uniform (Auto Max)',
    uniformCustom: 'Uniform (Custom)',
    customWidth: 'Width (px)',
    customHeight: 'Height (px)',
    multipleOf4: 'Multiple of 4 (Unity ETC2/DXT)',
    multipleOf4Help: 'Rounds width evenly L/R and adds extra vertical pixels to the TOP only so ground stays flush.',
    sectionNaming: 'Batch Naming',
    keepOriginalName: 'Keep original filenames',
    batchPrefix: 'Prefix',
    startNumber: 'Start #',
    zeroDigits: 'Digits',
    patternPreview: 'Preview',
    resetCustomNames: 'Reset Locked Names',
    sheetToolbarHint: 'Tap boxes to select for Merge or Delete',
    selectedCount: 'selected',
    mergeSelected: 'Merge Selected',
    deleteSelected: 'Delete Selected',
    selectAll: 'Select All',
    deselectAll: 'Clear Selection',
    restoreDeleted: 'Restore Deleted',
    inspectProps: 'Inspect Props',
    propsCount: 'Props',
    noPropsDetected: 'No props detected',
    noPropsHint: 'Try lowering Alpha Threshold or Min Size Filter.',
    inspectorEmpty: 'Select a prop from the list to inspect edges, Ground Line, and Bottom-Center Pivot.',
    bgChecker: 'Checker',
    bgDark: 'Dark',
    bgLight: 'Light',
    overlayBBox: 'BBox',
    overlayGround: 'Ground',
    overlayPivot: 'Pivot',
    zoomFit: 'Fit',
    zoom100: '100%',
    downloadPng: 'Download PNG',
    deleteProp: 'Remove Prop',
    overflowBadge: 'Overflow',
    overflowWarning: 'Artwork exceeds Custom Fixed Canvas bounds and will be clipped.',
    customNameLocked: 'Custom name locked',
    unlockName: 'Unlock to use batch pattern',
    renamePlaceholder: 'Prop name',
    unityPivotLabel: 'Unity Pivot',
    outputSizeLabel: 'Output',
    trimmedSizeLabel: 'Trimmed',
    highResTitle: 'High-Resolution PNG Detected (iPadOS Safari Guard)',
    highResDesc: 'Images above 4096px or 16.7 MP can exceed Safari canvas memory limits on iPadOS. Choose how to load:',
    highResScaleHalf: 'Downscale 0.5× (Recommended for iPad)',
    highResFit4096: 'Fit within 4096px',
    highResKeepFull: 'Keep 100% Original Resolution',
    cancel: 'Cancel',
    processing: 'Processing...',
    sheetScaleNotice: 'Loaded at',
    dedupeNotice: 'Duplicate names are auto-suffixed (_2, _3) in ZIP.',
    invalidFileAlert: 'Please select PNG image files (.png).',
  },
  th: {
    appTitle: '2.5D Prop Slicer & Aligner',
    appSubtitle: 'เตรียมไฟล์ PNG จาก Procreate เข้า Unity (Bottom-Center Pivot)',
    modeMulti: 'หลายไฟล์ (Batch)',
    modeSheet: 'ตัดแผ่นรวม (Sheet)',
    viewSheet: 'หน้าตัดบนแผ่น',
    viewInspector: 'ตรวจสอบชิ้นงาน',
    exportZip: 'ส่งออก ZIP',
    exporting: 'กำลังสร้าง ZIP...',
    clearAll: 'ล้างทั้งหมด',
    controls: 'ตั้งค่า',
    uploadTitleMulti: 'วางไฟล์ PNG พร็อพหลายชิ้นที่นี่',
    uploadTitleSheet: 'วางแผ่น PNG ที่มีหลายพร็อพที่นี่',
    uploadSubtitleMulti: 'อัปโหลดไฟล์ PNG พื้นใสหลายไฟล์พร้อมกันเพื่อตัดขอบและจัดฐาน Unity Bottom-Center',
    uploadSubtitleSheet: 'อัปโหลดแผ่น PNG 1 ใบเพื่อตรวจจับแยกพร็อพอัตโนมัติ รวมชิ้น ลบเศษสี และจัดฐานให้เท่ากัน',
    uploadButton: 'เลือกไฟล์ PNG',
    addMoreFiles: 'เพิ่มไฟล์ PNG',
    replaceSheet: 'เปลี่ยนแผ่นใหม่',
    dropzoneHint: 'ทำงานบนเบราว์เซอร์ 100% • Lossless sRGB PNG • รองรับ PC และ Safari บน iPadOS',
    sectionSlicer: 'การตัดแผ่นอัตโนมัติ (Sheet Auto-Slicer)',
    gapMergeRadius: 'ระยะรวมชิ้นใกล้กัน (Gap Merge)',
    gapMergeHelp: 'ช่วยรวมใบไม้หรือเศษสีที่ลอยใกล้พร็อพหลักโดยไม่ทำให้กรอบ Crop บานออก',
    minSizeFilter: 'ขนาดขั้นต่ำ (Min Size)',
    minSizeHelp: 'กรองเศษฝุ่นสีที่เล็กกว่าขนาดนี้ทิ้งอัตโนมัติ',
    reDetectSlices: 'รีเซ็ตการแก้กรอบ',
    sectionPixel: 'ค่า Alpha และการตัดขอบ',
    alphaThreshold: 'ค่าขีดจำกัด Alpha',
    alphaThresholdHelp: 'พิกเซลที่ Alpha ต่ำกว่าค่านี้จะไม่ถูกนับเป็นขอบภาพ',
    eraseBelowThreshold: 'ลบพิกเซลที่ต่ำกว่า Threshold ทิ้ง',
    eraseBelowThresholdHelp: 'ปิด (ค่าเริ่มต้น) = คงขอบพู่กันเนียนไว้ / เปิด = ล้างพิกเซลฝุ่นจางให้ใสสนิท',
    sectionAlignment: 'Padding และจุดหมุน Unity Pivot',
    paddingSide: 'ขอบซ้าย-ขวา (Side)',
    paddingTop: 'ขอบด้านบน (Top)',
    paddingBottom: 'ขอบด้านล่าง (Bottom)',
    paddingBottomHelp: 'ค่าเริ่มต้น 0px เพื่อให้ตั้ง Unity Pivot (0.5, 0) วางติดพื้นได้ทันที',
    horizontalCenter: 'การจัดกึ่งกลางแนวนอน',
    centerBBox: 'กึ่งกลางกรอบภาพ (BBox)',
    centerBottomBand: 'กึ่งกลางฐานล่าง 15% (Bottom-Band)',
    centerBottomBandHelp: 'หาจุดกึ่งกลางจากโคนฐานล่าง 15% เหมาะกับต้นไม้เอียงหรือพร็อพไม่สมมาตร',
    canvasMode: 'ขนาดแคนวาสผลลัพธ์',
    tightCrop: 'พอดีชิ้น (Tight Crop)',
    uniformAuto: 'เท่ากันอัตโนมัติ (Auto Max)',
    uniformCustom: 'กำหนดขนาดเอง (Custom)',
    customWidth: 'ความกว้าง (px)',
    customHeight: 'ความสูง (px)',
    multipleOf4: 'ปัดเศษหาร 4 ลงตัว (Unity ETC2/DXT)',
    multipleOf4Help: 'แนวนอนเฉลี่ยซ้าย-ขวา แนวตั้งเติมเฉพาะขอบบนเพื่อรักษา Bottom Padding ให้ติดพื้นเสมอ',
    sectionNaming: 'การตั้งชื่อไฟล์',
    keepOriginalName: 'ใช้ชื่อไฟล์เดิม',
    batchPrefix: 'คำนำหน้า (Prefix)',
    startNumber: 'เริ่มเลขที่',
    zeroDigits: 'จำนวนหลัก',
    patternPreview: 'ตัวอย่างชื่อ',
    resetCustomNames: 'ปลดล็อกชื่อที่แก้เอง',
    sheetToolbarHint: 'แตะเลือกกรอบเพื่อรวม (Merge) หรือลบ (Delete)',
    selectedCount: 'ชิ้นที่เลือก',
    mergeSelected: 'รวมกรอบที่เลือก',
    deleteSelected: 'ลบกรอบที่เลือก',
    selectAll: 'เลือกทั้งหมด',
    deselectAll: 'ยกเลิกการเลือก',
    restoreDeleted: 'กู้คืนที่ลบไป',
    inspectProps: 'ไปหน้าตรวจสอบชิ้นงาน',
    propsCount: 'ชิ้นงาน',
    noPropsDetected: 'ไม่พบชิ้นงานพร็อพ',
    noPropsHint: 'ลองลดค่า Alpha Threshold หรือ Min Size Filter',
    inspectorEmpty: 'เลือกพร็อพจากรายการเพื่อเช็กขอบภาพ เส้น Ground Line และจุดแดง Bottom-Center Pivot',
    bgChecker: 'ตารางใส',
    bgDark: 'พื้นเข้ม',
    bgLight: 'พื้นสว่าง',
    overlayBBox: 'กรอบ BBox',
    overlayGround: 'เส้นพื้น',
    overlayPivot: 'จุด Pivot',
    zoomFit: 'พอดีจอ',
    zoom100: '100%',
    downloadPng: 'โหลด PNG นี้',
    deleteProp: 'ลบชิ้นนี้',
    overflowBadge: 'ล้นกรอบ',
    overflowWarning: 'ขนาดพร็อพเกินขนาด Custom Fixed Canvas ที่กำหนดไว้และอาจถูกตัดขอบ',
    customNameLocked: 'ล็อกชื่อที่แก้เองแล้ว',
    unlockName: 'ปลดล็อกเพื่อกลับไปใช้ชื่อตาม Pattern',
    renamePlaceholder: 'ชื่อพร็อพ',
    unityPivotLabel: 'Unity Pivot',
    outputSizeLabel: 'ขนาดส่งออก',
    trimmedSizeLabel: 'ขนาดเนื้อภาพ',
    highResTitle: 'ตรวจพบภาพความละเอียดสูง (ระบบป้องกัน Safari บน iPadOS)',
    highResDesc: 'ภาพที่ใหญ่กว่า 4096px หรือ 16.7 MP อาจเกินขีดจำกัดหน่วยความจำ Canvas บน iPadOS กรุณาเลือกรูปแบบการโหลด:',
    highResScaleHalf: 'ย่อขนาด 0.5× (แนะนำสำหรับ iPad)',
    highResFit4096: 'ย่อให้ไม่เกิน 4096px',
    highResKeepFull: 'โหลดความละเอียดเต็ม 100%',
    cancel: 'ยกเลิก',
    processing: 'กำลังประมวลผล...',
    sheetScaleNotice: 'โหลดที่สเกล',
    dedupeNotice: 'ชื่อไฟล์ซ้ำจะถูกเติม _2, _3 อัตโนมัติตอนส่งออก ZIP',
    invalidFileAlert: 'กรุณาเลือกไฟล์ภาพสกุล PNG (.png) เท่านั้น',
  },
};

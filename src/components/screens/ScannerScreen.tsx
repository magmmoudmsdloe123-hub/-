import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ImageUp,
  Keyboard,
  Loader2,
  Plus,
  RefreshCw,
  ScanLine,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { PRODUCTS, TEXT } from '../../data/storeData';
import { DietFilter, Lang } from '../../types';
import { MediaImage } from '../MediaImage';

interface ScannerScreenProps {
  lang: Lang;
  dietFilter: DietFilter;
  selectedIndex: number;
  onDietFilterChange: (diet: DietFilter) => void;
  onScanProduct: (index: number) => void;
  onRecordScan: () => void;
  onAddScannedToCart: (name: string, price: number) => void;
  onToast: (msg: string) => void;
}

interface ScannedResult {
  source: 'store' | 'external' | 'saved' | 'unknown';
  sourceLabel?: string;
  barcode: string;
  name: string;
  brand?: string;
  category?: string;
  aisleOrder?: number;
  price: number | null;
  image?: string;
  imageFit?: 'cover' | 'contain';
  benefits?: string;
  usage?: string;
  ingredients?: string;
  alt?: string;
  allergen: 'none' | 'lactose' | 'gluten';
  caloriesPerServing?: string;
}

interface SavedCustomBarcode {
  barcode: string;
  name: string;
  price: number;
  image?: string;
  brand?: string;
  allergen?: 'none' | 'lactose' | 'gluten';
}

const CUSTOM_BARCODES_KEY = 'fathalla_custom_barcodes_v1';

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.CODABAR,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.AZTEC,
  Html5QrcodeSupportedFormats.PDF_417,
];

function readSavedBarcodes(): Record<string, SavedCustomBarcode> {
  try {
    const raw = window.localStorage.getItem(CUSTOM_BARCODES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, SavedCustomBarcode>) : {};
  } catch {
    return {};
  }
}

function writeSavedBarcode(entry: SavedCustomBarcode) {
  try {
    const all = readSavedBarcodes();
    all[entry.barcode] = entry;
    window.localStorage.setItem(CUSTOM_BARCODES_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}

function playScanBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1040, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    window.setTimeout(() => void ctx.close(), 250);
  } catch {
    // ignore audio block
  }
}

function buildLocalResult(index: number, lang: Lang): ScannedResult {
  const p = PRODUCTS[index] ?? PRODUCTS[0];
  return {
    source: 'store',
    barcode: p.barcode,
    name: lang === 'ar' ? p.nameAr : p.nameEn,
    category: lang === 'ar' ? p.categoryAr : p.categoryEn,
    aisleOrder: p.aisleOrder,
    price: p.price,
    image: p.image,
    imageFit: p.imageFit,
    benefits: lang === 'ar' ? p.benefitsAr : p.benefitsEn,
    usage: lang === 'ar' ? p.usageAr : p.usageEn,
    alt: lang === 'ar' ? p.altAr : p.altEn,
    allergen: p.allergen,
    caloriesPerServing: p.caloriesPerServing,
  };
}

/** Downscale large phone photos so decoding is fast and accurate */
async function createNormalizedImageBlob(file: File): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      if (img.width <= maxDim && img.height <= maxDim) {
        resolve(file);
        return;
      }
      const scale = Math.min(maxDim / img.width, maxDim / img.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.92,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

/** Try the browser's hardware-accelerated BarcodeDetector API on an image file if supported */
async function tryNativeBarcodeDetector(file: File): Promise<string | null> {
  type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => {
    detect: (source: ImageBitmap) => Promise<{ rawValue?: string }[]>;
  };
  const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const detector = new Detector();
    const results = await detector.detect(bitmap);
    bitmap.close?.();
    const hit = results.find((r) => r.rawValue && r.rawValue.trim().length > 0);
    return hit?.rawValue?.trim() ?? null;
  } catch {
    return null;
  }
}

export function ScannerScreen({
  lang,
  dietFilter,
  selectedIndex,
  onDietFilterChange,
  onScanProduct,
  onRecordScan,
  onAddScannedToCart,
  onToast,
}: ScannerScreenProps) {
  const currency = TEXT[lang].currency;
  const readerContainerId = 'fathalla-barcode-reader';
  const fileScannerContainerId = 'fathalla-barcode-file-reader';
  const qrInstanceRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastDecodedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const isMountedRef = useRef(true);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [activeCameraIdx, setActiveCameraIdx] = useState<number>(0);
  const [manualCode, setManualCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [result, setResult] = useState<ScannedResult>(() => buildLocalResult(selectedIndex, lang));
  const [customPrice, setCustomPrice] = useState('');
  const [customName, setCustomName] = useState('');
  const [recentCodes, setRecentCodes] = useState<{ code: string; name: string }[]>([]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      const inst = qrInstanceRef.current;
      if (inst) {
        qrInstanceRef.current = null;
        if (inst.isScanning) {
          void inst.stop().then(() => inst.clear()).catch(() => {});
        } else {
          try {
            inst.clear();
          } catch {
            // ignore
          }
        }
      }
    };
  }, []);

  const stopCamera = useCallback(async () => {
    const inst = qrInstanceRef.current;
    if (!inst) {
      setCameraActive(false);
      return;
    }
    try {
      if (inst.isScanning) {
        await inst.stop();
      }
      inst.clear();
    } catch {
      // ignore cleanup errors
    } finally {
      qrInstanceRef.current = null;
      if (isMountedRef.current) {
        setCameraActive(false);
        setCameraBusy(false);
      }
    }
  }, []);

  const lookupBarcode = useCallback(
    async (rawCode: string, fromCamera = false) => {
      const code = rawCode.trim();
      if (!code) return;

      const now = Date.now();
      if (fromCamera && lastDecodedRef.current.code === code && now - lastDecodedRef.current.at < 2500) {
        return;
      }
      lastDecodedRef.current = { code, at: now };

      if (fromCamera) {
        playScanBeep();
        void stopCamera();
      }

      onRecordScan();

      // 1) Check in-store catalog first
      const localIdx = PRODUCTS.findIndex((p) => p.barcode === code);
      if (localIdx !== -1) {
        const localRes = buildLocalResult(localIdx, lang);
        setResult(localRes);
        setCustomPrice(String(localRes.price ?? ''));
        setCustomName(localRes.name);
        onScanProduct(localIdx);
        setRecentCodes((prev) =>
          [{ code, name: localRes.name }, ...prev.filter((r) => r.code !== code)].slice(0, 6),
        );
        onToast(
          lang === 'ar'
            ? `تم مسح المنتج: ${localRes.name}`
            : `Scanned: ${localRes.name}`,
        );
        return;
      }

      // 2) Check global databases (Open Food Facts + Open Beauty Facts + Open Products Facts + UPC)
      setLookupLoading(true);
      try {
        const res = await fetch(`/api/barcode/${encodeURIComponent(code)}`);
        const data = (await res.json()) as {
          found?: boolean;
          sourceLabel?: string;
          barcode?: string;
          name?: string;
          brand?: string;
          category?: string;
          quantity?: string;
          image?: string;
          ingredients?: string;
          allergen?: 'none' | 'lactose' | 'gluten';
          caloriesPerServing?: string;
        };

        if (!isMountedRef.current) return;

        // Also check device's locally remembered price/name
        const savedMap = readSavedBarcodes();
        const savedItem = savedMap[code];

        if (data.found && data.name) {
          const extResult: ScannedResult = {
            source: 'external',
            sourceLabel: data.sourceLabel || 'Open Food Facts',
            barcode: code,
            name: data.quantity ? `${data.name} (${data.quantity})` : data.name,
            brand: data.brand,
            category: data.category,
            price: savedItem?.price ?? null,
            image: data.image || savedItem?.image || undefined,
            imageFit: 'contain',
            ingredients: data.ingredients || undefined,
            allergen: data.allergen ?? savedItem?.allergen ?? 'none',
            caloriesPerServing: data.caloriesPerServing || undefined,
          };
          setResult(extResult);
          setCustomName(savedItem?.name || extResult.name);
          setCustomPrice(savedItem ? String(savedItem.price) : '');
          setRecentCodes((prev) =>
            [{ code, name: extResult.name }, ...prev.filter((r) => r.code !== code)].slice(0, 6),
          );
          onToast(
            lang === 'ar'
              ? `تم العثور على المنتج: ${extResult.name}`
              : `Found product: ${extResult.name}`,
          );
        } else if (savedItem) {
          const remembered: ScannedResult = {
            source: 'saved',
            sourceLabel: lang === 'ar' ? 'محفوظ على جهازك' : 'Saved on device',
            barcode: code,
            name: savedItem.name,
            brand: savedItem.brand,
            price: savedItem.price,
            image: savedItem.image,
            imageFit: 'contain',
            allergen: savedItem.allergen ?? 'none',
          };
          setResult(remembered);
          setCustomName(savedItem.name);
          setCustomPrice(String(savedItem.price));
          setRecentCodes((prev) =>
            [{ code, name: savedItem.name }, ...prev.filter((r) => r.code !== code)].slice(0, 6),
          );
          onToast(
            lang === 'ar'
              ? `تم التعرف على منتج محفوظ: ${savedItem.name}`
              : `Recognized saved product: ${savedItem.name}`,
          );
        } else {
          const unknownResult: ScannedResult = {
            source: 'unknown',
            barcode: code,
            name: lang === 'ar' ? `منتج باركود ${code}` : `Item ${code}`,
            price: null,
            allergen: 'none',
          };
          setResult(unknownResult);
          setCustomName('');
          setCustomPrice('');
          setRecentCodes((prev) =>
            [{ code, name: unknownResult.name }, ...prev.filter((r) => r.code !== code)].slice(0, 6),
          );
          onToast(
            lang === 'ar'
              ? 'تم قراءة الباركود! أدخل اسمه وسعره وسيتذكره التطبيق تلقائياً.'
              : 'Barcode read! Enter name & price and the app will remember it.',
          );
        }
      } catch {
        if (!isMountedRef.current) return;
        const savedItem = readSavedBarcodes()[code];
        if (savedItem) {
          const remembered: ScannedResult = {
            source: 'saved',
            sourceLabel: lang === 'ar' ? 'محفوظ على جهازك (أوفلاين)' : 'Saved locally (offline)',
            barcode: code,
            name: savedItem.name,
            price: savedItem.price,
            image: savedItem.image,
            allergen: savedItem.allergen ?? 'none',
          };
          setResult(remembered);
          setCustomName(savedItem.name);
          setCustomPrice(String(savedItem.price));
        } else {
          const fallback: ScannedResult = {
            source: 'unknown',
            barcode: code,
            name: lang === 'ar' ? `منتج باركود ${code}` : `Item ${code}`,
            price: null,
            allergen: 'none',
          };
          setResult(fallback);
          setCustomName('');
          setCustomPrice('');
        }
        onToast(
          lang === 'ar'
            ? 'تم قراءة الباركود أوفلاين. أدخل السعر لإضافته للعربة.'
            : 'Barcode captured offline. Enter its price to add to cart.',
        );
      } finally {
        if (isMountedRef.current) setLookupLoading(false);
      }
    },
    [lang, onRecordScan, onScanProduct, onToast, stopCamera],
  );

  const startCamera = useCallback(
    async (explicitCameraId?: string) => {
      setCameraError(null);
      setCameraBusy(true);

      if (qrInstanceRef.current) {
        await stopCamera();
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraBusy(false);
        setCameraError(
          lang === 'ar'
            ? 'المتصفح الحالي لا يدعم تشغيل الكاميرا مباشرة. استخدم زر "التقاط / رفع صورة" أو أدخل رقم الباركود يدوياً.'
            : 'Live camera is not supported in this browser context. Use Upload Photo or Manual Entry below.',
        );
        return;
      }

      const scanner = new Html5Qrcode(readerContainerId, {
        formatsToSupport: SUPPORTED_FORMATS,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
        verbose: false,
      });
      qrInstanceRef.current = scanner;

      const scanConfig = {
        fps: 12,
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
          const safeW = Math.max(220, viewfinderWidth);
          const safeH = Math.max(160, viewfinderHeight);
          return {
            width: Math.min(360, Math.floor(safeW * 0.85)),
            height: Math.min(220, Math.floor(safeH * 0.65)),
          };
        },
        disableFlip: false,
      };

      try {
        const cameraTarget: string | MediaTrackConstraints = explicitCameraId
          ? explicitCameraId
          : { facingMode: 'environment' };

        try {
          await scanner.start(
            cameraTarget,
            scanConfig,
            (decodedText) => {
              void lookupBarcode(decodedText, true);
            },
            () => {
              // ignore per-frame decode misses
            },
          );
        } catch (firstErr) {
          // If facingMode constraint fails (e.g. desktop webcam), fall back to device list
          if (explicitCameraId) throw firstErr;
          const devices = await Html5Qrcode.getCameras();
          if (!devices || devices.length === 0) throw firstErr;
          if (isMountedRef.current) {
            setCameras(devices.map((d) => ({ id: d.id, label: d.label })));
          }
          const backIdx = devices.findIndex((d) =>
            /back|rear|environment|خلف/i.test(d.label),
          );
          const chosenIdx = backIdx >= 0 ? backIdx : 0;
          if (isMountedRef.current) setActiveCameraIdx(chosenIdx);
          await scanner.start(
            devices[chosenIdx].id,
            scanConfig,
            (decodedText) => {
              void lookupBarcode(decodedText, true);
            },
            () => {},
          );
        }

        if (isMountedRef.current) {
          setCameraActive(true);
          // Populate camera list in background for Switch Camera button
          Html5Qrcode.getCameras()
            .then((list) => {
              if (isMountedRef.current && list.length > 0) {
                setCameras(list.map((d) => ({ id: d.id, label: d.label })));
              }
            })
            .catch(() => undefined);
        }
      } catch (err) {
        qrInstanceRef.current = null;
        try {
          scanner.clear();
        } catch {
          // ignore
        }
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        if (isMountedRef.current) {
          setCameraActive(false);
          if (msg.includes('permission') || msg.includes('notallowed') || msg.includes('denied')) {
            setCameraError(
              lang === 'ar'
                ? 'تم رفض إذن الكاميرا. فعّل صلاحية الكاميرا في المتصفح (أو افتح الرابط في تبويب مستقل)، أو استخدم زر "التقاط / رفع صورة".'
                : 'Camera permission was denied. Enable camera access in your browser, or use Upload Photo below.',
            );
          } else if (msg.includes('notfound') || msg.includes('no camera') || msg.includes('device')) {
            setCameraError(
              lang === 'ar'
                ? 'لم يتم العثور على كاميرا متاحة على هذا الجهاز. يمكنك رفع صورة الباركود أو إدخال الأرقام يدوياً.'
                : 'No camera device found. Upload a barcode photo or enter the digits manually.',
            );
          } else {
            setCameraError(
              lang === 'ar'
                ? 'تعذر تشغيل البث المباشر للكاميرا هنا. جرّب زر "التقاط / رفع صورة" (يعمل على كل الموبايلات) أو اكتب الرقم يدوياً.'
                : 'Could not start live camera preview. Try "Upload Barcode Photo" or type the barcode digits manually.',
            );
          }
        }
      } finally {
        if (isMountedRef.current) {
          setCameraBusy(false);
        }
      }
    },
    [lang, lookupBarcode, stopCamera],
  );

  const handleSwitchCamera = () => {
    if (cameras.length < 2) return;
    const nextIdx = (activeCameraIdx + 1) % cameras.length;
    setActiveCameraIdx(nextIdx);
    void startCamera(cameras[nextIdx].id);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCameraError(null);
    setLookupLoading(true);
    if (cameraActive) {
      await stopCamera();
    }

    const normalizedFile = await createNormalizedImageBlob(file);

    // 1) Try native hardware BarcodeDetector first (best for 1D retail barcodes on phones)
    const nativeHit = await tryNativeBarcodeDetector(normalizedFile);
    if (nativeHit) {
      playScanBeep();
      await lookupBarcode(nativeHit, false);
      return;
    }

    // 2) Fall back to html5-qrcode on dedicated hidden element
    const tempScanner = new Html5Qrcode(fileScannerContainerId, {
      formatsToSupport: SUPPORTED_FORMATS,
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      verbose: false,
    });
    try {
      const decodedText = await tempScanner.scanFile(normalizedFile, false);
      tempScanner.clear();
      playScanBeep();
      await lookupBarcode(decodedText, false);
    } catch {
      try {
        tempScanner.clear();
      } catch {
        // ignore
      }
      setLookupLoading(false);
      setCameraError(
        lang === 'ar'
          ? 'لم يتم العثور على باركود واضح في الصورة. صوّر الباركود بشكل أقرب وأفقي في إضاءة جيدة.'
          : 'No clear barcode detected in that photo. Take a closer, horizontal, well-lit photo.',
      );
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    setManualCode('');
    void lookupBarcode(cleaned, false);
  };

  const handleAddResultToCart = () => {
    if (result.source === 'store' && result.price !== null) {
      onAddScannedToCart(result.name, result.price);
      return;
    }
    const numericPrice = Number(customPrice);
    if (!numericPrice || numericPrice <= 0) {
      onToast(
        lang === 'ar'
          ? 'أدخل سعر المنتج الموجود على الرف أولاً.'
          : 'Enter the shelf price first.',
      );
      return;
    }
    const finalName =
      customName.trim() ||
      result.name ||
      (lang === 'ar' ? `منتج ${result.barcode}` : `Item ${result.barcode}`);

    // Remember this barcode on device so future scans find it immediately even offline
    writeSavedBarcode({
      barcode: result.barcode,
      name: finalName,
      price: numericPrice,
      image: result.image,
      brand: result.brand,
      allergen: result.allergen,
    });

    onAddScannedToCart(finalName, numericPrice);
  };

  const hasConflict = dietFilter !== 'none' && result.allergen === dietFilter;

  return (
    <div className="screen-enter space-y-5">
      {/* Dedicated hidden element used strictly for file photo scanning */}
      <div id={fileScannerContainerId} className="hidden" aria-hidden="true" />

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--text)]">
              {lang === 'ar' ? 'الماسح الضوئي العالمي (يقرأ أي باركود)' : 'Universal Barcode Scanner'}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {lang === 'ar'
                ? 'امسح أي منتج بالكاميرا أو برفع صورة أو بكتابة الرقم — يبحث تلقائياً في قواعد البيانات العالمية للأغذية، التجميل، والمنظفات.'
                : 'Scan any product via camera, photo, or typing — searches global food, beauty, and household barcode databases automatically.'}
            </p>
          </div>
          <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
            <span>{lang === 'ar' ? 'فلتر الحساسية والدايت' : 'Allergen / Diet Filter'}</span>
            <select
              value={dietFilter}
              onChange={(e) => onDietFilterChange(e.target.value as DietFilter)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-sm font-semibold text-[var(--text)] outline-none focus:border-[var(--primary)]"
            >
              <option value="none">{lang === 'ar' ? 'بدون قيود' : 'No restrictions'}</option>
              <option value="lactose">{lang === 'ar' ? 'حساسية اللاكتوز' : 'Lactose sensitive'}</option>
              <option value="gluten">{lang === 'ar' ? 'خالي من الجلوتين' : 'Gluten-free'}</option>
            </select>
          </label>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          {/* Camera Viewfinder — container stays mounted with real dimensions so Html5Qrcode initializes cleanly */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-slate-950">
              <div
                id={readerContainerId}
                className="min-h-[300px] w-full [&_video]:!h-full [&_video]:!w-full [&_video]:object-cover"
              />

              {!cameraActive ? (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-slate-950 px-6 py-8 text-center text-white">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
                    <ScanLine className="h-8 w-8 text-[var(--accent)]" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold">
                      {lang === 'ar' ? 'جاهز لمسح أي باركود منتج' : 'Ready to scan any product barcode'}
                    </p>
                    <p className="max-w-sm text-xs leading-relaxed text-white/70">
                      {lang === 'ar'
                        ? 'يدعم EAN-13، EAN-8، UPC، Code-128، Code-39، DataMatrix و QR مع تسريع قراءة الباركود التلقائي.'
                        : 'Supports EAN-13, EAN-8, UPC, Code-128, Code-39, DataMatrix, and QR codes with hardware acceleration.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      disabled={cameraBusy}
                      onClick={() => void startCamera()}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60"
                    >
                      {cameraBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Camera className="h-4 w-4" />
                      )}
                      <span>
                        {lang === 'ar' ? 'تشغيل الكاميرا والمسح' : 'Start Camera Scanner'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      <ImageUp className="h-4 w-4" />
                      <span>{lang === 'ar' ? 'التقاط / رفع صورة' : 'Upload Barcode Photo'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/95 px-4 py-3 text-xs text-white">
                  <span className="font-semibold">
                    {lang === 'ar'
                      ? 'وجّه الباركود أفقياً داخل الإطار...'
                      : 'Align the barcode horizontally inside the frame...'}
                  </span>
                  <div className="flex items-center gap-2">
                    {cameras.length > 1 ? (
                      <button
                        type="button"
                        onClick={handleSwitchCamera}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>{lang === 'ar' ? 'تبديل' : 'Switch'}</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void stopCamera()}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--danger)] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
                    >
                      <CameraOff className="h-3.5 w-3.5" />
                      <span>{lang === 'ar' ? 'إيقاف' : 'Stop'}</span>
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handleFileUpload(e)}
                className="hidden"
              />
            </div>

            {cameraError ? (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--danger)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{cameraError}</span>
              </div>
            ) : null}
          </div>

          {/* Manual Input + USB Handheld Gun + Sample Items */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 lg:col-span-5 lg:p-5">
            <div className="space-y-4">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
                  <Keyboard className="h-4 w-4 text-[var(--primary)]" />
                  <span>
                    {lang === 'ar'
                      ? 'إدخال أي باركود أو قارئ USB'
                      : 'Type Any Barcode or USB Scanner'}
                  </span>
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  {lang === 'ar'
                    ? 'اكتب أرقام أي منتج من خارج التطبيق أو داخله، أو استخدم قارئ الباركود اليدوي + Enter.'
                    : 'Type digits from any product inside or outside the store, or use a USB scanner + Enter.'}
                </p>
                <form onSubmit={handleManualSubmit} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="3017620422003"
                    className="font-mono-num min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)]"
                    dir="ltr"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading || !manualCode.trim()}
                    className="whitespace-nowrap rounded-xl bg-[var(--primary)] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-50"
                  >
                    {lang === 'ar' ? 'بحث' : 'Lookup'}
                  </button>
                </form>
              </div>

              <div className="border-t border-[var(--border)] pt-4">
                <div className="mb-2 text-xs font-semibold text-[var(--muted)]">
                  {lang === 'ar' ? 'جرّب أصناف الفرع أو باركود عالمي:' : 'Try store items or a global barcode:'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRODUCTS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => void lookupBarcode(p.barcode, false)}
                      className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        result.barcode === p.barcode
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--primary)]'
                      }`}
                    >
                      {lang === 'ar' ? p.nameAr : p.nameEn}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => void lookupBarcode('3017620422003', false)}
                    className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      result.barcode === '3017620422003'
                        ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--primary)]'
                    }`}
                  >
                    {lang === 'ar' ? 'نوتيلا (عالمي)' : 'Nutella (Global)'}
                  </button>
                </div>
              </div>
            </div>

            {recentCodes.length > 0 ? (
              <div className="border-t border-[var(--border)] pt-3">
                <div className="mb-1.5 text-xs font-semibold text-[var(--muted)]">
                  {lang === 'ar' ? 'آخر ما تم مسحه:' : 'Recently scanned:'}
                </div>
                <div className="flex flex-col gap-1.5">
                  {recentCodes.map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => void lookupBarcode(r.code, false)}
                      className="flex items-center justify-between rounded-lg bg-[var(--surface)] px-2.5 py-1.5 text-xs hover:text-[var(--primary)]"
                    >
                      <span className="truncate font-semibold">{r.name}</span>
                      <span className="font-mono-num ms-2 shrink-0 text-[var(--muted)]">
                        {r.code}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Scanned Product Details Card */}
        <div className="mt-6 border-t border-[var(--border)] pt-6">
          {lookupLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm font-semibold text-[var(--muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
              <span>
                {lang === 'ar'
                  ? 'جاري البحث عن المنتج في قواعد البيانات العالمية...'
                  : 'Searching global product databases...'}
              </span>
            </div>
          ) : (
            <div className="grid items-stretch gap-6 lg:grid-cols-12">
              <div
                className={`overflow-hidden rounded-2xl border border-[var(--border)] lg:col-span-5 ${
                  result.imageFit === 'contain' ? 'bg-white p-4' : 'bg-[var(--surface-2)]'
                }`}
              >
                {result.image ? (
                  <MediaImage
                    src={result.image}
                    alt={result.name}
                    fallbackLabel={result.name}
                    className={`aspect-[4/3] h-full w-full ${
                      result.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                    }`}
                  />
                ) : (
                  <div className="flex aspect-[4/3] h-full w-full flex-col items-center justify-center gap-2 text-[var(--muted)]">
                    <ScanLine className="h-10 w-10 opacity-40" />
                    <span className="font-mono-num text-xs font-semibold">{result.barcode}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-mono-num text-xs font-medium text-[var(--muted)]">
                        {result.source === 'store'
                          ? `${result.category ?? ''} · ${lang === 'ar' ? `ممر ${result.aisleOrder}` : `Aisle ${result.aisleOrder}`} · ${result.barcode}`
                          : result.source === 'external'
                            ? `${result.sourceLabel ?? 'Global DB'}${result.brand ? ` · ${result.brand}` : ''} · ${result.barcode}`
                            : result.source === 'saved'
                              ? `${result.sourceLabel ?? (lang === 'ar' ? 'محفوظ على جهازك' : 'Saved on device')} · ${result.barcode}`
                              : `${lang === 'ar' ? 'باركود ممسوح' : 'Scanned barcode'} · ${result.barcode}`}
                      </div>
                      <h3 className="mt-1 text-2xl font-bold text-[var(--text)]">{result.name}</h3>
                    </div>

                    {result.source === 'store' && result.price !== null ? (
                      <div className="font-mono-num text-2xl font-extrabold text-[var(--primary)]">
                        {result.price} <span className="text-sm font-semibold">{currency}</span>
                      </div>
                    ) : null}
                  </div>

                  <div
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                      hasConflict
                        ? 'border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--danger)]'
                        : 'border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)]'
                    }`}
                  >
                    {hasConflict ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>
                      {hasConflict
                        ? lang === 'ar'
                          ? `تنبيه: هذا المنتج يحتوي على ${dietFilter === 'lactose' ? 'اللاكتوز' : 'الجلوتين'} وقد لا يناسب اختيارك الحالي.`
                          : `Warning: This product contains ${dietFilter === 'lactose' ? 'lactose' : 'gluten'} and conflicts with your diet filter.`
                        : result.source === 'unknown'
                          ? lang === 'ar'
                            ? 'تم قراءة الباركود بنجاح! أدخل اسمه وسعره بالأسفل ليُحفظ تلقائياً في جهازك لأي مسح قادم.'
                            : 'Barcode captured! Enter its name and price below so your device remembers it.'
                          : lang === 'ar'
                            ? 'مناسب لخياراتك الغذائية الحالية.'
                            : 'Compatible with your current dietary preferences.'}
                    </span>
                  </div>

                  {result.source === 'store' ? (
                    <>
                      <dl className="grid gap-3 border-t border-[var(--border)] pt-4 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-xs font-semibold text-[var(--muted)]">
                            {lang === 'ar' ? 'الفوائد الغذائية' : 'Benefits'}
                          </dt>
                          <dd className="mt-1 leading-relaxed text-[var(--text)]">{result.benefits}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold text-[var(--muted)]">
                            {lang === 'ar' ? 'طريقة الاستخدام' : 'Usage'}
                          </dt>
                          <dd className="mt-1 leading-relaxed text-[var(--text)]">{result.usage}</dd>
                        </div>
                      </dl>
                      {result.alt ? (
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm">
                          <span className="font-bold text-[var(--primary)]">
                            {lang === 'ar' ? 'بديل / عرض ذكي: ' : 'Smart alternative: '}
                          </span>
                          <span className="text-[var(--text)]">{result.alt}</span>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="space-y-3 border-t border-[var(--border)] pt-4">
                      {result.ingredients ? (
                        <div className="text-xs leading-relaxed text-[var(--muted)]">
                          <strong className="text-[var(--text)]">
                            {lang === 'ar' ? 'المكونات / الوصف: ' : 'Ingredients / Details: '}
                          </strong>
                          {result.ingredients}
                        </div>
                      ) : null}
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
                          <span>{lang === 'ar' ? 'اسم المنتج' : 'Product name'}</span>
                          <input
                            type="text"
                            value={customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            placeholder={lang === 'ar' ? 'أدخل اسم المنتج' : 'Enter product name'}
                            className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)]"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
                          <span>
                            {lang === 'ar'
                              ? `سعر الرف داخل الفرع (${currency})`
                              : `Shelf price (${currency})`}
                          </span>
                          <input
                            type="number"
                            min={1}
                            step="0.5"
                            value={customPrice}
                            onChange={(e) => setCustomPrice(e.target.value)}
                            placeholder={lang === 'ar' ? 'مثال: 45' : 'e.g., 45'}
                            className="font-mono-num rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm font-bold text-[var(--text)] outline-none focus:border-[var(--primary)]"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                  <span className="font-mono-num text-xs font-medium text-[var(--muted)]">
                    {result.caloriesPerServing || result.barcode}
                  </span>
                  <button
                    type="button"
                    onClick={handleAddResultToCart}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {lang === 'ar' ? 'إضافة إلى الميزانية والعربة' : 'Add to Cart & Budget'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

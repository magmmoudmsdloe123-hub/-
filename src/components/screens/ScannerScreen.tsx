import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ExternalLink,
  Flashlight,
  ImageUp,
  Keyboard,
  Loader2,
  Pencil,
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
  cartCount: number;
  cartTotal: number;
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
  priceEstimated?: boolean;
  image?: string;
  images?: string[];
  imageFit?: 'cover' | 'contain';
  benefits?: string;
  benefitsList?: string[];
  harmsList?: string[];
  rating?: string;
  usage?: string;
  ingredients?: string;
  alt?: string;
  allergen: 'none' | 'lactose' | 'gluten';
  allergens?: ('lactose' | 'gluten' | 'sugar')[];
  caloriesPerServing?: string;
  sources?: { url: string; title?: string }[];
}

interface SavedCustomBarcode {
  barcode: string;
  name: string;
  price: number;
  image?: string;
  images?: string[];
  brand?: string;
  allergen?: 'none' | 'lactose' | 'gluten';
}

const CUSTOM_BARCODES_KEY = 'fathalla_custom_barcodes_v1';

const ZXING_HINTS = new Map<DecodeHintType, unknown>([
  [
    DecodeHintType.POSSIBLE_FORMATS,
    [
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.UPC_EAN_EXTENSION,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.CODE_93,
      BarcodeFormat.CODABAR,
      BarcodeFormat.ITF,
      BarcodeFormat.QR_CODE,
      BarcodeFormat.DATA_MATRIX,
      BarcodeFormat.AZTEC,
      BarcodeFormat.PDF_417,
    ],
  ],
  [DecodeHintType.TRY_HARDER, true],
]);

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
  const allergens: ('lactose' | 'gluten' | 'sugar')[] =
    p.allergen === 'none' ? [] : [p.allergen];
  const harmsList =
    p.allergen === 'lactose'
      ? lang === 'ar'
        ? ['غير مناسب لمرضى حساسية اللاكتوز', 'الدهون الكاملة قد لا تناسب أنظمة الدايت الصارمة']
        : ['Not suitable for lactose sensitivity', 'Full-fat content may not fit strict low-fat diets']
      : p.allergen === 'gluten'
        ? lang === 'ar'
          ? ['يحتوي على الجلوتين (القمح)', 'تناوله باعتدال لأنظمة تقليل الكربوهيدرات']
          : ['Contains gluten (wheat)', 'Moderate intake recommended for low-carb diets']
        : lang === 'ar'
          ? ['يُستخدم باعتدال لكونه عالي السعرات لكل ملعقة']
          : ['Use in moderation due to calorie density per tablespoon'];

  return {
    source: 'store',
    barcode: p.barcode,
    name: lang === 'ar' ? p.nameAr : p.nameEn,
    category: lang === 'ar' ? p.categoryAr : p.categoryEn,
    aisleOrder: p.aisleOrder,
    price: p.price,
    priceEstimated: false,
    image: p.image,
    images: [p.image],
    imageFit: p.imageFit,
    benefits: lang === 'ar' ? p.benefitsAr : p.benefitsEn,
    benefitsList: [lang === 'ar' ? p.benefitsAr : p.benefitsEn],
    harmsList,
    rating: lang === 'ar' ? 'ممتاز للاحتياجات اليومية' : 'Great everyday choice',
    usage: lang === 'ar' ? p.usageAr : p.usageEn,
    alt: lang === 'ar' ? p.altAr : p.altEn,
    allergen: p.allergen,
    allergens,
    caloriesPerServing: p.caloriesPerServing,
  };
}

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => {
  detect: (source: ImageBitmap | HTMLVideoElement | HTMLCanvasElement) => Promise<{ rawValue?: string }[]>;
};

async function loadAndNormalizeImage(file: File): Promise<HTMLImageElement> {
  const rawUrl = URL.createObjectURL(file);
  const rawImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image_load_failed'));
    img.src = rawUrl;
  });
  URL.revokeObjectURL(rawUrl);

  const maxDim = 1600;
  if (rawImg.width <= maxDim && rawImg.height <= maxDim) {
    return rawImg;
  }
  const scale = Math.min(maxDim / rawImg.width, maxDim / rawImg.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(rawImg.width * scale);
  canvas.height = Math.round(rawImg.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawImg;
  ctx.drawImage(rawImg, 0, 0, canvas.width, canvas.height);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  return new Promise<HTMLImageElement>((resolve) => {
    const resized = new Image();
    resized.onload = () => resolve(resized);
    resized.onerror = () => resolve(rawImg);
    resized.src = dataUrl;
  });
}

async function decodeImageWithBothEngines(img: HTMLImageElement): Promise<string | null> {
  // 1) Try native hardware BarcodeDetector first
  const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  if (Detector) {
    try {
      const bitmap = await createImageBitmap(img);
      const detector = new Detector();
      const hits = await detector.detect(bitmap);
      bitmap.close?.();
      const found = hits.find((h) => h.rawValue && h.rawValue.trim().length > 0);
      if (found?.rawValue) return found.rawValue.trim();
    } catch {
      // continue to ZXing
    }
  }

  // 2) Try ZXing multi-format reader with TRY_HARDER
  try {
    const reader = new BrowserMultiFormatReader(ZXING_HINTS);
    const res = await reader.decodeFromImageElement(img);
    const text = res.getText()?.trim();
    if (text) return text;
  } catch {
    // try contrast-boosted canvas crop
  }

  // 3) Retry ZXing on grayscale contrast-enhanced canvas
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.filter = 'grayscale(1) contrast(1.6)';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const reader = new BrowserMultiFormatReader(ZXING_HINTS);
      const res = reader.decodeFromCanvas(canvas);
      const text = res.getText()?.trim();
      if (text) return text;
    }
  } catch {
    // no barcode found
  }

  return null;
}

export function ScannerScreen({
  lang,
  dietFilter,
  selectedIndex,
  cartCount,
  cartTotal,
  onDietFilterChange,
  onScanProduct,
  onRecordScan,
  onAddScannedToCart,
  onToast,
}: ScannerScreenProps) {
  const currency = TEXT[lang].currency;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const decodeTimerRef = useRef<number | null>(null);
  const frameCheckTimerRef = useRef<number | null>(null);
  const decodingRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastDecodedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const isMountedRef = useRef(true);
  const zxingReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [activeCameraIdx, setActiveCameraIdx] = useState<number>(0);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [result, setResult] = useState<ScannedResult>(() => buildLocalResult(selectedIndex, lang));
  const [customPrice, setCustomPrice] = useState('');
  const [customName, setCustomName] = useState('');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [editingPrice, setEditingPrice] = useState(false);
  const [recentCodes, setRecentCodes] = useState<{ code: string; name: string }[]>([]);

  const stopCamera = useCallback(() => {
    if (decodeTimerRef.current !== null) {
      window.clearInterval(decodeTimerRef.current);
      decodeTimerRef.current = null;
    }
    if (frameCheckTimerRef.current !== null) {
      window.clearTimeout(frameCheckTimerRef.current);
      frameCheckTimerRef.current = null;
    }
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    decodingRef.current = false;
    if (isMountedRef.current) {
      setCameraActive(false);
      setCameraReady(false);
      setCameraBusy(false);
      setTorchOn(false);
      setTorchSupported(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCamera();
    };
  }, [stopCamera]);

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
        stopCamera();
      }

      onRecordScan();

      const localIdx = PRODUCTS.findIndex((p) => p.barcode === code);
      if (localIdx !== -1) {
        const localRes = buildLocalResult(localIdx, lang);
        setResult(localRes);
        setActivePhotoIdx(0);
        setEditingPrice(false);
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

      setLookupLoading(true);
      setEditingPrice(false);
      setActivePhotoIdx(0);
      try {
        const res = await fetch(`/api/barcode/${encodeURIComponent(code)}`);
        const data = (await res.json()) as {
          found?: boolean;
          sourceLabel?: string;
          barcode?: string;
          name?: string;
          nameAr?: string;
          nameEn?: string;
          brand?: string;
          category?: string;
          quantity?: string;
          image?: string;
          images?: string[];
          ingredients?: string;
          benefitsAr?: string;
          benefitsEn?: string;
          benefitsListAr?: string[];
          benefitsListEn?: string[];
          harmsListAr?: string[];
          harmsListEn?: string[];
          ratingAr?: string;
          ratingEn?: string;
          usageAr?: string;
          usageEn?: string;
          altAr?: string;
          altEn?: string;
          estimatedPriceEgp?: number | null;
          priceEstimated?: boolean;
          allergen?: 'none' | 'lactose' | 'gluten';
          allergens?: ('lactose' | 'gluten' | 'sugar')[];
          caloriesPerServing?: string;
          sources?: { url: string; title?: string }[];
        };

        if (!isMountedRef.current) return;

        const savedItem = readSavedBarcodes()[code];

        if (data.found && (data.nameAr || data.nameEn || data.name)) {
          const baseName =
            lang === 'ar'
              ? data.nameAr || data.name || data.nameEn || ''
              : data.nameEn || data.name || data.nameAr || '';
          const fullName =
            data.quantity && !baseName.toLowerCase().includes(data.quantity.toLowerCase())
              ? `${baseName} (${data.quantity})`
              : baseName;

          const photos = (
            Array.isArray(data.images) && data.images.length > 0
              ? data.images
              : data.image
                ? [data.image]
                : savedItem?.images?.length
                  ? savedItem.images
                  : savedItem?.image
                    ? [savedItem.image]
                    : []
          ).slice(0, 3);

          const resolvedPrice =
            savedItem?.price ??
            (typeof data.estimatedPriceEgp === 'number' && data.estimatedPriceEgp > 0
              ? data.estimatedPriceEgp
              : null);

          const mergedBenefitsList =
            lang === 'ar'
              ? Array.isArray(data.benefitsListAr) && data.benefitsListAr.length > 0
                ? data.benefitsListAr
                : data.benefitsAr
                  ? [data.benefitsAr]
                  : []
              : Array.isArray(data.benefitsListEn) && data.benefitsListEn.length > 0
                ? data.benefitsListEn
                : data.benefitsEn
                  ? [data.benefitsEn]
                  : [];

          const mergedHarmsList =
            lang === 'ar'
              ? Array.isArray(data.harmsListAr) ? data.harmsListAr : []
              : Array.isArray(data.harmsListEn) ? data.harmsListEn : [];

          const resolvedAllergens: ('lactose' | 'gluten' | 'sugar')[] =
            Array.isArray(data.allergens) && data.allergens.length > 0
              ? data.allergens
              : data.allergen && data.allergen !== 'none'
                ? [data.allergen]
                : savedItem?.allergen && savedItem.allergen !== 'none'
                  ? [savedItem.allergen]
                  : [];

          const extResult: ScannedResult = {
            source: 'external',
            sourceLabel: data.sourceLabel || 'Global Product DB',
            barcode: code,
            name: fullName,
            brand: data.brand,
            category: data.category,
            price: resolvedPrice,
            priceEstimated: !savedItem && Boolean(data.priceEstimated) && resolvedPrice !== null,
            image: photos[0],
            images: photos,
            imageFit: 'contain',
            benefits: lang === 'ar' ? data.benefitsAr || data.benefitsEn : data.benefitsEn || data.benefitsAr,
            benefitsList: mergedBenefitsList,
            harmsList: mergedHarmsList,
            rating:
              (lang === 'ar' ? data.ratingAr || data.ratingEn : data.ratingEn || data.ratingAr) ||
              (mergedHarmsList.some((h) => h.includes('مرتفع') || h.startsWith('High'))
                ? lang === 'ar'
                  ? 'انتبه للكمية'
                  : 'Watch portion size'
                : lang === 'ar'
                  ? 'متوازن نسبياً'
                  : 'Reasonably balanced'),
            usage: lang === 'ar' ? data.usageAr || data.usageEn : data.usageEn || data.usageAr,
            alt: lang === 'ar' ? data.altAr || data.altEn : data.altEn || data.altAr,
            ingredients: data.ingredients || undefined,
            allergen: data.allergen ?? savedItem?.allergen ?? 'none',
            allergens: resolvedAllergens,
            caloriesPerServing: data.caloriesPerServing || undefined,
            sources: Array.isArray(data.sources) ? data.sources.slice(0, 3) : undefined,
          };
          setResult(extResult);
          setCustomName(extResult.name);
          setCustomPrice(resolvedPrice !== null ? String(resolvedPrice) : '');
          setRecentCodes((prev) =>
            [{ code, name: extResult.name }, ...prev.filter((r) => r.code !== code)].slice(0, 6),
          );
          onToast(
            lang === 'ar'
              ? `تم جلب بيانات المنتج وصوره: ${extResult.name}`
              : `Loaded product info & photos: ${extResult.name}`,
          );
        } else if (savedItem) {
          const savedPhotos = savedItem.images?.length
            ? savedItem.images.slice(0, 3)
            : savedItem.image
              ? [savedItem.image]
              : [];
          const remembered: ScannedResult = {
            source: 'saved',
            sourceLabel: lang === 'ar' ? 'محفوظ على جهازك' : 'Saved on device',
            barcode: code,
            name: savedItem.name,
            brand: savedItem.brand,
            price: savedItem.price,
            priceEstimated: false,
            image: savedPhotos[0],
            images: savedPhotos,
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
            priceEstimated: false,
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
              ? 'تم قراءة الباركود لكن لم نعثر على بياناته تلقائياً. يمكنك إضافة اسمه وسعره بالأسفل.'
              : 'Barcode read, but no online listing was found. You can enter its details below.',
          );
        }
      } catch {
        if (!isMountedRef.current) return;
        const savedItem = readSavedBarcodes()[code];
        if (savedItem) {
          setResult({
            source: 'saved',
            sourceLabel: lang === 'ar' ? 'محفوظ على جهازك (أوفلاين)' : 'Saved locally (offline)',
            barcode: code,
            name: savedItem.name,
            price: savedItem.price,
            image: savedItem.image,
            allergen: savedItem.allergen ?? 'none',
          });
          setCustomName(savedItem.name);
          setCustomPrice(String(savedItem.price));
        } else {
          setResult({
            source: 'unknown',
            barcode: code,
            name: lang === 'ar' ? `منتج باركود ${code}` : `Item ${code}`,
            price: null,
            allergen: 'none',
          });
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

  const scanCurrentVideoFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!video || decodingRef.current || video.readyState < 2 || video.videoWidth === 0) return;

    decodingRef.current = true;
    try {
      // 1) Native hardware BarcodeDetector directly on the <video> frame
      const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
      if (Detector) {
        try {
          const detector = new Detector();
          const hits = await detector.detect(video);
          const found = hits.find((h) => h.rawValue && h.rawValue.trim().length > 0);
          if (found?.rawValue) {
            void lookupBarcode(found.rawValue, true);
            return;
          }
        } catch {
          // continue to ZXing canvas fallback
        }
      }

      // 2) Draw current video frame onto offscreen canvas and decode via ZXing
      let canvas = canvasRef.current;
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvasRef.current = canvas;
      }
      const targetW = Math.min(960, video.videoWidth);
      const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, targetW, targetH);

      if (!zxingReaderRef.current) {
        zxingReaderRef.current = new BrowserMultiFormatReader(ZXING_HINTS);
      }
      const decoded = zxingReaderRef.current.decodeFromCanvas(canvas);
      const text = decoded.getText()?.trim();
      if (text) {
        void lookupBarcode(text, true);
      }
    } catch {
      // normal miss when no barcode is currently in frame
    } finally {
      decodingRef.current = false;
    }
  }, [lookupBarcode]);

  const startCamera = useCallback(
    async (explicitDeviceId?: string) => {
      setCameraError(null);
      stopCamera();
      setCameraBusy(true);

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraBusy(false);
        setCameraError(
          lang === 'ar'
            ? 'المتصفح الحالي يمنع بث الكاميرا المباشر هنا. اضغط زر "التقاط صورة بالكاميرا" بالأسفل (يعمل فوراً على كل الموبايلات).'
            : 'Live camera stream is blocked in this browser context. Tap "Take Barcode Photo" below instead.',
        );
        return;
      }

      const constraintsList: MediaStreamConstraints[] = explicitDeviceId
        ? [{ video: { deviceId: { exact: explicitDeviceId } }, audio: false }]
        : [
            { video: { facingMode: { ideal: 'environment' } }, audio: false },
            { video: { facingMode: 'environment' }, audio: false },
            { video: true, audio: false },
          ];

      let stream: MediaStream | null = null;
      let lastErr: unknown = null;

      for (const constraints of constraintsList) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!stream) {
        setCameraBusy(false);
        const msg = lastErr instanceof Error ? `${lastErr.name} ${lastErr.message}`.toLowerCase() : '';
        if (msg.includes('notallowed') || msg.includes('permission') || msg.includes('denied')) {
          setCameraError(
            lang === 'ar'
              ? 'تم رفض إذن الكاميرا في المتصفح. اسمح بالوصول للكاميرا، أو اضغط "التقاط صورة بالكاميرا" (يعمل مباشرة دون تعليق).'
              : 'Camera permission was denied. Enable camera access or tap "Take Barcode Photo" below.',
          );
        } else if (msg.includes('notfound') || msg.includes('device')) {
          setCameraError(
            lang === 'ar'
              ? 'لم يتم العثور على كاميرا متاحة على هذا الجهاز. يمكنك رفع صورة باركود أو إدخال الأرقام يدوياً.'
              : 'No camera found on this device. Upload a barcode photo or enter digits manually.',
          );
        } else {
          setCameraError(
            lang === 'ar'
              ? 'تعذر فتح البث المباشر للكاميرا (شاشة غير متاحة داخل هذا الإطار). استخدم زر "التقاط صورة بالكاميرا" أو اكتب رقم الباركود.'
              : 'Could not open live video stream here. Use "Take Barcode Photo" or type the barcode digits.',
          );
        }
        return;
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }

      // Guarantee mobile Safari / Android Chrome / WebView play inline without going black
      video.setAttribute('playsinline', 'true');
      video.setAttribute('webkit-playsinline', 'true');
      video.muted = true;
      video.autoplay = true;
      video.srcObject = stream;

      try {
        await video.play();
      } catch {
        // retry after metadata loads
        await new Promise<void>((resolve) => {
          const onMeta = () => {
            video.removeEventListener('loadedmetadata', onMeta);
            resolve();
          };
          video.addEventListener('loadedmetadata', onMeta);
          window.setTimeout(resolve, 1200);
        });
        await video.play().catch(() => undefined);
      }

      // Check torch capability
      const track = stream.getVideoTracks()[0];
      if (track && typeof track.getCapabilities === 'function') {
        const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
        setTorchSupported(Boolean(caps?.torch));
      }

      // List available video devices for switching
      navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          const vids = devices.filter((d) => d.kind === 'videoinput');
          if (isMountedRef.current) setCameras(vids);
        })
        .catch(() => undefined);

      setCameraActive(true);
      setCameraBusy(false);

      // Watchdog: verify real non-black video pixels arrive (catches Android WebView black-frame bug)
      const isFrameBlack = (v: HTMLVideoElement): boolean => {
        try {
          const probe = document.createElement('canvas');
          probe.width = 24;
          probe.height = 24;
          const pctx = probe.getContext('2d', { willReadFrequently: true });
          if (!pctx) return false;
          pctx.drawImage(v, 0, 0, 24, 24);
          const pixels = pctx.getImageData(0, 0, 24, 24).data;
          let maxBrightness = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            const b = pixels[i] + pixels[i + 1] + pixels[i + 2];
            if (b > maxBrightness) maxBrightness = b;
            if (maxBrightness > 24) return false;
          }
          return true;
        } catch {
          return false;
        }
      };

      const checkReady = () => {
        if (!isMountedRef.current || !streamRef.current) return;
        const v = videoRef.current;
        if (v && v.videoWidth > 0 && v.readyState >= 2 && !isFrameBlack(v)) {
          setCameraReady(true);
          return;
        }
        frameCheckTimerRef.current = window.setTimeout(() => {
          const v2 = videoRef.current;
          if (!isMountedRef.current || !streamRef.current) return;
          if (v2 && v2.videoWidth > 0 && v2.readyState >= 2 && !isFrameBlack(v2)) {
            setCameraReady(true);
          } else {
            stopCamera();
            setCameraError(
              lang === 'ar'
                ? 'الكاميرا المباشرة أعطت شاشة سوداء على هذا الموبايل/المتصفح. اضغط زر "التقاط صورة بالكاميرا" بالأسفل (يفتح كاميرا الهاتف الأصلية ويقرأ أي باركود فوراً).'
                : 'Live camera returned black frames on this browser. Tap "Take Barcode Photo" below to use your phone’s native camera.',
            );
          }
        }, 2200);
      };
      frameCheckTimerRef.current = window.setTimeout(checkReady, 550);

      // Start continuous frame scanning every 200ms
      decodeTimerRef.current = window.setInterval(() => {
        void scanCurrentVideoFrame();
      }, 200);
    },
    [lang, scanCurrentVideoFrame, stopCamera],
  );

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      onToast(lang === 'ar' ? 'الفلاش غير مدعوم على هذه الكاميرا.' : 'Flashlight not supported.');
    }
  };

  const handleSwitchCamera = () => {
    if (cameras.length < 2) return;
    const nextIdx = (activeCameraIdx + 1) % cameras.length;
    setActiveCameraIdx(nextIdx);
    void startCamera(cameras[nextIdx].deviceId);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCameraError(null);
    setLookupLoading(true);
    if (cameraActive) stopCamera();

    try {
      const normalizedImg = await loadAndNormalizeImage(file);
      const decodedText = await decodeImageWithBothEngines(normalizedImg);
      if (decodedText) {
        playScanBeep();
        await lookupBarcode(decodedText, false);
        return;
      }
      setLookupLoading(false);
      setCameraError(
        lang === 'ar'
          ? 'لم يتم العثور على باركود واضح في الصورة. صوّر الباركود بشكل أقرب وأفقي مع إضاءة واضحة.'
          : 'No clear barcode detected in that photo. Take a closer, horizontal, well-lit photo.',
      );
    } catch {
      setLookupLoading(false);
      setCameraError(
        lang === 'ar'
          ? 'تعذر قراءة الصورة. جرّب صورة أخرى أو أدخل الرقم يدوياً.'
          : 'Could not read that image. Try another photo or enter digits manually.',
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

  const handleSaveEditedPrice = () => {
    const numericPrice = Number(customPrice);
    if (!numericPrice || numericPrice <= 0) {
      onToast(
        lang === 'ar' ? 'أدخل سعراً صحيحاً أكبر من صفر.' : 'Enter a valid price greater than zero.',
      );
      return;
    }
    const finalName = customName.trim() || result.name;
    writeSavedBarcode({
      barcode: result.barcode,
      name: finalName,
      price: numericPrice,
      image: result.image,
      images: result.images,
      brand: result.brand,
      allergen: result.allergen,
    });
    setResult((prev) => ({
      ...prev,
      name: finalName,
      price: numericPrice,
      priceEstimated: false,
    }));
    setEditingPrice(false);
    onToast(
      lang === 'ar'
        ? `تم حفظ السعر (${numericPrice} ${currency}) لهذا المنتج.`
        : `Saved price (${numericPrice} ${currency}) for this product.`,
    );
  };

  const handleAddResultToCart = () => {
    if (result.source === 'store' && result.price !== null) {
      onAddScannedToCart(result.name, result.price);
      return;
    }

    const editedNum = Number(customPrice);
    const resolvedPrice =
      editingPrice && editedNum > 0
        ? editedNum
        : result.price !== null && result.price > 0
          ? result.price
          : editedNum > 0
            ? editedNum
            : null;

    if (resolvedPrice === null) {
      setEditingPrice(true);
      onToast(
        lang === 'ar'
          ? 'أدخل سعر المنتج على الرف أولاً.'
          : 'Enter the shelf price first.',
      );
      return;
    }

    const finalName =
      (result.source === 'unknown' ? customName.trim() : '') ||
      result.name ||
      (lang === 'ar' ? `منتج ${result.barcode}` : `Item ${result.barcode}`);

    writeSavedBarcode({
      barcode: result.barcode,
      name: finalName,
      price: resolvedPrice,
      image: result.image,
      images: result.images,
      brand: result.brand,
      allergen: result.allergen,
    });

    onAddScannedToCart(finalName, resolvedPrice);
  };

  const galleryImages = (
    result.images && result.images.length > 0
      ? result.images
      : result.image
        ? [result.image]
        : []
  ).slice(0, 3);
  const currentHeroImage = galleryImages[activePhotoIdx] || galleryImages[0] || '';
  const hasConflict =
    dietFilter !== 'none' &&
    (result.allergens?.includes(dietFilter) || result.allergen === dietFilter);

  const conflictLabel =
    dietFilter === 'lactose'
      ? lang === 'ar'
        ? 'اللاكتوز'
        : 'lactose'
      : dietFilter === 'gluten'
        ? lang === 'ar'
          ? 'الجلوتين'
          : 'gluten'
        : lang === 'ar'
          ? 'نسبة سكر مرتفعة'
          : 'high sugar';

  return (
    <div className="screen-enter space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--text)]">
              {lang === 'ar' ? 'الماسح الضوئي الموحد (يقرأ أي باركود)' : 'Universal Barcode Scanner'}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {lang === 'ar'
                ? 'امسح أي منتج بالكاميرا المباشرة أو بالتقاط صورة أو بكتابة الرقم — يظهر الاسم، الصور، السعر، الفوائد، والأضرار فوراً.'
                : 'Scan any product via live camera, photo, or typing — automatically shows name, photos, price, benefits & warnings.'}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="font-mono-num rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-bold text-[var(--muted)]">
              {lang === 'ar'
                ? `الميزانية المضافة: ${cartTotal.toFixed(0)} ${currency} (${cartCount} منتج)`
                : `Added budget: ${cartTotal.toFixed(0)} ${currency} (${cartCount})`}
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
                <option value="sugar">{lang === 'ar' ? 'تقليل السكر' : 'Low sugar'}</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          {/* Direct <video> Camera Viewfinder — clean hardware layer with zero heavy shadow over video */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0d3536]">
              <div className="relative h-[300px] w-full overflow-hidden bg-[#0d3536] sm:h-[340px]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  onPlaying={() => {
                    if (videoRef.current && videoRef.current.videoWidth > 0) {
                      setCameraReady(true);
                    }
                  }}
                  className={`block h-full w-full bg-black object-cover ${
                    cameraActive ? 'visible' : 'invisible'
                  }`}
                />

                {/* Lightweight Scanning Reticle Overlay (no 9999px shadow so mobile GPUs never turn black) */}
                {cameraActive ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="relative h-36 w-[78%] max-w-[320px] rounded-xl border border-white/50">
                      <span className="absolute -start-0.5 -top-0.5 h-6 w-6 rounded-ss-lg border-s-4 border-t-4 border-[var(--accent)]" />
                      <span className="absolute -end-0.5 -top-0.5 h-6 w-6 rounded-se-lg border-e-4 border-t-4 border-[var(--accent)]" />
                      <span className="absolute -bottom-0.5 -start-0.5 h-6 w-6 rounded-es-lg border-b-4 border-s-4 border-[var(--accent)]" />
                      <span className="absolute -bottom-0.5 -end-0.5 h-6 w-6 rounded-ee-lg border-b-4 border-e-4 border-[var(--accent)]" />
                      <span className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-red-500" />
                    </div>
                    {!cameraReady ? (
                      <div className="absolute bottom-3 rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-white">
                        {lang === 'ar' ? 'جاري فتح عدسة الكاميرا...' : 'Opening camera lens...'}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-[#0f4c4c] via-[#0d3536] to-[#0b2325] px-6 py-8 text-center text-white">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15">
                      <ScanLine className="h-8 w-8 text-[var(--accent)]" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-base font-bold">
                        {lang === 'ar' ? 'جاهز لمسح أي باركود منتج' : 'Ready to scan any product barcode'}
                      </p>
                      <p className="max-w-sm text-xs leading-relaxed text-white/80">
                        {lang === 'ar'
                          ? 'على الموبايل: اضغط "التقاط صورة بالكاميرا" لتشغيل الكاميرا الأصلية فوراً وقراءة أي باركود بدقة عالية، أو جرّب البث المباشر.'
                          : 'On mobile, tap "Take Barcode Photo" for instant native camera capture, or start live preview.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-slate-950 transition-opacity hover:opacity-90"
                      >
                        <ImageUp className="h-4 w-4" />
                        <span>{lang === 'ar' ? 'التقاط صورة بالكاميرا' : 'Take Barcode Photo'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={cameraBusy}
                        onClick={() => void startCamera()}
                        className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/30 bg-white/15 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/25 disabled:opacity-60"
                      >
                        {cameraBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Camera className="h-4 w-4" />
                        )}
                        <span>
                          {lang === 'ar' ? 'تشغيل البث المباشر' : 'Start Live Camera'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {cameraActive ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-900 px-4 py-3 text-xs text-white">
                  <span className="font-semibold">
                    {lang === 'ar'
                      ? 'ضع الباركود أفقياً عند الخط الأحمر...'
                      : 'Align the barcode across the red line...'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {torchSupported ? (
                      <button
                        type="button"
                        onClick={() => void handleToggleTorch()}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                          torchOn
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-slate-950'
                            : 'border-white/25 bg-white/10 text-white'
                        }`}
                      >
                        <Flashlight className="h-3.5 w-3.5" />
                        <span>{lang === 'ar' ? 'فلاش' : 'Flash'}</span>
                      </button>
                    ) : null}
                    {cameras.length > 1 ? (
                      <button
                        type="button"
                        onClick={handleSwitchCamera}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>{lang === 'ar' ? 'تبديل الكاميرا' : 'Switch'}</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <ImageUp className="h-3.5 w-3.5" />
                      <span>{lang === 'ar' ? 'صورة' : 'Photo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--danger)] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
                    >
                      <CameraOff className="h-3.5 w-3.5" />
                      <span>{lang === 'ar' ? 'إيقاف' : 'Stop'}</span>
                    </button>
                  </div>
                </div>
              ) : null}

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
              <div className="mt-3 flex flex-col gap-2.5 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--danger)]">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{cameraError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--primary-hover)]"
                >
                  <ImageUp className="h-3.5 w-3.5" />
                  <span>{lang === 'ar' ? 'التقاط صورة الباركود مباشرة' : 'Capture Barcode Photo'}</span>
                </button>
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
            <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--primary)]" />
              <span className="text-sm font-bold text-[var(--text)]">
                {lang === 'ar'
                  ? 'جاري جلب اسم المنتج وصوره وفوائده وسعره تلقائياً...'
                  : 'Fetching product name, photos, benefits & price...'}
              </span>
              <span className="text-xs text-[var(--muted)]">
                {lang === 'ar'
                  ? 'نبحث في قواعد البيانات العالمية ونتائج الويب في نفس الوقت.'
                  : 'Checking global product databases and web sources.'}
              </span>
            </div>
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-12">
              {/* Product Gallery — up to 3 selectable real photos */}
              <div className="space-y-3 lg:col-span-5">
                <div
                  className={`overflow-hidden rounded-2xl border border-[var(--border)] ${
                    result.imageFit === 'contain' ? 'bg-white p-4' : 'bg-[var(--surface-2)]'
                  }`}
                >
                  {currentHeroImage ? (
                    <MediaImage
                      src={currentHeroImage}
                      alt={result.name}
                      fallbackLabel={result.name}
                      className={`aspect-[4/3] w-full ${
                        result.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                      }`}
                    />
                  ) : (
                    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 text-[var(--muted)]">
                      <ScanLine className="h-10 w-10 opacity-40" />
                      <span className="font-mono-num text-xs font-semibold">{result.barcode}</span>
                    </div>
                  )}
                </div>

                {galleryImages.length > 1 ? (
                  <div className="grid grid-cols-3 gap-2.5">
                    {galleryImages.map((imgUrl, idx) => (
                      <button
                        key={imgUrl}
                        type="button"
                        onClick={() => setActivePhotoIdx(idx)}
                        aria-label={lang === 'ar' ? `صورة المنتج ${idx + 1}` : `Product photo ${idx + 1}`}
                        className={`overflow-hidden rounded-xl border-2 bg-white p-1.5 transition-all ${
                          activePhotoIdx === idx
                            ? 'border-[var(--primary)] shadow-sm'
                            : 'border-[var(--border)] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <MediaImage
                          src={imgUrl}
                          alt={`${result.name} ${idx + 1}`}
                          fallbackLabel={`${idx + 1}`}
                          className="aspect-square w-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Auto-Populated Product Name, Price, Benefits, Usage & Sources */}
              <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono-num text-xs font-medium text-[var(--muted)]">
                        {result.source === 'store'
                          ? `${result.category ?? ''} · ${lang === 'ar' ? `ممر ${result.aisleOrder}` : `Aisle ${result.aisleOrder}`} · ${result.barcode}`
                          : result.source === 'external'
                            ? `${result.sourceLabel ?? 'Global DB'}${result.brand ? ` · ${result.brand}` : ''} · ${result.barcode}`
                            : result.source === 'saved'
                              ? `${result.sourceLabel ?? (lang === 'ar' ? 'محفوظ على جهازك' : 'Saved on device')} · ${result.barcode}`
                              : `${lang === 'ar' ? 'باركود ممسوح' : 'Scanned barcode'} · ${result.barcode}`}
                      </div>
                      <h3 className="mt-1 text-2xl font-bold leading-snug text-[var(--text)]">
                        {result.name}
                      </h3>
                    </div>

                    {result.price !== null ? (
                      <div className="flex flex-col items-end gap-1">
                        <div className="font-mono-num text-2xl font-extrabold text-[var(--primary)]">
                          {result.price} <span className="text-sm font-semibold">{currency}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-semibold">
                          {result.priceEstimated ? (
                            <span className="text-[var(--muted)]">
                              {lang === 'ar' ? 'سعر تقريبي في مصر' : 'Est. Egypt price'}
                            </span>
                          ) : null}
                          {result.source !== 'store' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setCustomPrice(String(result.price ?? ''));
                                setCustomName(result.name);
                                setEditingPrice((v) => !v);
                              }}
                              className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>{lang === 'ar' ? 'تعديل السعر' : 'Edit price'}</span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {/* Optional Quick Price Edit (only when user taps Edit Price) */}
                  {editingPrice && result.source !== 'store' && result.source !== 'unknown' ? (
                    <div className="flex flex-wrap items-end gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                      <label className="flex min-w-[140px] flex-1 flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
                        <span>
                          {lang === 'ar'
                            ? `تعديل سعر الرف (${currency})`
                            : `Update shelf price (${currency})`}
                        </span>
                        <input
                          type="number"
                          min={1}
                          step="0.5"
                          value={customPrice}
                          onChange={(e) => setCustomPrice(e.target.value)}
                          className="font-mono-num rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-bold text-[var(--text)] outline-none focus:border-[var(--primary)]"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleSaveEditedPrice}
                        className="rounded-lg bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--primary-hover)]"
                      >
                        {lang === 'ar' ? 'حفظ' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPrice(false)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--muted)]"
                      >
                        {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : null}

                  <div
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                      hasConflict
                        ? 'border-[var(--danger)]/35 bg-[var(--danger-soft)] text-[var(--danger)]'
                        : 'border-[var(--success)]/35 bg-[var(--success-soft)] text-[var(--success)]'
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
                          ? `تحذير: هذا المنتج يحتوي على ${conflictLabel} ولا يتوافق مع الفلتر المختار.`
                          : `Warning: This product contains ${conflictLabel} and conflicts with your diet filter.`
                        : result.source === 'unknown'
                          ? lang === 'ar'
                            ? 'لم نعثر على هذا الباركود في القواعد العالمية أو الويب. يمكنك إدخال اسمه وسعره مرة واحدة ليُحفظ على جهازك.'
                            : 'This barcode was not found online yet. Enter its details once to save it locally.'
                          : result.rating
                            ? lang === 'ar'
                              ? `التقييم: ${result.rating}`
                              : `Rating: ${result.rating}`
                            : lang === 'ar'
                              ? 'مناسب لخياراتك الغذائية الحالية.'
                              : 'Compatible with your current dietary preferences.'}
                    </span>
                  </div>

                  {/* Benefits, Harms/Warnings, Usage & Smart Alternative */}
                  {result.source !== 'unknown' ? (
                    <div className="space-y-4 border-t border-[var(--border)] pt-4">
                      {((result.benefitsList && result.benefitsList.length > 0) ||
                        result.benefits ||
                        (result.harmsList && result.harmsList.length > 0)) ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-[var(--success)]/25 bg-[var(--surface-2)] p-3.5">
                            <h4 className="mb-2 text-xs font-extrabold text-[var(--success)]">
                              {lang === 'ar' ? 'الفوائد' : 'Benefits'}
                            </h4>
                            <ul className="list-disc space-y-1.5 ps-4 text-xs leading-relaxed text-[var(--text)]">
                              {(result.benefitsList && result.benefitsList.length > 0
                                ? result.benefitsList
                                : result.benefits
                                  ? [result.benefits]
                                  : [
                                      lang === 'ar'
                                        ? 'متوفر في قاعدة البيانات للمقارنة السريعة.'
                                        : 'Listed in the product database for quick comparison.',
                                    ]
                              ).map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-xl border border-[var(--danger)]/25 bg-[var(--surface-2)] p-3.5">
                            <h4 className="mb-2 text-xs font-extrabold text-[var(--danger)]">
                              {lang === 'ar' ? 'الأضرار والتحذيرات' : 'Warnings & Cautions'}
                            </h4>
                            <ul className="list-disc space-y-1.5 ps-4 text-xs leading-relaxed text-[var(--text)]">
                              {(result.harmsList && result.harmsList.length > 0
                                ? result.harmsList
                                : [
                                    lang === 'ar'
                                      ? 'لا توجد تحذيرات غذائية بارزة في البيانات المسجلة.'
                                      : 'No major nutritional warnings reported in listed data.',
                                  ]
                              ).map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ) : null}

                      {result.usage ? (
                        <div className="text-sm leading-relaxed text-[var(--text)]">
                          <strong className="text-[var(--muted)]">
                            {lang === 'ar' ? 'طريقة الاستخدام: ' : 'Usage: '}
                          </strong>
                          {result.usage}
                        </div>
                      ) : null}

                      {result.alt ? (
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm">
                          <span className="font-bold text-[var(--primary)]">
                            {lang === 'ar' ? 'بديل / عرض ذكي: ' : 'Smart alternative: '}
                          </span>
                          <span className="text-[var(--text)]">{result.alt}</span>
                        </div>
                      ) : null}

                      {result.ingredients ? (
                        <div className="text-xs leading-relaxed text-[var(--muted)]">
                          <strong className="text-[var(--text)]">
                            {lang === 'ar' ? 'المكونات / الوصف: ' : 'Ingredients / Details: '}
                          </strong>
                          {result.ingredients}
                        </div>
                      ) : null}

                      {result.sources && result.sources.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                          <span className="font-semibold">
                            {lang === 'ar' ? 'المصادر:' : 'Sources:'}
                          </span>
                          {result.sources.map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 font-medium text-[var(--primary)] hover:underline"
                            >
                              <span className="max-w-[160px] truncate">
                                {src.title || (() => {
                                  try {
                                    return new URL(src.url).hostname;
                                  } catch {
                                    return src.url;
                                  }
                                })()}
                              </span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      ) : null}

                      {/* Only ask for price inline if external DB found product without any price estimate */}
                      {result.price === null ? (
                        <div className="flex flex-wrap items-end gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                          <label className="flex min-w-[160px] flex-1 flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
                            <span>
                              {lang === 'ar'
                                ? `لم يتوفر سعر تلقائي — أدخل سعر الرف (${currency})`
                                : `No auto price — enter shelf price (${currency})`}
                            </span>
                            <input
                              type="number"
                              min={1}
                              step="0.5"
                              value={customPrice}
                              onChange={(e) => setCustomPrice(e.target.value)}
                              placeholder={lang === 'ar' ? 'مثال: 45' : 'e.g., 45'}
                              className="font-mono-num rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-bold text-[var(--text)] outline-none focus:border-[var(--primary)]"
                            />
                          </label>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    /* Fallback manual inputs ONLY when barcode is completely absent from global DB & web search */
                    <div className="space-y-3 border-t border-[var(--border)] pt-4">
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

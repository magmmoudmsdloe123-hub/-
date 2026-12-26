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
  source: 'store' | 'external' | 'unknown';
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

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.QR_CODE,
];

function playScanBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  const qrInstanceRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastDecodedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const isMountedRef = useRef(true);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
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

      // Throttle duplicate reads of the same barcode while camera runs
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

      const localIdx = PRODUCTS.findIndex((p) => p.barcode === code);
      if (localIdx !== -1) {
        const localRes = buildLocalResult(localIdx, lang);
        setResult(localRes);
        setCustomPrice(String(localRes.price ?? ''));
        setCustomName(localRes.name);
        onScanProduct(localIdx);
        setRecentCodes((prev) => [
          { code, name: localRes.name },
          ...prev.filter((r) => r.code !== code),
        ].slice(0, 5));
        onToast(
          lang === 'ar'
            ? `تم مسح المنتج: ${localRes.name}`
            : `Scanned: ${localRes.name}`,
        );
        return;
      }

      setLookupLoading(true);
      try {
        const res = await fetch(`/api/barcode/${encodeURIComponent(code)}`);
        const data = (await res.json()) as {
          found?: boolean;
          barcode?: string;
          name?: string;
          brand?: string;
          quantity?: string;
          image?: string;
          ingredients?: string;
          allergen?: 'none' | 'lactose' | 'gluten';
          caloriesPerServing?: string;
        };

        if (!isMountedRef.current) return;

        if (data.found && data.name) {
          const extResult: ScannedResult = {
            source: 'external',
            barcode: code,
            name: data.quantity ? `${data.name} (${data.quantity})` : data.name,
            brand: data.brand,
            price: null,
            image: data.image || undefined,
            ingredients: data.ingredients || undefined,
            allergen: data.allergen ?? 'none',
            caloriesPerServing: data.caloriesPerServing || undefined,
          };
          setResult(extResult);
          setCustomName(extResult.name);
          setCustomPrice('');
          setRecentCodes((prev) => [
            { code, name: extResult.name },
            ...prev.filter((r) => r.code !== code),
          ].slice(0, 5));
          onToast(
            lang === 'ar'
              ? `تم العثور على المنتج: ${extResult.name}`
              : `Found product: ${extResult.name}`,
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
          setRecentCodes((prev) => [
            { code, name: unknownResult.name },
            ...prev.filter((r) => r.code !== code),
          ].slice(0, 5));
          onToast(
            lang === 'ar'
              ? 'تم قراءة الباركود. أدخل اسم المنتج وسعره لإضافته للعربة.'
              : 'Barcode read. Enter the product name and shelf price to add it.',
          );
        }
      } catch {
        if (!isMountedRef.current) return;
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
        onToast(
          lang === 'ar'
            ? 'تم قراءة الباركود محلياً. أدخل السعر لإضافته للعربة.'
            : 'Barcode captured locally. Enter its price to add to cart.',
        );
      } finally {
        if (isMountedRef.current) setLookupLoading(false);
      }
    },
    [lang, onRecordScan, onScanProduct, onToast, stopCamera],
  );

  const startCamera = async () => {
    setCameraError(null);
    setCameraBusy(true);

    if (qrInstanceRef.current) {
      await stopCamera();
    }

    try {
      const scanner = new Html5Qrcode(readerContainerId, {
        formatsToSupport: SUPPORTED_FORMATS,
        verbose: false,
      });
      qrInstanceRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const w = Math.max(180, Math.min(340, Math.floor(viewfinderWidth * 0.8)));
            const h = Math.max(110, Math.min(200, Math.floor(viewfinderHeight * 0.5)));
            return { width: w, height: h };
          },
          aspectRatio: 1.5,
        },
        (decodedText) => {
          void lookupBarcode(decodedText, true);
        },
        () => {
          // ignore per-frame decode misses
        },
      );

      if (isMountedRef.current) {
        setCameraActive(true);
      }
    } catch (err) {
      qrInstanceRef.current = null;
      const msg = err instanceof Error ? err.message : '';
      if (isMountedRef.current) {
        setCameraActive(false);
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('notallowed')) {
          setCameraError(
            lang === 'ar'
              ? 'تم رفض إذن الكاميرا. اسمح للمتصفح بالوصول للكاميرا، أو استخدم رفع صورة الباركود أو الإدخال اليدوي بالأسفل.'
              : 'Camera permission was denied. Allow camera access or use barcode photo upload / manual entry below.',
          );
        } else {
          setCameraError(
            lang === 'ar'
              ? 'تعذر فتح الكاميرا على هذا الجهاز حالياً. يمكنك رفع صورة الباركود أو إدخال الرقم يدوياً.'
              : 'Could not open the camera on this device. You can upload a barcode photo or enter the digits manually.',
          );
        }
      }
    } finally {
      if (isMountedRef.current) {
        setCameraBusy(false);
      }
    }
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

    const tempScanner = new Html5Qrcode(readerContainerId, {
      formatsToSupport: SUPPORTED_FORMATS,
      verbose: false,
    });
    try {
      const decodedText = await tempScanner.scanFile(file, false);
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
          ? 'لم يتم العثور على باركود واضح في هذه الصورة. حاول التقاط صورة أقرب وأكثر إضاءة.'
          : 'No clear barcode detected in that image. Try a closer, well-lit photo.',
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
      customName.trim() || result.name || (lang === 'ar' ? `منتج ${result.barcode}` : `Item ${result.barcode}`);
    onAddScannedToCart(finalName, numericPrice);
  };

  const hasConflict = dietFilter !== 'none' && result.allergen === dietFilter;

  return (
    <div className="screen-enter space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--text)]">
              {lang === 'ar' ? 'الماسح الضوئي الحقيقي (امسح بنفسك)' : 'Live Barcode Scanner'}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {lang === 'ar'
                ? 'افتح الكاميرا ووجّهها لباركود أي منتج داخل الفرع، أو ارفع صورة الباركود، أو اكتب الرقم يدوياً.'
                : 'Open your camera to scan any product barcode in the aisle, upload a photo, or type the code.'}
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
          {/* Camera Viewfinder */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-slate-950">
              <div
                id={readerContainerId}
                className={`min-h-[260px] w-full ${cameraActive ? 'block' : 'hidden'}`}
              />

              {!cameraActive ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center gap-4 px-6 py-10 text-center text-white">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
                    <ScanLine className="h-8 w-8 text-[var(--accent)]" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold">
                      {lang === 'ar' ? 'جاهز لمسح باركود المنتج' : 'Ready to scan a product barcode'}
                    </p>
                    <p className="max-w-sm text-xs leading-relaxed text-white/70">
                      {lang === 'ar'
                        ? 'يدعم باركود السوبرماركت EAN-13 و EAN-8 و UPC و QR. سيتم طلب إذن الكاميرا مرة واحدة.'
                        : 'Supports EAN-13, EAN-8, UPC, Code-128, and QR codes. Camera permission is requested once.'}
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
                <div className="flex items-center justify-between bg-slate-900/95 px-4 py-3 text-xs text-white">
                  <span className="font-semibold">
                    {lang === 'ar'
                      ? 'وجّه الباركود داخل الإطار...'
                      : 'Align the barcode inside the frame...'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void stopCamera()}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--danger)] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
                  >
                    <CameraOff className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'إيقاف الكاميرا' : 'Stop Camera'}</span>
                  </button>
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

          {/* Manual Input + USB Handheld Gun + Quick Sample Shelf Items */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 lg:col-span-5 lg:p-5">
            <div className="space-y-4">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
                  <Keyboard className="h-4 w-4 text-[var(--primary)]" />
                  <span>
                    {lang === 'ar'
                      ? 'إدخال رقم الباركود أو قارئ USB'
                      : 'Type Barcode or Use USB Scanner'}
                  </span>
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  {lang === 'ar'
                    ? 'اكتب أرقام الباركود أسفل المنتج، أو وجّه قارئ العربة اليدوي واضغط Enter.'
                    : 'Enter the digits below the barcode, or scan with a handheld cart scanner + Enter.'}
                </p>
                <form onSubmit={handleManualSubmit} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="6223001480112"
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
                  {lang === 'ar' ? 'أو جرّب مسح أحد أصناف الرف:' : 'Or try a sample shelf item:'}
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
                  ? 'جاري جلب بيانات المنتج من قاعدة البيانات...'
                  : 'Looking up product details...'}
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
                            ? `${lang === 'ar' ? 'بيانات Open Food Facts' : 'Open Food Facts'}${result.brand ? ` · ${result.brand}` : ''} · ${result.barcode}`
                            : `${lang === 'ar' ? 'باركود ممسوح داخل الفرع' : 'Scanned barcode'} · ${result.barcode}`}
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
                            ? 'تم قراءة الباركود بنجاح، راجع المكونات على العبوة للتحقق من الحساسية.'
                            : 'Barcode captured successfully. Please verify allergens on the package.'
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
                            {lang === 'ar' ? 'المكونات: ' : 'Ingredients: '}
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

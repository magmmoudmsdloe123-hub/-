import { Download, ImagePlus, Trash2, Wifi, WifiOff } from 'lucide-react';
import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import { APP_LOGO_PATH } from '../../data/storeData';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { Lang } from '../../types';
import { PWAInstallButton } from '../PWAInstallButton';

type FrameTheme = 'ramadan' | 'eid' | 'newyear';

const STORAGE_THEME_KEY = 'saved_frame_theme_v1';
const STORAGE_IMAGE_KEY = 'saved_user_image_v1';

interface FramesScreenProps {
  lang: Lang;
  onToast: (msg: string) => void;
}

const frameThemes: {
  id: FrameTheme;
  labelAr: string;
  labelEn: string;
  bgClass: string;
}[] = [
  {
    id: 'ramadan',
    labelAr: 'ثيم رمضان',
    labelEn: 'Ramadan Frame',
    bgClass: 'from-[#065f46] to-[#047857]',
  },
  {
    id: 'eid',
    labelAr: 'ثيم العيد',
    labelEn: 'Eid Frame',
    bgClass: 'from-[#b45309] to-[#d97706]',
  },
  {
    id: 'newyear',
    labelAr: 'ثيم رأس السنة',
    labelEn: 'New Year Frame',
    bgClass: 'from-[#991b1b] to-[#1d4ed8]',
  },
];

function drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -56, 7, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(-22, -32);
  ctx.lineTo(0, -48);
  ctx.lineTo(22, -32);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, -32);
  ctx.lineTo(22, -32);
  ctx.lineTo(28, 0);
  ctx.lineTo(18, 34);
  ctx.lineTo(-18, 34);
  ctx.lineTo(-28, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#b45309';
  ctx.fillRect(-22, 34, 44, 9);
  ctx.restore();
}

function drawKahk(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
    ctx.lineTo(Math.cos(angle) * 26, Math.sin(angle) * 26);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  [
    [-10, -8],
    [12, -6],
    [-6, 12],
    [9, 11],
    [0, -14],
    [4, 2],
  ].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawChristmasTree(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#78350f';
  ctx.fillRect(-10, 28, 20, 18);

  ctx.fillStyle = '#15803d';
  [
    [-38, 28, 0, -6, 38, 28],
    [-30, 4, 0, -28, 30, 4],
    [-22, -18, 0, -48, 22, -18],
  ].forEach(([x1, y1, x2, y2, x3, y3]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  });

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, -53, 8, 0, Math.PI * 2);
  ctx.fill();

  [
    [-14, 14, '#ef4444'],
    [14, 12, '#38bdf8'],
    [-8, -8, '#facc15'],
    [10, -10, '#f472b6'],
  ].forEach(([ox, oy, color]) => {
    ctx.fillStyle = String(color);
    ctx.beginPath();
    ctx.arc(Number(ox), Number(oy), 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawSantaHat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  tilt = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-34, 14);
  ctx.quadraticCurveTo(-10, -42, 34, -22);
  ctx.lineTo(24, 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(36, -20, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(-38, 10, 76, 16, 8);
  ctx.fill();

  ctx.restore();
}

function drawBannerText(
  ctx: CanvasRenderingContext2D,
  text: string,
  bgColor: string,
  textColor: string,
) {
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(140, 678, 520, 74, 20);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = 'bold 40px Cairo, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 400, 716);
  ctx.restore();
}

function createPlaceholderDataUrl(lang: Lang): string {
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = 600;
  tempCanvas.height = 600;
  const tctx = tempCanvas.getContext('2d');
  if (!tctx) return '';

  const grad = tctx.createLinearGradient(0, 0, 600, 600);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(1, '#1e293b');
  tctx.fillStyle = grad;
  tctx.fillRect(0, 0, 600, 600);

  tctx.fillStyle = '#f1f5f9';
  tctx.font = 'bold 34px Cairo, Arial, sans-serif';
  tctx.textAlign = 'center';
  tctx.fillText(lang === 'ar' ? 'صورتك هنا' : 'Your Photo Here', 300, 286);

  tctx.font = '22px Cairo, Arial, sans-serif';
  tctx.fillStyle = '#cbd5e1';
  tctx.fillText(
    lang === 'ar' ? 'ارفع صورة أو جرّب الثيمات' : 'Upload a photo or preview themes',
    300,
    334,
  );

  return tempCanvas.toDataURL();
}

export function FramesScreen({ lang, onToast }: FramesScreenProps) {
  const isOnline = useOnlineStatus();
  const prevOnlineRef = useRef<boolean>(isOnline);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (prevOnlineRef.current !== isOnline) {
      prevOnlineRef.current = isOnline;
      onToast(
        isOnline
          ? lang === 'ar'
            ? 'عاد الاتصال بالإنترنت (أونلاين).'
            : 'Back online.'
          : lang === 'ar'
            ? 'أنت الآن في وضع الأوفلاين — المصمم يعمل محلياً.'
            : 'You are offline — designer continues locally.',
      );
    }
  }, [isOnline, lang, onToast]);

  const [frameTheme, setFrameTheme] = useState<FrameTheme>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'ramadan' || saved === 'eid' || saved === 'newyear') return saved;
    } catch {
      // ignore
    }
    return 'ramadan';
  });
  const [swReady, setSwReady] = useState<boolean>(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (reg) setSwReady(true);
        })
        .catch(() => undefined);
    }
  }, []);

  const renderCanvas = useCallback(
    (themeToDraw: FrameTheme) => {
      const canvas = canvasRef.current;
      const img = loadedImageRef.current;
      if (!canvas || !img) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const frameSize = 72;
      const innerX = frameSize;
      const innerY = frameSize;
      const innerW = W - frameSize * 2;
      const innerH = H - frameSize * 2;

      if (themeToDraw === 'ramadan') {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#064e3b');
        bg.addColorStop(1, '#0f172a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 6;
        ctx.strokeRect(18, 18, W - 36, H - 36);
      } else if (themeToDraw === 'eid') {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#78350f');
        bg.addColorStop(1, '#451a03');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 6;
        ctx.strokeRect(18, 18, W - 36, H - 36);
      } else {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#7f1d1d');
        bg.addColorStop(0.5, '#0f172a');
        bg.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 6;
        ctx.strokeRect(18, 18, W - 36, H - 36);
      }

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(innerX, innerY, innerW, innerH, 24);
      ctx.clip();

      const imgRatio = img.width / img.height;
      const boxRatio = innerW / innerH;
      let drawW: number;
      let drawH: number;
      let drawX: number;
      let drawY: number;

      if (imgRatio > boxRatio) {
        drawH = innerH;
        drawW = innerH * imgRatio;
        drawX = innerX - (drawW - innerW) / 2;
        drawY = innerY;
      } else {
        drawW = innerW;
        drawH = innerW / imgRatio;
        drawX = innerX;
        drawY = innerY - (drawH - innerH) / 2;
      }

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();

      if (themeToDraw === 'ramadan') {
        drawLantern(ctx, 75, 110, 0.95);
        drawLantern(ctx, 725, 110, 0.95);
        drawLantern(ctx, 75, 620, 0.85);
        drawLantern(ctx, 725, 620, 0.85);
        drawBannerText(ctx, lang === 'ar' ? 'رمضان كريم' : 'Ramadan Kareem', '#065f46', '#fef08a');
      } else if (themeToDraw === 'eid') {
        drawKahk(ctx, 80, 95, 0.95);
        drawKahk(ctx, 720, 95, 0.95);
        drawKahk(ctx, 80, 640, 0.9);
        drawKahk(ctx, 720, 640, 0.9);
        drawBannerText(ctx, lang === 'ar' ? 'عيد مبارك' : 'Eid Mubarak', '#b45309', '#fffbeb');
      } else {
        drawSantaHat(ctx, 85, 85, 1.05, -0.25);
        drawChristmasTree(ctx, 720, 105, 1.05);
        drawChristmasTree(ctx, 82, 635, 0.95);
        drawSantaHat(ctx, 715, 645, 0.95, 0.25);
        drawBannerText(ctx, lang === 'ar' ? 'سنة سعيدة' : 'Happy New Year', '#991b1b', '#ffffff');
      }
    },
    [lang],
  );

  const loadDataUrl = useCallback(
    (src: string, persist: boolean, themeOverride?: FrameTheme) => {
      const img = new Image();
      img.onload = () => {
        loadedImageRef.current = img;
        if (persist) {
          try {
            window.localStorage.setItem(STORAGE_IMAGE_KEY, src);
          } catch {
            onToast(
              lang === 'ar'
                ? 'حجم الصورة كبير للتخزين الدائم، لكنها جاهزة للتعديل والتحميل.'
                : 'Image is too large for permanent local storage, ready for download now.',
            );
          }
        }
        renderCanvas(themeOverride ?? frameTheme);
      };
      img.src = src;
    },
    [frameTheme, lang, onToast, renderCanvas],
  );

  useEffect(() => {
    let savedImg: string | null = null;
    try {
      savedImg = window.localStorage.getItem(STORAGE_IMAGE_KEY);
    } catch {
      // ignore
    }
    if (savedImg) {
      loadDataUrl(savedImg, false);
    } else {
      loadDataUrl(createPlaceholderDataUrl(lang), false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    renderCanvas(frameTheme);
  }, [frameTheme, renderCanvas]);

  const handleSelectTheme = (next: FrameTheme) => {
    setFrameTheme(next);
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      if (typeof dataUrl === 'string') {
        loadDataUrl(dataUrl, true);
        onToast(lang === 'ar' ? 'تم تحميل الصورة داخل الإطار.' : 'Photo loaded inside the frame.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseLogo = () => {
    loadDataUrl(APP_LOGO_PATH, false);
    onToast(lang === 'ar' ? 'تم وضع لوجو التطبيق داخل الإطار.' : 'Loaded app logo inside the frame.');
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `daleelak-${frameTheme}-frame.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onToast(lang === 'ar' ? 'تم تحميل الصورة بالإطار.' : 'Framed photo downloaded.');
  };

  const handleClearSaved = () => {
    try {
      window.localStorage.removeItem(STORAGE_THEME_KEY);
      window.localStorage.removeItem(STORAGE_IMAGE_KEY);
    } catch {
      // ignore
    }
    setFrameTheme('ramadan');
    loadDataUrl(createPlaceholderDataUrl(lang), false, 'ramadan');
    onToast(lang === 'ar' ? 'تم مسح الصورة والثيم المحفوظين.' : 'Cleared saved frame data.');
  };

  return (
    <div className="screen-enter mx-auto max-w-4xl space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={APP_LOGO_PATH}
              alt={lang === 'ar' ? 'لوجو التطبيق' : 'App Logo'}
              className="h-12 w-12 shrink-0 rounded-xl border border-[var(--border)] bg-[#fdfaf3] object-contain p-0.5 shadow-sm"
            />
            <div>
              <h2 className="text-xl font-bold text-[var(--text)]">
                {lang === 'ar' ? 'إطاراتي — مصمم إطارات المناسبات' : 'My Frames — Seasonal Photo Frames'}
              </h2>
              <p className="mt-0.5 text-sm text-[var(--muted)]">
                {lang === 'ar'
                  ? 'يتثبّت باللوجو ويعمل أونلاين وأوفلاين مع حفظ اختياراتك وصورتك محلياً.'
                  : 'Installable with app logo, works online & offline with local auto-save.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                isOnline
                  ? 'border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)]'
                  : 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-slate-950'
              }`}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              <span>
                {isOnline
                  ? lang === 'ar'
                    ? 'متصل (أونلاين)'
                    : 'Online'
                  : lang === 'ar'
                    ? 'بدون إنترنت (أوفلاين)'
                    : 'Offline'}
              </span>
            </span>
            <PWAInstallButton lang={lang} variant="surface" />
            <span className="hidden text-[var(--muted)] sm:inline">
              {swReady
                ? lang === 'ar'
                  ? 'جاهز للأوفلاين'
                  : 'Offline cache ready'
                : lang === 'ar'
                  ? 'تخزين محلي مفعل'
                  : 'Local storage active'}
            </span>
          </div>
        </div>

        <div className="mt-5 grid items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-2)] p-5 text-center">
              <ImagePlus className="mx-auto h-7 w-7 text-[var(--primary)]" />
              <p className="mt-2 text-sm font-bold text-[var(--text)]">
                {lang === 'ar' ? 'اختر صورتك من الجهاز' : 'Choose a photo from your device'}
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {lang === 'ar' ? 'تُحفظ محلياً داخل المتصفح فقط' : 'Stored locally on your device only'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="whitespace-nowrap rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
                >
                  {lang === 'ar' ? 'رفع صورة' : 'Upload Photo'}
                </button>
                <button
                  type="button"
                  onClick={handleUseLogo}
                  className="whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)]"
                >
                  {lang === 'ar' ? 'جرّب لوجو التطبيق' : 'Try App Logo'}
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--muted)]">
                {lang === 'ar' ? 'اختر ثيم الإطار' : 'Choose Frame Theme'}
              </div>
              <div className="grid gap-2">
                {frameThemes.map((t) => {
                  const active = frameTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectTheme(t.id)}
                      className={`flex items-center justify-between rounded-xl bg-gradient-to-l ${t.bgClass} px-4 py-3 text-sm font-bold text-white transition-all ${
                        active ? 'ring-2 ring-slate-900 ring-offset-2' : 'opacity-90 hover:opacity-100'
                      }`}
                    >
                      <span>{lang === 'ar' ? t.labelAr : t.labelEn}</span>
                      {active ? (
                        <span className="text-xs font-semibold text-white/90">
                          {lang === 'ar' ? 'محدد' : 'Active'}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" />
                <span>{lang === 'ar' ? 'تحميل الصورة' : 'Download PNG'}</span>
              </button>
              <button
                type="button"
                onClick={handleClearSaved}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
              >
                <Trash2 className="h-4 w-4" />
                <span>{lang === 'ar' ? 'مسح' : 'Clear'}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[#0b1120] p-4 lg:col-span-7">
            <canvas
              ref={canvasRef}
              width={800}
              height={800}
              className="block h-auto w-full max-w-[460px] rounded-xl"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

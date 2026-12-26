import { Download } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Lang } from '../types';

interface PWAInstallButtonProps {
  lang: Lang;
  variant?: 'topbar' | 'surface';
}

export function PWAInstallButton({ lang, variant = 'topbar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-opacity hover:opacity-90 ${
          variant === 'surface'
            ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
            : 'border-white/25 bg-[var(--accent)] text-slate-950'
        }`}
      >
        <Download className="h-3.5 w-3.5" />
        <span>{lang === 'ar' ? 'تثبيت التطبيق' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
            variant === 'surface'
              ? 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--primary)]'
              : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{lang === 'ar' ? 'تثبيت' : 'Install'}</span>
        </button>

        {showIOSGuide ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--text)] shadow-xl">
              <h3 className="text-lg font-bold">
                {lang === 'ar' ? 'تثبيت التطبيق على iPhone / iPad' : 'Install on iPhone / iPad'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                {lang === 'ar'
                  ? '1. اضغط على زر المشاركة (Share) في شريط Safari بالأسفل. 2. اختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).'
                  : '1. Tap the Share button in Safari. 2. Choose "Add to Home Screen".'}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-[var(--primary)] py-2.5 text-sm font-bold text-white"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return null;
}

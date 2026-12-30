import { Check, Palette, RotateCcw, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Lang } from '../types';
import {
  CHEERFUL_ACCENT_PRESETS,
  deriveCustomAccentVars,
  normalizeHex,
} from '../utils/colorPalette';

interface AccentColorPickerProps {
  lang: Lang;
  darkMode: boolean;
  customAccent: string | null;
  onChange: (hex: string | null) => void;
}

export function AccentColorPicker({
  lang,
  darkMode,
  customAccent,
  onChange,
}: AccentColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(customAccent ?? '#0f9688');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHexDraft(customAccent ?? '#0f9688');
  }, [customAccent]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeHex = customAccent ?? '#0f9688';
  const derived = useMemo(
    () => deriveCustomAccentVars(activeHex, darkMode),
    [activeHex, darkMode],
  );

  const handleHexInputChange = (value: string) => {
    setHexDraft(value);
    const valid = normalizeHex(value);
    if (valid) {
      onChange(valid);
    }
  };

  const isPresetActive = (hex: string) =>
    customAccent !== null && customAccent.toLowerCase() === hex.toLowerCase();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={lang === 'ar' ? 'اختيار لون مخصص للواجهة' : 'Choose custom accent color'}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
          customAccent
            ? 'border-white/50 bg-white/20 text-white hover:bg-white/25'
            : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
        }`}
      >
        {customAccent ? (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/70 shadow-sm"
            style={{ backgroundColor: customAccent }}
          />
        ) : (
          <Palette className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>{lang === 'ar' ? 'لون مخصص' : 'Custom Color'}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={lang === 'ar' ? 'تخصيص ألوان العربة' : 'Customize cart accent colors'}
          className="fixed inset-x-3 top-16 z-50 mx-auto max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--text)] shadow-2xl sm:absolute sm:inset-x-auto sm:end-0 sm:top-[calc(100%+8px)] sm:mx-0 sm:w-80"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[var(--text)]">
                {lang === 'ar' ? 'اختر لونك المبهج' : 'Pick a Cheerful Accent'}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {lang === 'ar'
                  ? 'يُضبط تلقائياً لراحة العين في الوضعين النهاري والليلي.'
                  : 'Auto-balanced for eye comfort in light and night mode.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-4 gap-2">
            {CHEERFUL_ACCENT_PRESETS.map((preset) => {
              const selected = isPresetActive(preset.hex);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange(preset.hex)}
                  title={lang === 'ar' ? preset.labelAr : preset.labelEn}
                  aria-label={lang === 'ar' ? preset.labelAr : preset.labelEn}
                  className={`flex h-11 w-full items-center justify-center rounded-xl border transition-transform active:scale-95 ${
                    selected
                      ? 'border-[var(--text)] ring-2 ring-[var(--text)]/25'
                      : 'border-black/10 hover:scale-[1.03]'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {selected ? (
                    <Check className="h-4 w-4 text-white drop-shadow" strokeWidth={3} />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-3.5 flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5">
            <label className="relative h-10 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-black/15">
              <input
                type="color"
                value={activeHex}
                onChange={(e) => onChange(e.target.value.toLowerCase())}
                aria-label={lang === 'ar' ? 'منتقي اللون الحر' : 'Free color picker'}
                className="absolute -inset-2 h-14 w-16 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-[var(--muted)]">
                {lang === 'ar' ? 'أو اختر أي درجة تعجبك' : 'Or enter any custom hex'}
              </div>
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => handleHexInputChange(e.target.value)}
                maxLength={7}
                dir="ltr"
                placeholder="#0f9688"
                className="font-mono-num mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--text)] outline-none focus:border-[var(--primary)]"
              />
            </div>
          </div>

          {customAccent ? (
            <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                  style={{ backgroundColor: derived.vars['--primary'] }}
                >
                  {lang === 'ar' ? 'زر أساسي' : 'Primary'}
                </span>
                <span
                  className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-950"
                  style={{ backgroundColor: derived.vars['--accent'] }}
                >
                  {lang === 'ar' ? 'تمييز' : 'Accent'}
                </span>
                <span
                  className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-bold"
                  style={{
                    backgroundColor: derived.vars['--accent-soft'],
                    color: derived.vars['--accent-text'],
                  }}
                >
                  {lang === 'ar' ? 'تظليل ناعم' : 'Soft tint'}
                </span>
              </div>
              {derived.adjustedForReadability ? (
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
                  {lang === 'ar'
                    ? 'تم تهدئة الدرجة تلقائياً للحفاظ على وضوح النصوص وراحة عينك.'
                    : 'Shade gently balanced to keep text crisp and easy on the eyes.'}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-3.5 flex items-center justify-between gap-2">
            {customAccent ? (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-bold text-[var(--text)] transition-colors hover:border-[var(--primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{lang === 'ar' ? 'استعادة الافتراضي' : 'Reset'}</span>
              </button>
            ) : (
              <span className="text-[11px] text-[var(--muted)]">
                {lang === 'ar' ? 'اضغط أي لون للتطبيق فوراً' : 'Tap any swatch to apply'}
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="whitespace-nowrap rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
            >
              {lang === 'ar' ? 'تم' : 'Done'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

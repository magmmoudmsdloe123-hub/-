import { BellRing, CheckCircle2, Lock, ShieldAlert, ShieldCheck, Tag } from 'lucide-react';
import { useState } from 'react';
import { TEXT } from '../data/storeData';
import { Lang, SecurityStatus } from '../types';
import { QrMatrix } from './QrMatrix';

interface SecurityVerificationCardProps {
  lang: Lang;
  itemCount: number;
  estimatedTotal: number;
  countConfirmed: boolean;
  onConfirmChange: (checked: boolean) => void;
  securityStatus: SecurityStatus;
  onGentlePrompt: () => void;
  easAlertActive: boolean;
  onToggleEasAlert: (active: boolean) => void;
  onReportSilentAlert: (reasonAr: string, reasonEn: string) => void;
  onToast: (msg: string) => void;
  qrPayload?: string;
  id?: string;
}

export function SecurityVerificationCard({
  lang,
  itemCount,
  estimatedTotal,
  countConfirmed,
  onConfirmChange,
  securityStatus,
  onGentlePrompt,
  easAlertActive,
  onToggleEasAlert,
  onReportSilentAlert,
  onToast,
  qrPayload,
  id = 'securityCard',
}: SecurityVerificationCardProps) {
  const currency = TEXT[lang].currency;
  const [gentlePromptVisible, setGentlePromptVisible] = useState(false);

  const payload =
    qrPayload ||
    `FATHALLA-CART104|ITEMS:${itemCount}|TOTAL:${Math.round(estimatedTotal)}|VERIFIED:${countConfirmed ? 1 : 0}`;

  const handleGentlePrompt = () => {
    setGentlePromptVisible(true);
    onGentlePrompt();
  };

  const handleEasAlert = () => {
    const next = !easAlertActive;
    onToggleEasAlert(next);
    if (next) {
      onToast(
        lang === 'ar'
          ? 'تنبيه: هذا المنتج عليه ملصق أمان (EAS) — يُزال عند الكاشير.'
          : 'EAS security tag flagged — cashier will remove it at checkout.',
      );
    } else {
      onToast(lang === 'ar' ? 'تم مسح تنبيه ملصق الأمان.' : 'EAS tag notice cleared.');
    }
  };

  const handleSilentReport = () => {
    onReportSilentAlert('مراجعة كاميرا / عدم مسح', 'Camera review / missed scan');
  };

  const statusTone =
    securityStatus === 'alert'
      ? 'text-[var(--danger)]'
      : securityStatus === 'review' || easAlertActive
        ? 'text-[var(--accent)]'
        : 'text-[var(--success)]';

  const statusText =
    securityStatus === 'alert'
      ? lang === 'ar'
        ? '● حالة العربة: تنبيه عدم مسح — يرجى التوجه لمسار المراجعة'
        : '● Cart status: Unscanned item alert — please proceed to review lane'
      : securityStatus === 'review'
        ? lang === 'ar'
          ? '● حالة العربة: يحتاج مراجعة سريعة عند الكاشير'
          : '● Cart status: Quick review requested at checkout'
        : easAlertActive
          ? lang === 'ar'
            ? '● حالة العربة: يوجد ملصق أمان (EAS) يُزال عند الكاشير'
            : '● Cart status: EAS tag noted for removal at checkout'
          : lang === 'ar'
            ? '● حالة العربة: مُطابق (جاهز للتحقق عند الكاشير)'
            : '● Cart status: Matched (ready for checkout verification)';

  return (
    <section
      id={id}
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <h3 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--primary)]" />
            <span>
              {lang === 'ar'
                ? 'حالة التحقق والأمان (Silent Security)'
                : 'Verification & Silent Security'}
            </span>
          </h3>
          <p className={`text-sm font-bold ${statusTone}`}>{statusText}</p>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            {lang === 'ar'
              ? 'الإجمالي المعروض تقديري لضبط الميزانية — التحقق النهائي يتم عند الكاشير.'
              : 'The displayed total is an estimate for budgeting — final verification happens at checkout.'}
          </p>
        </div>

        <div className="font-mono-num rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-end">
          <div className="text-[11px] font-semibold text-[var(--muted)]">
            {lang === 'ar' ? 'الإجمالي التقديري' : 'Estimated total'}
          </div>
          <div className="text-base font-extrabold text-[var(--text)]">
            {estimatedTotal.toFixed(0)}{' '}
            <span className="text-xs font-semibold text-[var(--muted)]">{currency}</span>
          </div>
        </div>
      </div>

      {gentlePromptVisible ? (
        <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-[var(--primary)]/25 bg-[var(--primary-soft)] px-4 py-3 text-xs font-semibold text-[var(--primary)]">
          <div className="flex items-start gap-2">
            <BellRing className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'لم يتم رصد مسح هذا المنتج — امسحه الآن أو أرجعه للرف بهدوء.'
                : 'Item scan not detected — please scan it now or return it to the shelf.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setGentlePromptVisible(false)}
            className="shrink-0 font-bold underline-offset-2 hover:underline"
          >
            {lang === 'ar' ? 'إغلاق' : 'Dismiss'}
          </button>
        </div>
      ) : null}

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm font-semibold text-[var(--text)] transition-colors hover:border-[var(--primary)]">
        <input
          type="checkbox"
          checked={countConfirmed}
          onChange={(e) => onConfirmChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
        />
        <span>
          {lang === 'ar' ? (
            <>
              أقرّ أن عدد العناصر في العربة (<strong className="font-mono-num">{itemCount}</strong>) مطابق للمنتجات المسجلة.
            </>
          ) : (
            <>
              I confirm the physical cart item count (<strong className="font-mono-num">{itemCount}</strong>) matches the recorded items.
            </>
          )}
        </span>
      </label>

      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={handleGentlePrompt}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs font-bold text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]"
        >
          <BellRing className="h-3.5 w-3.5 shrink-0" />
          <span>{lang === 'ar' ? 'تذكير مسح لطيف' : 'Gentle Scan Reminder'}</span>
        </button>

        <button
          type="button"
          onClick={handleEasAlert}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
            easAlertActive
              ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]/50 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]'
          }`}
        >
          <Tag className="h-3.5 w-3.5 shrink-0" />
          <span>
            {easAlertActive
              ? lang === 'ar'
                ? 'إلغاء ملصق (EAS)'
                : 'Clear EAS Tag'
              : lang === 'ar'
                ? 'تنبيه ملصق (EAS)'
                : 'EAS Tag Alert'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleSilentReport}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--danger)] px-3.5 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
        >
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          <span>{lang === 'ar' ? 'تنبيه صامت للمشرف' : 'Silent Supervisor Alert'}</span>
        </button>
      </div>

      {!countConfirmed ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3 text-sm font-bold text-[var(--accent-text)]">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            {lang === 'ar'
              ? 'يرجى تأكيد عدد العناصر أولاً لإظهار كود Express QR.'
              : 'Please confirm your item count first to unlock the Express QR code.'}
          </span>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-[var(--success)]/30 bg-[var(--success-soft)]/50 px-4 py-5 text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {lang === 'ar'
                ? `إجمالي العربة: ${estimatedTotal.toFixed(0)} ${currency} (${itemCount} منتجات)`
                : `Cart total: ${estimatedTotal.toFixed(0)} ${currency} (${itemCount} items)`}
            </span>
          </div>
          <QrMatrix value={payload} size={184} />
          <p className="text-xs font-medium text-[var(--muted)]">
            {lang === 'ar'
              ? 'كود التحقق المبدئي — يُمسح عند مسار الكاشير السريع'
              : 'Preliminary verification code — scan at the express checkout lane'}
          </p>
        </div>
      )}
    </section>
  );
}

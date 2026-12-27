import { CheckCircle2, KeyRound, Lock, RotateCcw, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { APP_LOGO_PATH, STORE_ZONES, TEXT, THEMES } from '../../data/storeData';
import { Lang, SilentAlert, ThemeId } from '../../types';
import {
  getOwnerConfig,
  OwnerAuthConfig,
  saveOwnerConfig,
  updateOwnerCredentials,
  verifyOwnerCredentials,
} from '../../utils/ownerAuth';

interface AdminScreenProps {
  lang: Lang;
  theme: ThemeId;
  unlocked: boolean;
  silentAlerts: SilentAlert[];
  onUpdateAlertStatus: (id: string, status: SilentAlert['status']) => void;
  onClearAlerts: () => void;
  onUnlockChange: (unlocked: boolean) => void;
  onAutoLockChange: (autoLock: boolean) => void;
  onBroadcastTheme: (theme: ThemeId) => void;
  onResetCartSession: () => void;
  onToast: (msg: string) => void;
}

const densityLabel = {
  low: { ar: 'هادئ', en: 'Low', color: 'var(--success-soft)', text: 'var(--success)' },
  medium: { ar: 'متوسط', en: 'Moderate', color: 'var(--accent-soft)', text: 'var(--accent)' },
  high: { ar: 'مرتفع', en: 'Peak', color: 'var(--danger-soft)', text: 'var(--danger)' },
};

export function AdminScreen({
  lang,
  theme,
  unlocked,
  silentAlerts,
  onUpdateAlertStatus,
  onClearAlerts,
  onUnlockChange,
  onAutoLockChange,
  onBroadcastTheme,
  onResetCartSession,
  onToast,
}: AdminScreenProps) {
  const currency = TEXT[lang].currency;
  const openAlertsCount = silentAlerts.filter((a) => a.status !== 'verified').length;
  const [config, setConfig] = useState<OwnerAuthConfig | null>(null);
  const [loginUser, setLoginUser] = useState('admin');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Settings form state
  const [currentPass, setCurrentPass] = useState('');
  const [nextUser, setNextUser] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [settingsMsg, setSettingsMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    void getOwnerConfig().then((cfg) => {
      setConfig(cfg);
      setLoginUser(cfg.username);
      setNextUser(cfg.username);
      onAutoLockChange(cfg.autoLockOnLeave);
    });
  }, [onAutoLockChange]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const result = await verifyOwnerCredentials(loginUser, loginPass);
    if (!result.ok) {
      setLoginError(
        lang === 'ar'
          ? 'بيانات الدخول غير صحيحة. تأكد من اسم المالك والرمز السري.'
          : 'Invalid credentials. Check username and password.',
      );
      return;
    }
    setLoginPass('');
    onUnlockChange(true);
    onToast(lang === 'ar' ? 'تم تسجيل دخول المالك بنجاح.' : 'Owner signed in.');
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsMsg(null);
    const res = await updateOwnerCredentials(currentPass, nextUser, nextPass);
    if (!res.ok || !res.config) {
      setSettingsMsg({
        type: 'err',
        text: (lang === 'ar' ? res.errorAr : res.errorEn) || 'Error',
      });
      return;
    }
    setConfig(res.config);
    setCurrentPass('');
    setNextPass('');
    setLoginUser(res.config.username);
    setSettingsMsg({
      type: 'ok',
      text:
        lang === 'ar'
          ? 'تم حفظ إعدادات دخول المالك الجديدة بنجاح.'
          : 'Owner login settings updated successfully.',
    });
    onToast(lang === 'ar' ? 'تم تحديث رمز دخول المالك.' : 'Owner credentials updated.');
  };

  const handleToggleAutoLock = () => {
    if (!config) return;
    const updated: OwnerAuthConfig = {
      ...config,
      autoLockOnLeave: !config.autoLockOnLeave,
    };
    setConfig(updated);
    saveOwnerConfig(updated);
    onAutoLockChange(updated.autoLockOnLeave);
    onToast(
      lang === 'ar'
        ? updated.autoLockOnLeave
          ? 'تم تفعيل القفل التلقائي عند مغادرة اللوحة.'
          : 'تم إيقاف القفل التلقائي.'
        : updated.autoLockOnLeave
          ? 'Auto-lock enabled on leave.'
          : 'Auto-lock disabled.',
    );
  };

  if (!unlocked) {
    return (
      <div className="screen-enter mx-auto max-w-md py-6">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm lg:p-8">
          <div className="flex flex-col items-center text-center">
            <img
              src={APP_LOGO_PATH}
              alt={lang === 'ar' ? 'دليلك في عربيتك' : 'Daleelak'}
              className="h-24 w-24 rounded-2xl border border-[var(--border)] bg-[#fdfaf3] p-1 object-contain"
            />
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--primary)]">
              <Lock className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'منطقة محمية للمالك' : 'Protected Owner Area'}</span>
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--text)]">
              {lang === 'ar' ? 'تسجيل دخول المالك' : 'Owner Login'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              {lang === 'ar'
                ? 'أدخل بيانات المالك للوصول إلى لوحة التحكم وإحصائيات الفرع وتعميم الثيمات.'
                : 'Enter owner credentials to manage branch settings, analytics, and themes.'}
            </p>
          </div>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--muted)]">
              <span>{lang === 'ar' ? 'اسم المستخدم' : 'Username'}</span>
              <input
                type="text"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                required
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)] focus:bg-[var(--surface)]"
                dir="ltr"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--muted)]">
              <span>{lang === 'ar' ? 'الرمز السري / كلمة المرور' : 'PIN / Password'}</span>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••"
                required
                className="font-mono-num rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)] focus:bg-[var(--surface)]"
                dir="ltr"
              />
            </label>

            {loginError ? (
              <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--danger)]">
                {loginError}
              </div>
            ) : null}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
            >
              <Unlock className="h-4 w-4" />
              <span>{lang === 'ar' ? 'دخول لوحة المالك' : 'Sign In as Owner'}</span>
            </button>
          </form>

          {config?.isDefault ? (
            <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-center text-xs text-[var(--muted)]">
              {lang === 'ar'
                ? 'الدخول الافتراضي لأول مرة: '
                : 'Initial demo login: '}
              <span className="font-mono-num font-bold text-[var(--text)]">admin</span>
              {' / '}
              <span className="font-mono-num font-bold text-[var(--text)]">1234</span>
              <div className="mt-1 opacity-80">
                {lang === 'ar'
                  ? 'يمكنك تغييره فوراً من إعدادات دخول المالك بالداخل.'
                  : 'Change it anytime from Owner Login Settings inside.'}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="screen-enter space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4">
        <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--success)]">
          <ShieldCheck className="h-5 w-5" />
          <span>
            {lang === 'ar'
              ? `تم الدخول كمالك الفرع (${config?.username ?? 'admin'})`
              : `Signed in as Owner (${config?.username ?? 'admin'})`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onResetCartSession}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-bold text-[var(--text)] hover:border-[var(--primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'تصفير العربة لعميل جديد' : 'Reset Cart Session'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onUnlockChange(false);
              onToast(lang === 'ar' ? 'تم قفل لوحة المالك.' : 'Owner panel locked.');
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'قفل اللوحة الآن' : 'Lock Panel'}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="text-xs font-semibold text-[var(--muted)]">
            {lang === 'ar' ? 'أكثر قسم بحثاً اليوم' : 'Most Searched Aisle'}
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[var(--primary)]">
            {lang === 'ar' ? 'الألبان والزيوت' : 'Dairy & Oils'}
          </div>
          <div className="font-mono-num mt-1 text-xs text-[var(--muted)]">
            {lang === 'ar' ? '342 عملية بحث' : '342 searches today'}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="text-xs font-semibold text-[var(--muted)]">
            {lang === 'ar' ? 'الممر الأكثر ازدحاماً' : 'Busiest Corridor'}
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[var(--accent)]">
            {lang === 'ar' ? 'ممر 2 (الزيوت)' : 'Aisle 2 (Oils)'}
          </div>
          <div className="font-mono-num mt-1 text-xs text-[var(--muted)]">
            {lang === 'ar' ? 'متوسط انتظار 2.4 دقيقة' : '2.4 min avg dwell'}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="text-xs font-semibold text-[var(--muted)]">
            {lang === 'ar' ? 'الحملة الإعلانية النشطة' : 'Active Cart Sponsor'}
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[var(--success)]">
            {lang === 'ar' ? 'بيبسي · شيبسي · المراعي · عافية' : 'Pepsi · Chipsy · Almarai · Afia'}
          </div>
          <div className="font-mono-num mt-1 text-xs text-[var(--muted)]">
            {lang === 'ar' ? 'معروضة على 48 عربة ذكية' : 'Displayed on 48 smart carts'}
          </div>
        </div>
      </div>

      {/* Silent Security Alerts Inbox */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <ShieldAlert
                className={`h-4 w-4 ${
                  openAlertsCount > 0 ? 'text-[var(--danger)]' : 'text-[var(--primary)]'
                }`}
              />
              <span>
                {lang === 'ar'
                  ? 'صندوق تنبيهات المشرف الصامتة (بدون صفارة)'
                  : 'Silent Supervisor Alerts Inbox'}
              </span>
              {openAlertsCount > 0 ? (
                <span className="font-mono-num rounded-md bg-[var(--danger)] px-2 py-0.5 text-xs font-bold text-white">
                  {openAlertsCount}
                </span>
              ) : null}
            </h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {lang === 'ar'
                ? 'يصل هنا أي تعارض (عدم مسح / فرق وزن / مراجعة كاميرا) ليراجعه المشرف بهدوء.'
                : 'Quiet alerts (missed scan / weight mismatch / camera review) appear here for calm supervisor review.'}
            </p>
          </div>
          {silentAlerts.length > 0 ? (
            <button
              type="button"
              onClick={onClearAlerts}
              className="whitespace-nowrap text-xs font-semibold text-[var(--danger)] hover:underline"
            >
              {lang === 'ar' ? 'مسح السجل' : 'Clear log'}
            </button>
          ) : null}
        </div>

        {silentAlerts.length === 0 ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--success)]/25 bg-[var(--success-soft)] px-4 py-3 text-xs font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'لا توجد تنبيهات نشطة حالياً — جميع العربات في حالة مطابقة.'
                : 'No active silent alerts — all carts are matched.'}
            </span>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border)]">
            {silentAlerts.map((alert) => {
              const statusLabel =
                alert.status === 'verified'
                  ? lang === 'ar'
                    ? 'تم التحقق'
                    : 'Verified'
                  : alert.status === 'review'
                    ? lang === 'ar'
                      ? 'تحويل لمسار المراجعة'
                      : 'Sent to review lane'
                    : lang === 'ar'
                      ? 'قيد المراجعة'
                      : 'Pending review';

              return (
                <div
                  key={alert.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-[200px] flex-1 space-y-0.5">
                    <div className="font-bold text-[var(--text)]">
                      {alert.cartId || (lang === 'ar' ? 'عربة #104' : 'Cart #104')} ·{' '}
                      {alert.aisle || (lang === 'ar' ? 'ممر #3' : 'Aisle #3')}
                    </div>
                    <div className="font-mono-num text-[var(--muted)]">
                      {lang === 'ar' ? alert.reasonAr : alert.reasonEn} —{' '}
                      {new Date(alert.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · {lang === 'ar' ? `${alert.itemCount} عناصر` : `${alert.itemCount} items`} ·{' '}
                      {alert.estimatedTotal.toFixed(0)} {currency} —{' '}
                      <strong
                        className={
                          alert.status === 'verified'
                            ? 'text-[var(--success)]'
                            : alert.status === 'review'
                              ? 'text-amber-600'
                              : 'text-[var(--danger)]'
                        }
                      >
                        {statusLabel}
                      </strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {alert.status !== 'verified' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateAlertStatus(alert.id, 'review')}
                          className="whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 font-bold text-[var(--text)] hover:border-amber-500"
                        >
                          {lang === 'ar' ? 'مسار مراجعة' : 'Review Lane'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateAlertStatus(alert.id, 'verified')}
                          className="whitespace-nowrap rounded-lg bg-[var(--primary)] px-3 py-1.5 font-bold text-white hover:bg-[var(--primary-hover)]"
                        >
                          {lang === 'ar' ? 'تم التحقق' : 'Mark Verified'}
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--success)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{statusLabel}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Owner Login Security Settings */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <KeyRound className="h-4 w-4 text-[var(--primary)]" />
              <span>{lang === 'ar' ? 'إعدادات دخول المالك والأمان' : 'Owner Login & Security Settings'}</span>
            </h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {lang === 'ar'
                ? 'غيّر اسم المستخدم أو كلمة المرور (تُحفظ مشفرة على الجهاز) وتحكم في القفل التلقائي للوحة.'
                : 'Update username or PIN/password (stored hashed locally) and toggle automatic locking.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleAutoLock}
            className={`whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
              config?.autoLockOnLeave
                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]'
            }`}
          >
            {lang === 'ar'
              ? config?.autoLockOnLeave
                ? 'القفل التلقائي: مفعل'
                : 'القفل التلقائي: متوقف'
              : config?.autoLockOnLeave
                ? 'Auto-lock: On'
                : 'Auto-lock: Off'}
          </button>
        </div>

        <form onSubmit={(e) => void handleSaveSettings(e)} className="mt-5 grid gap-3 md:grid-cols-4 md:items-end">
          <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
            <span>{lang === 'ar' ? 'الرمز الحالي' : 'Current PIN / Password'}</span>
            <input
              type="password"
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
              placeholder="••••"
              required
              className="font-mono-num rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)]"
              dir="ltr"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
            <span>{lang === 'ar' ? 'اسم المالك الجديد' : 'New Username'}</span>
            <input
              type="text"
              value={nextUser}
              onChange={(e) => setNextUser(e.target.value)}
              required
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)]"
              dir="ltr"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
            <span>{lang === 'ar' ? 'الرمز الجديد (اختياري)' : 'New PIN (optional)'}</span>
            <input
              type="password"
              value={nextPass}
              onChange={(e) => setNextPass(e.target.value)}
              placeholder={lang === 'ar' ? '4 خانات أو أكثر' : '4+ characters'}
              className="font-mono-num rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)]"
              dir="ltr"
            />
          </label>
          <button
            type="submit"
            className="whitespace-nowrap rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
          >
            {lang === 'ar' ? 'حفظ الإعدادات' : 'Save Settings'}
          </button>
        </form>

        {settingsMsg ? (
          <div
            className={`mt-3 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              settingsMsg.type === 'ok'
                ? 'border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)]'
                : 'border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--danger)]'
            }`}
          >
            {settingsMsg.text}
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <h3 className="text-base font-bold text-[var(--text)]">
          {lang === 'ar' ? 'خريطة الكثافة الحالية داخل الممرات' : 'Live Aisle Traffic Overview'}
        </h3>
        <p className="mt-1 text-xs text-[var(--muted)]">
          {lang === 'ar'
            ? 'قراءة سريعة لتوزيع المتسوقين عبر أقسام الفرع الستة.'
            : 'Snapshot of shopper density across the six branch zones.'}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STORE_ZONES.map((z) => {
            const meta = densityLabel[z.trafficLevel];
            return (
              <div
                key={z.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3"
              >
                <div>
                  <div className="font-mono-num text-xs text-[var(--muted)]">
                    {lang === 'ar' ? `ممر ${z.order}` : `Aisle ${z.order}`}
                  </div>
                  <div className="text-sm font-bold text-[var(--text)]">
                    {lang === 'ar' ? z.nameAr : z.nameEn}
                  </div>
                </div>
                <span
                  className="rounded-lg px-2.5 py-1 text-xs font-bold"
                  style={{ backgroundColor: meta.color, color: meta.text }}
                >
                  {lang === 'ar' ? meta.ar : meta.en}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <h3 className="text-base font-bold text-[var(--text)]">
          {lang === 'ar' ? 'تعميم الثيم الموسمي على جميع العربات' : 'Broadcast Seasonal Theme'}
        </h3>
        <p className="mt-1 text-xs text-[var(--muted)]">
          {lang === 'ar'
            ? 'غيّر مظهر شاشات العربات فوراً لمناسبات رمضان أو العيد أو العروض الموسمية.'
            : 'Switch the visual theme across connected smart carts instantly.'}
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          {THEMES.map((t) => {
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onBroadcastTheme(t.id)}
                className={`whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--primary)]'
                }`}
              >
                {lang === 'ar' ? t.labelAr : t.labelEn}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

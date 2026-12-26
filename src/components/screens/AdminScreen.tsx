import { STORE_ZONES, THEMES } from '../../data/storeData';
import { Lang, ThemeId } from '../../types';

interface AdminScreenProps {
  lang: Lang;
  theme: ThemeId;
  onBroadcastTheme: (theme: ThemeId) => void;
}

const densityLabel = {
  low: { ar: 'هادئ', en: 'Low', color: 'var(--success-soft)', text: 'var(--success)' },
  medium: { ar: 'متوسط', en: 'Moderate', color: 'var(--accent-soft)', text: 'var(--accent)' },
  high: { ar: 'مرتفع', en: 'Peak', color: 'var(--danger-soft)', text: 'var(--danger)' },
};

export function AdminScreen({ lang, theme, onBroadcastTheme }: AdminScreenProps) {
  return (
    <div className="screen-enter space-y-5">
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
            {lang === 'ar' ? 'بيبسي · نشطة' : 'Pepsi · Active'}
          </div>
          <div className="font-mono-num mt-1 text-xs text-[var(--muted)]">
            {lang === 'ar' ? 'معروضة على 48 عربة ذكية' : 'Displayed on 48 smart carts'}
          </div>
        </div>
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

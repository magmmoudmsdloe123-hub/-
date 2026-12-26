import { Award, CheckCircle2 } from 'lucide-react';
import { APP_LOGO_PATH, TEXT } from '../../data/storeData';
import { CartItem, Lang } from '../../types';
import { QrMatrix } from '../QrMatrix';

interface LoyaltyScreenProps {
  lang: Lang;
  points: number;
  scanCount: number;
  challengeClaimed: boolean;
  cart: CartItem[];
  onClaimChallenge: () => void;
}

export function LoyaltyScreen({
  lang,
  points,
  scanCount,
  challengeClaimed,
  cart,
  onClaimChallenge,
}: LoyaltyScreenProps) {
  const currency = TEXT[lang].currency;
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const rawTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = challengeClaimed ? Math.round(rawTotal * 0.05) : 0;
  const finalTotal = rawTotal - discount;
  const progress = Math.min(3, scanCount);
  const qrPayload = `FATHALLA-CART104|ITEMS:${totalItems}|TOTAL:${finalTotal}|PTS:${points}`;

  return (
    <div className="screen-enter grid gap-5 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-6">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[var(--muted)]">
                {lang === 'ar' ? 'رصيد نقاط الولاء' : 'Loyalty Points Balance'}
              </div>
              <div className="font-mono-num mt-2 text-4xl font-extrabold text-[var(--primary)]">
                {points}{' '}
                <span className="text-base font-semibold text-[var(--muted)]">
                  {lang === 'ar' ? 'نقطة' : 'pts'}
                </span>
              </div>
            </div>
            <Award className="h-7 w-7 text-[var(--accent)]" />
          </div>

          <div className="mt-6 border-t border-[var(--border)] pt-5">
            <h3 className="text-base font-bold text-[var(--text)]">
              {lang === 'ar' ? 'تحدي اليوم: خصم 5%' : 'Today’s Challenge: 5% Off'}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
              {lang === 'ar'
                ? 'امسح 3 منتجات من العروض أو فعّل المكافأة للحصول على 50 نقطة إضافية وخصم 5% عند الدفع.'
                : 'Scan 3 offer items or claim the reward to earn +50 points and 5% off at checkout.'}
            </p>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[var(--muted)]">
                <span>{lang === 'ar' ? 'تقدم المسح' : 'Scan progress'}</span>
                <span className="font-mono-num">{progress} / 3</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                  style={{ width: `${(progress / 3) * 100}%` }}
                />
              </div>
            </div>

            {challengeClaimed ? (
              <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[var(--success)]/30 bg-[var(--success-soft)] px-4 py-2.5 text-sm font-bold text-[var(--success)]">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {lang === 'ar'
                    ? 'تم تفعيل خصم 5% وإضافة +50 نقطة'
                    : '5% discount activated (+50 pts added)'}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClaimChallenge}
                className="mt-5 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
              >
                {lang === 'ar' ? 'إتمام التحدي (+50 نقطة)' : 'Complete Challenge (+50 pts)'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center lg:col-span-6">
        <img
          src={APP_LOGO_PATH}
          alt={lang === 'ar' ? 'دليلك في عربيتك' : 'Your Guide in Your Cart'}
          className="mx-auto mb-3 h-20 w-20 rounded-xl border border-[var(--border)] bg-[#fdfaf3] p-1 object-contain"
        />
        <h3 className="text-lg font-bold text-[var(--text)]">
          {lang === 'ar' ? 'الدفع السريع عبر كود QR' : 'Express Checkout QR'}
        </h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {lang === 'ar'
            ? 'اعرض الكود أمام كاشير التسريع لإتمام الحساب دون تفريغ العربة.'
            : 'Present this code at the express lane to finish checkout in seconds.'}
        </p>

        <div className="my-6">
          <QrMatrix value={qrPayload} size={196} />
        </div>

        <div className="mx-auto max-w-xs space-y-2 border-t border-[var(--border)] pt-4 text-sm">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span>{lang === 'ar' ? 'عدد المنتجات' : 'Total items'}</span>
            <span className="font-mono-num font-bold text-[var(--text)]">{totalItems}</span>
          </div>
          {discount > 0 ? (
            <div className="flex items-center justify-between text-[var(--success)]">
              <span>{lang === 'ar' ? 'خصم الولاء (5%)' : 'Loyalty discount (5%)'}</span>
              <span className="font-mono-num font-bold">
                -{discount} {currency}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between text-base font-extrabold text-[var(--text)]">
            <span>{lang === 'ar' ? 'الإجمالي المستحق' : 'Amount due'}</span>
            <span className="font-mono-num">
              {finalTotal.toFixed(0)} {currency}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

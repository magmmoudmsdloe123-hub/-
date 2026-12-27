import { AlertTriangle, CheckCircle2, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PRODUCTS, TEXT } from '../../data/storeData';
import { CartItem, Lang, SecurityStatus } from '../../types';
import { SecurityVerificationCard } from '../SecurityVerificationCard';

interface BudgetScreenProps {
  lang: Lang;
  budget: number;
  cart: CartItem[];
  countConfirmed: boolean;
  securityStatus: SecurityStatus;
  easAlertActive: boolean;
  onConfirmChange: (checked: boolean) => void;
  onGentlePrompt: () => void;
  onToggleEasAlert: (active: boolean) => void;
  onReportSilentAlert: (reasonAr: string, reasonEn: string) => void;
  onBudgetChange: (value: number) => void;
  onAddItem: (name: string, price: number, source?: 'manual' | 'scan' | 'offer') => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onToast: (msg: string) => void;
}

export function BudgetScreen({
  lang,
  budget,
  cart,
  countConfirmed,
  securityStatus,
  easAlertActive,
  onConfirmChange,
  onGentlePrompt,
  onToggleEasAlert,
  onReportSilentAlert,
  onBudgetChange,
  onAddItem,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onToast,
}: BudgetScreenProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const currency = TEXT[lang].currency;

  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const spent = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const remain = budget - spent;
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const isOver = spent > budget;
  const isNear = !isOver && pct >= 85;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!numericPrice || numericPrice <= 0) {
      onToast(lang === 'ar' ? 'أدخل سعراً صحيحاً أكبر من صفر.' : 'Enter a valid price greater than zero.');
      return;
    }
    const cleanName = name.trim() || (lang === 'ar' ? 'منتج إضافي' : 'Added Item');
    onAddItem(cleanName, numericPrice, 'manual');
    setName('');
    setPrice('');
  };

  return (
    <div className="screen-enter space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-7 lg:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--text)]">
                {lang === 'ar' ? 'الحاسبة الذكية وضبط الميزانية' : 'Smart Budget Calculator'}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {lang === 'ar'
                  ? 'حدد السقف المالي لرحلتك وتابع الصرف قبل الوصول للكاشير.'
                  : 'Set a spending limit and monitor your cart total before checkout.'}
              </p>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
              <span>{lang === 'ar' ? `الحد الأقصى (${currency})` : `Budget Limit (${currency})`}</span>
              <input
                type="number"
                min={50}
                step={50}
                value={budget}
                onChange={(e) => onBudgetChange(Math.max(50, Number(e.target.value) || 50))}
                className="font-mono-num w-36 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm font-bold text-[var(--text)] outline-none focus:border-[var(--primary)]"
              />
            </label>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 border-y border-[var(--border)] py-4">
            <div>
              <div className="text-xs text-[var(--muted)]">{lang === 'ar' ? 'المستهلك' : 'Spent'}</div>
              <div className="font-mono-num mt-1 text-xl font-bold text-[var(--text)]">
                {spent.toFixed(0)} <span className="text-xs font-medium text-[var(--muted)]">{currency}</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">{lang === 'ar' ? 'المتبقي' : 'Remaining'}</div>
              <div
                className={`font-mono-num mt-1 text-xl font-bold ${
                  isOver ? 'text-[var(--danger)]' : 'text-[var(--success)]'
                }`}
              >
                {remain.toFixed(0)} <span className="text-xs font-medium">{currency}</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">{lang === 'ar' ? 'نسبة الاستخدام' : 'Utilization'}</div>
              <div className="font-mono-num mt-1 text-xl font-bold text-[var(--text)]">{pct}%</div>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${pct}%`,
                  backgroundColor: isOver
                    ? 'var(--danger)'
                    : isNear
                      ? 'var(--accent)'
                      : 'var(--success)',
                }}
              />
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs font-semibold">
              {isOver ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--danger)]">
                  <AlertTriangle className="h-4 w-4" />
                  {lang === 'ar'
                    ? 'تنبيه: تجاوزت الميزانية المحددة لهذه الرحلة.'
                    : 'Alert: You have exceeded your budget limit.'}
                </span>
              ) : isNear ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                  <AlertTriangle className="h-4 w-4" />
                  {lang === 'ar'
                    ? 'اقتربت من الحد الأقصى للميزانية، راجع أصناف العربة.'
                    : 'You are close to your budget limit.'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  {lang === 'ar'
                    ? 'ميزانيتك تحت السيطرة.'
                    : 'Your cart is comfortably within budget.'}
                </span>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-wrap gap-2.5 border-t border-[var(--border)] pt-5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم المنتج' : 'Item name'}
              className="min-w-[180px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)] focus:bg-[var(--surface)]"
            />
            <input
              type="number"
              min={1}
              step="0.5"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder={lang === 'ar' ? `السعر (${currency})` : `Price (${currency})`}
              className="font-mono-num w-32 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)] focus:bg-[var(--surface)]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
            >
              <Plus className="h-4 w-4" />
              <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-5 lg:p-6">
          <h3 className="text-base font-bold text-[var(--text)]">
            {lang === 'ar' ? 'إضافة سريعة من عروض اليوم' : 'Quick Add Today’s Items'}
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {lang === 'ar' ? 'اضغط لإضافة المنتج مباشرة إلى حاسبة العربة.' : 'Tap to add directly to your cart budget.'}
          </p>
          <div className="mt-4 divide-y divide-[var(--border)]">
            {PRODUCTS.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <div className="text-sm font-semibold text-[var(--text)]">
                    {lang === 'ar' ? p.nameAr : p.nameEn}
                  </div>
                  <div className="font-mono-num mt-0.5 text-xs text-[var(--muted)]">
                    {p.price} {currency} · {lang === 'ar' ? `ممر ${p.aisleOrder}` : `Aisle ${p.aisleOrder}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAddItem(lang === 'ar' ? p.nameAr : p.nameEn, p.price, 'offer')}
                  className="whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-bold text-[var(--primary)] transition-colors hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]"
                >
                  {lang === 'ar' ? '+ إضافة' : '+ Add'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-[var(--text)]">
            {lang === 'ar' ? 'المنتجات المسجلة في العربة' : 'Items in Cart'}
            <span className="font-mono-num ms-2 text-sm font-normal text-[var(--muted)]">
              ({cart.reduce((sum, i) => sum + i.qty, 0)})
            </span>
          </h3>
          {cart.length > 0 ? (
            <button
              type="button"
              onClick={onClearCart}
              className="whitespace-nowrap text-xs font-semibold text-[var(--danger)] hover:underline"
            >
              {lang === 'ar' ? 'تفريغ العربة' : 'Clear Cart'}
            </button>
          ) : null}
        </div>

        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center text-[var(--muted)]">
            <ShoppingCart className="h-9 w-9 opacity-40" />
            <p className="mt-3 text-sm font-semibold text-[var(--text)]">
              {lang === 'ar' ? 'العربة فارغة حالياً' : 'Your cart is currently empty'}
            </p>
            <p className="mt-1 text-xs">
              {lang === 'ar'
                ? 'أضف منتجاً يدوياً أو استخدم الماسح الضوئي لحساب التكلفة فوراً.'
                : 'Add an item manually or scan a product barcode to begin tracking.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border)]">
            {cart.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-[160px] flex-1">
                  <div className="text-sm font-semibold text-[var(--text)]">{item.name}</div>
                  <div className="font-mono-num mt-0.5 text-xs text-[var(--muted)]">
                    {item.price} {currency} {lang === 'ar' ? 'للقطعة' : 'each'}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => onUpdateQty(item.id, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text)] hover:bg-[var(--surface)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-num w-7 text-center text-sm font-bold">{item.qty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => onUpdateQty(item.id, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text)] hover:bg-[var(--surface)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="font-mono-num w-24 text-end text-sm font-bold text-[var(--text)]">
                  {(item.price * item.qty).toFixed(0)} {currency}
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  aria-label={lang === 'ar' ? 'حذف' : 'Remove'}
                  className="rounded-lg p-2 text-[var(--muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <SecurityVerificationCard
        id="budgetSecurityCard"
        lang={lang}
        itemCount={itemCount}
        estimatedTotal={spent}
        countConfirmed={countConfirmed}
        onConfirmChange={onConfirmChange}
        securityStatus={securityStatus}
        onGentlePrompt={onGentlePrompt}
        easAlertActive={easAlertActive}
        onToggleEasAlert={onToggleEasAlert}
        onReportSilentAlert={onReportSilentAlert}
        onToast={onToast}
      />
    </div>
  );
}

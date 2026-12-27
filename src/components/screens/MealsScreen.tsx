import { Clock, Flame, ListPlus, Plus, Sparkles, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { MEALS, TEXT } from '../../data/storeData';
import { Lang, MealType, ThemeId } from '../../types';
import { MediaImage } from '../MediaImage';

interface MealsScreenProps {
  lang: Lang;
  theme: ThemeId;
  onAddIngredientsToNotes: (items: string[]) => void;
  onAddMealToBudget: (title: string, price: number) => void;
}

const tabs: { id: MealType; labelAr: string; labelEn: string }[] = [
  { id: 'breakfast', labelAr: 'الفطار (5)', labelEn: 'Breakfast (5)' },
  { id: 'lunch', labelAr: 'الغداء (5)', labelEn: 'Lunch (5)' },
  { id: 'dinner', labelAr: 'العشاء (5)', labelEn: 'Dinner (5)' },
];

const seasonalBadge: Record<ThemeId, { ar: string; en: string }> = {
  default: { ar: 'وجبة مقترحة', en: 'Suggested Meal' },
  ramadan: { ar: 'رمضان كريم · فوانيس', en: 'Ramadan Special' },
  eid: { ar: 'عيد سعيد · كحك العيد', en: 'Eid Celebration' },
  christmas: { ar: 'رأس السنة · احتفال الشتاء', en: 'Winter Holiday' },
};

export function MealsScreen({
  lang,
  theme,
  onAddIngredientsToNotes,
  onAddMealToBudget,
}: MealsScreenProps) {
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const options = MEALS[mealType];
  const currency = TEXT[lang].currency;
  const badgeLabel = lang === 'ar' ? seasonalBadge[theme].ar : seasonalBadge[theme].en;

  return (
    <div className="screen-enter space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--text)]">
              {lang === 'ar'
                ? 'مقترحات الوجبات والسعرات الحرارية (15 وجبة)'
                : 'Egyptian Meals & Calories (15 Meals)'}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {lang === 'ar'
                ? '5 فطار، 5 غداء، 5 عشاء — أضف تكلفة أي وجبة مباشرة للميزانية أو أرسل مكوناتها لقائمة التسوق.'
                : '5 breakfast, 5 lunch, and 5 dinner ideas — add any meal straight to your budget or send ingredients to notes.'}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMealType(tab.id)}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                  mealType === tab.id
                    ? 'bg-[var(--primary)] text-white'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {lang === 'ar' ? tab.labelAr : tab.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {options.map((meal, idx) => (
            <article
              key={meal.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]"
            >
              {meal.image ? (
                <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--surface)]">
                  <MediaImage
                    src={meal.image}
                    alt={lang === 'ar' ? meal.titleAr : meal.titleEn}
                    fallbackLabel={lang === 'ar' ? meal.titleAr : meal.titleEn}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2.5 border-b border-[var(--border)] bg-[var(--primary-soft)] p-5 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface)] text-[var(--primary)]">
                    <UtensilsCrossed className="h-6 w-6" />
                  </div>
                  <div className="text-sm font-bold text-[var(--primary)]">
                    {lang === 'ar' ? meal.titleAr : meal.titleEn}
                  </div>
                  <div className="text-xs font-medium text-[var(--muted)]">
                    {lang === 'ar'
                      ? 'وصفة مصرية سريعة بمكونات الفرع'
                      : 'Egyptian home recipe · in-store items'}
                  </div>
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--primary)]">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      {badgeLabel}
                    </span>
                    <span className="font-mono-num text-sm font-extrabold text-[var(--text)]">
                      {meal.price} <span className="text-[11px] font-semibold text-[var(--muted)]">{currency}</span>
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[var(--muted)]">
                    <span className="font-mono-num inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {meal.calories} {lang === 'ar' ? 'سعرة' : 'kcal'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {meal.prepMinutes} {lang === 'ar' ? 'د' : 'm'}
                    </span>
                  </div>

                  <h3 className="mt-2 text-base font-bold leading-snug text-[var(--text)]">
                    {idx + 1}. {lang === 'ar' ? meal.titleAr : meal.titleEn}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                    {lang === 'ar' ? meal.itemsAr : meal.itemsEn}
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border)] pt-3">
                  <span className="text-[11px] font-medium text-[var(--muted)]">
                    {meal.ingredientsKeys.join(' · ')}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onAddMealToBudget(
                          lang === 'ar' ? `وجبة: ${meal.titleAr}` : `Meal: ${meal.titleEn}`,
                          meal.price,
                        )
                      }
                      className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-[var(--primary)] px-2.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'للميزانية' : 'To Budget'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddIngredientsToNotes(meal.ingredientsKeys)}
                      className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs font-bold text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
                    >
                      <ListPlus className="h-3.5 w-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'للنوتة' : 'To Notes'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

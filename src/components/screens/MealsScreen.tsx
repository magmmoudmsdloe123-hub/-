import { Clock, Flame, Plus } from 'lucide-react';
import { useState } from 'react';
import { MEALS } from '../../data/storeData';
import { Lang, MealType } from '../../types';
import { MediaImage } from '../MediaImage';

interface MealsScreenProps {
  lang: Lang;
  onAddIngredientsToNotes: (items: string[]) => void;
}

const tabs: { id: MealType; labelAr: string; labelEn: string }[] = [
  { id: 'breakfast', labelAr: 'الفطار', labelEn: 'Breakfast' },
  { id: 'lunch', labelAr: 'الغداء', labelEn: 'Lunch' },
  { id: 'dinner', labelAr: 'العشاء', labelEn: 'Dinner' },
];

export function MealsScreen({ lang, onAddIngredientsToNotes }: MealsScreenProps) {
  const [mealType, setMealType] = useState<MealType>('lunch');
  const options = MEALS[mealType];

  return (
    <div className="screen-enter space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--text)]">
              {lang === 'ar' ? 'مقترحات الوجبات والسعرات الحرارية' : 'Meal Ideas & Calories'}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {lang === 'ar'
                ? 'اختر وجبتك وأضف مكوناتها مباشرة إلى قائمة التسوق.'
                : 'Pick a meal and send its key ingredients straight to your shopping notes.'}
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

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {options.map((meal) => (
            <article
              key={meal.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]"
            >
              {meal.image ? (
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <MediaImage
                    src={meal.image}
                    alt={lang === 'ar' ? meal.titleAr : meal.titleEn}
                    fallbackLabel={lang === 'ar' ? meal.titleAr : meal.titleEn}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--muted)]">
                    <span className="font-mono-num inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {meal.calories} {lang === 'ar' ? 'سعرة' : 'kcal'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {meal.prepMinutes} {lang === 'ar' ? 'دقيقة' : 'min'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-[var(--text)]">
                    {lang === 'ar' ? meal.titleAr : meal.titleEn}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                    {lang === 'ar' ? meal.itemsAr : meal.itemsEn}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                  <span className="text-xs font-medium text-[var(--muted)]">
                    {meal.ingredientsKeys.join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddIngredientsToNotes(meal.ingredientsKeys)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--primary-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'أضف المكونات' : 'Add Ingredients'}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

import { Check, Compass, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Lang, NoteItem, ScreenId } from '../../types';

interface NotesScreenProps {
  lang: Lang;
  notes: NoteItem[];
  onAddNote: (text: string) => void;
  onToggleNote: (id: string) => void;
  onRemoveNote: (id: string) => void;
  onClearDone: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const suggestedAr = ['جبنة', 'مكرونة', 'صدور دجاج', 'عيش بلدي', 'بيبسي'];
const suggestedEn = ['Cheese', 'Pasta', 'Chicken breast', 'Baladi bread', 'Pepsi'];

export function NotesScreen({
  lang,
  notes,
  onAddNote,
  onToggleNote,
  onRemoveNote,
  onClearDone,
  onNavigate,
}: NotesScreenProps) {
  const [input, setInput] = useState('');
  const doneCount = notes.filter((n) => n.done).length;
  const suggestions = lang === 'ar' ? suggestedAr : suggestedEn;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = input.trim();
    if (!clean) return;
    onAddNote(clean);
    setInput('');
  };

  return (
    <div className="screen-enter space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--text)]">
              {lang === 'ar' ? 'النوتة الذكية وقائمة التسوق' : 'Smart Shopping Notes'}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {lang === 'ar'
                ? 'دوّن مستلزماتك وسيربطها النظام مباشرةً بأقصر مسار داخل الخريطة.'
                : 'Jot down items here and automatically link them to the shortest store route.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-slate-950 hover:opacity-90"
          >
            <Compass className="h-4 w-4" />
            <span>{lang === 'ar' ? 'اعرض المسار في الخريطة' : 'Show Route on Map'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-wrap gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === 'ar'
                ? 'اكتب طلبك السريع (مثال: زيت عباد، لبن، جبنة)...'
                : 'Add a quick item (e.g., sunflower oil, milk, cheese)...'
            }
            className="min-w-[220px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)] focus:bg-[var(--surface)]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>{lang === 'ar' ? 'إضافة للقائمة' : 'Add to List'}</span>
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--muted)]">
            {lang === 'ar' ? 'إضافات سريعة:' : 'Quick add:'}
          </span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onAddNote(s)}
              className="whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              + {s}
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between border-b border-[var(--border)] pb-3 text-xs font-semibold text-[var(--muted)]">
          <span className="font-mono-num">
            {lang === 'ar'
              ? `تم إنجاز ${doneCount} من ${notes.length}`
              : `${doneCount} of ${notes.length} completed`}
          </span>
          {doneCount > 0 ? (
            <button
              type="button"
              onClick={onClearDone}
              className="text-[var(--primary)] hover:underline"
            >
              {lang === 'ar' ? 'مسح المكتملة' : 'Clear Completed'}
            </button>
          ) : null}
        </div>

        {notes.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--muted)]">
            {lang === 'ar' ? 'قائمتك فارغة حالياً. أضف أول منتج أعلاه.' : 'Your list is empty. Add your first item above.'}
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {notes.map((note) => (
              <div key={note.id} className="flex items-center justify-between gap-3 py-3">
                <button
                  type="button"
                  onClick={() => onToggleNote(note.id)}
                  className="flex flex-1 items-center gap-3 text-start"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      note.done
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface)]'
                    }`}
                  >
                    {note.done ? <Check className="h-3.5 w-3.5" /> : null}
                  </span>
                  <span
                    className={`text-sm font-medium ${
                      note.done ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'
                    }`}
                  >
                    {note.text}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveNote(note.id)}
                  aria-label={lang === 'ar' ? 'حذف' : 'Delete'}
                  className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

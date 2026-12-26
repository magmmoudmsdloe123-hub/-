import { AlertCircle, Loader2, Send } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { CartItem, ChatMessage, Lang, NoteItem } from '../../types';

interface AssistantScreenProps {
  lang: Lang;
  budget: number;
  cart: CartItem[];
  notes: NoteItem[];
  messages: ChatMessage[];
  onMessagesChange: (updater: (prev: ChatMessage[]) => ChatMessage[]) => void;
}

const promptsAr = [
  'فين قسم الزيوت؟',
  'إيه عروض النهاردة؟',
  'اقترح عليا غداء اقتصادي',
  'المتبقي من ميزانيتي كام؟',
];

const promptsEn = [
  'Where is the cooking oil aisle?',
  'What are today’s offers?',
  'Suggest a balanced lunch idea',
  'How much of my budget is left?',
];

export function AssistantScreen({
  lang,
  budget,
  cart,
  notes,
  messages,
  onMessagesChange,
}: AssistantScreenProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const nextHistory = [...messages, userMsg];
    onMessagesChange(() => nextHistory);
    setInput('');
    setLoading(true);

    const spent = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const remain = budget - spent;
    const cartSummary =
      cart.length > 0
        ? `${cart.map((c) => `${c.name} ×${c.qty} (${c.price} ج.م)`).join(', ')} | الإجمالي: ${spent} ج.م | الميزانية: ${budget} ج.م | المتبقي: ${remain} ج.م`
        : `العربة فارغة | الميزانية: ${budget} ج.م | المتبقي: ${budget} ج.م`;
    const notesSummary = notes
      .filter((n) => !n.done)
      .map((n) => n.text)
      .join(', ');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: nextHistory
            .filter((m) => !m.isError)
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
          lang,
          cartSummary,
          notesSummary,
        }),
      });

      const payload = (await response.json()) as { reply?: string; error?: string };

      if (!response.ok || !payload.reply) {
        onMessagesChange((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'bot',
            text:
              payload.error ||
              (lang === 'ar'
                ? 'تعذر الحصول على رد من المساعد الذكي حالياً.'
                : 'Unable to get a response from the smart assistant right now.'),
            isError: true,
          },
        ]);
      } else {
        onMessagesChange((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            role: 'bot',
            text: payload.reply as string,
          },
        ]);
      }
    } catch {
      onMessagesChange((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'bot',
          text:
            lang === 'ar'
              ? 'حدث خطأ في الاتصال بالخادم. تأكد من تشغيل الخدمة وحاول مرة أخرى.'
              : 'Network error while reaching the server. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const quickPrompts = lang === 'ar' ? promptsAr : promptsEn;

  return (
    <div className="screen-enter space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <div>
          <h2 className="text-xl font-bold text-[var(--text)]">
            {lang === 'ar' ? 'المساعد الذكي لفتح الله ماركت' : 'Fathalla Smart Assistant'}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {lang === 'ar'
              ? 'اسأل عن أماكن المنتجات، عروض اليوم، السعرات الحرارية، أو حالة ميزانيتك الحالية.'
              : 'Ask about aisle locations, today’s offers, meal calories, or your remaining budget.'}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(p)}
              className="whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="mt-4 flex h-[360px] flex-col gap-3 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'self-end bg-[var(--primary)] text-white'
                  : msg.isError
                    ? 'self-start border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--danger)]'
                    : 'self-start border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]'
              }`}
            >
              {msg.isError ? (
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{msg.text}</span>
                </div>
              ) : (
                msg.text
              )}
            </div>
          ))}

          {loading ? (
            <div className="inline-flex max-w-[80%] items-center gap-2 self-start rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
              <span>{lang === 'ar' ? 'جاري البحث عن أفضل إجابة...' : 'Finding the best answer...'}</span>
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === 'ar' ? 'اكتب سؤالك هنا...' : 'Ask anything about your shopping trip...'
            }
            className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)] focus:bg-[var(--surface)]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>{lang === 'ar' ? 'إرسال' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

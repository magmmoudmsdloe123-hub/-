import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const STORE_CONTEXT = `
أنت المساعد الذكي لعربة "التسوق الممتع" في فروع "فتح الله ماركت" (مصر).
تجاوب بلغة ودودة ومختصرة وواضحة بالعربية (أو بالإنجليزية إذا كان سؤال المستخدم بالإنجليزية).
معلومات الفرع والأقسام:
- ممر 1: الألبان والأجبان (لبن كامل الدسم 1 لتر بـ 42 ج.م، جبنة رومي/شيدر 110 ج.م، زبادي طبيعي 18 ج.م، لبن خالي اللاكتوز).
- ممر 2: الزيوت والمعلبات (زيت ذرة 1 لتر بـ 95 ج.م، زيت عباد الشمس 83 ج.م، تونة/فول معلب 35 ج.م).
- ممر 3: الأرز والمكرونة (أرز مصري 1 كجم 34 ج.م، أرز بسمتي هندي 78 ج.م، مكرونة قمح صلب 400 جم 24 ج.م، مكرونة خالية من الجلوتين).
- ممر 4: اللحوم الطازجة (لحم بلدي طازج 380 ج.م، صدور دجاج فيليه 195 ج.م).
- ممر 5: المخبوزات (عيش بلدي وفينو 15 ج.م، توست بني دايت 32 ج.م).
- ممر 6: المشروبات - الراعي الرسمي: بيبسي (عرض خاص: عبوة بيبسي 2.5 لتر بـ 35 ج.م، عصائر طبيعية 40 ج.م).

مقترحات الوجبات والسعرات:
- الفطار: فطار مصري كلاسيك (540 سعرة) أو فطار خفيف (340 سعرة: جبنة قريش، خيار، توست).
- الغداء: غداء عائلي متوازن (760 سعرة: رز بسمتي، صدور دجاج، سلطة) أو مكرونة بالصلصة (620 سعرة).
- العشاء: عشاء سريع (390 سعرة: زبادي، شوفان، عسل) أو ساندويتش تونة (430 سعرة).

قواعد مهمة:
- إذا سُئلت عن العربة أو الميزانية الحالية، استخدم السياق المرسل مع الرسالة إن وُجد.
- اجعل إجابتك عملية ومباشرة في 2 إلى 4 جمل قصيرة، وتجنب استخدام الماركداون المعقد أو العناوين الضخمة.
`;

interface ChatHistoryItem {
  role: 'user' | 'bot';
  text: string;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/chat', async (req, res) => {
  const { message, history, lang, cartSummary, notesSummary } = req.body as {
    message?: string;
    history?: ChatHistoryItem[];
    lang?: 'ar' | 'en';
    cartSummary?: string;
    notesSummary?: string;
  };

  const trimmed = typeof message === 'string' ? message.trim() : '';
  if (!trimmed) {
    res.status(400).json({ error: 'Message is required.' });
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error:
        lang === 'en'
          ? 'Gemini API key is not configured yet. Please check Settings > Secrets.'
          : 'مفتاح المساعد الذكي غير مهيأ حالياً. يرجى التحقق من إعدادات المفاتيح في Settings > Secrets.',
    });
    return;
  }

  const safeHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .filter((h) => h && (h.role === 'user' || h.role === 'bot') && typeof h.text === 'string')
        .map((h) => `${h.role === 'user' ? 'المتسوق' : 'المساعد'}: ${h.text.slice(0, 500)}`)
        .join('\n')
    : '';

  const contextBlock = [
    lang === 'en' ? 'Preferred reply language: English.' : 'اللغة المفضلة للرد: العربية.',
    cartSummary ? `حالة العربة الحالية: ${String(cartSummary).slice(0, 300)}` : '',
    notesSummary ? `قائمة التسوق (النوتة): ${String(notesSummary).slice(0, 300)}` : '',
    safeHistory ? `سجل المحادثة السابق:\n${safeHistory}` : '',
    `رسالة المتسوق الآن: ${trimmed}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: contextBlock,
      system_instruction: STORE_CONTEXT,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error:
          lang === 'en'
            ? 'The assistant did not return a text response. Please try again.'
            : 'لم يرجع المساعد رداً نصياً. حاول مرة أخرى.',
      });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const rawMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error('Gemini API error:', rawMessage);

    const status =
      rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('400')
        ? 400
        : rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')
          ? 403
          : rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')
            ? 429
            : 500;

    res.status(status).json({
      error:
        status === 403 || status === 400
          ? lang === 'en'
            ? 'Invalid or unauthorized Gemini API key. Check Settings > Secrets.'
            : 'تعذر التحقق من مفتاح Gemini API. يرجى المراجعة في Settings > Secrets.'
          : status === 429
            ? lang === 'en'
              ? 'Rate limit reached. Please wait a moment and try again.'
              : 'تم الوصول للحد المؤقت للطلبات. انتظر لحظة ثم أعد المحاولة.'
            : lang === 'en'
              ? 'Could not reach the smart assistant right now.'
              : 'تعذر الاتصال بالمساعد الذكي الآن. حاول مجدداً.',
    });
  }
});

app.get('/api/barcode/:code', async (req, res) => {
  const code = String(req.params.code || '').replace(/[^0-9A-Za-z-]/g, '').slice(0, 32);
  if (!code || code.length < 4) {
    res.status(400).json({ error: 'Invalid barcode.' });
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const upstream = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`,
      {
        headers: { 'User-Agent': 'FathallaSmartCart/1.0' },
        signal: controller.signal,
      },
    );
    clearTimeout(timer);

    if (!upstream.ok) {
      res.json({ found: false, barcode: code });
      return;
    }

    const data = (await upstream.json()) as {
      status?: number;
      product?: {
        product_name_ar?: string;
        product_name?: string;
        brands?: string;
        quantity?: string;
        image_front_url?: string;
        image_url?: string;
        ingredients_text_ar?: string;
        ingredients_text?: string;
        allergens_tags?: string[];
        categories_tags?: string[];
        nutriments?: {
          'energy-kcal_100g'?: number;
        };
      };
    };

    if (data.status !== 1 || !data.product) {
      res.json({ found: false, barcode: code });
      return;
    }

    const p = data.product;
    const allergenTags = Array.isArray(p.allergens_tags) ? p.allergens_tags.join(' ').toLowerCase() : '';
    const ingredientsLower = `${p.ingredients_text_ar ?? ''} ${p.ingredients_text ?? ''}`.toLowerCase();

    let allergen: 'none' | 'lactose' | 'gluten' = 'none';
    if (
      allergenTags.includes('milk') ||
      allergenTags.includes('lactose') ||
      ingredientsLower.includes('حليب') ||
      ingredientsLower.includes('لبن') ||
      ingredientsLower.includes('milk')
    ) {
      allergen = 'lactose';
    } else if (
      allergenTags.includes('gluten') ||
      allergenTags.includes('wheat') ||
      ingredientsLower.includes('قمح') ||
      ingredientsLower.includes('جلوتين') ||
      ingredientsLower.includes('wheat')
    ) {
      allergen = 'gluten';
    }

    const kcal = p.nutriments?.['energy-kcal_100g'];

    res.json({
      found: true,
      barcode: code,
      name: p.product_name_ar || p.product_name || p.brands || code,
      brand: p.brands || '',
      quantity: p.quantity || '',
      image: p.image_front_url || p.image_url || '',
      ingredients: p.ingredients_text_ar || p.ingredients_text || '',
      allergen,
      caloriesPerServing: typeof kcal === 'number' ? `${Math.round(kcal)} kcal / 100g` : '',
    });
  } catch {
    res.json({ found: false, barcode: code });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

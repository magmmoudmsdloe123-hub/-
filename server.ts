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
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=()');
  if (req.path === '/sw.js') {
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
  }
  next();
});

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

interface OpenFactsProduct {
  product_name_ar?: string;
  product_name?: string;
  product_name_en?: string;
  product_name_fr?: string;
  generic_name_ar?: string;
  generic_name?: string;
  brands?: string;
  quantity?: string;
  image_front_url?: string;
  image_front_small_url?: string;
  image_ingredients_url?: string;
  image_nutrition_url?: string;
  image_url?: string;
  ingredients_text_ar?: string;
  ingredients_text?: string;
  ingredients_text_en?: string;
  allergens_tags?: string[];
  categories?: string;
  nutriments?: {
    'energy-kcal_100g'?: number;
    proteins_100g?: number;
    fiber_100g?: number;
    sugars_100g?: number;
    'saturated-fat_100g'?: number;
    salt_100g?: number;
  };
}

type AllergenTag = 'lactose' | 'gluten' | 'sugar';

interface BarcodeLookupPayload {
  found: boolean;
  sourceLabel?: string;
  barcode: string;
  name?: string;
  nameAr?: string;
  nameEn?: string;
  brand?: string;
  category?: string;
  quantity?: string;
  image?: string;
  images?: string[];
  ingredients?: string;
  benefitsAr?: string;
  benefitsEn?: string;
  benefitsListAr?: string[];
  benefitsListEn?: string[];
  harmsListAr?: string[];
  harmsListEn?: string[];
  ratingAr?: string;
  ratingEn?: string;
  usageAr?: string;
  usageEn?: string;
  altAr?: string;
  altEn?: string;
  estimatedPriceEgp?: number | null;
  priceEstimated?: boolean;
  allergen?: 'none' | 'lactose' | 'gluten';
  allergens?: AllergenTag[];
  caloriesPerServing?: string;
  sources?: { url: string; title?: string }[];
}

function detectAllergens(p: OpenFactsProduct): AllergenTag[] {
  const allergenTags = Array.isArray(p.allergens_tags) ? p.allergens_tags.join(' ').toLowerCase() : '';
  const ingredientsLower = `${p.ingredients_text_ar ?? ''} ${p.ingredients_text ?? ''} ${p.ingredients_text_en ?? ''}`.toLowerCase();
  const out = new Set<AllergenTag>();
  if (
    allergenTags.includes('milk') ||
    allergenTags.includes('lactose') ||
    ingredientsLower.includes('حليب') ||
    ingredientsLower.includes('لبن') ||
    ingredientsLower.includes('لاكتوز') ||
    ingredientsLower.includes('جبن') ||
    ingredientsLower.includes('زبادي') ||
    ingredientsLower.includes('milk') ||
    ingredientsLower.includes('lactose') ||
    ingredientsLower.includes('whey')
  ) {
    out.add('lactose');
  }
  if (
    allergenTags.includes('gluten') ||
    allergenTags.includes('wheat') ||
    ingredientsLower.includes('قمح') ||
    ingredientsLower.includes('جلوتين') ||
    ingredientsLower.includes('دقيق') ||
    ingredientsLower.includes('شعير') ||
    ingredientsLower.includes('wheat') ||
    ingredientsLower.includes('gluten') ||
    ingredientsLower.includes('barley')
  ) {
    out.add('gluten');
  }
  if ((p.nutriments?.sugars_100g ?? 0) > 15) {
    out.add('sugar');
  }
  return Array.from(out);
}

function analyzeNutriments(p: OpenFactsProduct, allergens: AllergenTag[]) {
  const nut = p.nutriments ?? {};
  const benefitsAr: string[] = [];
  const benefitsEn: string[] = [];
  const harmsAr: string[] = [];
  const harmsEn: string[] = [];

  if (typeof nut.proteins_100g === 'number' && nut.proteins_100g >= 8) {
    const val = Number(nut.proteins_100g.toFixed(1));
    benefitsAr.push(`مصدر جيد للبروتين (${val} جم / 100 جم)`);
    benefitsEn.push(`Good protein source (${val}g / 100g)`);
  }
  if (typeof nut.fiber_100g === 'number' && nut.fiber_100g >= 3) {
    const val = Number(nut.fiber_100g.toFixed(1));
    benefitsAr.push(`غني بالألياف الغذائية (${val} جم / 100 جم)`);
    benefitsEn.push(`Rich in dietary fiber (${val}g / 100g)`);
  }
  if (typeof nut.sugars_100g === 'number' && nut.sugars_100g <= 5) {
    const val = Number(nut.sugars_100g.toFixed(1));
    benefitsAr.push(`نسبة سكر منخفضة (${val} جم / 100 جم)`);
    benefitsEn.push(`Low sugar (${val}g / 100g)`);
  }

  if (typeof nut.sugars_100g === 'number' && nut.sugars_100g > 15) {
    const val = Number(nut.sugars_100g.toFixed(1));
    harmsAr.push(`سكر مرتفع (${val} جم / 100 جم)`);
    harmsEn.push(`High sugar (${val}g / 100g)`);
  }
  if (typeof nut['saturated-fat_100g'] === 'number' && nut['saturated-fat_100g'] > 5) {
    const val = Number(nut['saturated-fat_100g'].toFixed(1));
    harmsAr.push(`دهون مشبعة مرتفعة (${val} جم / 100 جم)`);
    harmsEn.push(`High saturated fat (${val}g / 100g)`);
  }
  if (typeof nut.salt_100g === 'number' && nut.salt_100g > 1.5) {
    const val = Number(nut.salt_100g.toFixed(2));
    harmsAr.push(`ملح / صوديوم مرتفع (${val} جم / 100 جم)`);
    harmsEn.push(`High salt / sodium (${val}g / 100g)`);
  }
  if (allergens.includes('lactose')) {
    harmsAr.push('يحتوي على اللاكتوز / مشتقات الحليب');
    harmsEn.push('Contains lactose / milk derivatives');
  }
  if (allergens.includes('gluten')) {
    harmsAr.push('يحتوي على الجلوتين / القمح');
    harmsEn.push('Contains gluten / wheat');
  }

  const hasHighWarning =
    harmsAr.some((h) => h.includes('مرتفع')) || harmsEn.some((h) => h.startsWith('High '));

  return {
    benefitsListAr: benefitsAr,
    benefitsListEn: benefitsEn,
    harmsListAr: harmsAr,
    harmsListEn: harmsEn,
    ratingAr: hasHighWarning ? 'انتبه للكمية' : benefitsAr.length >= 2 ? 'ممتاز للاحتياجات اليومية' : 'متوازن نسبياً',
    ratingEn: hasHighWarning ? 'Watch portion size' : benefitsEn.length >= 2 ? 'Great everyday choice' : 'Reasonably balanced',
  };
}

function uniqueImages(list: (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const clean = typeof item === 'string' ? item.trim() : '';
    if (clean && /^https?:\/\//i.test(clean) && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
    if (out.length >= 3) break;
  }
  return out;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 5500): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'DaleelakSmartCart/1.0 (+https://fathalla.example)' },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function queryOpenFacts(
  host: string,
  sourceLabel: string,
  candidates: string[],
): Promise<BarcodeLookupPayload | null> {
  for (const candidate of candidates) {
    const url = `https://${host}/api/v2/product/${encodeURIComponent(candidate)}.json?fields=product_name_ar,product_name,product_name_en,product_name_fr,generic_name_ar,generic_name,brands,quantity,image_front_url,image_front_small_url,image_ingredients_url,image_nutrition_url,image_url,ingredients_text_ar,ingredients_text,ingredients_text_en,allergens_tags,categories,nutriments`;
    const data = (await fetchJsonWithTimeout(url, 5500)) as {
      status?: number;
      product?: OpenFactsProduct;
    } | null;

    if (data?.status === 1 && data.product) {
      const p = data.product;
      const name =
        p.product_name_ar ||
        p.product_name ||
        p.product_name_en ||
        p.generic_name_ar ||
        p.generic_name ||
        p.product_name_fr ||
        p.brands ||
        '';
      if (!name.trim()) continue;
      const kcal = p.nutriments?.['energy-kcal_100g'];
      const images = uniqueImages([
        p.image_front_url,
        p.image_url,
        p.image_ingredients_url,
        p.image_nutrition_url,
        p.image_front_small_url,
      ]);
      const allergens = detectAllergens(p);
      const analysis = analyzeNutriments(p, allergens);
      return {
        found: true,
        sourceLabel,
        barcode: candidate,
        name: name.trim(),
        nameAr: p.product_name_ar?.trim() || name.trim(),
        nameEn: p.product_name_en?.trim() || p.product_name?.trim() || name.trim(),
        brand: p.brands || '',
        category: p.categories ? p.categories.split(',')[0].trim() : '',
        quantity: p.quantity || '',
        image: images[0] || '',
        images,
        ingredients: (p.ingredients_text_ar || p.ingredients_text || p.ingredients_text_en || '').slice(0, 600),
        allergen: allergens.includes('lactose') ? 'lactose' : allergens.includes('gluten') ? 'gluten' : 'none',
        allergens,
        ...analysis,
        caloriesPerServing: typeof kcal === 'number' ? `${Math.round(kcal)} kcal / 100g` : '',
      };
    }
  }
  return null;
}

/** Search Open Food Facts by product name to fetch up to 3 authentic product photos when barcode lookup missed */
async function searchOpenFactsPhotos(query: string): Promise<string[]> {
  const cleaned = query.trim().slice(0, 80);
  if (!cleaned) return [];
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(cleaned)}&search_simple=1&action=process&json=1&page_size=4&fields=image_front_url,image_url`;
  const data = (await fetchJsonWithTimeout(url, 4500)) as {
    products?: { image_front_url?: string; image_url?: string }[];
  } | null;
  if (!Array.isArray(data?.products)) return [];
  return uniqueImages(data.products.map((item) => item.image_front_url || item.image_url));
}

function safeParseJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function enrichProductWithGemini(base: BarcodeLookupPayload): Promise<BarcodeLookupPayload> {
  if (!process.env.GEMINI_API_KEY) return base;
  try {
    const prompt = [
      `Barcode: ${base.barcode}`,
      `Product name: ${base.name}`,
      base.brand ? `Brand: ${base.brand}` : '',
      base.quantity ? `Size: ${base.quantity}` : '',
      base.category ? `Category: ${base.category}` : '',
      base.ingredients ? `Ingredients: ${base.ingredients.slice(0, 400)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a supermarket product specialist in Egypt. Given product details, return accurate Egyptian Arabic and English product info plus a realistic current supermarket price estimate in Egyptian Pounds (EGP, integer > 0). Be concise, factual, and helpful. Never fabricate medical claims.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            nameAr: { type: 'string' },
            nameEn: { type: 'string' },
            benefitsAr: { type: 'string' },
            benefitsEn: { type: 'string' },
            benefitsListAr: { type: 'array', items: { type: 'string' } },
            benefitsListEn: { type: 'array', items: { type: 'string' } },
            harmsListAr: { type: 'array', items: { type: 'string' } },
            harmsListEn: { type: 'array', items: { type: 'string' } },
            ratingAr: { type: 'string' },
            ratingEn: { type: 'string' },
            usageAr: { type: 'string' },
            usageEn: { type: 'string' },
            altAr: { type: 'string' },
            altEn: { type: 'string' },
            estimatedPriceEgp: { type: 'number' },
            caloriesPerServing: { type: 'string' },
            allergen: { type: 'string', enum: ['none', 'lactose', 'gluten'] },
            allergens: { type: 'array', items: { type: 'string', enum: ['lactose', 'gluten', 'sugar'] } },
          },
          required: ['nameAr', 'benefitsAr', 'benefitsEn', 'usageAr', 'usageEn', 'estimatedPriceEgp', 'allergen'],
        },
      },
      store: false,
    });

    const parsed = safeParseJsonObject(interaction.output_text || '');
    if (!parsed) return base;

    const priceNum = Number(parsed.estimatedPriceEgp);
    const allergenVal =
      parsed.allergen === 'lactose' || parsed.allergen === 'gluten' ? parsed.allergen : base.allergen ?? 'none';

    const mergeUniqueStrings = (existing: string[] | undefined, extra: unknown): string[] => {
      const seen = new Set<string>(existing ?? []);
      if (Array.isArray(extra)) {
        for (const item of extra) {
          if (typeof item === 'string' && item.trim()) {
            seen.add(item.trim());
          }
          if (seen.size >= 4) break;
        }
      }
      return Array.from(seen);
    };

    const mergedAllergens = new Set<AllergenTag>(base.allergens ?? []);
    if (allergenVal !== 'none') mergedAllergens.add(allergenVal);
    if (Array.isArray(parsed.allergens)) {
      for (const a of parsed.allergens) {
        if (a === 'lactose' || a === 'gluten' || a === 'sugar') mergedAllergens.add(a);
      }
    }

    return {
      ...base,
      nameAr: typeof parsed.nameAr === 'string' && parsed.nameAr.trim() ? parsed.nameAr.trim() : base.nameAr,
      nameEn: typeof parsed.nameEn === 'string' && parsed.nameEn.trim() ? parsed.nameEn.trim() : base.nameEn,
      benefitsAr: typeof parsed.benefitsAr === 'string' ? parsed.benefitsAr.trim() : base.benefitsAr,
      benefitsEn: typeof parsed.benefitsEn === 'string' ? parsed.benefitsEn.trim() : base.benefitsEn,
      benefitsListAr: mergeUniqueStrings(base.benefitsListAr, parsed.benefitsListAr),
      benefitsListEn: mergeUniqueStrings(base.benefitsListEn, parsed.benefitsListEn),
      harmsListAr: mergeUniqueStrings(base.harmsListAr, parsed.harmsListAr),
      harmsListEn: mergeUniqueStrings(base.harmsListEn, parsed.harmsListEn),
      ratingAr: base.ratingAr || (typeof parsed.ratingAr === 'string' ? parsed.ratingAr.trim() : undefined),
      ratingEn: base.ratingEn || (typeof parsed.ratingEn === 'string' ? parsed.ratingEn.trim() : undefined),
      usageAr: typeof parsed.usageAr === 'string' ? parsed.usageAr.trim() : base.usageAr,
      usageEn: typeof parsed.usageEn === 'string' ? parsed.usageEn.trim() : base.usageEn,
      altAr: typeof parsed.altAr === 'string' ? parsed.altAr.trim() : base.altAr,
      altEn: typeof parsed.altEn === 'string' ? parsed.altEn.trim() : base.altEn,
      estimatedPriceEgp: Number.isFinite(priceNum) && priceNum > 0 ? Math.round(priceNum) : null,
      priceEstimated: Number.isFinite(priceNum) && priceNum > 0,
      caloriesPerServing:
        base.caloriesPerServing ||
        (typeof parsed.caloriesPerServing === 'string' ? parsed.caloriesPerServing.trim() : ''),
      allergen: base.allergen && base.allergen !== 'none' ? base.allergen : allergenVal,
      allergens: Array.from(mergedAllergens),
    };
  } catch (err) {
    console.error('Gemini product enrichment error:', err instanceof Error ? err.message : err);
    return base;
  }
}

async function lookupUnknownBarcodeWithSearch(code: string): Promise<BarcodeLookupPayload | null> {
  if (!process.env.GEMINI_API_KEY) return null;
  try {
    const isEgyptian = code.startsWith('622');
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Look up retail product barcode "${code}"${isEgyptian ? ' (Egyptian GS1 prefix 622)' : ''}. Find the exact product name, brand, package size, price in EGP if found online (or realistic Egypt market estimate), practical benefits, usage tip, ingredients if known, smart alternative, and allergen (none/lactose/gluten). Return ONLY a single valid JSON object with keys: found (boolean), nameAr (string), nameEn (string), brand (string), category (string), quantity (string), ingredients (string), benefitsAr (string), benefitsEn (string), usageAr (string), usageEn (string), altAr (string), altEn (string), estimatedPriceEgp (number), caloriesPerServing (string), allergen ("none"|"lactose"|"gluten"). If the barcode cannot be reliably identified, set found to false.`,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const parsed = safeParseJsonObject(interaction.output_text || '');
    if (!parsed || parsed.found !== true) return null;

    const nameAr = typeof parsed.nameAr === 'string' ? parsed.nameAr.trim() : '';
    const nameEn = typeof parsed.nameEn === 'string' ? parsed.nameEn.trim() : '';
    const name = nameAr || nameEn;
    if (!name) return null;

    const sources: { url: string; title?: string }[] = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                sources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    const photos = await searchOpenFactsPhotos(nameEn || nameAr);
    const priceNum = Number(parsed.estimatedPriceEgp);

    return {
      found: true,
      sourceLabel: 'Google Search · Smart Lookup',
      barcode: code,
      name,
      nameAr: nameAr || name,
      nameEn: nameEn || name,
      brand: typeof parsed.brand === 'string' ? parsed.brand.trim() : '',
      category: typeof parsed.category === 'string' ? parsed.category.trim() : '',
      quantity: typeof parsed.quantity === 'string' ? parsed.quantity.trim() : '',
      image: photos[0] || '',
      images: photos,
      ingredients: typeof parsed.ingredients === 'string' ? parsed.ingredients.trim().slice(0, 500) : '',
      benefitsAr: typeof parsed.benefitsAr === 'string' ? parsed.benefitsAr.trim() : '',
      benefitsEn: typeof parsed.benefitsEn === 'string' ? parsed.benefitsEn.trim() : '',
      usageAr: typeof parsed.usageAr === 'string' ? parsed.usageAr.trim() : '',
      usageEn: typeof parsed.usageEn === 'string' ? parsed.usageEn.trim() : '',
      altAr: typeof parsed.altAr === 'string' ? parsed.altAr.trim() : '',
      altEn: typeof parsed.altEn === 'string' ? parsed.altEn.trim() : '',
      estimatedPriceEgp: Number.isFinite(priceNum) && priceNum > 0 ? Math.round(priceNum) : null,
      priceEstimated: Number.isFinite(priceNum) && priceNum > 0,
      caloriesPerServing:
        typeof parsed.caloriesPerServing === 'string' ? parsed.caloriesPerServing.trim() : '',
      allergen:
        parsed.allergen === 'lactose' || parsed.allergen === 'gluten' ? parsed.allergen : 'none',
      sources: sources.slice(0, 3),
    };
  } catch (err) {
    console.error('Gemini barcode search error:', err instanceof Error ? err.message : err);
    return null;
  }
}

app.get('/api/barcode/:code', async (req, res) => {
  const code = String(req.params.code || '').replace(/[^0-9A-Za-z-]/g, '').slice(0, 32);
  if (!code || code.length < 3) {
    res.status(400).json({ error: 'Invalid barcode.' });
    return;
  }

  const candidates = [code];
  if (/^\d{12}$/.test(code)) candidates.push(`0${code}`);
  if (/^0\d{12}$/.test(code)) candidates.push(code.slice(1));

  try {
    // 1) Parallel global barcode database lookup (Food, Beauty, Household Products)
    const [food, beauty, products] = await Promise.all([
      queryOpenFacts('world.openfoodfacts.org', 'Open Food Facts', candidates),
      queryOpenFacts('world.openbeautyfacts.org', 'Open Beauty Facts', candidates),
      queryOpenFacts('world.openproductsfacts.org', 'Open Products Facts', candidates),
    ]);

    let match: BarcodeLookupPayload | null = food || beauty || products;

    // 2) Fallback to UPCitemdb trial for retail/general items
    if (!match) {
      for (const candidate of candidates) {
        const upcData = (await fetchJsonWithTimeout(
          `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(candidate)}`,
          4000,
        )) as {
          code?: string;
          items?: {
            title?: string;
            brand?: string;
            category?: string;
            description?: string;
            images?: string[];
          }[];
        } | null;

        const item = upcData?.code === 'OK' ? upcData.items?.[0] : undefined;
        if (item?.title) {
          const images = uniqueImages(item.images ?? []);
          match = {
            found: true,
            sourceLabel: 'UPC Global Database',
            barcode: code,
            name: item.title.trim(),
            nameAr: item.title.trim(),
            nameEn: item.title.trim(),
            brand: item.brand || '',
            category: item.category || '',
            image: images[0] || '',
            images,
            ingredients: (item.description || '').slice(0, 400),
            allergen: 'none',
          };
          break;
        }
      }
    }

    // 3) If found in Open*Facts/UPC, auto-enrich benefits, usage, alternative & EGP price estimate
    if (match) {
      const enriched = await enrichProductWithGemini({ ...match, barcode: code });
      res.json(enriched);
      return;
    }

    // 4) If not found in static databases (e.g. local Egyptian 622... barcodes), search the web via Gemini
    const webMatch = await lookupUnknownBarcodeWithSearch(code);
    if (webMatch) {
      res.json(webMatch);
      return;
    }

    res.json({ found: false, barcode: code });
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

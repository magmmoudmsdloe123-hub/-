import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Headphones,
  MapPin,
  Music,
  Plus,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  APP_LOGO_PATH,
  APP_MUSIC_TITLE,
  AUDIO_MODES,
  HERO_MARKET_IMAGE,
  SPONSOR_ADS,
  TEXT,
} from '../../data/storeData';
import { AudioModeId, Lang, ScreenId, ThemeId } from '../../types';
import { MediaImage } from '../MediaImage';

interface WelcomeScreenProps {
  lang: Lang;
  theme: ThemeId;
  audioMode: AudioModeId;
  isMusicPlaying: boolean;
  onSetAudio: (mode: AudioModeId) => void;
  onStartShopping: (targetScreen: ScreenId) => void;
  onHighlightZone: (key: string) => void;
  onAddToCart: (name: string, price: number) => void;
}

const audioIconMap: Record<AudioModeId, typeof Headphones> = {
  offers: Headphones,
  music: Music,
  bluetooth: Wifi,
  muted: VolumeX,
};

const audioLabelEn: Record<AudioModeId, string> = {
  offers: 'Store Offers',
  music: 'Calm Music',
  bluetooth: 'My Headset (BT)',
  muted: 'Muted',
};

const audioLabelAr: Record<AudioModeId, string> = {
  offers: 'عروض الفرع',
  music: 'موسيقى هادئة',
  bluetooth: 'سماعتي (بلوتوث)',
  muted: 'مكتوم',
};

export function WelcomeScreen({
  lang,
  theme,
  audioMode,
  isMusicPlaying,
  onSetAudio,
  onStartShopping,
  onHighlightZone,
  onAddToCart,
}: WelcomeScreenProps) {
  const seasonalTitle =
    lang === 'ar'
      ? {
          default: null,
          ramadan: 'رمضان كريم في فتح الله ماركت',
          eid: 'عيد سعيد عليك وعلى أسرتك',
          christmas: 'سنة جديدة سعيدة في فتح الله',
        }[theme]
      : {
          default: null,
          ramadan: 'Ramadan Kareem at Fathalla Market',
          eid: 'Eid Mubarak to You & Your Family',
          christmas: 'Happy New Year at Fathalla Market',
        }[theme];
  const copy = TEXT[lang];
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const PrevIcon = lang === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = lang === 'ar' ? ChevronLeft : ChevronRight;

  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((idx) => (idx + 1) % SPONSOR_ADS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const currentAd = SPONSOR_ADS[activeSlide] ?? SPONSOR_ADS[0];

  const handleGoToAd = (mapKey: string) => {
    onHighlightZone(mapKey);
    onStartShopping('map');
  };

  return (
    <div className="screen-enter space-y-6">
      {/* Full-Width Cinematic Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] shadow-sm">
        <MediaImage
          src={HERO_MARKET_IMAGE}
          alt={lang === 'ar' ? 'داخل فروع فتح الله ماركت' : 'Inside Fathalla Market'}
          fallbackLabel={copy.brand}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Palette & theme-reactive gradient scrim */}
        <div
          className="absolute inset-0 opacity-85"
          style={{
            background: 'var(--banner-grad)',
          }}
        />

        <div className="relative z-10 flex flex-col-reverse items-center justify-between gap-8 p-6 sm:p-8 lg:flex-row lg:gap-12 lg:p-11">
          {/* Start side (Right in RTL): Headline, Copy, CTA & Audio Bar */}
          <div className="flex-1 space-y-4 text-center text-white lg:text-start">
            <p className="text-xs font-semibold tracking-wide text-white/85 sm:text-sm">
              {copy.branch}
            </p>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.6rem]">
              {seasonalTitle ? (
                seasonalTitle
              ) : lang === 'ar' ? (
                <>
                  دليلك في عربيتك
                  <span className="block">— التسوق الممتع</span>
                </>
              ) : (
                <>
                  Daleelak in Your Cart
                  <span className="block">— Fun Shopping</span>
                </>
              )}
            </h2>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base lg:mx-0">
              {lang === 'ar'
                ? 'تجربة تسوق ذكية تجمع بين الخريطة التفاعلية، ضبط الميزانية لحظة بلحظة، والراحة الصوتية داخل فروع فتح الله ماركت.'
                : 'A smart shopping experience uniting interactive store routing, live budget tracking, and headset comfort inside Fathalla Market.'}
            </p>

            {/* Primary CTA + Frosted Segmented Audio Switcher */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 lg:justify-start">
              <button
                type="button"
                onClick={() => onStartShopping('map')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-2xl bg-[#f5b63f] px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-sm transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#fbbf24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>{lang === 'ar' ? 'ابدأ رحلة التسوق' : 'Start Shopping Trip'}</span>
                <ArrowIcon className="h-4 w-4" />
              </button>

              <div
                className="inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/15 bg-black/35 p-1.5 backdrop-blur-md"
                role="group"
                aria-label={lang === 'ar' ? 'وضع الصوت' : 'Audio mode'}
              >
                {AUDIO_MODES.map((mode) => {
                  const Icon = audioIconMap[mode.id];
                  const active = audioMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onSetAudio(mode.id)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-white/90 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{lang === 'ar' ? audioLabelAr[mode.id] : audioLabelEn[mode.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-xs font-medium text-white/80">
              {audioMode === 'muted'
                ? lang === 'ar'
                  ? 'الصوت مكتوم — يمكنك تفعيل الموسيقى في أي وقت من الشريط العلوي.'
                  : 'Audio is muted — turn music on anytime from the top bar.'
                : isMusicPlaying
                  ? lang === 'ar'
                    ? `تعمل الآن: ${APP_MUSIC_TITLE}`
                    : `Now playing: ${APP_MUSIC_TITLE}`
                  : lang === 'ar'
                    ? `موسيقى الرحلة (${APP_MUSIC_TITLE}) تبدأ تلقائياً عند بدء التسوق.`
                    : `Trip music (${APP_MUSIC_TITLE}) starts automatically when you begin shopping.`}
            </p>
          </div>

          {/* End side (Left in RTL): Large Prominent App Logo Card */}
          <div className="shrink-0">
            <div className="flex h-44 w-44 items-center justify-center rounded-3xl border border-white/40 bg-[#fdfaf3] p-3 shadow-2xl sm:h-52 sm:w-52 lg:h-56 lg:w-56">
              <img
                src={APP_LOGO_PATH}
                alt={copy.brand}
                className="h-full w-full rounded-2xl object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Rotating Partner Ad Banner + 4-Card Authentic Product Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-[var(--text)]">
              {lang === 'ar' ? 'إعلانات وعروض الشركات الراعية اليوم' : 'Today’s Partner Brand Campaigns'}
            </h3>
            <p className="text-xs text-[var(--muted)]">
              {lang === 'ar'
                ? 'صور حقيقية للمنتجات داخل الفرع مع إمكانية الإضافة للعربة أو التوجه مباشرة إلى الممر.'
                : 'Authentic product showcases with instant cart addition and aisle navigation.'}
            </p>
          </div>
          <span className="font-mono-num text-xs font-medium text-[var(--muted)]">
            {SPONSOR_ADS.length} {lang === 'ar' ? 'عروض نشطة' : 'active offers'}
          </span>
        </div>

        {/* Compact Featured Ad Spotlight Carousel */}
        <div
          className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="grid items-stretch md:grid-cols-12">
            <div
              className={`relative aspect-[16/10] w-full overflow-hidden md:col-span-5 md:aspect-auto md:min-h-[210px] ${
                currentAd.imageFit === 'contain' ? 'bg-white p-4' : 'bg-slate-900'
              }`}
            >
              <MediaImage
                key={currentAd.id}
                src={currentAd.image}
                alt={lang === 'ar' ? currentAd.productAr : currentAd.productEn}
                fallbackLabel={lang === 'ar' ? currentAd.brandAr : currentAd.brandEn}
                className={`h-full w-full ${
                  currentAd.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                }`}
              />
            </div>

            <div className="flex flex-col justify-between gap-4 p-5 md:col-span-7 lg:p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--muted)]">
                    {lang === 'ar' ? 'إعلان مميز' : 'Featured Offer'} ·{' '}
                    {lang === 'ar' ? currentAd.brandAr : currentAd.brandEn} ·{' '}
                    {lang === 'ar' ? `ممر ${currentAd.aisleOrder}` : `Aisle ${currentAd.aisleOrder}`}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Previous ad"
                      onClick={() =>
                        setActiveSlide((idx) => (idx - 1 + SPONSOR_ADS.length) % SPONSOR_ADS.length)
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--primary)]"
                    >
                      <PrevIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next ad"
                      onClick={() => setActiveSlide((idx) => (idx + 1) % SPONSOR_ADS.length)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--primary)]"
                    >
                      <NextIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h4 className="mt-2 text-xl font-extrabold text-[var(--text)]">
                  {lang === 'ar' ? currentAd.productAr : currentAd.productEn}
                </h4>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {lang === 'ar' ? currentAd.taglineAr : currentAd.taglineEn}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-2xl font-extrabold text-[var(--primary)]">
                    {currentAd.price} {copy.currency}
                  </span>
                  <span className="font-mono-num text-xs text-[var(--muted)] line-through">
                    {currentAd.oldPrice} {copy.currency}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAddToCart(
                        lang === 'ar' ? currentAd.productAr : currentAd.productEn,
                        currentAd.price,
                      )
                    }
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'أضف للعربة' : 'Add to Cart'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGoToAd(currentAd.mapKey)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)]"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'اعرض بالخريطة' : 'Show on Map'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Card Authentic Brand Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SPONSOR_ADS.map((ad) => (
            <article
              key={ad.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div
                className={`aspect-[4/3] w-full overflow-hidden ${
                  ad.imageFit === 'contain' ? 'bg-white p-2' : 'bg-[var(--surface-2)]'
                }`}
              >
                <MediaImage
                  src={ad.image}
                  alt={lang === 'ar' ? ad.productAr : ad.productEn}
                  fallbackLabel={lang === 'ar' ? ad.brandAr : ad.brandEn}
                  className={`h-full w-full ${
                    ad.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                  }`}
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="text-xs font-medium text-[var(--muted)]">
                    {lang === 'ar' ? ad.brandAr : ad.brandEn} <span aria-hidden="true">·</span>{' '}
                    {lang === 'ar' ? `ممر ${ad.aisleOrder}` : `Aisle ${ad.aisleOrder}`}
                  </div>
                  <h4 className="mt-1 text-sm font-bold leading-snug text-[var(--text)]">
                    {lang === 'ar' ? ad.productAr : ad.productEn}
                  </h4>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono-num text-base font-extrabold text-[var(--primary)]">
                      {ad.price} {copy.currency}
                    </span>
                    <span className="font-mono-num text-xs text-[var(--muted)] line-through">
                      {ad.oldPrice} {copy.currency}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      onAddToCart(lang === 'ar' ? ad.productAr : ad.productEn, ad.price)
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'أضف للعربة' : 'Add'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGoToAd(ad.mapKey)}
                    aria-label={lang === 'ar' ? `موقع ${ad.productAr}` : `Locate ${ad.productEn}`}
                    className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)]"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Map,
  MapPin,
  Music,
  Plus,
  ScanLine,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AUDIO_MODES, SPONSOR_ADS, TEXT } from '../../data/storeData';
import { AudioModeId, Lang, ScreenId } from '../../types';
import { MediaImage } from '../MediaImage';

interface WelcomeScreenProps {
  lang: Lang;
  audioMode: AudioModeId;
  onSetAudio: (mode: AudioModeId) => void;
  onNavigate: (screen: ScreenId) => void;
  onHighlightZone: (key: string) => void;
  onAddToCart: (name: string, price: number) => void;
}

const audioIconMap: Record<AudioModeId, typeof Headphones> = {
  offers: Headphones,
  music: Music,
  bluetooth: Wifi,
  muted: VolumeX,
};

export function WelcomeScreen({
  lang,
  audioMode,
  onSetAudio,
  onNavigate,
  onHighlightZone,
  onAddToCart,
}: WelcomeScreenProps) {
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
    onNavigate('map');
  };

  return (
    <div className="screen-enter space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 lg:col-span-6 lg:p-8">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[var(--muted)]">
                {copy.branch} <span aria-hidden="true">·</span> {copy.cartTag}
              </p>
              <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-[var(--text)] lg:text-4xl">
                {copy.welcomeTitle}
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-[var(--muted)] lg:text-base">
                {copy.welcomeSub}
              </p>
            </div>

            <div className="mt-7 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                >
                  <Map className="h-4 w-4" />
                  <span>{copy.startCta}</span>
                  <ArrowIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('scan')}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-bold text-[var(--text)] transition-colors hover:bg-[var(--surface-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                >
                  <ScanLine className="h-4 w-4" />
                  <span>{copy.scanCta}</span>
                </button>
              </div>

              <div className="border-t border-[var(--border)] pt-4">
                <div className="mb-2 text-xs font-semibold text-[var(--muted)]">
                  {lang === 'ar' ? 'وضع سماعة الرأس للعربة' : 'Cart Headset Audio'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {AUDIO_MODES.map((mode) => {
                    const Icon = audioIconMap[mode.id];
                    const active = audioMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onSetAudio(mode.id)}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{lang === 'ar' ? mode.labelAr : mode.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Live Rotating Sponsor Campaign Spotlight */}
          <div
            className="relative min-h-[300px] overflow-hidden bg-slate-900 lg:col-span-6 lg:min-h-[400px]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <MediaImage
              key={currentAd.id}
              src={currentAd.image}
              alt={lang === 'ar' ? currentAd.productAr : currentAd.productEn}
              fallbackLabel={lang === 'ar' ? currentAd.brandAr : currentAd.brandEn}
              className="h-full w-full object-cover transition-opacity duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />

            <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
              <span className="text-xs font-semibold text-white/90">
                {lang === 'ar' ? 'إعلان شركة راعية' : 'Sponsored Partner'} ·{' '}
                {lang === 'ar' ? currentAd.brandAr : currentAd.brandEn}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous ad"
                  onClick={() =>
                    setActiveSlide((idx) => (idx - 1 + SPONSOR_ADS.length) % SPONSOR_ADS.length)
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
                >
                  <PrevIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next ad"
                  onClick={() => setActiveSlide((idx) => (idx + 1) % SPONSOR_ADS.length)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
                >
                  <NextIcon className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 p-5 text-white lg:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl font-extrabold text-white lg:text-2xl">
                  {lang === 'ar' ? currentAd.productAr : currentAd.productEn}
                </h3>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-num text-xl font-extrabold text-[var(--accent)]">
                    {currentAd.price} {copy.currency}
                  </span>
                  <span className="font-mono-num text-xs text-white/70 line-through">
                    {currentAd.oldPrice} {copy.currency}
                  </span>
                </div>
              </div>
              <p className="mt-1.5 max-w-md text-sm leading-snug text-white/90">
                {lang === 'ar' ? currentAd.taglineAr : currentAd.taglineEn}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAddToCart(
                        lang === 'ar' ? currentAd.productAr : currentAd.productEn,
                        currentAd.price,
                      )
                    }
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-slate-950 transition-opacity hover:opacity-90"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{lang === 'ar' ? 'أضف للعربة' : 'Add to Cart'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGoToAd(currentAd.mapKey)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/30 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>
                      {lang === 'ar' ? `ممر ${currentAd.aisleOrder}` : `Aisle ${currentAd.aisleOrder}`}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {SPONSOR_ADS.map((ad, idx) => (
                    <button
                      key={ad.id}
                      type="button"
                      aria-label={lang === 'ar' ? ad.brandAr : ad.brandEn}
                      onClick={() => setActiveSlide(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeSlide ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sponsor Brands Grid — accurate product photography per company */}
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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SPONSOR_ADS.map((ad) => (
            <article
              key={ad.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--surface-2)]">
                <MediaImage
                  src={ad.image}
                  alt={lang === 'ar' ? ad.productAr : ad.productEn}
                  fallbackLabel={lang === 'ar' ? ad.brandAr : ad.brandEn}
                  className="h-full w-full object-cover"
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

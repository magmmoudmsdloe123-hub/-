import { Compass, MapPin, Plus, RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { STORE_ZONES, TEXT } from '../../data/storeData';
import { Lang, NoteItem, ScreenId, StoreZone } from '../../types';

interface MapScreenProps {
  lang: Lang;
  notes: NoteItem[];
  searchKey: string;
  onSearchKeyChange: (key: string) => void;
  onAddToCart: (name: string, price: number, source?: 'manual' | 'scan' | 'offer') => void;
  onToast: (msg: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

const FULL_DEMO_IDS = ['dairy', 'oils', 'grains', 'drinks'];
const FULL_DEMO_PATH =
  'M 407 445 L 407 240 L 287 240 L 287 115 L 245 115 M 287 115 L 287 240 L 407 240 L 407 190 M 407 240 L 527 240 L 527 115 L 570 115 M 527 240 L 527 357 L 570 357 M 527 357 L 527 445 L 220 445';

function buildMultiStopPath(zones: StoreZone[]): string {
  if (zones.length === 0) return '';
  if (zones.length === 1) return zones[0].routePath;

  const isExactDemo =
    zones.length === FULL_DEMO_IDS.length &&
    FULL_DEMO_IDS.every((id) => zones.some((z) => z.id === id));
  if (isExactDemo) return FULL_DEMO_PATH;

  // Walkway graph: entrance (407, 445) -> central horizontal corridor (y=240) -> each zone -> checkout (220, 445)
  const segments: string[] = [];
  let cx = 407;
  let cy = 445;

  for (const z of zones) {
    const { x, y, corridorX, corridorY } = z.wayPoint;
    if (z.id === 'bakery') {
      segments.push(`M ${cx} ${cy} L 407 425`);
      cx = 407;
      cy = 425;
      continue;
    }
    if (z.id === 'drinks' && cy === 445) {
      segments.push(`M ${cx} ${cy} L 527 445 L 527 ${y} L ${x} ${y}`);
      cx = x;
      cy = y;
      continue;
    }
    if (cy === 445) {
      segments.push(`M ${cx} ${cy} L 407 240`);
      cx = 407;
      cy = 240;
    } else if (cy !== 240) {
      // step back out to the corridor intersection
      segments.push(`L ${corridorX} ${cy} L ${corridorX} 240`);
      cx = corridorX;
      cy = 240;
    }

    if (z.id === 'oils') {
      segments.push(`L 407 240 L ${x} ${y}`);
      cx = x;
      cy = y;
    } else {
      segments.push(`L ${corridorX} 240 L ${corridorX} ${corridorY} L ${corridorX} ${y} L ${x} ${y}`);
      cx = x;
      cy = y;
    }
  }

  // Return along the nearest vertical corridor to the express checkout at (220, 445)
  const exitX = cx <= 330 ? 287 : cx >= 520 ? 527 : 407;
  segments.push(`L ${exitX} ${cy} L ${exitX} 445 L 220 445`);

  return segments.join(' ');
}

export function MapScreen({
  lang,
  notes,
  searchKey,
  onSearchKeyChange,
  onAddToCart,
  onToast,
  onNavigate,
}: MapScreenProps) {
  const currency = TEXT[lang].currency;
  const [selectedZoneId, setSelectedZoneId] = useState<string>('oils');
  const [routeMode, setRouteMode] = useState<'single' | 'notes' | 'none'>('single');
  const [routeZoneIds, setRouteZoneIds] = useState<string[]>([]);

  // Respond when user navigates here with a pre-filled search query (e.g., sponsor button)
  useEffect(() => {
    const q = searchKey.trim().toLowerCase();
    if (!q) return;
    const match = STORE_ZONES.find(
      (z) =>
        z.nameAr.toLowerCase().includes(q) ||
        z.nameEn.toLowerCase().includes(q) ||
        z.keys.some((k) => k.toLowerCase().includes(q)) ||
        z.shelfProducts.some(
          (p) => p.nameAr.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q),
        ),
    );
    if (match) {
      setSelectedZoneId(match.id);
      setRouteMode('single');
      setRouteZoneIds([]);
    }
  }, [searchKey]);

  const selectedZone = useMemo(
    () => STORE_ZONES.find((z) => z.id === selectedZoneId) ?? STORE_ZONES[1],
    [selectedZoneId],
  );

  const routeZones = useMemo(
    () =>
      routeZoneIds
        .map((id) => STORE_ZONES.find((z) => z.id === id))
        .filter((z): z is StoreZone => Boolean(z)),
    [routeZoneIds],
  );

  const activeRoutePath = useMemo(() => {
    if (routeMode === 'none') return '';
    if (routeMode === 'notes') return buildMultiStopPath(routeZones);
    return selectedZone.routePath;
  }, [routeMode, routeZones, selectedZone]);

  const activeZoneIds = useMemo(() => {
    if (routeMode === 'none') return new Set<string>();
    if (routeMode === 'notes') return new Set(routeZoneIds);
    return new Set([selectedZoneId]);
  }, [routeMode, routeZoneIds, selectedZoneId]);

  const handleSelectZone = (zone: StoreZone) => {
    setSelectedZoneId(zone.id);
    setRouteMode('single');
    setRouteZoneIds([]);
    onToast(
      lang === 'ar'
        ? `${zone.nameAr} — ${zone.wingAr}`
        : `${zone.nameEn} — ${zone.wingEn}`,
    );
  };

  const handleDrawNotesRoute = () => {
    const activeNotes = notes.filter((n) => !n.done).map((n) => n.text.toLowerCase());
    const matched = STORE_ZONES.filter((z) =>
      z.keys.some((k) => activeNotes.some((n) => n.includes(k.toLowerCase()))),
    ).sort((a, b) => a.order - b.order);

    if (matched.length === 0) {
      // Fallback to demo full route when notes don't match any aisle
      setRouteZoneIds(FULL_DEMO_IDS);
      setRouteMode('notes');
      onToast(
        lang === 'ar'
          ? 'تم عرض مسار النوتة المقترح حتى الكاشير السريع.'
          : 'Showing suggested full route to Express Checkout.',
      );
      return;
    }

    setRouteZoneIds(matched.map((m) => m.id));
    setRouteMode('notes');
    onSearchKeyChange('');
    onToast(
      lang === 'ar'
        ? `تم رسم مسار من ${matched.length} محطات حتى الكاشير السريع.`
        : `Plotted ${matched.length}-stop route to Express Checkout.`,
    );
  };

  const handleDrawDemoRoute = () => {
    setRouteZoneIds(FULL_DEMO_IDS);
    setRouteMode('notes');
    onSearchKeyChange('');
    onToast(
      lang === 'ar'
        ? 'تم رسم مسار: الألبان ← الزيوت ← الأرز ← بيبسي ← الكاشير.'
        : 'Showing route: Dairy → Oils → Rice → Pepsi → Checkout.',
    );
  };

  const handleClearRoute = () => {
    setRouteMode('none');
    setRouteZoneIds([]);
  };

  return (
    <div className="screen-enter space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-xl font-bold text-[var(--text)]">
            {lang === 'ar' ? 'خريطة الفرع والمسار الذكي' : 'Interactive Floor Plan & Route'}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {lang === 'ar'
              ? 'اضغط على أي قسم لعرض أماكن الرفوف والأسعار، أو ارسم مسارك الكامل من المدخل حتى الكاشير السريع.'
              : 'Tap any aisle to inspect shelf locations and prices, or plot your full path to express checkout.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDrawNotesRoute}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-slate-950 transition-opacity hover:opacity-90"
          >
            <Compass className="h-4 w-4" />
            <span>{lang === 'ar' ? 'رسم مسار قائمتي' : 'Plot My Notes Route'}</span>
          </button>
          <button
            type="button"
            onClick={handleDrawDemoRoute}
            className="whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs font-bold text-[var(--text)] transition-colors hover:border-[var(--primary)]"
          >
            {lang === 'ar'
              ? 'الألبان ← الزيوت ← الأرز ← بيبسي'
              : 'Dairy → Oils → Rice → Pepsi'}
          </button>
          <button
            type="button"
            onClick={handleClearRoute}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'إخفاء المسار' : 'Clear Route'}</span>
          </button>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-8 lg:p-5">
          <div className="relative mb-3">
            <Search
              className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)] ${
                lang === 'ar' ? 'right-3.5' : 'left-3.5'
              }`}
            />
            <input
              type="text"
              value={searchKey}
              onChange={(e) => onSearchKeyChange(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'ابحث عن منتج (مثال: لبن، زيت، أرز، مكرونة، بيبسي، جبنة)...'
                  : 'Search product (e.g., milk, oil, rice, pasta, pepsi, cheese)...'
              }
              className={`w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] py-2.5 text-sm text-[var(--text)] outline-none transition-colors focus:border-[var(--primary)] focus:bg-[var(--surface)] ${
                lang === 'ar' ? 'pr-10 pl-4' : 'pl-10 pr-4'
              }`}
            />
          </div>

          <div
            className="overflow-hidden rounded-xl border border-slate-300 bg-[#e2e8f0]"
            dir="ltr"
          >
            <svg
              viewBox="0 0 800 500"
              className="block h-auto w-full select-none"
              role="img"
              aria-label={lang === 'ar' ? 'خريطة فتح الله ماركت' : 'Fathalla Market Floor Plan'}
            >
              {/* Floor Base */}
              <rect x="0" y="0" width="800" height="500" fill="#f8fafc" />

              {/* Walkways */}
              <rect x="40" y="210" width="720" height="60" fill="#e2e8f0" rx="8" />
              <rect x="260" y="40" width="55" height="420" fill="#e2e8f0" rx="8" />
              <rect x="500" y="40" width="55" height="420" fill="#e2e8f0" rx="8" />

              {/* Main Entrance */}
              <rect x="315" y="445" width="185" height="45" rx="10" fill="var(--primary)" />
              <text
                x="407"
                y="473"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="15"
                fontWeight="700"
              >
                {lang === 'ar' ? 'المدخل الرئيسي (أنت هنا)' : 'Main Entrance (Here)'}
              </text>

              {/* Express Checkout */}
              <rect x="40" y="445" width="180" height="45" rx="10" fill="#334155" />
              <text
                x="130"
                y="473"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="15"
                fontWeight="700"
              >
                {lang === 'ar' ? 'الكاشير السريع · QR' : 'Express Checkout'}
              </text>

              {/* Clickable Store Zones */}
              {STORE_ZONES.map((zone) => {
                const isActive = activeZoneIds.has(zone.id);
                const routeStep = routeMode === 'notes' ? routeZoneIds.indexOf(zone.id) + 1 : 0;
                const cx = zone.rect.x + zone.rect.width / 2;
                const cy = zone.rect.y + zone.rect.height / 2;

                return (
                  <g
                    key={zone.id}
                    onClick={() => handleSelectZone(zone)}
                    className="cursor-pointer transition-opacity hover:opacity-90"
                  >
                    <rect
                      x={zone.rect.x}
                      y={zone.rect.y}
                      width={zone.rect.width}
                      height={zone.rect.height}
                      rx="14"
                      fill={zone.fill}
                      stroke={isActive ? '#dc2626' : zone.stroke}
                      strokeWidth={isActive ? 4 : 2}
                    />
                    {routeStep > 0 ? (
                      <g>
                        <circle
                          cx={zone.rect.x + zone.rect.width - 20}
                          cy={zone.rect.y + 20}
                          r="13"
                          fill="#dc2626"
                        />
                        <text
                          x={zone.rect.x + zone.rect.width - 20}
                          y={zone.rect.y + 25}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="13"
                          fontWeight="700"
                        >
                          {routeStep}
                        </text>
                      </g>
                    ) : null}
                    <text
                      x={cx}
                      y={cy - 4}
                      textAnchor="middle"
                      fontSize="17"
                      fontWeight="700"
                      fill={zone.titleColor}
                    >
                      {lang === 'ar' ? zone.nameAr : zone.nameEn}
                    </text>
                    <text
                      x={cx}
                      y={cy + 21}
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="500"
                      fill={zone.subColor}
                    >
                      {lang === 'ar' ? zone.wingAr : zone.wingEn}
                    </text>
                  </g>
                );
              })}

              {/* Dynamic Animated Route Path */}
              {activeRoutePath ? (
                <path d={activeRoutePath} className="map-route-line" />
              ) : null}

              {/* Current Location Marker */}
              <circle
                cx="407"
                cy="445"
                r="8"
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth="3"
              />
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-0.5 w-6 border-b-2 border-dashed border-[#dc2626]" />
              {lang === 'ar' ? 'المسار المقترح للمشي' : 'Animated walking route'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full border-2 border-white bg-[#dc2626] shadow-sm" />
              {lang === 'ar' ? 'موقعك الحالي عند المدخل' : 'Current location (Entrance)'}
            </span>
            <span>
              {lang === 'ar' ? 'اضغط على أي قسم لعرض تفاصيل الرفوف' : 'Tap any section for shelf positions'}
            </span>
          </div>
        </div>

        {/* Right Side Panel: Either Full Route Steps OR Selected Zone Shelf Products */}
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-4">
          {routeMode === 'notes' && routeZones.length > 0 ? (
            <div>
              <h3 className="text-lg font-bold text-[var(--text)]">
                {lang === 'ar' ? 'خط سير النوتة الكامل' : 'Full Route Steps'}
              </h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {lang === 'ar'
                  ? 'أقصر مسار من المدخل حتى الكاشير السريع:'
                  : 'Shortest path from entrance to Express Checkout:'}
              </p>

              <div className="mt-4 space-y-2.5">
                {routeZones.map((z, idx) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => handleSelectZone(z)}
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-3 text-start transition-colors hover:border-[var(--primary)]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#dc2626] text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-bold text-[var(--text)]">
                        {lang === 'ar' ? z.nameAr : z.nameEn}
                      </span>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[var(--primary)]">
                      {lang === 'ar' ? `ممر ${z.order}` : `Aisle ${z.order}`}
                    </span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => onNavigate('loyalty')}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-slate-900 px-3.5 py-3 text-start text-white transition-opacity hover:opacity-90"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/20 text-xs font-bold">
                      {routeZones.length + 1}
                    </span>
                    <span className="text-sm font-bold">
                      {lang === 'ar' ? 'الكاشير السريع' : 'Express Checkout'}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-[var(--accent)]">
                    {lang === 'ar' ? 'الدفع QR' : 'Pay QR'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h3 className="text-lg font-bold text-[var(--text)]">
                {lang === 'ar' ? selectedZone.nameAr : selectedZone.nameEn}
              </h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {lang === 'ar' ? selectedZone.metaAr : selectedZone.metaEn}
              </p>

              <div className="mt-4 space-y-2.5">
                {selectedZone.shelfProducts.map((p) => (
                  <div
                    key={p.nameAr}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[var(--text)]">
                        {lang === 'ar' ? p.nameAr : p.nameEn}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-xs text-[var(--muted)]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{lang === 'ar' ? p.shelfAr : p.shelfEn}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-[var(--primary)]">
                        {p.price} {currency}
                      </span>
                      <button
                        type="button"
                        aria-label={lang === 'ar' ? `إضافة ${p.nameAr}` : `Add ${p.nameEn}`}
                        onClick={() =>
                          onAddToCart(
                            lang === 'ar' ? p.nameAr : p.nameEn,
                            p.price,
                            selectedZone.id === 'drinks' ? 'offer' : 'manual',
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--primary)] text-white transition-colors hover:bg-[var(--primary-hover)]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs">
            <span className="text-[var(--muted)]">
              {lang === 'ar' ? 'تريد تعديل أصناف المسار؟' : 'Need to edit route items?'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="font-bold text-[var(--primary)] hover:underline"
            >
              {lang === 'ar' ? 'قائمة التسوق' : 'Shopping Notes'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

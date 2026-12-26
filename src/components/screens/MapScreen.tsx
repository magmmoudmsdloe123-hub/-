import { Compass, MapPin, Plus, RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { STORE_ZONES, TEXT } from '../../data/storeData';
import { Lang, NoteItem, ScreenId, StoreZone } from '../../types';

const ARCHITECTURAL_PLAN_IMG = '/assets/aistudio/Gemini_Generated_Image_aff638e27d33ebcb_8de2cb83.jpeg';

interface MapScreenProps {
  lang: Lang;
  notes: NoteItem[];
  searchKey: string;
  onSearchKeyChange: (key: string) => void;
  onAddToCart: (name: string, price: number, source?: 'manual' | 'scan' | 'offer') => void;
  onToast: (msg: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

interface PlanZoneOverlay {
  /** Translucent highlight rectangles matching the real shelves on the 1200x896 floor plan */
  areas: { x: number; y: number; w: number; h: number }[];
  /** Badge & click target center */
  cx: number;
  cy: number;
  /** Corridor entry point strictly inside a white hallway */
  hallX: number;
  hallY: number;
  /** Orthogonal walkway route from Main Entrance (600, 818) */
  routeFromEntrance: string;
  /** Main horizontal corridor Y used for clean multi-stop routing */
  corridorY: number;
  dirAr: string[];
  dirEn: string[];
}

const PLAN_ENTRANCE = { x: 600, y: 818 };
const PLAN_CHECKOUT = { x: 512, y: 682, hallX: 512, hallY: 758 };

const PLAN_ZONES: Record<string, PlanZoneOverlay> = {
  dairy: {
    areas: [{ x: 152, y: 150, w: 368, h: 122 }],
    cx: 336,
    cy: 210,
    hallX: 336,
    hallY: 292,
    corridorY: 292,
    routeFromEntrance: 'M 600 818 L 600 292 L 336 292 L 336 254',
    dirAr: [
      'ادخل من البوابة الرئيسية (الجنوب) وامشِ في الممر الأوسط',
      'تجاوز منطقة الزيوت حتى الممر العرضي العلوي',
      'انعطف يساراً إلى صف الأرفف العمودية (ممر 1 · الألبان)',
    ],
    dirEn: [
      'Enter from the South Main Entrance along the central aisle',
      'Pass the Oils island up to the upper cross corridor',
      'Turn left to the vertical chilled racks (Aisle 1 · Dairy)',
    ],
  },
  oils: {
    areas: [
      { x: 446, y: 312, w: 128, h: 270 },
      { x: 626, y: 312, w: 128, h: 270 },
    ],
    cx: 600,
    cy: 448,
    hallX: 600,
    hallY: 448,
    corridorY: 448,
    routeFromEntrance: 'M 600 818 L 600 478',
    dirAr: [
      'ادخل من البوابة الرئيسية (الجنوب)',
      'تقدم للأمام مباشرةً عبر الممر الأوسط الواسع',
      'وصلت إلى جزر الزيوت والمعلبات على اليمين واليسار (ممر 2)',
    ],
    dirEn: [
      'Enter from the South Main Entrance',
      'Walk straight up the wide central promenade',
      'Oils & Pantry L-shaped islands sit on both sides (Aisle 2)',
    ],
  },
  grains: {
    areas: [{ x: 682, y: 150, w: 368, h: 122 }],
    cx: 866,
    cy: 210,
    hallX: 866,
    hallY: 292,
    corridorY: 292,
    routeFromEntrance: 'M 600 818 L 600 292 L 866 292 L 866 254',
    dirAr: [
      'ادخل من البوابة الرئيسية وامشِ في الممر الأوسط',
      'استمر للأمام حتى الممر العرضي العلوي',
      'انعطف يميناً إلى أرفف الأرز والمكرونة (ممر 3)',
    ],
    dirEn: [
      'Enter from the Main Entrance up the central aisle',
      'Continue forward to the upper cross corridor',
      'Turn right to Rice & Pasta racks (Aisle 3)',
    ],
  },
  meat: {
    areas: [{ x: 152, y: 312, w: 262, h: 270 }],
    cx: 282,
    cy: 448,
    hallX: 282,
    hallY: 448,
    corridorY: 448,
    routeFromEntrance: 'M 600 818 L 600 448 L 368 448',
    dirAr: [
      'ادخل من البوابة الرئيسية وتقدم حتى منتصف الفرع',
      'انعطف يساراً في الممر العرضي الأوسط',
      'وصلت إلى قسم اللحوم الطازجة والتبريد (ممر 4)',
    ],
    dirEn: [
      'Enter from the Main Entrance to the store center',
      'Turn left along the middle horizontal aisle',
      'Arrive at Fresh Meat & Chilled section (Aisle 4)',
    ],
  },
  bakery: {
    areas: [{ x: 628, y: 628, w: 422, h: 112 }],
    cx: 842,
    cy: 684,
    hallX: 842,
    hallY: 758,
    corridorY: 758,
    routeFromEntrance: 'M 600 818 L 600 758 L 842 758 L 842 722',
    dirAr: [
      'ادخل من البوابة الرئيسية واتجه خطوتين للأمام',
      'انعطف يميناً مباشرةً في الممر الأمامي',
      'وصلت إلى قسم المخبوزات الطازجة (ممر 5)',
    ],
    dirEn: [
      'Enter from the Main Entrance and step forward',
      'Turn immediately right into the front promenade',
      'Arrive at Fresh Bakery (Aisle 5)',
    ],
  },
  drinks: {
    areas: [{ x: 786, y: 312, w: 264, h: 270 }],
    cx: 918,
    cy: 448,
    hallX: 918,
    hallY: 448,
    corridorY: 448,
    routeFromEntrance: 'M 600 818 L 600 448 L 832 448',
    dirAr: [
      'ادخل من البوابة الرئيسية وتقدم حتى منتصف الفرع',
      'انعطف يميناً في الممر العرضي الأوسط',
      'وصلت إلى جناح المشروبات وعروض بيبسي (ممر 6)',
    ],
    dirEn: [
      'Enter from the Main Entrance to the store center',
      'Turn right along the middle horizontal aisle',
      'Arrive at Beverages & Pepsi offers (Aisle 6)',
    ],
  },
};

const FULL_DEMO_IDS = ['dairy', 'oils', 'grains', 'drinks'];

function buildPlanMultiStopPath(zones: StoreZone[]): string {
  if (zones.length === 0) return '';
  if (zones.length === 1) {
    return PLAN_ZONES[zones[0].id]?.routeFromEntrance ?? '';
  }

  // Orthogonal walkway navigation strictly on central vertical corridor (x=600) and horizontal corridors
  const pts: string[] = [`M ${PLAN_ENTRANCE.x} ${PLAN_ENTRANCE.y}`];
  let cx = PLAN_ENTRANCE.x;
  let cy = PLAN_ENTRANCE.y;

  for (const z of zones) {
    const ov = PLAN_ZONES[z.id];
    if (!ov) continue;

    // Step back onto the central corridor x=600 first
    if (cx !== 600) {
      pts.push(`L ${cx} ${cy}`);
      pts.push(`L 600 ${cy}`);
      cx = 600;
    }

    // Move vertically along central promenade to the zone's horizontal aisle
    if (cy !== ov.corridorY) {
      pts.push(`L 600 ${ov.corridorY}`);
      cy = ov.corridorY;
    }

    // Turn into the aisle toward the zone stop
    if (ov.hallX !== 600) {
      pts.push(`L ${ov.hallX} ${ov.corridorY}`);
      cx = ov.hallX;
    }

    // Short turn to the rack marker if slightly offset from hallway center
    if (Math.abs(ov.cy - ov.corridorY) > 10) {
      const targetY = ov.cy < ov.corridorY ? ov.cy + 36 : ov.cy - 36;
      pts.push(`L ${ov.hallX} ${targetY}`);
      // Step right back to the open hallway for the next leg
      pts.push(`L ${ov.hallX} ${ov.corridorY}`);
    }
  }

  // Return cleanly to the Express Checkout counter beside the main entrance
  if (cx !== 600) {
    pts.push(`L 600 ${cy}`);
  }
  pts.push(`L 600 ${PLAN_CHECKOUT.hallY}`);
  pts.push(`L ${PLAN_CHECKOUT.hallX} ${PLAN_CHECKOUT.hallY}`);
  pts.push(`L ${PLAN_CHECKOUT.x} ${PLAN_CHECKOUT.y + 42}`);
  return pts.join(' ');
}

const SCHEMATIC_DEMO_PATH =
  'M 407 445 L 407 240 L 287 240 L 287 115 L 245 115 M 287 115 L 287 240 L 407 240 L 407 190 M 407 240 L 527 240 L 527 115 L 570 115 M 527 240 L 527 357 L 570 357 M 527 357 L 527 445 L 220 445';

function buildSchematicMultiStopPath(zones: StoreZone[]): string {
  if (zones.length === 0) return '';
  if (zones.length === 1) return zones[0].routePath;

  const isExactDemo =
    zones.length === FULL_DEMO_IDS.length &&
    FULL_DEMO_IDS.every((id) => zones.some((z) => z.id === id));
  if (isExactDemo) return SCHEMATIC_DEMO_PATH;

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
      segments.push(`L ${corridorX} ${cy} L ${corridorX} 240`);
      cx = corridorX;
      cy = 240;
    }

    if (z.id === 'oils') {
      segments.push(`L 407 240 L ${x} ${y}`);
    } else {
      segments.push(`L ${corridorX} 240 L ${corridorX} ${corridorY} L ${corridorX} ${y} L ${x} ${y}`);
    }
    cx = x;
    cy = y;
  }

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
  const [mapStyle, setMapStyle] = useState<'plan' | 'schematic'>('plan');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('oils');
  const [routeMode, setRouteMode] = useState<'single' | 'notes' | 'none'>('single');
  const [routeZoneIds, setRouteZoneIds] = useState<string[]>([]);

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

  const planRoutePath = useMemo(() => {
    if (routeMode === 'none') return '';
    if (routeMode === 'notes') return buildPlanMultiStopPath(routeZones);
    return PLAN_ZONES[selectedZone.id]?.routeFromEntrance ?? '';
  }, [routeMode, routeZones, selectedZone]);

  const schematicRoutePath = useMemo(() => {
    if (routeMode === 'none') return '';
    if (routeMode === 'notes') return buildSchematicMultiStopPath(routeZones);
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
        ? `تم رسم مسار من ${matched.length} محطات داخل الممرات حتى الكاشير السريع.`
        : `Plotted ${matched.length}-stop aisle route to Express Checkout.`,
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

  const selectedPlanOverlay = PLAN_ZONES[selectedZone.id];

  return (
    <div className="screen-enter space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-xl font-bold text-[var(--text)]">
            {lang === 'ar' ? 'خريطة الفرع والمسارات التفاعلية' : 'Store Floor Plan & Routes'}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {lang === 'ar'
              ? 'الأقسام والاتجاهات موزعة بدقة على مخطط السوبر ماركت مع مسارات تمشي داخل الممرات الحقيقية حتى الكاشير.'
              : 'Sections and directions mapped directly onto your architectural floor plan along real aisles to checkout.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
            <button
              type="button"
              onClick={() => setMapStyle('plan')}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                mapStyle === 'plan'
                  ? 'bg-[var(--primary)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {lang === 'ar' ? 'مخطط الفرع' : 'Floor Plan'}
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('schematic')}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                mapStyle === 'schematic'
                  ? 'bg-[var(--primary)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {lang === 'ar' ? 'العرض المبسط' : 'Simple View'}
            </button>
          </div>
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
                  ? 'ابحث عن منتج (مثال: لبن، زيت، أرز، مكرونة، بيبسي، لحوم، مخبوزات)...'
                  : 'Search product (e.g., milk, oil, rice, pasta, pepsi, meat, bread)...'
              }
              className={`w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] py-2.5 text-sm text-[var(--text)] outline-none transition-colors focus:border-[var(--primary)] focus:bg-[var(--surface)] ${
                lang === 'ar' ? 'pr-10 pl-4' : 'pl-10 pr-4'
              }`}
            />
          </div>

          {mapStyle === 'plan' ? (
            <div
              className="overflow-hidden rounded-2xl border border-[#0f766e]/40 bg-gradient-to-br from-[#0c2d2e] via-[#134243] to-[#0a2122] p-3 shadow-lg sm:p-4"
              dir="ltr"
            >
              <div className="overflow-hidden rounded-xl border border-[#e7dfce] bg-[#f7f2e7] shadow-md">
                <svg
                  viewBox="0 0 1200 896"
                  className="block h-auto w-full select-none"
                  role="img"
                  aria-label={
                    lang === 'ar'
                      ? 'مخطط فتح الله ماركت المعماري بالأقسام والمسارات'
                      : 'Fathalla Market Architectural Floor Plan'
                  }
                >
                  <defs>
                    <linearGradient id="floor-marble" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fdfaf3" />
                      <stop offset="48%" stopColor="#f2ece0" />
                      <stop offset="100%" stopColor="#e7dfd0" />
                    </linearGradient>
                    <linearGradient id="store-interior" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#eef6f4" />
                      <stop offset="50%" stopColor="#faf7f0" />
                      <stop offset="100%" stopColor="#f1ece1" />
                    </linearGradient>
                    <pattern id="floor-tiles" width="44" height="44" patternUnits="userSpaceOnUse">
                      <path
                        d="M 44 0 L 0 0 0 44"
                        fill="none"
                        stroke="#0f766e"
                        strokeWidth="0.7"
                        strokeOpacity="0.11"
                      />
                    </pattern>
                    <marker
                      id="plan-arrow"
                      viewBox="0 0 10 10"
                      refX="6"
                      refY="5"
                      markerWidth="6.5"
                      markerHeight="6.5"
                      orient="auto"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#dc2626" />
                    </marker>
                    <filter id="plan-shadow" x="-15%" y="-20%" width="130%" height="150%">
                      <feDropShadow
                        dx="0"
                        dy="3"
                        stdDeviation="3.5"
                        floodColor="#0f172a"
                        floodOpacity="0.18"
                      />
                    </filter>
                  </defs>

                  {/* Rich warm marble mat & subtle architectural tile floor */}
                  <rect x="0" y="0" width="1200" height="896" fill="url(#floor-marble)" />
                  <rect
                    x="80"
                    y="72"
                    width="1040"
                    height="752"
                    fill="url(#store-interior)"
                    rx="4"
                  />
                  <rect x="80" y="72" width="1040" height="752" fill="url(#floor-tiles)" rx="4" />

                  {/* Central wide promenade carpet runner */}
                  <rect
                    x="576"
                    y="170"
                    width="48"
                    height="650"
                    fill="#0f766e"
                    fillOpacity="0.09"
                  />
                  <rect
                    x="148"
                    y="428"
                    width="904"
                    height="40"
                    fill="#0f766e"
                    fillOpacity="0.07"
                  />

                  {/* User's exact architectural floor plan blended crisply over the floor */}
                  <image
                    href={ARCHITECTURAL_PLAN_IMG}
                    x="0"
                    y="0"
                    width="1200"
                    height="896"
                    preserveAspectRatio="xMidYMid meet"
                    className="mix-blend-multiply"
                  />

                {/* Top Margin: Compass Rose (left) + North Exit Badge (center) + Title (right) */}
                <g transform="translate(120, 38)">
                  <circle
                    r="26"
                    fill="#f8fafc"
                    stroke="#cbd5e1"
                    strokeWidth="2"
                    filter="url(#plan-shadow)"
                  />
                  <polygon points="0,-18 4.5,-3 0,-7 -4.5,-3" fill="#dc2626" />
                  <polygon points="0,18 4.5,3 0,7 -4.5,3" fill="#64748b" />
                  <text x="0" y="-20" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="800">
                    {lang === 'ar' ? 'ش' : 'N'}
                  </text>
                  <text x="0" y="29" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="700">
                    {lang === 'ar' ? 'ج' : 'S'}
                  </text>
                  <text x="20" y="4" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="700">
                    {lang === 'ar' ? 'ق' : 'E'}
                  </text>
                  <text x="-20" y="4" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="700">
                    {lang === 'ar' ? 'غ' : 'W'}
                  </text>
                </g>

                <g transform="translate(495, 16)">
                  <rect
                    width="210"
                    height="44"
                    rx="10"
                    fill="#334155"
                    stroke="#ffffff"
                    strokeWidth="2"
                    filter="url(#plan-shadow)"
                  />
                  <text x="105" y="27" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="800">
                    {lang === 'ar' ? '↑ بوابة الخروج الشمالية' : '↑ North Exit Door'}
                  </text>
                </g>

                <g transform="translate(918, 16)">
                  <rect width="202" height="44" rx="10" fill="#0f766e" filter="url(#plan-shadow)" />
                  <text x="101" y="20" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">
                    {lang === 'ar' ? 'دليلك في عربيتك' : 'Daleelak Market Map'}
                  </text>
                  <text x="101" y="36" textAnchor="middle" fill="#fde68a" fontSize="11.5" fontWeight="600">
                    {lang === 'ar' ? 'مخطط الأقسام والمسارات' : 'Sections & Aisles'}
                  </text>
                </g>

                {/* Translucent colored shelf zones preserving every architectural line */}
                {STORE_ZONES.map((zone) => {
                  const ov = PLAN_ZONES[zone.id];
                  if (!ov) return null;
                  const isActive = activeZoneIds.has(zone.id);
                  return (
                    <g
                      key={`zone-tint-${zone.id}`}
                      onClick={() => handleSelectZone(zone)}
                      className="cursor-pointer"
                    >
                      {ov.areas.map((a, idx) => (
                        <rect
                          key={`${zone.id}-a-${idx}`}
                          x={a.x}
                          y={a.y}
                          width={a.w}
                          height={a.h}
                          rx="12"
                          fill={zone.fill}
                          fillOpacity={isActive ? 0.56 : 0.34}
                          stroke={isActive ? '#dc2626' : zone.stroke}
                          strokeWidth={isActive ? 4.5 : 2.5}
                          strokeDasharray={isActive ? undefined : '8 5'}
                        />
                      ))}
                    </g>
                  );
                })}

                {/* Express Checkout Counter Zone (lower-left beside Main Entrance) */}
                <g
                  onClick={() => onNavigate('loyalty')}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  <rect
                    x="448"
                    y="628"
                    width="126"
                    height="112"
                    rx="12"
                    fill="#0f172a"
                    fillOpacity="0.86"
                    stroke="#f59e0b"
                    strokeWidth="3"
                    filter="url(#plan-shadow)"
                  />
                  <text x="511" y="676" textAnchor="middle" fill="#fde68a" fontSize="14.5" fontWeight="800">
                    {lang === 'ar' ? 'الكاشير' : 'Express'}
                  </text>
                  <text x="511" y="698" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="800">
                    {lang === 'ar' ? 'السريع · QR' : 'Checkout'}
                  </text>
                  <text x="511" y="718" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600">
                    {lang === 'ar' ? 'نقطة الدفع' : 'Pay Here'}
                  </text>
                </g>

                {/* Subtle Walkway Direction Watermarks */}
                <text
                  x="600"
                  y="540"
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="13"
                  fontWeight="700"
                  opacity="0.7"
                  transform="rotate(-90 600 540)"
                >
                  {lang === 'ar' ? 'الممر الأوسط الرئيسي →' : 'MAIN PROMENADE →'}
                </text>
                <text x="336" y="297" textAnchor="middle" fill="#64748b" fontSize="12" fontWeight="700" opacity="0.75">
                  {lang === 'ar' ? '← ممر علوي يسار' : '← UPPER WEST AISLE'}
                </text>
                <text x="866" y="297" textAnchor="middle" fill="#64748b" fontSize="12" fontWeight="700" opacity="0.75">
                  {lang === 'ar' ? 'ممر علوي يمين →' : 'UPPER EAST AISLE →'}
                </text>

                {/* Animated Orthogonal Corridor Route */}
                {planRoutePath ? (
                  <path
                    d={planRoutePath}
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="14 10"
                    className="map-route-line"
                    markerEnd="url(#plan-arrow)"
                  />
                ) : null}

                {/* Clickable Floating Section Badges */}
                {STORE_ZONES.map((zone) => {
                  const ov = PLAN_ZONES[zone.id];
                  if (!ov) return null;
                  const isActive = activeZoneIds.has(zone.id);
                  const routeStep = routeMode === 'notes' ? routeZoneIds.indexOf(zone.id) + 1 : 0;
                  const cardW = zone.id === 'oils' ? 196 : 192;
                  const cardH = 62;

                  return (
                    <g
                      key={`badge-${zone.id}`}
                      onClick={() => handleSelectZone(zone)}
                      className="cursor-pointer transition-opacity hover:opacity-95"
                      transform={`translate(${ov.cx - cardW / 2}, ${ov.cy - cardH / 2})`}
                    >
                      <rect
                        width={cardW}
                        height={cardH}
                        rx="12"
                        fill="#ffffff"
                        fillOpacity="0.96"
                        stroke={isActive ? '#dc2626' : zone.stroke}
                        strokeWidth={isActive ? 4 : 2.5}
                        filter="url(#plan-shadow)"
                      />
                      <rect
                        x="0"
                        y="0"
                        width={cardW}
                        height="8"
                        rx="4"
                        fill={isActive ? '#dc2626' : zone.stroke}
                      />
                      {routeStep > 0 ? (
                        <g>
                          <circle
                            cx={cardW - 14}
                            cy={20}
                            r="14"
                            fill="#dc2626"
                            stroke="#ffffff"
                            strokeWidth="2.5"
                          />
                          <text
                            x={cardW - 14}
                            y={25}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="14"
                            fontWeight="800"
                          >
                            {routeStep}
                          </text>
                        </g>
                      ) : (
                        <g>
                          <circle cx={cardW - 22} cy={35} r="13" fill={zone.fill} stroke={zone.stroke} strokeWidth="1.5" />
                          <text
                            x={cardW - 22}
                            y={40}
                            textAnchor="middle"
                            fill={zone.titleColor}
                            fontSize="13"
                            fontWeight="800"
                          >
                            {zone.order}
                          </text>
                        </g>
                      )}
                      <text
                        x={cardW / 2 - 12}
                        y="32"
                        textAnchor="middle"
                        fontSize="16.5"
                        fontWeight="800"
                        fill={zone.titleColor}
                      >
                        {lang === 'ar' ? zone.nameAr : zone.nameEn}
                      </text>
                      <text
                        x={cardW / 2 - 12}
                        y="51"
                        textAnchor="middle"
                        fontSize="12.5"
                        fontWeight="700"
                        fill={zone.subColor}
                      >
                        {lang === 'ar' ? zone.wingAr : zone.wingEn}
                      </text>
                    </g>
                  );
                })}

                {/* Main Entrance Pin + Bottom Margin Label */}
                <g>
                  <circle
                    cx={PLAN_ENTRANCE.x}
                    cy={PLAN_ENTRANCE.y}
                    r="13"
                    fill="#dc2626"
                    stroke="#ffffff"
                    strokeWidth="4"
                    filter="url(#plan-shadow)"
                  />
                  <g transform="translate(470, 836)">
                    <rect
                      width="260"
                      height="46"
                      rx="12"
                      fill="#0f766e"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                      filter="url(#plan-shadow)"
                    />
                    <text x="130" y="29" textAnchor="middle" fill="#ffffff" fontSize="16.5" fontWeight="800">
                      {lang === 'ar' ? '↑ المدخل الرئيسي (أنت هنا)' : '↑ Main Entrance (You Are Here)'}
                    </text>
                  </g>
                </g>

                {/* Front-left Customer Lounge / Offers Note */}
                <g transform="translate(152, 628)">
                  <rect
                    width="262"
                    height="112"
                    rx="12"
                    fill="#f8fafc"
                    fillOpacity="0.82"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                  <text x="131" y="50" textAnchor="middle" fill="#334155" fontSize="15" fontWeight="800">
                    {lang === 'ar' ? 'عروض اليوم والسلال' : 'Daily Deals & Carts'}
                  </text>
                  <text x="131" y="72" textAnchor="middle" fill="#64748b" fontSize="12.5" fontWeight="600">
                    {lang === 'ar' ? 'منطقة الاستقبال السريع' : 'Quick Welcome Zone'}
                  </text>
                </g>
              </svg>
              </div>
            </div>
          ) : (
            <div
              className="overflow-hidden rounded-2xl border border-[#0f766e]/40 bg-gradient-to-br from-[#0c2d2e] via-[#134243] to-[#0a2122] p-3 shadow-lg sm:p-4"
              dir="ltr"
            >
              <div className="overflow-hidden rounded-xl border border-[#e7dfce] bg-[#f7f2e7] shadow-md">
              <svg
                viewBox="0 0 800 500"
                className="block h-auto w-full select-none"
                role="img"
                aria-label={lang === 'ar' ? 'مخطط ممرات مبسط' : 'Simple Aisle Grid'}
              >
                <defs>
                  <linearGradient id="simple-floor" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fdfaf3" />
                    <stop offset="100%" stopColor="#ece5d6" />
                  </linearGradient>
                  <pattern id="simple-tiles" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path
                      d="M 32 0 L 0 0 0 32"
                      fill="none"
                      stroke="#0f766e"
                      strokeWidth="0.6"
                      strokeOpacity="0.12"
                    />
                  </pattern>
                  <marker
                    id="route-arrow"
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#dc2626" />
                  </marker>
                </defs>

                <rect x="0" y="0" width="800" height="500" fill="url(#simple-floor)" />
                <rect x="0" y="0" width="800" height="500" fill="url(#simple-tiles)" />
                <rect x="40" y="210" width="720" height="60" fill="#0f766e" fillOpacity="0.12" rx="8" />
                <rect x="260" y="40" width="55" height="420" fill="#0f766e" fillOpacity="0.1" rx="8" />
                <rect x="500" y="40" width="55" height="420" fill="#0f766e" fillOpacity="0.1" rx="8" />

                <text x="407" y="244" textAnchor="middle" fill="#64748b" fontSize="12" fontWeight="700">
                  {lang === 'ar' ? '← الممر الرئيسي الأوسط →' : '← MAIN CENTRAL CORRIDOR →'}
                </text>

                <rect x="315" y="445" width="185" height="45" rx="10" fill="var(--primary)" />
                <text x="407" y="473" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="700">
                  {lang === 'ar' ? 'المدخل الرئيسي (أنت هنا)' : 'Main Entrance (Here)'}
                </text>

                <rect x="40" y="445" width="180" height="45" rx="10" fill="#334155" />
                <text x="130" y="473" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="700">
                  {lang === 'ar' ? 'الكاشير السريع · QR' : 'Express Checkout'}
                </text>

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
                          <circle cx={zone.rect.x + zone.rect.width - 20} cy={zone.rect.y + 20} r="13" fill="#dc2626" />
                          <text x={zone.rect.x + zone.rect.width - 20} y={zone.rect.y + 25} textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">
                            {routeStep}
                          </text>
                        </g>
                      ) : null}
                      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="17" fontWeight="700" fill={zone.titleColor}>
                        {lang === 'ar' ? zone.nameAr : zone.nameEn}
                      </text>
                      <text x={cx} y={cy + 21} textAnchor="middle" fontSize="12.5" fontWeight="500" fill={zone.subColor}>
                        {lang === 'ar' ? zone.wingAr : zone.wingEn}
                      </text>
                    </g>
                  );
                })}

                {schematicRoutePath ? (
                  <path d={schematicRoutePath} className="map-route-line" markerEnd="url(#route-arrow)" />
                ) : null}

                <circle cx="407" cy="445" r="8" fill="#dc2626" stroke="#ffffff" strokeWidth="3" />
              </svg>
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-0.5 w-6 border-b-2 border-dashed border-[#dc2626]" />
              {lang === 'ar' ? 'مسار المشي داخل الممرات' : 'Aisle walking route'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full border-2 border-white bg-[#dc2626] shadow-sm" />
              {lang === 'ar' ? 'موقعك عند المدخل الرئيسي' : 'Your location at Main Entrance'}
            </span>
            <span>
              {lang === 'ar' ? 'اضغط على أي قسم لعرض الرفوف والاتجاهات' : 'Tap any section for shelves & directions'}
            </span>
          </div>
        </div>

        {/* Right Details Panel */}
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-4">
          {routeMode === 'notes' && routeZones.length > 0 ? (
            <div>
              <h3 className="text-lg font-bold text-[var(--text)]">
                {lang === 'ar' ? 'خط سير النوتة الكامل' : 'Full Route Steps'}
              </h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {lang === 'ar'
                  ? 'أقصر مسار داخل الممرات من المدخل حتى الكاشير السريع:'
                  : 'Shortest aisle path from Main Entrance to Express Checkout:'}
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

              {selectedPlanOverlay ? (
                <div className="mt-3 rounded-xl border border-[var(--primary)]/20 bg-[var(--primary-soft)] p-3">
                  <div className="mb-1.5 text-[11px] font-bold text-[var(--primary)]">
                    {lang === 'ar' ? 'الاتجاهات من المدخل الرئيسي:' : 'Directions from entrance:'}
                  </div>
                  <ol className="space-y-1 text-xs font-medium text-[var(--text)]">
                    {(lang === 'ar' ? selectedPlanOverlay.dirAr : selectedPlanOverlay.dirEn).map(
                      (step, i) => (
                        <li key={step} className="flex items-start gap-2">
                          <span className="font-mono-num mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[10px] font-bold text-white">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ),
                    )}
                  </ol>
                </div>
              ) : null}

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

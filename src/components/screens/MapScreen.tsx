import { ArrowDown, ArrowUp, Compass, Layers, MapPin, Plus, RotateCcw, Search } from 'lucide-react';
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
  floor: 1 | 2;
  areas: { x: number; y: number; w: number; h: number }[];
  cx: number;
  cy: number;
  hallX: number;
  hallY: number;
  corridorY: number;
  routeFromEntrance: string;
  dirAr: string[];
  dirEn: string[];
}

const PLAN_ENTRANCE = { x: 600, y: 818 };
const PLAN_EXIT_CHECKOUT = { x: 600, y: 180, hallX: 600, hallY: 238 };
const PLAN_UPPER_START = { x: 600, y: 676 };

const PLAN_ZONES: Record<string, PlanZoneOverlay> = {
  // === Ground Floor (Floor 1): 5 food & grocery departments ===
  fresh: {
    floor: 1,
    areas: [{ x: 148, y: 120, w: 356, h: 148 }],
    cx: 326,
    cy: 194,
    hallX: 326,
    hallY: 290,
    corridorY: 290,
    routeFromEntrance: 'M 600 818 L 600 290 L 326 290 L 326 250',
    dirAr: [
      'ادخل من البوابة الرئيسية (الدور الأرضي) وتقدم في الممر الأوسط',
      'انعطف يساراً في الممر العلوي لقسم المنتجات الطازجة والمبردة',
      'بعد التسوق توجه مباشرةً لكاشير بوابة الخروج في أعلى المنتصف',
    ],
    dirEn: [
      'Enter from the Main Entrance (Ground Floor) along the central aisle',
      'Turn left along the upper corridor to Fresh & Chilled',
      'Head right up to the Exit Gate Checkout at the top center',
    ],
  },
  grocery: {
    floor: 1,
    areas: [
      { x: 446, y: 312, w: 128, h: 256 },
      { x: 626, y: 312, w: 128, h: 256 },
    ],
    cx: 600,
    cy: 440,
    hallX: 600,
    hallY: 440,
    corridorY: 440,
    routeFromEntrance: 'M 600 818 L 600 472',
    dirAr: [
      'ادخل من البوابة الرئيسية وتقدم للأمام في الممر الأوسط الواسع',
      'أرفف البقالة والسلع الجافة على اليمين واليسار (ممر 2)',
      'استمر للأمام للوصول مباشرةً لكاشير بوابة الخروج',
    ],
    dirEn: [
      'Enter from the Main Entrance straight up the wide promenade',
      'Grocery & Dry Goods islands sit on both sides (Aisle 2)',
      'Continue straight ahead to the Exit Gate Checkout',
    ],
  },
  drinks: {
    floor: 1,
    areas: [{ x: 696, y: 120, w: 356, h: 148 }],
    cx: 874,
    cy: 194,
    hallX: 874,
    hallY: 290,
    corridorY: 290,
    routeFromEntrance: 'M 600 818 L 600 290 L 874 290 L 874 250',
    dirAr: [
      'ادخل من البوابة الرئيسية وامشِ حتى الممر العرضي العلوي',
      'انعطف يميناً لجناح المشروبات والمنبهات (ممر 3)',
      'كاشير بوابة الخروج بجوارك مباشرةً يسار الممر العلوي',
    ],
    dirEn: [
      'Enter and walk up to the upper cross corridor',
      'Turn right to Beverages & Hot Drinks (Aisle 3)',
      'Exit Gate Checkout is just to your left at the North Exit',
    ],
  },
  snacks: {
    floor: 1,
    areas: [{ x: 786, y: 312, w: 266, h: 256 }],
    cx: 919,
    cy: 440,
    hallX: 919,
    hallY: 592,
    corridorY: 592,
    routeFromEntrance: 'M 600 818 L 600 592 L 919 592 L 919 544',
    dirAr: [
      'ادخل من البوابة الرئيسية وامشِ للممر العرضي الأوسط',
      'انعطف يميناً إلى الجناح الشرقي (السناكس والحلويات · ممر 4)',
      'للانتقال للدور العلوي استخدم الأسانسير أسفل يمينك مباشرةً',
    ],
    dirEn: [
      'Enter and walk to the lower cross corridor',
      'Turn right to the East Wing (Snacks & Sweets · Aisle 4)',
      'Take the Elevator just below on your right for the Upper Floor',
    ],
  },
  frozen: {
    floor: 1,
    areas: [{ x: 148, y: 312, w: 266, h: 256 }],
    cx: 281,
    cy: 440,
    hallX: 281,
    hallY: 592,
    corridorY: 592,
    routeFromEntrance: 'M 600 818 L 600 592 L 281 592 L 281 544',
    dirAr: [
      'ادخل من البوابة الرئيسية وامشِ للممر العرضي الأوسط',
      'انعطف يساراً إلى صف الفريزرات الغربية (المجمدات · ممر 5)',
      'للانتقال للدور العلوي استخدم السلم الكهربائي أسفل يسارك مباشرةً',
    ],
    dirEn: [
      'Enter and walk to the lower cross corridor',
      'Turn left to the West freezer row (Frozen · Aisle 5)',
      'Take the Escalator just below on your left for the Upper Floor',
    ],
  },

  // === Upper Floor (Floor 2): 4 home, personal care, baby & service departments ===
  cleaning: {
    floor: 2,
    areas: [{ x: 148, y: 136, w: 400, h: 204 }],
    cx: 348,
    cy: 238,
    hallX: 348,
    hallY: 362,
    corridorY: 362,
    routeFromEntrance: 'M 600 676 L 600 362 L 348 362 L 348 318',
    dirAr: [
      'اصعد للدور العلوي عبر السلم الكهربائي أو الأسانسير',
      'انعطف يساراً نحو الجناح الشمالي الغربي (المنظفات والعناية المنزلية · ممر 6)',
      'عند الانتهاء انزل للدور الأرضي واتجه لكاشير بوابة الخروج',
    ],
    dirEn: [
      'Take the Escalator or Elevator up to the Upper Floor',
      'Turn left toward the Northwest wing (Cleaning & Home Care · Aisle 6)',
      'Go back down to the Ground Floor for the Exit Gate Checkout',
    ],
  },
  personal: {
    floor: 2,
    areas: [{ x: 652, y: 136, w: 400, h: 204 }],
    cx: 852,
    cy: 238,
    hallX: 852,
    hallY: 362,
    corridorY: 362,
    routeFromEntrance: 'M 600 676 L 600 362 L 852 362 L 852 318',
    dirAr: [
      'اصعد للدور العلوي عبر السلم الكهربائي أو الأسانسير',
      'انعطف يميناً نحو الجناح الشمالي الشرقي (العناية الشخصية والجمال · ممر 7)',
      'عند الانتهاء انزل للدور الأرضي واتجه لكاشير بوابة الخروج',
    ],
    dirEn: [
      'Take the Escalator or Elevator up to the Upper Floor',
      'Turn right toward the Northeast wing (Personal Care & Beauty · Aisle 7)',
      'Go back down to the Ground Floor for the Exit Gate Checkout',
    ],
  },
  baby: {
    floor: 2,
    areas: [{ x: 148, y: 382, w: 400, h: 186 }],
    cx: 348,
    cy: 475,
    hallX: 348,
    hallY: 594,
    corridorY: 594,
    routeFromEntrance: 'M 600 676 L 600 594 L 348 594 L 348 552',
    dirAr: [
      'اصعد للدور العلوي عبر السلم الكهربائي (على اليسار)',
      'اتجه خطوات للأمام مباشرةً لركن الأطفال والرضع (ممر 8)',
      'يضم الحفاضات والمناديل المبللة وأغذية الأطفال والببرونات',
    ],
    dirEn: [
      'Ride the Escalator on the left up to the Upper Floor',
      'Step forward directly into Baby & Kids Corner (Aisle 8)',
      'Includes diapers, wipes, Cerelac, baby meals & bottles',
    ],
  },
  services: {
    floor: 2,
    areas: [{ x: 652, y: 382, w: 400, h: 186 }],
    cx: 852,
    cy: 475,
    hallX: 852,
    hallY: 594,
    corridorY: 594,
    routeFromEntrance: 'M 600 676 L 600 594 L 852 594 L 852 552',
    dirAr: [
      'اصعد للدور العلوي عبر الأسانسير (على اليمين)',
      'اتجه مباشرةً لقسم العروض الموسمية والخدمات (ممر 9)',
      'يضم كراتين العروض، مستلزمات الحيوانات الأليفة، شحن رصيد وفواتير',
    ],
    dirEn: [
      'Take the Elevator on the right up to the Upper Floor',
      'Walk straight into Seasonal Offers & Services (Aisle 9)',
      'Includes value bundles, pet supplies, top-up & bill pay',
    ],
  },
};

const FULL_DEMO_IDS = ['fresh', 'grocery', 'drinks', 'snacks'];

function buildPlanMultiStopPath(zones: StoreZone[], activeFloor: 1 | 2): string {
  const floorZones = zones.filter((z) => z.floor === activeFloor);
  if (floorZones.length === 0) return '';
  if (floorZones.length === 1) {
    return PLAN_ZONES[floorZones[0].id]?.routeFromEntrance ?? '';
  }

  const startPt = activeFloor === 1 ? PLAN_ENTRANCE : PLAN_UPPER_START;
  const pts: string[] = [`M ${startPt.x} ${startPt.y}`];
  let cx = startPt.x;
  let cy = startPt.y;

  for (const z of floorZones) {
    const ov = PLAN_ZONES[z.id];
    if (!ov) continue;

    if (cx !== 600) {
      pts.push(`L ${cx} ${cy}`);
      pts.push(`L 600 ${cy}`);
      cx = 600;
    }

    if (cy !== ov.corridorY) {
      pts.push(`L 600 ${ov.corridorY}`);
      cy = ov.corridorY;
    }

    if (ov.hallX !== 600) {
      pts.push(`L ${ov.hallX} ${ov.corridorY}`);
      cx = ov.hallX;
    }

    if (Math.abs(ov.cy - ov.corridorY) > 10) {
      const targetY = ov.cy < ov.corridorY ? ov.cy + 42 : ov.cy - 42;
      pts.push(`L ${ov.hallX} ${targetY}`);
      pts.push(`L ${ov.hallX} ${ov.corridorY}`);
    }
  }

  if (cx !== 600) {
    pts.push(`L 600 ${cy}`);
  }

  if (activeFloor === 1) {
    // End cleanly at the North Exit Gate Checkout counter
    pts.push(`L 600 ${PLAN_EXIT_CHECKOUT.hallY}`);
  } else {
    // Return to the central vertical transport lobby to head down to checkout
    pts.push(`L 600 ${PLAN_UPPER_START.y}`);
  }

  return pts.join(' ');
}

function buildSchematicMultiStopPath(zones: StoreZone[], activeFloor: 1 | 2): string {
  const floorZones = zones.filter((z) => z.floor === activeFloor);
  if (floorZones.length === 0) return '';
  if (floorZones.length === 1) return floorZones[0].routePath;

  const pts: string[] = ['M 400 382'];
  let cx = 400;
  let cy = 382;

  for (const z of floorZones) {
    const { x, y, corridorY } = z.wayPoint;
    if (cx !== 400) {
      pts.push(`L 400 ${cy}`);
      cx = 400;
    }
    if (cy !== corridorY) {
      pts.push(`L 400 ${corridorY}`);
      cy = corridorY;
    }
    if (x !== 400) {
      pts.push(`L ${x} ${corridorY}`);
      cx = x;
    }
    pts.push(`L ${x} ${y}`);
    pts.push(`L ${x} ${corridorY}`);
  }

  if (cx !== 400) {
    pts.push(`L 400 ${cy}`);
  }
  if (activeFloor === 1) {
    // End at Exit Gate Checkout at the top center
    pts.push('L 400 62');
  } else {
    pts.push('L 400 382');
  }
  return pts.join(' ');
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
  const [floor, setFloor] = useState<1 | 2>(1);
  const [mapStyle, setMapStyle] = useState<'plan' | 'schematic'>('plan');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('fresh');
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
        ) ||
        (z.subSections ?? []).some(
          (s) =>
            s.nameAr.toLowerCase().includes(q) ||
            s.nameEn.toLowerCase().includes(q) ||
            s.itemsAr.toLowerCase().includes(q) ||
            s.itemsEn.toLowerCase().includes(q),
        ),
    );
    if (match) {
      setSelectedZoneId(match.id);
      setFloor(match.floor);
      setRouteMode('single');
      setRouteZoneIds([]);
    }
  }, [searchKey]);

  const groundZones = useMemo(() => STORE_ZONES.filter((z) => z.floor === 1), []);
  const upperZones = useMemo(() => STORE_ZONES.filter((z) => z.floor === 2), []);
  const currentFloorZones = floor === 1 ? groundZones : upperZones;

  const selectedZone = useMemo(
    () => STORE_ZONES.find((z) => z.id === selectedZoneId) ?? STORE_ZONES[0],
    [selectedZoneId],
  );

  const routeZones = useMemo(
    () =>
      routeZoneIds
        .map((id) => STORE_ZONES.find((z) => z.id === id))
        .filter((z): z is StoreZone => Boolean(z)),
    [routeZoneIds],
  );

  const hasUpperRouteStops = useMemo(() => routeZones.some((z) => z.floor === 2), [routeZones]);
  const hasGroundRouteStops = useMemo(() => routeZones.some((z) => z.floor === 1), [routeZones]);

  const planRoutePath = useMemo(() => {
    if (routeMode === 'none') return '';
    if (routeMode === 'notes') return buildPlanMultiStopPath(routeZones, floor);
    if (selectedZone.floor !== floor) return '';
    return PLAN_ZONES[selectedZone.id]?.routeFromEntrance ?? '';
  }, [routeMode, routeZones, selectedZone, floor]);

  const schematicRoutePath = useMemo(() => {
    if (routeMode === 'none') return '';
    if (routeMode === 'notes') return buildSchematicMultiStopPath(routeZones, floor);
    if (selectedZone.floor !== floor) return '';
    return selectedZone.routePath;
  }, [routeMode, routeZones, selectedZone, floor]);

  const activeZoneIds = useMemo(() => {
    if (routeMode === 'none') return new Set<string>();
    if (routeMode === 'notes') return new Set(routeZoneIds);
    return new Set([selectedZoneId]);
  }, [routeMode, routeZoneIds, selectedZoneId]);

  const handleSelectZone = (zone: StoreZone) => {
    setSelectedZoneId(zone.id);
    if (zone.floor !== floor) {
      setFloor(zone.floor);
    }
    setRouteMode('single');
    setRouteZoneIds([]);
    onToast(
      lang === 'ar'
        ? `${zone.nameAr} — ${zone.wingAr}`
        : `${zone.nameEn} — ${zone.wingEn}`,
    );
  };

  const handleSwitchFloorVia = (method: 'escalator' | 'elevator') => {
    const nextFloor: 1 | 2 = floor === 1 ? 2 : 1;
    setFloor(nextFloor);
    const firstOnNext = STORE_ZONES.find((z) => z.floor === nextFloor);
    if (firstOnNext && routeMode !== 'notes' && selectedZone.floor !== nextFloor) {
      setSelectedZoneId(firstOnNext.id);
    }
    const viaAr = method === 'escalator' ? 'السلم الكهربائي' : 'الأسانسير';
    const viaEn = method === 'escalator' ? 'escalator' : 'elevator';
    onToast(
      lang === 'ar'
        ? nextFloor === 2
          ? `صعدت عبر ${viaAr} إلى الدور العلوي (${upperZones.length} أقسام).`
          : `نزلت عبر ${viaAr} إلى الدور الأرضي (${groundZones.length} أقسام).`
        : nextFloor === 2
          ? `Took the ${viaEn} up to the Upper Floor (${upperZones.length} departments).`
          : `Took the ${viaEn} down to the Ground Floor (${groundZones.length} departments).`,
    );
  };

  const handleExitCheckoutClick = () => {
    onToast(
      lang === 'ar'
        ? 'كاشير بوابة الخروج — افتح رمز Express QR للدفع السريع.'
        : 'Exit Gate Checkout — open Express QR for fast checkout.',
    );
    onNavigate('loyalty');
  };

  const handleDrawNotesRoute = () => {
    const activeNotes = notes.filter((n) => !n.done).map((n) => n.text.toLowerCase());
    const matched = STORE_ZONES.filter((z) =>
      z.keys.some((k) => activeNotes.some((n) => n.includes(k.toLowerCase()))),
    ).sort((a, b) => a.order - b.order);

    if (matched.length === 0) {
      setFloor(1);
      setRouteZoneIds(FULL_DEMO_IDS);
      setRouteMode('notes');
      onToast(
        lang === 'ar'
          ? 'تم عرض مسار الدور الأرضي المقترح حتى كاشير بوابة الخروج.'
          : 'Showing suggested Ground Floor route to Exit Gate Checkout.',
      );
      return;
    }

    setRouteZoneIds(matched.map((m) => m.id));
    setFloor(matched[0].floor);
    setRouteMode('notes');
    onSearchKeyChange('');
    const crossFloor = matched.some((m) => m.floor === 1) && matched.some((m) => m.floor === 2);
    onToast(
      lang === 'ar'
        ? crossFloor
          ? `تم رسم مسار من ${matched.length} محطات عبر الدورين (اضغط السلم أو الأسانسير للتبديل).`
          : `تم رسم مسار من ${matched.length} محطات حتى كاشير بوابة الخروج.`
        : crossFloor
          ? `Plotted ${matched.length} stops across both floors (tap Escalator or Elevator to switch).`
          : `Plotted ${matched.length}-stop route to Exit Gate Checkout.`,
    );
  };

  const handleDrawDemoRoute = () => {
    setFloor(1);
    setRouteZoneIds(FULL_DEMO_IDS);
    setRouteMode('notes');
    onSearchKeyChange('');
    onToast(
      lang === 'ar'
        ? 'مسار الدور الأرضي: الطازج ← البقالة ← المشروبات ← السناكس ← كاشير الخروج.'
        : 'Ground Floor route: Fresh → Grocery → Drinks → Snacks → Exit Checkout.',
    );
  };

  const handleClearRoute = () => {
    setRouteMode('none');
    setRouteZoneIds([]);
  };

  const formatSubCount = (count: number) => {
    if (lang === 'en') return `${count} sub-sections`;
    if (count === 2) return 'قسمان فرعيان';
    return `${count} أقسام فرعية`;
  };

  const selectedPlanOverlay = PLAN_ZONES[selectedZone.id];

  return (
    <div className="screen-enter space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-xl font-bold text-[var(--text)]">
            {lang === 'ar' ? 'خريطة الفرع (دورين) والمسارات' : 'Two-Floor Store Map & Routes'}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {lang === 'ar'
              ? 'اضغط على السلم الكهربائي أو الأسانسير للتنقل بين الدور الأرضي والأقسام العلوية، وتوجه لكاشير بوابة الخروج عند الانتهاء.'
              : 'Tap the Escalator or Elevator to switch between Ground and Upper Floor departments, then finish at the Exit Gate Checkout.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Interactive Floor Switcher */}
          <div className="inline-flex rounded-xl border border-[var(--primary)]/35 bg-[var(--primary-soft)] p-1">
            <button
              type="button"
              onClick={() => setFloor(1)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                floor === 1
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'text-[var(--primary)] hover:bg-[var(--surface)]/70'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? `الدور الأرضي (${groundZones.length})` : `Ground (${groundZones.length})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setFloor(2)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                floor === 2
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'text-[var(--primary)] hover:bg-[var(--surface)]/70'
              }`}
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? `الدور العلوي (${upperZones.length})` : `Upper (${upperZones.length})`}</span>
            </button>
          </div>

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
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-slate-950 transition-opacity hover:opacity-90"
          >
            <Compass className="h-4 w-4" />
            <span>{lang === 'ar' ? 'مسار قائمتي' : 'My Route'}</span>
          </button>
          <button
            type="button"
            onClick={handleDrawDemoRoute}
            className="whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-bold text-[var(--text)] transition-colors hover:border-[var(--primary)]"
          >
            {lang === 'ar' ? 'مسار كامل ← الخروج' : 'Full Route → Exit'}
          </button>
          <button
            type="button"
            onClick={handleClearRoute}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'إخفاء المسار' : 'Clear'}</span>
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
                  ? 'ابحث عن أي منتج وسيحوّلك لدوره تلقائياً (لبن، جمبري، شيبسي، شامبو، حفاضات، قطط، شحن)...'
                  : 'Search any item (auto-switches floor: milk, shrimp, chips, shampoo, diapers, pets)...'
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
                      ? floor === 1
                        ? 'مخطط الدور الأرضي مع السلم الكهربائي والأسانسير وكاشير بوابة الخروج'
                        : 'مخطط الدور العلوي مع السلم الكهربائي والأسانسير'
                      : floor === 1
                        ? 'Ground floor architectural plan with escalator, elevator, and exit gate checkout'
                        : 'Upper floor plan with escalator and elevator'
                  }
                >
                  <defs>
                    <linearGradient id="floor-marble" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={floor === 1 ? '#fdfaf3' : '#f4f7fc'} />
                      <stop offset="48%" stopColor={floor === 1 ? '#f2ece0' : '#e8eff8'} />
                      <stop offset="100%" stopColor={floor === 1 ? '#e7dfd0' : '#dde6f2'} />
                    </linearGradient>
                    <linearGradient id="store-interior" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor={floor === 1 ? '#eef6f4' : '#f0eef9'} />
                      <stop offset="50%" stopColor={floor === 1 ? '#faf7f0' : '#f8f9fc'} />
                      <stop offset="100%" stopColor={floor === 1 ? '#f1ece1' : '#eef1f8'} />
                    </linearGradient>
                    <pattern id="floor-tiles" width="44" height="44" patternUnits="userSpaceOnUse">
                      <path
                        d="M 44 0 L 0 0 0 44"
                        fill="none"
                        stroke={floor === 1 ? '#0f766e' : '#4f46e5'}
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
                        floodOpacity="0.2"
                      />
                    </filter>
                  </defs>

                  <rect x="0" y="0" width="1200" height="896" fill="url(#floor-marble)" />
                  <rect x="80" y="72" width="1040" height="752" fill="url(#store-interior)" rx="4" />
                  <rect x="80" y="72" width="1040" height="752" fill="url(#floor-tiles)" rx="4" />

                  {/* Central promenade runner */}
                  <rect
                    x="576"
                    y={floor === 1 ? 120 : 140}
                    width="48"
                    height={floor === 1 ? 700 : 560}
                    fill={floor === 1 ? '#0f766e' : '#4f46e5'}
                    fillOpacity="0.09"
                  />

                  <image
                    href={ARCHITECTURAL_PLAN_IMG}
                    x="0"
                    y="0"
                    width="1200"
                    height="896"
                    preserveAspectRatio="xMidYMid meet"
                    opacity={floor === 1 ? 1 : 0.45}
                    className="mix-blend-multiply"
                  />

                  {/* Compass Rose */}
                  <g transform="translate(120, 38)">
                    <circle r="26" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" filter="url(#plan-shadow)" />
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

                  {/* Top Center Header: Exit Gate (Floor 1) vs Upper Floor Title (Floor 2) */}
                  {floor === 1 ? (
                    <g transform="translate(480, 16)">
                      <rect
                        width="240"
                        height="44"
                        rx="10"
                        fill="#b91c1c"
                        stroke="#ffffff"
                        strokeWidth="2"
                        filter="url(#plan-shadow)"
                      />
                      <text x="120" y="27" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="800">
                        {lang === 'ar' ? '↑ بوابة الخروج الشمالية' : '↑ North Exit Gate'}
                      </text>
                    </g>
                  ) : (
                    <g transform="translate(455, 16)">
                      <rect
                        width="290"
                        height="44"
                        rx="10"
                        fill="#4338ca"
                        stroke="#ffffff"
                        strokeWidth="2"
                        filter="url(#plan-shadow)"
                      />
                      <text x="145" y="27" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="800">
                        {lang === 'ar' ? 'الدور العلوي · الأقسام 6 إلى 9' : 'Upper Floor · Depts 6–9'}
                      </text>
                    </g>
                  )}

                  {/* Active Floor Badge (Top Right) */}
                  <g transform="translate(918, 16)">
                    <rect
                      width="202"
                      height="44"
                      rx="10"
                      fill={floor === 1 ? '#0f766e' : '#312e81'}
                      filter="url(#plan-shadow)"
                    />
                    <text x="101" y="20" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">
                      {lang === 'ar'
                        ? floor === 1
                          ? 'الدور الأرضي (1 / 2)'
                          : 'الدور العلوي (2 / 2)'
                        : floor === 1
                          ? 'Ground Floor (1 / 2)'
                          : 'Upper Floor (2 / 2)'}
                    </text>
                    <text x="101" y="36" textAnchor="middle" fill="#fde68a" fontSize="11.5" fontWeight="600">
                      {lang === 'ar'
                        ? `${currentFloorZones.length} أقسام رئيسية`
                        : `${currentFloorZones.length} departments`}
                    </text>
                  </g>

                  {/* Translucent Floor Zone Highlights */}
                  {currentFloorZones.map((zone) => {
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
                            rx="14"
                            fill={zone.fill}
                            fillOpacity={isActive ? 0.62 : 0.4}
                            stroke={isActive ? '#dc2626' : zone.stroke}
                            strokeWidth={isActive ? 4.5 : 2.5}
                            strokeDasharray={isActive ? undefined : '8 5'}
                          />
                        ))}
                      </g>
                    );
                  })}

                  {/* North Exit Gate Checkout Counter (Floor 1) */}
                  {floor === 1 ? (
                    <g
                      onClick={handleExitCheckoutClick}
                      className="cursor-pointer transition-opacity hover:opacity-95"
                    >
                      <rect
                        x="516"
                        y="112"
                        width="168"
                        height="120"
                        rx="12"
                        fill="#0f172a"
                        fillOpacity="0.93"
                        stroke="#f59e0b"
                        strokeWidth="3.5"
                        filter="url(#plan-shadow)"
                      />
                      <rect x="516" y="112" width="168" height="22" rx="8" fill="#f59e0b" />
                      <text x="600" y="128" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="800">
                        {lang === 'ar' ? 'نقطة دفع رئيسية' : 'MAIN EXIT PAY'}
                      </text>
                      {/* Cash register icon lines */}
                      <rect x="578" y="142" width="44" height="24" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
                      <rect x="586" y="147" width="28" height="8" rx="2" fill="#22c55e" />
                      <text x="600" y="186" textAnchor="middle" fill="#fde68a" fontSize="14.5" fontWeight="800">
                        {lang === 'ar' ? 'كاشير بوابة' : 'Exit Gate'}
                      </text>
                      <text x="600" y="206" textAnchor="middle" fill="#ffffff" fontSize="14.5" fontWeight="800">
                        {lang === 'ar' ? 'الخروج · QR' : 'Checkout · QR'}
                      </text>
                      <text x="600" y="224" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontWeight="600">
                        {lang === 'ar' ? 'اضغط للدفع السريع' : 'Tap to pay'}
                      </text>
                    </g>
                  ) : null}

                  {/* Interactive ESCALATOR (Bottom Left on BOTH Floors!) */}
                  <g
                    onClick={() => handleSwitchFloorVia('escalator')}
                    className="cursor-pointer transition-opacity hover:opacity-90"
                    role="button"
                    aria-label={
                      lang === 'ar'
                        ? floor === 1
                          ? 'سلم كهربائي للصعود للدور العلوي'
                          : 'سلم كهربائي للنزول للدور الأرضي'
                        : floor === 1
                          ? 'Escalator to Upper Floor'
                          : 'Escalator to Ground Floor'
                    }
                  >
                    <rect
                      x="148"
                      y="618"
                      width="266"
                      height="116"
                      rx="14"
                      fill="#0d9488"
                      stroke="#ffffff"
                      strokeWidth="3.5"
                      filter="url(#plan-shadow)"
                    />
                    {/* Crisp Escalator Diagonal Steps Graphic */}
                    <g stroke="#ffffff" strokeWidth="3" strokeLinecap="round" fill="none">
                      <line x1="168" y1="704" x2="188" y2="704" />
                      <line x1="188" y1="704" x2="188" y2="690" />
                      <line x1="188" y1="690" x2="204" y2="690" />
                      <line x1="204" y1="690" x2="204" y2="676" />
                      <line x1="204" y1="676" x2="220" y2="676" />
                      <line x1="220" y1="676" x2="220" y2="662" />
                      <line x1="220" y1="662" x2="238" y2="662" />
                      <line x1="170" y1="684" x2="228" y2="642" stroke="#fde68a" strokeWidth="3.5" />
                      <polygon
                        points={floor === 1 ? '234,638 220,641 228,652' : '165,688 179,685 171,674'}
                        fill="#fde68a"
                        stroke="none"
                      />
                    </g>
                    <text x="322" y="658" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="800">
                      {lang === 'ar' ? 'سلم كهربائي' : 'Escalator'}
                    </text>
                    <text x="322" y="683" textAnchor="middle" fill="#fef08a" fontSize="13.5" fontWeight="700">
                      {lang === 'ar'
                        ? floor === 1
                          ? 'اضغط للصعود للدور العلوي ↑'
                          : 'اضغط للنزول للدور الأرضي ↓'
                        : floor === 1
                          ? 'Tap for Upper Floor ↑'
                          : 'Tap for Ground Floor ↓'}
                    </text>
                    <text x="322" y="707" textAnchor="middle" fill="#ccfbf1" fontSize="11.5" fontWeight="600">
                      {lang === 'ar'
                        ? floor === 1
                          ? 'المنظفات · العناية · الأطفال'
                          : 'الطازج · البقالة · المشروبات'
                        : floor === 1
                          ? 'Cleaning · Care · Baby'
                          : 'Fresh · Grocery · Drinks'}
                    </text>
                  </g>

                  {/* Center Bottom Counter */}
                  {floor === 1 ? (
                    <g
                      onClick={handleExitCheckoutClick}
                      className="cursor-pointer transition-opacity hover:opacity-95"
                    >
                      <rect
                        x="446"
                        y="618"
                        width="128"
                        height="116"
                        rx="12"
                        fill="#1e293b"
                        stroke="#f59e0b"
                        strokeWidth="2.5"
                        filter="url(#plan-shadow)"
                      />
                      <text x="510" y="666" textAnchor="middle" fill="#fde68a" fontSize="13.5" fontWeight="800">
                        {lang === 'ar' ? 'كاشير سريع' : 'Express'}
                      </text>
                      <text x="510" y="688" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="800">
                        QR
                      </text>
                      <text x="510" y="710" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontWeight="600">
                        {lang === 'ar' ? 'قرب المدخل' : 'Near Entry'}
                      </text>
                    </g>
                  ) : (
                    <g
                      onClick={() => handleSwitchFloorVia('elevator')}
                      className="cursor-pointer"
                    >
                      <rect
                        x="446"
                        y="618"
                        width="308"
                        height="116"
                        rx="12"
                        fill="#f8fafc"
                        fillOpacity="0.95"
                        stroke="#94a3b8"
                        strokeWidth="2"
                        strokeDasharray="6 4"
                      />
                      <text x="600" y="664" textAnchor="middle" fill="#1e293b" fontSize="15" fontWeight="800">
                        {lang === 'ar' ? 'بهو الدور العلوي' : 'Upper Floor Lobby'}
                      </text>
                      <text x="600" y="688" textAnchor="middle" fill="#475569" fontSize="12.5" fontWeight="600">
                        {lang === 'ar'
                          ? 'للدفع انزل لكاشير بوابة الخروج بالأسفل'
                          : 'Take lift/escalator down to Exit Gate Checkout'}
                      </text>
                    </g>
                  )}

                  {/* Interactive ELEVATOR (Bottom Right on BOTH Floors!) */}
                  <g
                    onClick={() => handleSwitchFloorVia('elevator')}
                    className="cursor-pointer transition-opacity hover:opacity-90"
                    role="button"
                    aria-label={
                      lang === 'ar'
                        ? floor === 1
                          ? 'أسانسير للصعود للدور العلوي'
                          : 'أسانسير للنزول للدور الأرضي'
                        : floor === 1
                          ? 'Elevator to Upper Floor'
                          : 'Elevator to Ground Floor'
                    }
                  >
                    <rect
                      x="786"
                      y="618"
                      width="266"
                      height="116"
                      rx="14"
                      fill="#4338ca"
                      stroke="#ffffff"
                      strokeWidth="3.5"
                      filter="url(#plan-shadow)"
                    />
                    {/* Crisp Elevator Doors & Arrows Graphic */}
                    <g>
                      <rect x="808" y="644" width="52" height="62" rx="6" fill="#312e81" stroke="#ffffff" strokeWidth="2.5" />
                      <line x1="834" y1="646" x2="834" y2="704" stroke="#e0e7ff" strokeWidth="2" />
                      <polygon points="822,638 828,628 834,638" fill="#fde68a" />
                      <polygon points="838,628 844,638 850,628" fill="#c7d2fe" />
                      <circle cx="826" cy="676" r="2.5" fill="#fde68a" />
                      <circle cx="842" cy="676" r="2.5" fill="#fde68a" />
                    </g>
                    <text x="954" y="658" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="800">
                      {lang === 'ar' ? 'أسانسير (مصعد)' : 'Elevator'}
                    </text>
                    <text x="954" y="683" textAnchor="middle" fill="#fef08a" fontSize="13.5" fontWeight="700">
                      {lang === 'ar'
                        ? floor === 1
                          ? 'اضغط للصعود للدور العلوي ↑'
                          : 'اضغط للنزول للدور الأرضي ↓'
                        : floor === 1
                          ? 'Tap for Upper Floor ↑'
                          : 'Tap for Ground Floor ↓'}
                    </text>
                    <text x="954" y="707" textAnchor="middle" fill="#e0e7ff" fontSize="11.5" fontWeight="600">
                      {lang === 'ar'
                        ? 'مناسب لعربات التسوق وكبار السن'
                        : 'Cart & stroller friendly'}
                    </text>
                  </g>

                  {/* Animated Walking Route */}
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

                  {/* Department Badges on Current Floor */}
                  {currentFloorZones.map((zone) => {
                    const ov = PLAN_ZONES[zone.id];
                    if (!ov) return null;
                    const isActive = activeZoneIds.has(zone.id);
                    const routeStep = routeMode === 'notes' ? routeZoneIds.indexOf(zone.id) + 1 : 0;
                    const cardW = floor === 2 ? 270 : 228;
                    const cardH = floor === 2 ? 72 : 64;
                    const subCount = zone.subSections?.length ?? 0;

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
                          fillOpacity="0.97"
                          stroke={isActive ? '#dc2626' : zone.stroke}
                          strokeWidth={isActive ? 4 : 2.5}
                          filter="url(#plan-shadow)"
                        />
                        <rect
                          x="0"
                          y="0"
                          width={cardW}
                          height="7"
                          rx="3.5"
                          fill={isActive ? '#dc2626' : zone.stroke}
                        />
                        {routeStep > 0 ? (
                          <g>
                            <circle cx={cardW - 15} cy={20} r="13" fill="#dc2626" stroke="#ffffff" strokeWidth="2.5" />
                            <text x={cardW - 15} y={24.5} textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="800">
                              {routeStep}
                            </text>
                          </g>
                        ) : (
                          <g>
                            <circle cx={cardW - 22} cy={cardH / 2 + 3} r="13" fill={zone.fill} stroke={zone.stroke} strokeWidth="1.5" />
                            <text x={cardW - 22} y={cardH / 2 + 8} textAnchor="middle" fill={zone.titleColor} fontSize="13" fontWeight="800">
                              {zone.order}
                            </text>
                          </g>
                        )}
                        <text
                          x={cardW / 2 - 14}
                          y={cardH / 2 + 1}
                          textAnchor="middle"
                          fontSize={floor === 2 ? '16' : '14.5'}
                          fontWeight="800"
                          fill={zone.titleColor}
                        >
                          {lang === 'ar' ? zone.nameAr : zone.nameEn}
                        </text>
                        <text
                          x={cardW / 2 - 14}
                          y={cardH / 2 + 21}
                          textAnchor="middle"
                          fontSize="11.5"
                          fontWeight="700"
                          fill={zone.subColor}
                        >
                          {lang === 'ar'
                            ? `ممر ${zone.order} · ${formatSubCount(subCount)}`
                            : `Aisle ${zone.order} · ${formatSubCount(subCount)}`}
                        </text>
                      </g>
                    );
                  })}

                  {/* Main Entrance Pin (Ground Floor) */}
                  {floor === 1 ? (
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
                        <text x="130" y="29" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="800">
                          {lang === 'ar' ? '↑ المدخل الرئيسي (أنت هنا)' : '↑ Main Entrance (You Are Here)'}
                        </text>
                      </g>
                    </g>
                  ) : (
                    <g transform="translate(450, 836)">
                      <rect
                        width="300"
                        height="46"
                        rx="12"
                        fill="#4338ca"
                        stroke="#ffffff"
                        strokeWidth="2.5"
                        filter="url(#plan-shadow)"
                      />
                      <text x="150" y="29" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="800">
                        {lang === 'ar' ? 'أنت الآن في الدور العلوي (2)' : 'You Are on the Upper Floor (2)'}
                      </text>
                    </g>
                  )}
                </svg>
              </div>
            </div>
          ) : (
            /* Simple View SVG (800x520) — Two-Floor Grid with Escalator, Elevator & Exit Checkout */
            <div
              className="overflow-hidden rounded-2xl border border-[#0f766e]/40 bg-gradient-to-br from-[#0c2d2e] via-[#134243] to-[#0a2122] p-3 shadow-lg sm:p-4"
              dir="ltr"
            >
              <div className="overflow-hidden rounded-xl border border-[#e7dfce] bg-[#f7f2e7] shadow-md">
                <svg
                  viewBox="0 0 800 520"
                  className="block h-auto w-full select-none"
                  role="img"
                  aria-label={
                    lang === 'ar'
                      ? floor === 1
                        ? 'عرض مبسط للدور الأرضي'
                        : 'عرض مبسط للدور العلوي'
                      : floor === 1
                        ? 'Simple ground floor view'
                        : 'Simple upper floor view'
                  }
                >
                  <defs>
                    <linearGradient id="simple-floor" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={floor === 1 ? '#fdfaf3' : '#f4f7fc'} />
                      <stop offset="100%" stopColor={floor === 1 ? '#ece5d6' : '#e2e9f5'} />
                    </linearGradient>
                    <pattern id="simple-tiles" width="32" height="32" patternUnits="userSpaceOnUse">
                      <path
                        d="M 32 0 L 0 0 0 32"
                        fill="none"
                        stroke={floor === 1 ? '#0f766e' : '#4f46e5'}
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

                  <rect x="0" y="0" width="800" height="520" fill="url(#simple-floor)" />
                  <rect x="0" y="0" width="800" height="520" fill="url(#simple-tiles)" />

                  {/* Top bar: Exit Gate Checkout (Floor 1) vs Upper Floor Header */}
                  {floor === 1 ? (
                    <g onClick={handleExitCheckoutClick} className="cursor-pointer">
                      <rect x="240" y="16" width="320" height="46" rx="12" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
                      <text x="400" y="45" textAnchor="middle" fill="#fde68a" fontSize="14.5" fontWeight="800">
                        {lang === 'ar' ? '↑ كاشير بوابة الخروج · QR' : '↑ Exit Gate Checkout · QR'}
                      </text>
                    </g>
                  ) : (
                    <g>
                      <rect x="210" y="16" width="380" height="46" rx="12" fill="#4338ca" />
                      <text x="400" y="45" textAnchor="middle" fill="#ffffff" fontSize="14.5" fontWeight="800">
                        {lang === 'ar' ? 'الدور العلوي · الأقسام 6 إلى 9' : 'Upper Floor · Depts 6–9'}
                      </text>
                    </g>
                  )}

                  {/* Department Boxes for Current Floor */}
                  {currentFloorZones.map((zone) => {
                    const isActive = activeZoneIds.has(zone.id);
                    const routeStep = routeMode === 'notes' ? routeZoneIds.indexOf(zone.id) + 1 : 0;
                    const cx = zone.rect.x + zone.rect.width / 2;
                    const cy = zone.rect.y + zone.rect.height / 2;
                    const subCount = zone.subSections?.length ?? 0;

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
                          strokeWidth={isActive ? 4 : 2.5}
                        />
                        <circle cx={zone.rect.x + 22} cy={zone.rect.y + 22} r="12" fill="#ffffff" stroke={zone.stroke} strokeWidth="1.5" />
                        <text x={zone.rect.x + 22} y={zone.rect.y + 27} textAnchor="middle" fill={zone.titleColor} fontSize="12" fontWeight="800">
                          {zone.order}
                        </text>
                        {routeStep > 0 ? (
                          <g>
                            <circle cx={zone.rect.x + zone.rect.width - 22} cy={zone.rect.y + 22} r="13" fill="#dc2626" />
                            <text x={zone.rect.x + zone.rect.width - 22} y={zone.rect.y + 27} textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">
                              {routeStep}
                            </text>
                          </g>
                        ) : null}
                        <text x={cx} y={cy + 2} textAnchor="middle" fontSize="15" fontWeight="800" fill={zone.titleColor}>
                          {lang === 'ar' ? zone.nameAr : zone.nameEn}
                        </text>
                        <text x={cx} y={cy + 24} textAnchor="middle" fontSize="11.5" fontWeight="600" fill={zone.subColor}>
                          {lang === 'ar'
                            ? `ممر ${zone.order} · ${formatSubCount(subCount)}`
                            : `Aisle ${zone.order} · ${formatSubCount(subCount)}`}
                        </text>
                      </g>
                    );
                  })}

                  {schematicRoutePath ? (
                    <path d={schematicRoutePath} className="map-route-line" markerEnd="url(#route-arrow)" />
                  ) : null}

                  {/* Bottom Interactive Escalator + Main Entrance + Elevator */}
                  <g onClick={() => handleSwitchFloorVia('escalator')} className="cursor-pointer hover:opacity-90">
                    <rect x="36" y="392" width="220" height="70" rx="14" fill="#0d9488" stroke="#ffffff" strokeWidth="2.5" />
                    <text x="146" y="422" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="800">
                      {lang === 'ar' ? 'سلم كهربائي' : 'Escalator'}
                    </text>
                    <text x="146" y="445" textAnchor="middle" fill="#fef08a" fontSize="12" fontWeight="700">
                      {lang === 'ar'
                        ? floor === 1
                          ? 'اضغط للصعود للدور العلوي ↑'
                          : 'اضغط للنزول للدور الأرضي ↓'
                        : floor === 1
                          ? 'Go to Upper Floor ↑'
                          : 'Go to Ground Floor ↓'}
                    </text>
                  </g>

                  <rect
                    x="290"
                    y="392"
                    width="220"
                    height="70"
                    rx="14"
                    fill={floor === 1 ? 'var(--primary)' : '#334155'}
                  />
                  <text x="400" y="424" textAnchor="middle" fill="#ffffff" fontSize="14.5" fontWeight="800">
                    {lang === 'ar'
                      ? floor === 1
                        ? 'المدخل الرئيسي (أنت هنا)'
                        : 'بهو الدور العلوي'
                      : floor === 1
                        ? 'Main Entrance (Here)'
                        : 'Upper Floor Lobby'}
                  </text>
                  <text x="400" y="446" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontWeight="600">
                    {lang === 'ar'
                      ? floor === 1
                        ? 'الدور الأرضي (1/2)'
                        : 'انزل للدفع عند الخروج'
                      : floor === 1
                        ? 'Ground Floor (1/2)'
                        : 'Go down for Exit Checkout'}
                  </text>

                  <g onClick={() => handleSwitchFloorVia('elevator')} className="cursor-pointer hover:opacity-90">
                    <rect x="544" y="392" width="220" height="70" rx="14" fill="#4338ca" stroke="#ffffff" strokeWidth="2.5" />
                    <text x="654" y="422" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="800">
                      {lang === 'ar' ? 'أسانسير (مصعد)' : 'Elevator'}
                    </text>
                    <text x="654" y="445" textAnchor="middle" fill="#fef08a" fontSize="12" fontWeight="700">
                      {lang === 'ar'
                        ? floor === 1
                          ? 'اضغط للصعود للدور العلوي ↑'
                          : 'اضغط للنزول للدور الأرضي ↓'
                        : floor === 1
                          ? 'Go to Upper Floor ↑'
                          : 'Go to Ground Floor ↓'}
                    </text>
                  </g>

                  {floor === 1 ? (
                    <circle cx="400" cy="382" r="8" fill="#dc2626" stroke="#ffffff" strokeWidth="3" />
                  ) : null}

                  <text x="400" y="496" textAnchor="middle" fill="#475569" fontSize="12" fontWeight="700">
                    {lang === 'ar'
                      ? 'اضغط على السلم الكهربائي أو الأسانسير لعرض أقسام الدور الآخر'
                      : 'Tap Escalator or Elevator to view the other floor'}
                  </text>
                </svg>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-0.5 w-6 border-b-2 border-dashed border-[#dc2626]" />
              {lang === 'ar' ? 'مسار المشي' : 'Walking route'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded bg-[#0d9488]" />
              {lang === 'ar' ? 'سلم كهربائي' : 'Escalator'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded bg-[#4338ca]" />
              {lang === 'ar' ? 'أسانسير' : 'Elevator'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded border border-[#f59e0b] bg-[#0f172a]" />
              {lang === 'ar' ? 'كاشير بوابة الخروج' : 'Exit Checkout'}
            </span>
          </div>

          {/* 9-Department Quick Access Grouped by Floor */}
          <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-[var(--text)]">
                <span>{lang === 'ar' ? 'أقسام الدور الأرضي (1)' : 'Ground Floor (1)'}</span>
                {floor !== 1 ? (
                  <button
                    type="button"
                    onClick={() => handleSwitchFloorVia('escalator')}
                    className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline"
                  >
                    <ArrowDown className="h-3 w-3" />
                    {lang === 'ar' ? 'انزل للدور الأرضي' : 'Go down'}
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {groundZones.map((z) => {
                  const selected = selectedZoneId === z.id && routeMode !== 'notes';
                  return (
                    <button
                      key={`quick-${z.id}`}
                      type="button"
                      onClick={() => handleSelectZone(z)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-start text-xs font-bold transition-colors ${
                        selected
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                          : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--primary)]'
                      }`}
                    >
                      <span
                        className={`font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold ${
                          selected ? 'bg-white/20 text-white' : 'bg-[var(--surface)] text-[var(--primary)]'
                        }`}
                      >
                        {z.order}
                      </span>
                      <span className="truncate">{lang === 'ar' ? z.nameAr : z.nameEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-[var(--text)]">
                <span>{lang === 'ar' ? 'أقسام الدور العلوي (2) — بالسلم أو الأسانسير' : 'Upper Floor (2) — via Escalator / Elevator'}</span>
                {floor !== 2 ? (
                  <button
                    type="button"
                    onClick={() => handleSwitchFloorVia('elevator')}
                    className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline"
                  >
                    <ArrowUp className="h-3 w-3" />
                    {lang === 'ar' ? 'اصعد للدور العلوي' : 'Go up'}
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {upperZones.map((z) => {
                  const selected = selectedZoneId === z.id && routeMode !== 'notes';
                  return (
                    <button
                      key={`quick-${z.id}`}
                      type="button"
                      onClick={() => handleSelectZone(z)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-start text-xs font-bold transition-colors ${
                        selected
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                          : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--primary)]'
                      }`}
                    >
                      <span
                        className={`font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold ${
                          selected ? 'bg-white/20 text-white' : 'bg-[var(--surface)] text-[var(--primary)]'
                        }`}
                      >
                        {z.order}
                      </span>
                      <span className="truncate">{lang === 'ar' ? z.nameAr : z.nameEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>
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
                  ? hasGroundRouteStops && hasUpperRouteStops
                    ? 'مسارك يشمل الدورين — استخدم السلم الكهربائي أو الأسانسير للتبديل:'
                    : 'أقصر مسار داخل الممرات حتى كاشير بوابة الخروج:'
                  : hasGroundRouteStops && hasUpperRouteStops
                    ? 'Your route spans both floors — tap Escalator or Elevator to switch:'
                    : 'Shortest aisle path to Exit Gate Checkout:'}
              </p>

              <div className="mt-4 space-y-2.5">
                {routeZones.map((z, idx) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => {
                      setFloor(z.floor);
                      setSelectedZoneId(z.id);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-start transition-colors ${
                      floor === z.floor
                        ? 'border-[var(--primary)]/50 bg-[var(--primary-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--primary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#dc2626] text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-[var(--text)]">
                          {lang === 'ar' ? z.nameAr : z.nameEn}
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--muted)]">
                          {lang === 'ar'
                            ? z.floor === 1
                              ? 'الدور الأرضي'
                              : 'الدور العلوي (سلم / أسانسير)'
                            : z.floor === 1
                              ? 'Ground Floor'
                              : 'Upper Floor (Lift/Escalator)'}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[var(--primary)]">
                      {lang === 'ar' ? `ممر ${z.order}` : `Aisle ${z.order}`}
                    </span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handleExitCheckoutClick}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-slate-900 px-3.5 py-3 text-start text-white transition-opacity hover:opacity-90"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-400 text-xs font-bold text-slate-950">
                      {routeZones.length + 1}
                    </span>
                    <span className="text-sm font-bold">
                      {lang === 'ar' ? 'كاشير بوابة الخروج' : 'Exit Gate Checkout'}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-amber-300">
                    {lang === 'ar' ? 'الدفع QR' : 'Pay QR'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text)]">
                    {lang === 'ar' ? selectedZone.nameAr : selectedZone.nameEn}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {lang === 'ar' ? selectedZone.metaAr : selectedZone.metaEn}
                  </p>
                </div>
                <span className="whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--primary)]">
                  {lang === 'ar'
                    ? selectedZone.floor === 1
                      ? 'دور أرضي'
                      : 'دور علوي'
                    : selectedZone.floor === 1
                      ? 'Floor 1'
                      : 'Floor 2'}
                </span>
              </div>

              {selectedPlanOverlay ? (
                <div className="mt-3 rounded-xl border border-[var(--primary)]/20 bg-[var(--primary-soft)] p-3">
                  <div className="mb-1.5 text-[11px] font-bold text-[var(--primary)]">
                    {lang === 'ar' ? 'الاتجاهات:' : 'Directions:'}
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

              {selectedZone.subSections && selectedZone.subSections.length > 0 ? (
                <div className="mt-4">
                  <div className="mb-2 text-xs font-extrabold text-[var(--text)]">
                    {lang === 'ar'
                      ? `الأقسام الفرعية داخل القسم (${selectedZone.subSections.length}):`
                      : `Sub-sections inside this department (${selectedZone.subSections.length}):`}
                  </div>
                  <div className="space-y-2">
                    {selectedZone.subSections.map((sub) => (
                      <div
                        key={sub.nameAr}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5"
                      >
                        <div className="text-xs font-extrabold text-[var(--text)]">
                          {lang === 'ar' ? sub.nameAr : sub.nameEn}
                        </div>
                        <div className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
                          {lang === 'ar' ? sub.itemsAr : sub.itemsEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-4 space-y-2.5">
                <div className="text-xs font-extrabold text-[var(--text)]">
                  {lang === 'ar' ? 'منتجات سريعة الإضافة من هذا الممر:' : 'Quick-add shelf items:'}
                </div>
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

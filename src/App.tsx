import {
  Award,
  BatteryMedium,
  Calculator,
  Compass,
  Frame,
  Home,
  ListChecks,
  Lock,
  MessageSquareText,
  Moon,
  ScanLine,
  SlidersHorizontal,
  Sun,
  UtensilsCrossed,
  WifiOff,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AccentColorPicker } from './components/AccentColorPicker';
import { BackgroundMusicControl } from './components/BackgroundMusicControl';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AdminScreen } from './components/screens/AdminScreen';
import { AssistantScreen } from './components/screens/AssistantScreen';
import { BudgetScreen } from './components/screens/BudgetScreen';
import { FramesScreen } from './components/screens/FramesScreen';
import { LoyaltyScreen } from './components/screens/LoyaltyScreen';
import { MaintenanceScreen } from './components/screens/MaintenanceScreen';
import { MapScreen } from './components/screens/MapScreen';
import { MealsScreen } from './components/screens/MealsScreen';
import { NotesScreen } from './components/screens/NotesScreen';
import { ScannerScreen } from './components/screens/ScannerScreen';
import { WelcomeScreen } from './components/screens/WelcomeScreen';
import {
  APP_LOGO_PATH,
  APP_MUSIC_PATH,
  AUDIO_MODES,
  PALETTES,
  TEXT,
  THEMES,
} from './data/storeData';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  AudioModeId,
  CartItem,
  ChatMessage,
  DietFilter,
  Lang,
  NoteItem,
  PaletteId,
  ScreenId,
  SecurityStatus,
  SilentAlert,
  ThemeId,
} from './types';
import {
  CUSTOM_ACCENT_CSS_KEYS,
  deriveCustomAccentVars,
  normalizeHex,
} from './utils/colorPalette';

const STORAGE_KEY = 'fathalla_smart_cart_v1';
const MAINTENANCE_MODE = false;

interface SavedState {
  budget: number;
  cart: CartItem[];
  notes: NoteItem[];
  points: number;
  scanCount: number;
  challengeClaimed: boolean;
  palette: PaletteId;
  darkMode: boolean;
  theme: ThemeId;
  customAccent?: string | null;
  seniorMode: boolean;
  audioMode: AudioModeId;
  musicVolume?: number;
  lang: Lang;
  dietFilter: DietFilter;
  silentAlerts: SilentAlert[];
}

const DEFAULT_NOTES: NoteItem[] = [
  { id: 'n1', text: 'لبن', done: false },
  { id: 'n2', text: 'زيت', done: false },
  { id: 'n3', text: 'رز', done: false },
];

function loadSaved(): Partial<SavedState> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<SavedState>) : {};
  } catch {
    return {};
  }
}

export default function App() {
  if (MAINTENANCE_MODE) {
    return <MaintenanceScreen />;
  }
  return <SmartCartApp />;
}

function SmartCartApp() {
  const saved = useRef(loadSaved()).current;
  const isOnline = useOnlineStatus();

  const [screen, setScreen] = useState<ScreenId>('welcome');
  const [lang, setLang] = useState<Lang>(saved.lang === 'en' ? 'en' : 'ar');
  const [palette, setPalette] = useState<PaletteId>(
    saved.palette && ['fathalla', 'modern', 'warm'].includes(saved.palette)
      ? saved.palette
      : 'fathalla',
  );
  const [darkMode, setDarkMode] = useState<boolean>(
    typeof saved.darkMode === 'boolean'
      ? saved.darkMode
      : (saved.palette as string) === 'dark',
  );
  const [theme, setTheme] = useState<ThemeId>(
    saved.theme && ['default', 'ramadan', 'eid', 'christmas'].includes(saved.theme)
      ? saved.theme
      : 'default',
  );
  const [customAccent, setCustomAccent] = useState<string | null>(
    typeof saved.customAccent === 'string' ? normalizeHex(saved.customAccent) : null,
  );
  const [seniorMode, setSeniorMode] = useState<boolean>(Boolean(saved.seniorMode));
  const [audioMode, setAudioMode] = useState<AudioModeId>(
    saved.audioMode && ['offers', 'music', 'bluetooth', 'muted'].includes(saved.audioMode)
      ? saved.audioMode
      : 'offers',
  );
  const [musicVolume, setMusicVolume] = useState<number>(
    typeof saved.musicVolume === 'number' && saved.musicVolume >= 0 && saved.musicVolume <= 1
      ? saved.musicVolume
      : 0.35,
  );
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasAutoStartedRef = useRef<boolean>(false);

  const [budget, setBudget] = useState<number>(
    typeof saved.budget === 'number' && saved.budget >= 50 ? saved.budget : 1000,
  );
  const [cart, setCart] = useState<CartItem[]>(Array.isArray(saved.cart) ? saved.cart : []);
  const [notes, setNotes] = useState<NoteItem[]>(
    Array.isArray(saved.notes) && saved.notes.length > 0 ? saved.notes : DEFAULT_NOTES,
  );
  const [points, setPoints] = useState<number>(typeof saved.points === 'number' ? saved.points : 120);
  const [scanCount, setScanCount] = useState<number>(
    typeof saved.scanCount === 'number' ? saved.scanCount : 0,
  );
  const [challengeClaimed, setChallengeClaimed] = useState<boolean>(Boolean(saved.challengeClaimed));
  const [dietFilter, setDietFilter] = useState<DietFilter>(
    saved.dietFilter && ['none', 'lactose', 'gluten'].includes(saved.dietFilter)
      ? saved.dietFilter
      : 'none',
  );
  const [scannedIndex, setScannedIndex] = useState<number>(0);
  const [mapSearch, setMapSearch] = useState<string>('');
  const [ownerUnlocked, setOwnerUnlocked] = useState<boolean>(false);
  const [ownerAutoLock, setOwnerAutoLock] = useState<boolean>(true);
  const [countConfirmed, setCountConfirmed] = useState<boolean>(false);
  const [securityStatus, setSecurityStatus] = useState<SecurityStatus>('verified');
  const [easAlertActive, setEasAlertActive] = useState<boolean>(false);
  const [silentAlerts, setSilentAlerts] = useState<SilentAlert[]>(
    Array.isArray(saved.silentAlerts)
      ? saved.silentAlerts.map((a) => ({
          ...a,
          cartId: a.cartId || 'عربة #104',
          aisle: a.aisle || 'ممر #3',
          status:
            (a.status as string) === 'resolved'
              ? 'verified'
              : (a.status as string) === 'open'
                ? 'pending'
                : a.status,
        }))
      : [],
  );
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-bot',
      role: 'bot',
      text: 'أهلاً بك في فتح الله ماركت! اسألني عن مكان أي منتج، عروض اليوم، السعرات الحرارية، أو حالة ميزانيتك.',
    },
  ]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  };

  useEffect(() => {
    document.body.dataset.palette = palette;
  }, [palette]);

  useEffect(() => {
    document.body.dataset.mode = darkMode ? 'dark' : 'light';
  }, [darkMode]);

  useEffect(() => {
    document.body.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const bodyStyle = document.body.style;
    if (!customAccent) {
      for (const key of CUSTOM_ACCENT_CSS_KEYS) {
        bodyStyle.removeProperty(key);
      }
      return;
    }
    const { vars } = deriveCustomAccentVars(customAccent, darkMode);
    for (const key of CUSTOM_ACCENT_CSS_KEYS) {
      bodyStyle.setProperty(key, vars[key]);
    }
    return () => {
      for (const key of CUSTOM_ACCENT_CSS_KEYS) {
        bodyStyle.removeProperty(key);
      }
    };
  }, [customAccent, darkMode]);

  useEffect(() => {
    document.body.classList.toggle('senior-mode', seniorMode);
  }, [seniorMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = audioMode === 'muted' ? 0 : musicVolume;
    }
  }, [musicVolume, audioMode]);

  useEffect(() => {
    const payload: SavedState = {
      budget,
      cart,
      notes,
      points,
      scanCount,
      challengeClaimed,
      palette,
      darkMode,
      theme,
      customAccent,
      seniorMode,
      audioMode,
      musicVolume,
      lang,
      dietFilter,
      silentAlerts,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota failures
    }
  }, [budget, cart, notes, points, scanCount, challengeClaimed, palette, darkMode, theme, customAccent, seniorMode, audioMode, musicVolume, lang, dietFilter, silentAlerts]);

  const copy = TEXT[lang];
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const playBackgroundMusic = (forceUnmuteVolume = false) => {
    const el = audioRef.current;
    if (!el) return;
    const effectiveVolume = forceUnmuteVolume && musicVolume === 0 ? 0.35 : musicVolume;
    if (forceUnmuteVolume && musicVolume === 0) {
      setMusicVolume(0.35);
    }
    el.volume = effectiveVolume;
    el.play()
      .then(() => {
        setIsMusicPlaying(true);
      })
      .catch(() => {
        // Ignore browser autoplay rejection if not triggered by direct gesture
        setIsMusicPlaying(false);
      });
  };

  const pauseBackgroundMusic = () => {
    const el = audioRef.current;
    if (!el) return;
    el.pause();
    setIsMusicPlaying(false);
  };

  const handleSetAudioMode = (mode: AudioModeId) => {
    setAudioMode(mode);
    const found = AUDIO_MODES.find((m) => m.id === mode);
    if (mode === 'music') {
      hasAutoStartedRef.current = true;
      playBackgroundMusic(true);
    } else {
      pauseBackgroundMusic();
    }
    showToast(
      lang === 'ar'
        ? `تم ضبط الصوت على: ${found?.labelAr ?? ''}`
        : `Audio switched to: ${found?.labelEn ?? ''}`,
    );
  };

  const handleToggleMusic = () => {
    if (isMusicPlaying) {
      pauseBackgroundMusic();
    } else {
      hasAutoStartedRef.current = true;
      if (audioMode !== 'music') {
        setAudioMode('music');
      }
      playBackgroundMusic(true);
    }
  };

  const handleVolumeChange = (nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    setMusicVolume(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
    if (clamped > 0 && audioMode === 'muted') {
      setAudioMode('music');
    }
  };

  const handleStartShopping = (targetScreen: ScreenId) => {
    if (audioMode !== 'muted') {
      hasAutoStartedRef.current = true;
      if (audioMode !== 'music') {
        setAudioMode('music');
      }
      playBackgroundMusic();
    }
    handleNavigate(targetScreen);
  };

  // Re-require item count confirmation whenever cart quantity changes
  const prevCartCountRef = useRef<number>(cartCount);
  useEffect(() => {
    if (prevCartCountRef.current !== cartCount) {
      prevCartCountRef.current = cartCount;
      setCountConfirmed(false);
    }
  }, [cartCount]);

  const handleGentlePrompt = () => {
    setSecurityStatus('review');
    showToast(
      lang === 'ar'
        ? 'لم يتم رصد مسح هذا المنتج — امسحه الآن أو أرجعه للرف.'
        : 'Item scan not detected — please scan it now or return it to the shelf.',
    );
  };

  const handleReportSilentAlert = (reasonAr: string, reasonEn: string) => {
    const newAlert: SilentAlert = {
      id: `sa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cartId: lang === 'ar' ? 'عربة #104' : 'Cart #104',
      aisle: lang === 'ar' ? 'ممر #3' : 'Aisle #3',
      reasonAr,
      reasonEn,
      itemCount: cartCount,
      estimatedTotal: cartTotal,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    setSecurityStatus('alert');
    setSilentAlerts((prev) => [newAlert, ...prev].slice(0, 20));
    showToast(
      lang === 'ar'
        ? 'تم إرسال تنبيه صامت للمشرف بهدوء لمراجعة العربة.'
        : 'Silent alert sent to supervisor for quiet review.',
    );
  };

  const handleUpdateAlertStatus = (id: string, status: SilentAlert['status']) => {
    setSilentAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a)),
    );
    if (status === 'verified') {
      setSecurityStatus('verified');
      showToast(lang === 'ar' ? 'تم التحقق وإعادة العربة للحالة المطابقة.' : 'Verified — cart status restored.');
    } else if (status === 'review') {
      setSecurityStatus('review');
      showToast(lang === 'ar' ? 'تم تحويل التنبيه لمسار المراجعة.' : 'Alert routed to review lane.');
    }
  };

  const handleClearAlerts = () => {
    setSilentAlerts([]);
    setSecurityStatus('verified');
    showToast(lang === 'ar' ? 'تم مسح سجل تنبيهات الأمان.' : 'Silent alert log cleared.');
  };

  const handleAddItem = (name: string, price: number, source: 'manual' | 'scan' | 'offer' = 'manual') => {
    setCart((prev) => {
      const existing = prev.find((i) => i.name === name && i.price === price);
      if (existing) {
        return prev.map((i) => (i.id === existing.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name, price, qty: 1, source }];
    });
    showToast(lang === 'ar' ? `تمت إضافة "${name}" إلى العربة.` : `Added "${name}" to cart.`);
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0),
    );
  };

  const handleRemoveItem = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const handleAddNote = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setNotes((prev) => {
      if (prev.some((n) => n.text.toLowerCase() === clean.toLowerCase() && !n.done)) {
        return prev;
      }
      return [...prev, { id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: clean, done: false }];
    });
    showToast(lang === 'ar' ? `أُضيف "${clean}" إلى قائمة التسوق.` : `Added "${clean}" to notes.`);
  };

  const handleAddIngredientsToNotes = (items: string[]) => {
    setNotes((prev) => {
      const existing = new Set(prev.filter((n) => !n.done).map((n) => n.text.toLowerCase()));
      const additions = items
        .filter((item) => !existing.has(item.toLowerCase()))
        .map((item, idx) => ({
          id: `n-${Date.now()}-${idx}`,
          text: item,
          done: false,
        }));
      return [...prev, ...additions];
    });
    showToast(
      lang === 'ar'
        ? 'تمت إضافة مكونات الوجبة إلى قائمة التسوق.'
        : 'Meal ingredients added to shopping notes.',
    );
  };

  const handleToggleLang = () => {
    const next: Lang = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    showToast(next === 'ar' ? 'تم التحويل إلى العربية.' : 'Switched to English.');
  };

  const handleScanProduct = (index: number) => {
    setScannedIndex(index);
  };

  const handleBroadcastTheme = (nextTheme: ThemeId) => {
    setCustomAccent(null);
    setTheme(nextTheme);
    const label = THEMES.find((t) => t.id === nextTheme);
    showToast(
      lang === 'ar'
        ? `تم تعميم ثيم "${label?.labelAr ?? ''}" على جميع العربات.`
        : `Broadcasted "${label?.labelEn ?? ''}" theme to all carts.`,
    );
  };

  const handleNavigate = (nextScreen: ScreenId) => {
    if (screen === 'admin' && nextScreen !== 'admin' && ownerAutoLock && ownerUnlocked) {
      setOwnerUnlocked(false);
    }
    if (!hasAutoStartedRef.current && screen === 'welcome' && nextScreen !== 'welcome' && audioMode !== 'muted') {
      hasAutoStartedRef.current = true;
      if (audioMode !== 'music') {
        setAudioMode('music');
      }
      playBackgroundMusic();
    }
    setScreen(nextScreen);
  };

  const handleResetCartSession = () => {
    setCart([]);
    setNotes(DEFAULT_NOTES);
    setScanCount(0);
    setChallengeClaimed(false);
    setDietFilter('none');
    setCountConfirmed(false);
    setSecurityStatus('verified');
    setEasAlertActive(false);
    hasAutoStartedRef.current = false;
    pauseBackgroundMusic();
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
    showToast(
      lang === 'ar'
        ? 'تم تصفير العربة وتجهيزها لعميل جديد.'
        : 'Cart session reset for the next shopper.',
    );
  };

  const navItems: { id: ScreenId; label: string; icon: typeof Home; count?: number }[] = [
    { id: 'welcome', label: copy.nav.welcome, icon: Home },
    { id: 'map', label: copy.nav.map, icon: Compass },
    { id: 'calc', label: copy.nav.calc, icon: Calculator, count: cartCount },
    { id: 'notes', label: copy.nav.notes, icon: ListChecks },
    { id: 'meals', label: copy.nav.meals, icon: UtensilsCrossed },
    { id: 'scan', label: copy.nav.scan, icon: ScanLine },
    { id: 'frames', label: copy.nav.frames, icon: Frame },
    { id: 'ai', label: copy.nav.ai, icon: MessageSquareText },
    { id: 'loyalty', label: copy.nav.loyalty, icon: Award },
    { id: 'admin', label: copy.nav.admin, icon: SlidersHorizontal },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <audio
        ref={audioRef}
        src={APP_MUSIC_PATH}
        loop
        preload="auto"
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onEnded={() => setIsMusicPlaying(false)}
      />
      <header
        className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 text-xs lg:px-6"
        style={{ backgroundColor: 'var(--topbar-bg)', color: 'var(--topbar-text)' }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setScreen('welcome')}
            className="flex items-center gap-2 rounded-lg bg-[#fdfaf3] p-1 pe-2.5 text-slate-900 shadow-sm lg:hidden"
          >
            <img
              src={APP_LOGO_PATH}
              alt={copy.brand}
              className="h-9 w-9 rounded-md object-contain"
            />
            <span className="text-xs font-extrabold tracking-tight">{copy.brand}</span>
          </button>
          <span className="font-mono-num whitespace-nowrap font-semibold">
            {copy.cartTag}
          </span>
          <span aria-hidden="true" className="hidden opacity-40 sm:inline">·</span>
          {isOnline ? (
            <span className="hidden whitespace-nowrap opacity-90 sm:inline">{copy.wifi}</span>
          ) : (
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-amber-400 px-2 py-0.5 font-bold text-slate-950">
              <WifiOff className="h-3 w-3" />
              {lang === 'ar' ? 'بدون إنترنت (أوفلاين)' : 'Offline Mode'}
            </span>
          )}
          <span aria-hidden="true" className="hidden opacity-40 sm:inline">·</span>
          <span className="font-mono-num hidden items-center gap-1 whitespace-nowrap opacity-90 sm:inline-flex">
            <BatteryMedium className="h-3.5 w-3.5 text-emerald-400" />
            88%
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BackgroundMusicControl
            lang={lang}
            isPlaying={isMusicPlaying}
            volume={musicVolume}
            audioMode={audioMode}
            onTogglePlay={handleToggleMusic}
            onVolumeChange={handleVolumeChange}
            onSetAudioMode={handleSetAudioMode}
          />
          <PWAInstallButton lang={lang} />
          <button
            type="button"
            onClick={() => {
              const next = !darkMode;
              setDarkMode(next);
              showToast(
                lang === 'ar'
                  ? next
                    ? 'تم تفعيل الوضع الليلي المريح للعين.'
                    : 'تم تفعيل الوضع النهاري المبهج.'
                  : next
                    ? 'Night mode enabled.'
                    : 'Light mode enabled.',
              );
            }}
            aria-label={lang === 'ar' ? 'تبديل الوضع الليلي' : 'Toggle night mode'}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
              darkMode
                ? 'border-amber-300/60 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {darkMode ? (
              <Sun className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Moon className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {lang === 'ar'
                ? darkMode
                  ? 'الوضع النهاري'
                  : 'الوضع الليلي'
                : darkMode
                  ? 'Light'
                  : 'Night'}
            </span>
          </button>
          <select
            aria-label="Color palette"
            value={palette}
            onChange={(e) => {
              const next = e.target.value as PaletteId;
              setCustomAccent(null);
              setPalette(next);
              showToast(
                lang === 'ar' ? 'تم تغيير باليتة الألوان.' : 'Color palette updated.',
              );
            }}
            className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-white/50"
          >
            {PALETTES.map((p) => (
              <option key={p.id} value={p.id} className="text-slate-900">
                {lang === 'ar' ? p.labelAr : p.labelEn}
              </option>
            ))}
          </select>
          <AccentColorPicker
            lang={lang}
            darkMode={darkMode}
            customAccent={customAccent}
            onChange={(hex) => {
              setCustomAccent(hex);
              if (!hex) {
                showToast(
                  lang === 'ar'
                    ? 'تمت استعادة ألوان الباليتة الافتراضية.'
                    : 'Restored default palette colors.',
                );
              }
            }}
          />
          <select
            aria-label="Theme"
            value={theme}
            onChange={(e) => {
              setCustomAccent(null);
              setTheme(e.target.value as ThemeId);
            }}
            className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-white/50"
          >
            {THEMES.map((t) => (
              <option key={t.id} value={t.id} className="text-slate-900">
                {lang === 'ar' ? t.labelAr : t.labelEn}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setSeniorMode((s) => !s);
              showToast(
                lang === 'ar'
                  ? seniorMode
                    ? 'تم إيقاف وضع كبار السن.'
                    : 'تم تفعيل وضع كبار السن (خط أوضح).'
                  : seniorMode
                    ? 'Senior mode turned off.'
                    : 'Senior mode enabled (larger text).',
              );
            }}
            className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              seniorMode
                ? 'border-[var(--accent)] bg-[var(--accent)] text-slate-950'
                : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {copy.seniorMode}
          </button>
          <button
            type="button"
            onClick={handleToggleLang}
            className="whitespace-nowrap rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            {copy.langSwitch}
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="border-b border-[var(--border)] bg-[var(--surface)] lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-e">
          <button
            type="button"
            onClick={() => setScreen('welcome')}
            className="hidden w-full flex-col items-center border-b border-[var(--border)] bg-[#fdfaf3] px-4 py-4 text-center transition-opacity hover:opacity-95 lg:flex"
          >
            <img
              src={APP_LOGO_PATH}
              alt={copy.brand}
              className="h-44 w-44 rounded-2xl object-contain"
            />
            <span className="mt-1 text-xs font-semibold text-slate-600">{copy.branch}</span>
          </button>

          <nav className="flex gap-1 overflow-x-auto p-2.5 lg:flex-col lg:gap-1 lg:p-3" aria-label="Primary">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors lg:w-full ${
                    active
                      ? 'bg-[var(--primary)] text-white'
                      : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'admin' && !ownerUnlocked ? (
                    <Lock className="ms-auto h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                  ) : null}
                  {typeof item.count === 'number' && item.count > 0 ? (
                    <span
                      className={`font-mono-num ms-auto rounded-md px-1.5 py-0.5 text-xs font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      }`}
                    >
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 lg:p-6">
          <div className="mx-auto max-w-6xl">
            {screen === 'welcome' ? (
              <WelcomeScreen
                lang={lang}
                theme={theme}
                audioMode={audioMode}
                isMusicPlaying={isMusicPlaying}
                onSetAudio={handleSetAudioMode}
                onStartShopping={handleStartShopping}
                onHighlightZone={(key) => setMapSearch(key)}
                onAddToCart={(name, price) => handleAddItem(name, price, 'offer')}
              />
            ) : null}

            {screen === 'map' ? (
              <MapScreen
                lang={lang}
                notes={notes}
                searchKey={mapSearch}
                onSearchKeyChange={setMapSearch}
                onAddToCart={handleAddItem}
                onToast={showToast}
                onNavigate={setScreen}
              />
            ) : null}

            {screen === 'calc' ? (
              <BudgetScreen
                lang={lang}
                budget={budget}
                cart={cart}
                countConfirmed={countConfirmed}
                securityStatus={securityStatus}
                easAlertActive={easAlertActive}
                onConfirmChange={setCountConfirmed}
                onGentlePrompt={handleGentlePrompt}
                onToggleEasAlert={setEasAlertActive}
                onReportSilentAlert={handleReportSilentAlert}
                onBudgetChange={setBudget}
                onAddItem={handleAddItem}
                onUpdateQty={handleUpdateQty}
                onRemoveItem={handleRemoveItem}
                onClearCart={() => {
                  setCart([]);
                  setCountConfirmed(false);
                  setSecurityStatus('verified');
                  setEasAlertActive(false);
                  showToast(lang === 'ar' ? 'تم تفريغ العربة.' : 'Cart cleared.');
                }}
                onToast={showToast}
              />
            ) : null}

            {screen === 'notes' ? (
              <NotesScreen
                lang={lang}
                notes={notes}
                onAddNote={handleAddNote}
                onToggleNote={(id) =>
                  setNotes((prev) =>
                    prev.map((n) => (n.id === id ? { ...n, done: !n.done } : n)),
                  )
                }
                onRemoveNote={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
                onClearDone={() => setNotes((prev) => prev.filter((n) => !n.done))}
                onNavigate={setScreen}
              />
            ) : null}

            {screen === 'meals' ? (
              <MealsScreen
                lang={lang}
                theme={theme}
                onAddIngredientsToNotes={handleAddIngredientsToNotes}
                onAddMealToBudget={(title, price) => handleAddItem(title, price, 'manual')}
              />
            ) : null}

            {screen === 'scan' ? (
              <ScannerScreen
                lang={lang}
                dietFilter={dietFilter}
                selectedIndex={scannedIndex}
                cartCount={cartCount}
                cartTotal={cartTotal}
                onDietFilterChange={setDietFilter}
                onScanProduct={handleScanProduct}
                onRecordScan={() => setScanCount((c) => c + 1)}
                onAddScannedToCart={(name, price) => handleAddItem(name, price, 'scan')}
                onToast={showToast}
              />
            ) : null}

            {screen === 'frames' ? (
              <FramesScreen lang={lang} onToast={showToast} />
            ) : null}

            {screen === 'ai' ? (
              <AssistantScreen
                lang={lang}
                budget={budget}
                cart={cart}
                notes={notes}
                messages={messages}
                onMessagesChange={setMessages}
              />
            ) : null}

            {screen === 'loyalty' ? (
              <LoyaltyScreen
                lang={lang}
                points={points}
                scanCount={scanCount}
                challengeClaimed={challengeClaimed}
                cart={cart}
                countConfirmed={countConfirmed}
                securityStatus={securityStatus}
                easAlertActive={easAlertActive}
                onConfirmChange={setCountConfirmed}
                onGentlePrompt={handleGentlePrompt}
                onToggleEasAlert={setEasAlertActive}
                onReportSilentAlert={handleReportSilentAlert}
                onClaimChallenge={() => {
                  if (challengeClaimed) return;
                  setChallengeClaimed(true);
                  setPoints((p) => p + 50);
                  showToast(
                    lang === 'ar'
                      ? 'تمت إضافة 50 نقطة وتفعيل خصم 5%.'
                      : 'Added 50 points and activated 5% discount.',
                  );
                }}
                onToast={showToast}
              />
            ) : null}

            {screen === 'admin' ? (
              <AdminScreen
                lang={lang}
                theme={theme}
                unlocked={ownerUnlocked}
                silentAlerts={silentAlerts}
                onUpdateAlertStatus={handleUpdateAlertStatus}
                onClearAlerts={handleClearAlerts}
                onUnlockChange={setOwnerUnlocked}
                onAutoLockChange={setOwnerAutoLock}
                onBroadcastTheme={handleBroadcastTheme}
                onResetCartSession={handleResetCartSession}
                onToast={showToast}
              />
            ) : null}
          </div>
        </main>
      </div>

      {toastMsg ? (
        <div
          role="status"
          className={`fixed bottom-5 z-50 max-w-sm rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            lang === 'ar' ? 'left-5' : 'right-5'
          }`}
        >
          {toastMsg}
        </div>
      ) : null}
    </div>
  );
}

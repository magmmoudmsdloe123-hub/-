import {
  Headphones,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { APP_MUSIC_TITLE, AUDIO_MODES } from '../data/storeData';
import { AudioModeId, Lang } from '../types';

interface BackgroundMusicControlProps {
  lang: Lang;
  isPlaying: boolean;
  volume: number;
  audioMode: AudioModeId;
  onTogglePlay: () => void;
  onVolumeChange: (volume: number) => void;
  onSetAudioMode: (mode: AudioModeId) => void;
}

const audioIconMap: Record<AudioModeId, typeof Headphones> = {
  offers: Headphones,
  music: Music,
  bluetooth: Wifi,
  muted: VolumeX,
};

export function BackgroundMusicControl({
  lang,
  isPlaying,
  volume,
  audioMode,
  onTogglePlay,
  onVolumeChange,
  onSetAudioMode,
}: BackgroundMusicControlProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const isMuted = audioMode === 'muted' || volume === 0;
  const volumePercent = Math.round(volume * 100);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={lang === 'ar' ? 'التحكم في موسيقى التطبيق والصوت' : 'Background music controls'}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
          isPlaying && !isMuted
            ? 'border-emerald-300/60 bg-emerald-500/25 text-emerald-100 hover:bg-emerald-500/35'
            : isMuted
              ? 'border-white/20 bg-white/10 text-white/75 hover:bg-white/20'
              : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
        }`}
      >
        {isMuted ? (
          <VolumeX className="h-3.5 w-3.5 shrink-0" />
        ) : isPlaying ? (
          <Music className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>
          {lang === 'ar'
            ? isMuted
              ? 'صامت'
              : isPlaying
                ? 'موسيقى تعمل'
                : 'الموسيقى'
            : isMuted
              ? 'Muted'
              : isPlaying
                ? 'Playing'
                : 'Music'}
        </span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={lang === 'ar' ? 'إعدادات الموسيقى والصوت' : 'Music & audio settings'}
          className="fixed inset-x-3 top-16 z-50 mx-auto max-w-xs rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--text)] shadow-2xl sm:absolute sm:inset-x-auto sm:end-0 sm:top-[calc(100%+8px)] sm:mx-0 sm:w-72"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[var(--text)]">
                {lang === 'ar' ? 'موسيقى رحلة التسوق' : 'Shopping Soundtrack'}
              </h3>
              <p className="mt-0.5 truncate text-xs text-[var(--muted)]" dir="ltr">
                {APP_MUSIC_TITLE}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={
                lang === 'ar'
                  ? isPlaying
                    ? 'إيقاف الموسيقى مؤقتاً'
                    : 'تشغيل الموسيقى'
                  : isPlaying
                    ? 'Pause music'
                    : 'Play music'
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-white shadow-sm transition-colors hover:bg-[var(--primary-hover)]"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--muted)]">
                <span>
                  {lang === 'ar'
                    ? isPlaying
                      ? 'تعمل الآن (تكرار تلقائي)'
                      : isMuted
                        ? 'مكتوم'
                        : 'متوقفة مؤقتاً'
                    : isPlaying
                      ? 'Playing (auto-loop)'
                      : isMuted
                        ? 'Muted'
                        : 'Paused'}
                </span>
                <span className="font-mono-num">{volumePercent}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={volumePercent}
                onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                aria-label={lang === 'ar' ? 'مستوى الصوت' : 'Music volume'}
                className="mt-1.5 h-1.5 w-full cursor-pointer accent-[var(--primary)]"
              />
            </div>
          </div>

          <div className="mt-3">
            <div className="mb-1.5 text-[11px] font-semibold text-[var(--muted)]">
              {lang === 'ar' ? 'وضع الصوت' : 'Audio Mode'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {AUDIO_MODES.map((mode) => {
                const Icon = audioIconMap[mode.id];
                const active = audioMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onSetAudioMode(mode.id)}
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {lang === 'ar' ? mode.labelAr : mode.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

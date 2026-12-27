import { useEffect } from 'react';

const MAINTENANCE_POSTER_PATH =
  '/assets/aistudio/Gemini_Generated_Image_6a6f158e7467b0b5_b468a080.jpeg';

export function MaintenanceScreen() {
  useEffect(() => {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    const prevTitle = document.title;
    document.title = 'التطبيق متوقف مؤقتاً للتحديث';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  return (
    <div
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[linear-gradient(135deg,#0d3b3e_0%,#145c5e_50%,#0a2a2d_100%)] p-4 text-white"
    >
      <main className="w-full max-w-[480px] overflow-hidden rounded-3xl border border-white/15 bg-white/10 text-center shadow-[0_20px_50px_rgba(0,0,0,0.35)] backdrop-blur-md">
        <img
          src={MAINTENANCE_POSTER_PATH}
          alt="التطبيق متوقف مؤقتاً للتحديث"
          className="block h-auto w-full"
        />
        <footer className="bg-black/25 px-4 py-3.5 text-[13px] leading-relaxed text-slate-200">
          <div>جاري التحديث والتطوير — سنعود قريباً بتجربة أفضل</div>
          <div className="mt-1.5 inline-block rounded-xl bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-200">
            حقوق النشر © 2027 شركة Smartek / Mahmoud بالتعاون مع البنك الأهلي المصري
          </div>
        </footer>
      </main>
    </div>
  );
}

import { useState } from 'react';
import { Package } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function MediaImage({ src, alt, className = '', fallbackLabel }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[var(--surface-2)] text-[var(--muted)] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="h-7 w-7 opacity-60" />
        {fallbackLabel ? <span className="text-xs font-medium">{fallbackLabel}</span> : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

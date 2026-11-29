import { useState } from 'react';
import type { AspectRatioType } from '../types/archive.ts';

interface CoverArtworkProps {
  src: string;
  alt: string;
  aspect: AspectRatioType;
  accessionNumber: string;
  caption?: string;
  priority?: boolean;
}

const ASPECT_CLASS: Record<AspectRatioType, string> = {
  '4:3': 'aspect-[4/3]',
  '3:4': 'aspect-[3/4]',
  '1:1': 'aspect-square',
  '16:9': 'aspect-[16/9]',
};

export function CoverArtwork({
  src,
  alt,
  aspect,
  accessionNumber,
  caption,
  priority = false,
}: CoverArtworkProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="w-full overflow-hidden">
      <div
        className={`relative w-full overflow-hidden bg-[#EDEAE4] dark:bg-[#1D2026] ${ASPECT_CLASS[aspect]}`}
      >
        {!failed && src ? (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EFECE6] via-[#E5E0D6] to-[#D8D1C4] dark:from-[#1B1E24] dark:via-[#16181D] dark:to-[#111317]">
            <svg
              viewBox="0 0 120 120"
              className="w-20 h-20 text-[#1E3A5F]/40 dark:text-[#7CA6D8]/40 mb-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              aria-hidden="true"
            >
              <rect x="14" y="14" width="92" height="92" />
              <circle cx="60" cy="60" r="34" />
              <line x1="14" y1="60" x2="106" y2="60" />
              <line x1="60" y1="14" x2="60" y2="106" />
              <polygon points="60,26 94,60 60,94 26,60" />
            </svg>
            <span className="font-mono-tabular text-xs tracking-widest text-[#5C5852] dark:text-[#9E9A92]">
              {accessionNumber}
            </span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs font-editorial italic text-[#5C5852] dark:text-[#9E9A92]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

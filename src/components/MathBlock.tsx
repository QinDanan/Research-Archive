import { useMemo, useState } from 'react';
import katex from 'katex';
import { Check, Copy } from 'lucide-react';

interface MathBlockProps {
  latex: string;
  displayMode?: boolean;
  label?: string;
  explanation?: string;
  showCopy?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  compact?: boolean;
}

export function MathBlock({
  latex,
  displayMode = true,
  label,
  explanation,
  showCopy = false,
  copyLabel = 'Copy LaTeX',
  copiedLabel = 'Copied',
  compact = false,
}: MathBlockProps) {
  const [copied, setCopied] = useState(false);

  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        trust: false, // Strictly disallow unsafe macros like \href{javascript:...}
      });
    } catch {
      return '';
    }
  }, [latex, displayMode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(latex);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored gracefully
    }
  };

  if (compact) {
    return (
      <div
        className="overflow-x-auto py-2 px-3 bg-[#F4F2EE] dark:bg-[#14161A] border border-[#E6E3DC] dark:border-[#26292E] rounded-sm text-sm"
        aria-label="Mathematical equation preview"
      >
        {html ? (
          <div dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <code className="font-mono-tabular text-xs text-[#5C5852] dark:text-[#9E9A92]">{latex}</code>
        )}
      </div>
    );
  }

  return (
    <figure className="border-t border-b border-[#E6E3DC] dark:border-[#26292E] py-6 my-5">
      {(label || showCopy) && (
        <figcaption className="flex items-center justify-between gap-4 mb-4">
          {label ? (
            <span className="text-xs font-medium tracking-wide text-[#5C5852] dark:text-[#9E9A92]">
              {label}
            </span>
          ) : (
            <span />
          )}
          {showCopy && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`${copyLabel} ${label ?? ''}`.trim()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#7CA6D8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{copied ? copiedLabel : copyLabel}</span>
            </button>
          )}
        </figcaption>
      )}

      <div className="overflow-x-auto py-2 text-[#141413] dark:text-[#EFECE6]">
        {html ? (
          <div dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <pre className="font-mono-tabular text-sm">{latex}</pre>
        )}
      </div>

      {explanation && (
        <p className="mt-4 text-sm leading-relaxed text-[#5C5852] dark:text-[#9E9A92]">{explanation}</p>
      )}
    </figure>
  );
}

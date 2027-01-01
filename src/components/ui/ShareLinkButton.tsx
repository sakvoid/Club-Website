import React, { useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { buildShareUrl, copyTextToClipboard } from '../../lib/shareLinks';

interface ShareLinkButtonProps {
  path: string;
  label?: string;
  className?: string;
  onCopied?: (url: string) => void;
}

/**
 * Compact copy-deep-link button with instant hairline confirmation feedback.
 */
export const ShareLinkButton: React.FC<ShareLinkButtonProps> = ({
  path,
  label = 'Copy link',
  className = '',
  onCopied,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const url = buildShareUrl(path);
    await copyTextToClipboard(url);
    setCopied(true);
    onCopied?.(url);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      aria-label={copied ? 'Link copied to clipboard' : label}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border font-mono-tech text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] ${
        copied
          ? 'border-[var(--sx-foss)] text-[var(--sx-foss)] bg-[var(--sx-foss)]/10'
          : 'border-[var(--sx-border-strong)] text-[var(--sx-muted)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-fg)]'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};

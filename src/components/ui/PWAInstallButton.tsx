import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { PixelButton } from './PixelButton';

interface PWAInstallButtonProps {
  className?: string;
}

/**
 * In-app PWA install trigger matched to SCEPTIX's monochrome pixel-button language.
 * Hides automatically when already running in standalone installed mode.
 */
export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <PixelButton
        variant="secondary"
        size="sm"
        onClick={() => void install()}
        data-testid="pwa-install-btn"
        className={`font-mono-tech ${className}`}
      >
        <Download className="w-3.5 h-3.5 text-[var(--sx-foss)]" aria-hidden="true" />
        Install app
      </PixelButton>
    );
  }

  if (isIOS) {
    return (
      <>
        <PixelButton
          variant="secondary"
          size="sm"
          onClick={() => setShowIOSGuide(true)}
          data-testid="pwa-install-ios-btn"
          className={`font-mono-tech ${className}`}
        >
          <Download className="w-3.5 h-3.5 text-[var(--sx-foss)]" aria-hidden="true" />
          Install on iOS
        </PixelButton>

        {showIOSGuide &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Install SCEPTIX on iOS"
              className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4 sx-backdrop-in"
              onClick={() => setShowIOSGuide(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-sm border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] p-6 sx-modal-in"
              >
                <div aria-hidden="true" className="absolute top-0 inset-x-0 h-[2px] bg-[var(--sx-foss)]" />
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)]">
                      Offline App
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold tracking-[-0.03em]">
                      Install on iPhone / iPad
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    aria-label="Close install instructions"
                    className="w-8 h-8 border border-[var(--sx-border)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <ol className="mt-4 space-y-2 text-sm leading-[1.6] text-[var(--sx-fg-secondary)] font-mono-tech">
                  <li>01. Tap the <strong className="text-[var(--sx-fg)]">Share</strong> button in Safari.</li>
                  <li>02. Scroll down and select <strong className="text-[var(--sx-fg)]">Add to Home Screen</strong>.</li>
                  <li>03. Launch SCEPTIX offline anytime.</li>
                </ol>
                <div className="mt-6 flex justify-end">
                  <PixelButton variant="primary" size="sm" onClick={() => setShowIOSGuide(false)}>
                    Got it
                  </PixelButton>
                </div>
              </div>
            </div>,
            document.body,
          )}
      </>
    );
  }

  return null;
};

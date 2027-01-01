import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/usePWAInstall';

/**
 * Restrained hairline notice shown only when the browser goes offline.
 */
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className="fixed bottom-4 left-4 z-[65] flex items-center gap-2.5 border border-[var(--sx-foss)] bg-[var(--sx-bg)] px-3.5 py-2 font-mono-tech text-[11px] text-[var(--sx-fg)] shadow-lg sx-safe-bottom"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--sx-foss)] shrink-0" aria-hidden="true" />
      <span>Offline mode — serving cached archive</span>
    </div>
  );
};

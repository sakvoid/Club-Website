import { useCallback, useEffect, useState } from 'react';

export type MotionMode = 'auto' | 'reduced';

const STORAGE_KEY = 'sceptix-motion-mode';

export function loadMotionMode(): MotionMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'reduced' ? 'reduced' : 'auto';
  } catch {
    return 'auto';
  }
}

export function applyMotionMode(mode: MotionMode): void {
  if (typeof document !== 'undefined') {
    if (mode === 'reduced') {
      document.documentElement.dataset.motion = 'reduced';
    } else {
      delete document.documentElement.dataset.motion;
    }
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage access restrictions
    }
  }
}

export function useMotionMode() {
  const [motionMode, setMotionMode] = useState<MotionMode>(() => loadMotionMode());

  useEffect(() => {
    applyMotionMode(motionMode);
  }, [motionMode]);

  const toggleMotionMode = useCallback(() => {
    setMotionMode((prev) => (prev === 'auto' ? 'reduced' : 'auto'));
  }, []);

  return { motionMode, setMotionMode, toggleMotionMode };
}

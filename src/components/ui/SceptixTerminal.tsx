import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CornerDownLeft, Radio, Terminal as TerminalIcon, X } from 'lucide-react';
import { CLUB_INFO, getDomains, getEvents, getMembers, getProjects } from '../../lib/data';
import { loadSavedRsvps } from '../../lib/eventCalendar';
import {
  fetchLiveGitHubStats,
  formatGitHubStatsLines,
  loadLiveGitHubEnabled,
  persistLiveGitHubEnabled,
} from '../../lib/githubStats';
import {
  autocompleteShellInput,
  executeShellCommand,
  type ShellContext,
  type ShellLine,
} from '../../lib/sceptixShell';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useTheme } from '../layout/ThemeContext';
import { useRouter } from '../layout/RouterContext';
import { TerminalSnakeGame } from './TerminalSnakeGame';

interface SceptixTerminalProps {
  open: boolean;
  onClose: () => void;
  motionMode?: 'auto' | 'reduced';
  onToggleMotionMode?: () => void;
}

interface HistoryEntry {
  id: number;
  command?: string;
  lines: ShellLine[];
}

const HISTORY_STORAGE_KEY = 'sceptix-shell-history-v1';
const MAX_HISTORY = 40;

const QUICK_COMMANDS = [
  'neofetch',
  'banner sceptix',
  'roadmap',
  'matrix',
  'snake',
  'join',
  'fortune',
] as const;

function loadCommandHistory(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_HISTORY)
      : [];
  } catch {
    return [];
  }
}

function persistCommandHistory(entries: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY)),
    );
  } catch {
    // Ignore storage access restrictions
  }
}

const WELCOME_ENTRY: HistoryEntry = {
  id: 0,
  lines: [
    { text: 'SCEPTIX-SH v2.6 · Local Lore & Archive Console', tone: 'accent' },
    {
      text: 'Type `help` for commands, click any quick chip below, or press ` / Esc to detach.',
      tone: 'muted',
    },
  ],
};

/**
 * Hidden interactive lore shell overlay toggled by backtick (`), Command Palette,
 * keyboard shortcuts modal, or the subtle footer utility button.
 * Always renders a crisp high-contrast dark console surface for legibility in both themes.
 */
export const SceptixTerminal: React.FC<SceptixTerminalProps> = ({
  open,
  onClose,
  motionMode = 'auto',
  onToggleMotionMode,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { navigate } = useRouter();

  const [input, setInput] = useState('');
  const [entries, setEntries] = useState<HistoryEntry[]>([WELCOME_ENTRY]);
  const [cmdHistory, setCmdHistory] = useState<string[]>(() => loadCommandHistory());
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [announcement, setAnnouncement] = useState('');
  const [liveGitHubEnabled, setLiveGitHubEnabled] = useState<boolean>(() =>
    loadLiveGitHubEnabled(),
  );
  const [fetchingRepo, setFetchingRepo] = useState<string | null>(null);
  const [matrixOn, setMatrixOn] = useState(false);
  const [snakeOpen, setSnakeOpen] = useState(false);

  const entryIdRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const outputRef = useRef<HTMLDivElement | null>(null);
  const matrixCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useFocusTrap(open, panelRef, inputRef);

  const shellContext: ShellContext = useMemo(() => {
    const savedRsvpCount = open ? Object.keys(loadSavedRsvps()).length : 0;
    return {
      projects: getProjects(),
      events: getEvents(),
      members: getMembers(),
      domains: getDomains(),
      theme,
      savedRsvpCount,
      liveGitHubEnabled,
      clubName: CLUB_INFO.name,
      philosophy: CLUB_INFO.philosophy,
      institution: CLUB_INFO.institution,
    };
  }, [theme, open, liveGitHubEnabled]);

  useEffect(() => {
    persistLiveGitHubEnabled(liveGitHubEnabled);
    if (!liveGitHubEnabled) {
      abortRef.current?.abort();
      abortRef.current = null;
      setFetchingRepo(null);
    }
  }, [liveGitHubEnabled]);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      abortRef.current = null;
      setFetchingRepo(null);
      setSnakeOpen(false);
    }
  }, [open]);

  // Subtle live FOSS-green matrix rain backdrop behind terminal text when opted in
  useEffect(() => {
    if (!open || !matrixOn) return;
    const canvas = matrixCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motion === 'reduced';
    const chars = '01SCEPTIXFOSS<>{}[]#$';
    const fontSize = 13;

    const resize = () => {
      canvas.width = canvas.offsetWidth || 640;
      canvas.height = canvas.offsetHeight || 480;
    };
    resize();
    const cols = Math.max(8, Math.floor(canvas.width / fontSize));
    const drops = Array.from({ length: cols }, () => Math.random() * 24);

    const draw = () => {
      ctx.fillStyle = 'rgba(6, 8, 7, 0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(57, 211, 83, 0.42)';
      ctx.font = `${fontSize}px "IBM Plex Mono", monospace`;
      for (let i = 0; i < drops.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(ch, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.96) {
          drops[i] = 0;
        }
        drops[i] += 0.65;
      }
    };

    draw();
    if (reduced) return;
    const id = window.setInterval(draw, 55);
    window.addEventListener('resize', resize);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('resize', resize);
    };
  }, [open, matrixOn]);

  const appendEntry = (lines: ShellLine[], command?: string) => {
    const id = entryIdRef.current++;
    setEntries((prev) => [...prev, { id, command, lines }]);
  };

  const handleToggleLiveGitHub = () => {
    const next = !liveGitHubEnabled;
    setLiveGitHubEnabled(next);
    const msg = next
      ? 'Live GitHub API enabled. Run `stats hacktofuture` or click the stats chip.'
      : 'Live GitHub API disabled. Using local static archive only.';
    appendEntry([{ text: msg, tone: next ? 'accent' : 'muted' }]);
    setAnnouncement(msg);
  };

  const runLiveStatsFetch = async (repoPath: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setFetchingRepo(repoPath);

    const res = await fetchLiveGitHubStats(repoPath, { signal: controller.signal });
    if (abortRef.current !== controller) return;

    abortRef.current = null;
    setFetchingRepo(null);

    if (res.ok) {
      appendEntry(formatGitHubStatsLines(res.snapshot));
      setAnnouncement(
        `Loaded live GitHub stats for ${res.snapshot.repoPath}: ${res.snapshot.stars} stars, ${res.snapshot.contributors.length} top contributors.`,
      );
    } else {
      appendEntry([{ text: res.message, tone: 'warn' }]);
      setAnnouncement(res.message);
    }
  };

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const el = outputRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries, open]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const result = executeShellCommand(trimmed, shellContext);

    const nextHistory = [trimmed, ...cmdHistory.filter((item) => item !== trimmed)].slice(
      0,
      MAX_HISTORY,
    );
    setCmdHistory(nextHistory);
    persistCommandHistory(nextHistory);
    setHistoryCursor(-1);
    setInput('');

    if (result.clear) {
      setEntries([WELCOME_ENTRY]);
      setAnnouncement('Terminal output cleared.');
      return;
    }

    const id = entryIdRef.current++;
    setEntries((prev) => [...prev, { id, command: trimmed, lines: result.lines }]);
    setAnnouncement(
      result.lines.length > 0
        ? `Ran ${trimmed}. ${result.lines[0].text}`
        : `Ran ${trimmed}.`,
    );

    if (result.setTheme) {
      const origin = panelRef.current?.getBoundingClientRect();
      const point = origin
        ? { x: origin.left + origin.width / 2, y: origin.top + 32 }
        : { x: window.innerWidth / 2, y: 40 };
      if (result.setTheme === 'toggle' || result.setTheme !== theme) {
        toggleTheme(point);
      }
    }

    if (result.setLiveGitHub !== undefined) {
      const next =
        result.setLiveGitHub === 'toggle' ? !liveGitHubEnabled : result.setLiveGitHub;
      setLiveGitHubEnabled(next);
    }

    if (result.setMotion && onToggleMotionMode) {
      if (result.setMotion === 'toggle' || result.setMotion !== motionMode) {
        onToggleMotionMode();
      }
    }

    if (result.toggleMatrix) {
      setMatrixOn((prev) => !prev);
    }

    if (result.launchSnake) {
      setSnakeOpen(true);
    }

    if (result.fetchGitHubStats) {
      void runLiveStatsFetch(result.fetchGitHubStats);
    }

    if (result.navigate) {
      navigate(result.navigate);
    }

    if (result.close) {
      window.setTimeout(() => {
        onClose();
      }, result.navigate ? 140 : 120);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(input);
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      // Only autocomplete when there is text typed; empty input lets Tab cycle focus trap
      if (input.trim().length > 0) {
        e.preventDefault();
        const completed = autocompleteShellInput(input, shellContext);
        setInput(completed);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      if (cmdHistory.length === 0) return;
      e.preventDefault();
      const nextIdx = Math.min(cmdHistory.length - 1, historyCursor + 1);
      setHistoryCursor(nextIdx);
      setInput(cmdHistory[nextIdx]);
      return;
    }
    if (e.key === 'ArrowDown') {
      if (historyCursor < 0) return;
      e.preventDefault();
      const nextIdx = historyCursor - 1;
      setHistoryCursor(nextIdx);
      setInput(nextIdx < 0 ? '' : cmdHistory[nextIdx]);
      return;
    }
    if (e.key === '`') {
      e.preventDefault();
      onClose();
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sceptix-terminal-title"
      data-testid="sceptix-terminal"
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/84 sx-backdrop-in"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-3xl max-h-[88dvh] sm:max-h-[82vh] flex flex-col border border-[#39d353]/55 bg-[#060807] text-[#e7f0e9] shadow-2xl sx-modal-in overflow-hidden focus:outline-none"
      >
        {/* Optional Matrix Rain Backdrop Canvas */}
        {matrixOn && (
          <canvas
            ref={matrixCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-55 z-0"
          />
        )}

        {/* Top FOSS hairline accent */}
        <div aria-hidden="true" className="relative z-10 h-[2px] w-full bg-[#39d353] shrink-0" />

        {/* Title bar */}
        <div className="relative z-10 px-4 sm:px-5 py-3 border-b border-white/12 bg-[#0b0f0c]/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <TerminalIcon className="w-4 h-4 text-[#39d353] shrink-0" aria-hidden="true" />
            <h2
              id="sceptix-terminal-title"
              className="font-mono-tech text-xs sm:text-[13px] font-medium tracking-[0.06em] text-[#e7f0e9] truncate"
            >
              visitor@sceptix-sjec:~ $ sceptix-sh
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="terminal-live-toggle"
              aria-pressed={liveGitHubEnabled}
              aria-label={
                liveGitHubEnabled
                  ? 'Disable live GitHub API stats and return to static mode'
                  : 'Enable live GitHub API stats'
              }
              onClick={handleToggleLiveGitHub}
              className={`min-h-[32px] px-2.5 border font-mono-tech text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                liveGitHubEnabled
                  ? 'border-[#39d353] bg-[#39d353]/14 text-[#39d353]'
                  : 'border-white/20 text-white/55 hover:border-[#39d353]/70 hover:text-white/90'
              }`}
            >
              <Radio
                className={`w-3 h-3 shrink-0 ${fetchingRepo ? 'animate-pulse' : ''}`}
                aria-hidden="true"
              />
              <span>
                {liveGitHubEnabled
                  ? fetchingRepo
                    ? 'Syncing...'
                    : 'Live · GitHub'
                  : 'Local · Static'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close terminal"
              data-testid="terminal-close-btn"
              className="w-9 h-8 border border-white/20 text-white/80 inline-flex items-center justify-center hover:border-[#39d353] hover:text-[#39d353] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Clickable quick commands rail */}
        <div
          className="relative z-10 px-4 sm:px-5 py-2.5 border-b border-white/10 bg-[#080b09]/90 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
          role="group"
          aria-label="Quick terminal commands"
        >
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-white/40 shrink-0 pr-0.5">
            Run:
          </span>
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              data-testid={`terminal-chip-${cmd.replace(/\s+/g, '-')}`}
              onClick={() => {
                runCommand(cmd);
                inputRef.current?.focus();
              }}
              className="min-h-[30px] px-2 border border-white/16 hover:border-[#39d353] text-white/80 hover:text-[#39d353] bg-white/[0.03] font-mono-tech text-[10.5px] sm:text-[11px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {cmd}
            </button>
          ))}
          {liveGitHubEnabled && (
            <button
              type="button"
              data-testid="terminal-chip-stats-hacktofuture"
              onClick={() => {
                runCommand('stats hacktofuture');
                inputRef.current?.focus();
              }}
              className="min-h-[30px] px-2 border border-[#39d353]/65 bg-[#39d353]/12 text-[#39d353] hover:bg-[#39d353]/20 font-mono-tech text-[10.5px] sm:text-[11px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              stats hacktofuture
            </button>
          )}
        </div>

        {/* Scrollable console output log or embedded Snake game */}
        <div
          ref={outputRef}
          data-testid="terminal-output"
          className="relative z-10 flex-1 min-h-[260px] max-h-[54dvh] overflow-y-auto overflow-x-auto px-3.5 sm:px-5 py-4 font-mono-tech text-xs sm:text-[12.5px] leading-[1.68] space-y-4"
        >
          {snakeOpen ? (
            <TerminalSnakeGame
              onExit={(finalScore, hi) => {
                setSnakeOpen(false);
                appendEntry([
                  {
                    text: `SCEPTIX-SNAKE exited · score ${finalScore} · best ${hi}.`,
                    tone: 'accent',
                  },
                ]);
                window.setTimeout(() => inputRef.current?.focus(), 40);
              }}
            />
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="space-y-1">
              {entry.command && (
                <div className="flex items-center gap-2 text-[#e7f0e9]">
                  <span className="text-[#39d353] select-none shrink-0">$</span>
                  <span className="break-all">{entry.command}</span>
                </div>
              )}
              <div className="space-y-0.5 pl-0 sm:pl-4">
                {entry.lines.map((line, i) => {
                  const toneClass =
                    line.tone === 'accent'
                      ? 'text-[#39d353]'
                      : line.tone === 'warn'
                        ? 'text-[#f2c97d]'
                        : line.tone === 'muted'
                          ? 'text-white/55'
                          : 'text-[#dce7df]';

                  if (line.href) {
                    const isExternal = /^https:\/\//i.test(line.href);
                    if (isExternal) {
                      return (
                        <a
                          key={i}
                          href={line.href}
                          target="_blank"
                          rel="noreferrer"
                          className={`block w-full text-left whitespace-pre hover:underline underline-offset-4 cursor-pointer text-[9.5px] sm:text-[12.5px] leading-[1.45] ${toneClass}`}
                        >
                          {line.text}
                        </a>
                      );
                    }
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(line.href!);
                        }}
                        className={`block w-full text-left whitespace-pre-wrap break-words hover:underline underline-offset-4 cursor-pointer ${toneClass}`}
                      >
                        {line.text}
                      </button>
                    );
                  }
                  const isPreformatted =
                    entry.command?.trim().toLowerCase() === 'neofetch' ||
                    /[╔╗╚╝═─▁▂▃▄▅▆▇█░]/.test(line.text);
                  return (
                    <pre
                      key={i}
                      className={`font-mono-tech ${
                        isPreformatted
                          ? 'whitespace-pre text-[8.5px] sm:text-[12.5px] leading-[1.45]'
                          : 'whitespace-pre-wrap break-words'
                      } ${toneClass}`}
                    >
                      {line.text}
                    </pre>
                  );
                })}
              </div>
              </div>
            ))
          )}
        </div>

        {/* Accessible live announcement for screen readers */}
        <span className="sr-only" role="status" aria-live="polite">
          {announcement}
        </span>

        {/* Prompt input row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(input);
          }}
          className="relative z-10 px-4 sm:px-5 py-3 border-t border-white/14 bg-[#0b0f0c]/92 flex items-center gap-2.5 shrink-0"
        >
          <span className="font-mono-tech text-xs text-[#39d353] select-none shrink-0">
            sceptix$
          </span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="help, banner sceptix, snake, matrix, join..."
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            data-testid="terminal-input"
            aria-label="SCEPTIX terminal command input"
            className="flex-1 min-w-0 h-10 bg-transparent font-mono-tech text-xs sm:text-[13px] text-[#e7f0e9] placeholder:text-white/35 focus:outline-none"
          />
          <button
            type="submit"
            data-testid="terminal-run-btn"
            aria-label="Run command"
            className="min-h-[36px] px-3 border border-[#39d353]/65 bg-[#39d353] text-[#050505] hover:bg-[#5ce071] font-mono-tech text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <span className="hidden sm:inline">Run</span>
            <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </form>

        {/* Footer keyboard hints */}
        <div className="relative z-10 px-4 sm:px-5 py-2 border-t border-white/10 bg-[#070a08]/92 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-white/45 shrink-0">
          <div className="flex items-center gap-3">
            <span>↵ Execute</span>
            <span>Tab Complete</span>
            <span>↑↓ History</span>
          </div>
          <span>Esc or ` to detach</span>
        </div>
      </div>
    </div>,
    document.body,
  );
};

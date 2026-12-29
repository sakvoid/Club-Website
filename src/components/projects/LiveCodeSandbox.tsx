import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Play, RotateCcw, Terminal } from 'lucide-react';
import type { Project } from '../../lib/types';
import {
  buildSandboxSource,
  evaluateSandboxSource,
  SANDBOX_PRESETS,
  type SandboxPresetId,
} from '../../lib/codeSandbox';
import { PixelButton } from '../ui/PixelButton';

interface LiveCodeSandboxProps {
  project: Project;
  compact?: boolean;
}

/**
 * Interactive zero-eval Live Code Sandbox for SCEPTIX projects.
 * Edit the JSON manifest/pipeline/tokens directly, hit Run to simulate a deterministic
 * build report, and watch the live pixel-matrix preview respond to your config in real time.
 */
export const LiveCodeSandbox: React.FC<LiveCodeSandboxProps> = ({ project, compact = false }) => {
  const [preset, setPreset] = useState<SandboxPresetId>('manifest');
  const [source, setSource] = useState(() => buildSandboxSource(project, 'manifest'));
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [visibleLogs, setVisibleLogs] = useState<number>(99);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const next = buildSandboxSource(project, preset);
    setSource(next);
    setVisibleLogs(99);
  }, [project.id, preset]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const report = useMemo(() => evaluateSandboxSource(source, project), [source, project]);

  const handleRun = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setRunning(true);
    setVisibleLogs(1);
    let step = 1;
    timerRef.current = window.setInterval(() => {
      step += 1;
      setVisibleLogs(step);
      if (step >= report.logs.length) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setRunning(false);
      }
    }, 90);
  };

  const handleReset = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setRunning(false);
    setSource(buildSandboxSource(project, preset));
    setVisibleLogs(99);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  // Visual matrix preview driven directly by the edited sandbox config
  const cols = report.config.gridDensity;
  const rows = Math.max(4, Math.round(cols * 0.56));
  const seed = project.index.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const cellColor = (idx: number) => {
    const v = Math.sin((idx + seed) * 12.9898 + cols * 4.1) * 43758.5453;
    const n = v - Math.floor(v);
    if (report.config.accentMode === 'mono') {
      return n > 0.62 ? 'bg-[#f5f5f5]' : n > 0.3 ? 'bg-[#f5f5f5]/35' : 'bg-[#f5f5f5]/8';
    }
    if (report.config.accentMode === 'high-contrast') {
      return n > 0.58 ? 'bg-[#39d353]' : n > 0.24 ? 'bg-[#f5f5f5]' : 'bg-[#1a1f24]';
    }
    return n > 0.72 ? 'bg-[#39d353]' : n > 0.38 ? 'bg-[#39d353]/30' : 'bg-white/10';
  };

  const lines = source.split('\n');
  const activePreset = SANDBOX_PRESETS.find((p) => p.id === preset) ?? SANDBOX_PRESETS[0];

  return (
    <div
      data-testid="live-code-sandbox"
      className="border border-[var(--sx-border-strong)] bg-[#06090c] text-[#e5e7eb] overflow-hidden"
    >
      {/* Top IDE Tab Bar */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-white/12 bg-black/50 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {SANDBOX_PRESETS.map((p) => {
            const active = p.id === preset;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`min-h-[32px] px-2.5 font-mono-tech text-[10.5px] uppercase tracking-[0.1em] border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#39d353] bg-[#39d353]/15 text-[#39d353]'
                    : 'border-white/12 text-white/60 hover:text-white hover:border-white/30'
                }`}
              >
                {p.label}
              </button>
            );
          })}
          <span className="hidden md:inline pl-2 font-mono-tech text-[10.5px] text-white/40 truncate">
            {activePreset.filename}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy sandbox code"
            className="min-h-[32px] px-2.5 border border-white/15 font-mono-tech text-[10px] text-white/70 hover:text-white hover:border-[#39d353] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {copied ? <Check className="w-3 h-3 text-[#39d353]" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset sandbox code"
            className="min-h-[32px] px-2.5 border border-white/15 font-mono-tech text-[10px] text-white/70 hover:text-white hover:border-[#39d353] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
          <PixelButton
            variant="foss"
            size="sm"
            onClick={handleRun}
            data-testid="sandbox-run-btn"
            className="min-h-[32px] px-3 py-1 text-[11px]"
          >
            <Play className="w-3 h-3 fill-current" aria-hidden="true" />
            {running ? 'Running...' : 'Run'}
          </PixelButton>
        </div>
      </div>

      {/* Main Split Editor + Live Preview */}
      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'}`}>
        {/* Editable code pane */}
        <div
          className={`relative border-b border-white/12 ${
            compact ? '' : 'lg:col-span-7 lg:border-b-0 lg:border-r'
          }`}
        >
          <div className="flex max-h-[320px] sm:max-h-[360px] overflow-auto">
            <div
              aria-hidden="true"
              className="py-3.5 px-2.5 select-none text-right font-mono-tech text-[11px] leading-[1.6] text-white/25 bg-white/[0.02] border-r border-white/8 shrink-0"
            >
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              value={source}
              onChange={(e) => setSource(e.target.value)}
              spellCheck={false}
              aria-label={`Live JSON sandbox editor for ${project.name}`}
              data-testid="sandbox-editor"
              className="w-full min-h-[240px] sm:min-h-[290px] p-3.5 bg-transparent font-mono-tech text-[11.5px] leading-[1.6] text-[#d6ffe0] focus:outline-none resize-none whitespace-pre"
            />
          </div>
        </div>

        {/* Live Matrix Output + Terminal Diagnostics */}
        <div className={`flex flex-col ${compact ? '' : 'lg:col-span-5'}`}>
          {/* Live pixel preview generated from config */}
          <div className="p-4 border-b border-white/12 bg-black/35 flex flex-col gap-3">
            <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.14em]">
              <span className="text-[#39d353]">Live Output Matrix</span>
              <span className="text-white/50">
                {cols}×{rows} · {report.config.accentMode}
              </span>
            </div>
            <div
              aria-hidden="true"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              className="grid gap-[3px] p-2 border border-white/10 bg-[#050608]"
            >
              {Array.from({ length: cols * rows }).map((_, idx) => (
                <span
                  key={idx}
                  className={`aspect-square transition-colors duration-300 ${cellColor(idx)}`}
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono-tech text-[10px]">
              <div className="p-2 border border-white/10 bg-white/[0.02]">
                <span className="text-white/45 block">SCORE</span>
                <span
                  data-testid="sandbox-score"
                  className={`text-sm font-semibold ${
                    report.ok ? 'text-[#39d353]' : 'text-red-400'
                  }`}
                >
                  {report.metrics.readinessScore}/100
                </span>
              </div>
              <div className="p-2 border border-white/10 bg-white/[0.02]">
                <span className="text-white/45 block">BUNDLE</span>
                <span className="text-sm font-semibold text-white">
                  ~{report.metrics.estimatedKb}kB
                </span>
              </div>
              <div className="p-2 border border-white/10 bg-white/[0.02]">
                <span className="text-white/45 block">A11Y</span>
                <span className="text-sm font-semibold text-white">
                  {report.config.accessibility.replace('WCAG-', '')}
                </span>
              </div>
            </div>
          </div>

          {/* Terminal stdout log */}
          <div className="p-3.5 sm:p-4 flex-1 font-mono-tech text-[11px] leading-[1.6] space-y-1 max-h-[170px] overflow-y-auto">
            <div className="flex items-center gap-1.5 text-white/40 text-[10px] uppercase tracking-[0.14em] mb-1.5">
              <Terminal className="w-3 h-3" aria-hidden="true" />
              Simulation Output
            </div>
            {report.logs.slice(0, visibleLogs).map((log, i) => (
              <div
                key={`${i}-${log.text}`}
                className={
                  log.level === 'ok'
                    ? 'text-[#39d353]'
                    : log.level === 'warn'
                      ? 'text-amber-300'
                      : log.level === 'err'
                        ? 'text-red-400'
                        : 'text-white/65'
                }
              >
                {log.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

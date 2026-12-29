import type { Project } from './types';

export type SandboxPresetId = 'manifest' | 'pipeline' | 'tokens';

export interface SandboxConfig {
  name: string;
  repoName: string;
  category: string;
  year: number;
  status: string;
  license: string;
  accentMode: 'foss' | 'mono' | 'high-contrast';
  gridDensity: number;
  accessibility: 'WCAG-AA' | 'WCAG-AAA';
  mobileParity: boolean;
  openSource: boolean;
  stack: string[];
}

export interface SandboxRunReport {
  ok: boolean;
  warnings: string[];
  errors: string[];
  logs: { level: 'info' | 'ok' | 'warn' | 'err'; text: string }[];
  metrics: {
    estimatedKb: number;
    readinessScore: number;
    stackCount: number;
    gridCells: number;
  };
  config: SandboxConfig;
}

export interface SandboxPreset {
  id: SandboxPresetId;
  label: string;
  filename: string;
  description: string;
}

export const SANDBOX_PRESETS: SandboxPreset[] = [
  {
    id: 'manifest',
    label: 'Manifest',
    filename: 'sceptix.config.json',
    description: 'Project metadata, license, stack & accessibility targets',
  },
  {
    id: 'pipeline',
    label: 'Pipeline',
    filename: 'build.pipeline.json',
    description: 'Grid density, accent palette & responsive launch profile',
  },
  {
    id: 'tokens',
    label: 'Tokens',
    filename: 'theme.tokens.json',
    description: 'Interactive visual matrix controls driving the live preview',
  },
];

/**
 * Generates clean, editable JSON presets without any unsafe eval execution.
 */
export function buildSandboxSource(project: Project, preset: SandboxPresetId): string {
  const base: SandboxConfig = {
    name: project.name,
    repoName: project.repoName,
    category: project.category,
    year: Number(project.year) || 2026,
    status: project.status,
    license: project.license || 'MIT',
    accentMode: 'foss',
    gridDensity: preset === 'tokens' ? 14 : preset === 'pipeline' ? 12 : 10,
    accessibility: 'WCAG-AA',
    mobileParity: true,
    openSource: true,
    stack: project.stack.slice(0, 6),
  };

  if (preset === 'pipeline') {
    return JSON.stringify(
      {
        name: base.name,
        repoName: base.repoName,
        category: base.category,
        year: base.year,
        status: base.status,
        license: base.license,
        stack: base.stack,
        accentMode: base.accentMode,
        gridDensity: base.gridDensity,
        accessibility: 'WCAG-AAA',
        mobileParity: true,
        openSource: true,
      },
      null,
      2,
    );
  }

  if (preset === 'tokens') {
    return JSON.stringify(
      {
        name: base.name,
        repoName: base.repoName,
        accentMode: 'foss',
        gridDensity: 14,
        accessibility: 'WCAG-AA',
        mobileParity: true,
        openSource: true,
        stack: base.stack,
      },
      null,
      2,
    );
  }

  return JSON.stringify(base, null, 2);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Safely parses user-edited JSON config and computes deterministic simulation diagnostics.
 * Never uses eval() or dynamic code execution.
 */
export function evaluateSandboxSource(
  rawSource: string,
  fallbackProject: Project,
): SandboxRunReport {
  const fallbackConfig: SandboxConfig = {
    name: fallbackProject.name,
    repoName: fallbackProject.repoName,
    category: fallbackProject.category,
    year: Number(fallbackProject.year) || 2026,
    status: fallbackProject.status,
    license: fallbackProject.license || 'MIT',
    accentMode: 'foss',
    gridDensity: 10,
    accessibility: 'WCAG-AA',
    mobileParity: true,
    openSource: true,
    stack: fallbackProject.stack,
  };

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawSource);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return {
      ok: false,
      warnings: [],
      errors: [`Syntax error: ${message}`],
      logs: [
        { level: 'info', text: `$ sceptix check ${fallbackProject.repoName}` },
        { level: 'err', text: `✕ Parse failed — ${message}` },
        { level: 'info', text: 'Tip: check quotes, commas, and closing braces.' },
      ],
      metrics: {
        estimatedKb: 0,
        readinessScore: 0,
        stackCount: 0,
        gridCells: 0,
      },
      config: fallbackConfig,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      warnings: [],
      errors: ['Root config must be a JSON object ({ ... }).'],
      logs: [
        { level: 'info', text: `$ sceptix check ${fallbackProject.repoName}` },
        { level: 'err', text: '✕ Root config must be a JSON object.' },
      ],
      metrics: { estimatedKb: 0, readinessScore: 0, stackCount: 0, gridCells: 0 },
      config: fallbackConfig,
    };
  }

  const obj = parsed as Record<string, unknown>;
  const errors: string[] = [];
  const warnings: string[] = [];
  const logs: SandboxRunReport['logs'] = [
    { level: 'info', text: `$ sceptix sandbox run --project ${fallbackProject.repoName}` },
  ];

  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : fallbackConfig.name;
  const repoName =
    typeof obj.repoName === 'string' && obj.repoName.trim()
      ? obj.repoName.trim()
      : fallbackConfig.repoName;
  const category =
    typeof obj.category === 'string' && obj.category.trim()
      ? obj.category.trim()
      : fallbackConfig.category;
  const year =
    typeof obj.year === 'number' && Number.isFinite(obj.year)
      ? Math.round(obj.year)
      : fallbackConfig.year;
  const status =
    typeof obj.status === 'string' && obj.status.trim() ? obj.status.trim() : fallbackConfig.status;
  const license =
    typeof obj.license === 'string' && obj.license.trim()
      ? obj.license.trim()
      : fallbackConfig.license;

  const accentRaw = obj.accentMode;
  const accentMode: SandboxConfig['accentMode'] =
    accentRaw === 'mono' || accentRaw === 'high-contrast' || accentRaw === 'foss'
      ? accentRaw
      : 'foss';
  if (accentRaw !== undefined && accentRaw !== accentMode) {
    warnings.push(`Unknown accentMode "${String(accentRaw)}"; defaulted to "foss".`);
  }

  const densityRaw = typeof obj.gridDensity === 'number' && Number.isFinite(obj.gridDensity)
    ? obj.gridDensity
    : fallbackConfig.gridDensity;
  const gridDensity = clamp(Math.round(densityRaw), 6, 20);
  if (densityRaw !== gridDensity) {
    warnings.push(`gridDensity clamped to ${gridDensity} (range 6–20).`);
  }

  const a11yRaw = obj.accessibility;
  const accessibility: SandboxConfig['accessibility'] =
    a11yRaw === 'WCAG-AAA' ? 'WCAG-AAA' : 'WCAG-AA';

  const mobileParity = typeof obj.mobileParity === 'boolean' ? obj.mobileParity : true;
  const openSource = typeof obj.openSource === 'boolean' ? obj.openSource : true;

  let stack = fallbackConfig.stack;
  if (Array.isArray(obj.stack)) {
    stack = obj.stack
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim())
      .slice(0, 10);
    if (stack.length === 0) {
      errors.push('stack array cannot be empty.');
    }
  }

  if (!openSource) {
    warnings.push('openSource is false — SCEPTIX archive recommends OSI-approved licenses.');
  }
  if (!mobileParity) {
    warnings.push('mobileParity disabled — responsive layouts may degrade on 390px viewports.');
  }

  const estimatedKb = Math.round(28 + stack.length * 14.5 + gridDensity * 1.8);
  let readiness = 76;
  if (accessibility === 'WCAG-AAA') readiness += 10;
  else readiness += 6;
  if (mobileParity) readiness += 8;
  if (openSource) readiness += 6;
  if (errors.length > 0) readiness = Math.max(20, readiness - 35);
  readiness = clamp(readiness - warnings.length * 4, 0, 100);

  logs.push({ level: 'ok', text: `✓ Validated manifest for "${name}" (${license})` });
  logs.push({
    level: 'info',
    text: `  Stack (${stack.length}): ${stack.join(' · ') || 'none'}`,
  });
  logs.push({
    level: 'info',
    text: `  Visual grid: ${gridDensity}×${Math.round(gridDensity * 0.6)} (${accentMode})`,
  });

  for (const warn of warnings) {
    logs.push({ level: 'warn', text: `! ${warn}` });
  }
  for (const err of errors) {
    logs.push({ level: 'err', text: `✕ ${err}` });
  }

  if (errors.length === 0) {
    logs.push({
      level: 'ok',
      text: `✓ Simulation ready · ~${estimatedKb} kB gzip · score ${readiness}/100`,
    });
  }

  return {
    ok: errors.length === 0,
    warnings,
    errors,
    logs,
    metrics: {
      estimatedKb,
      readinessScore: readiness,
      stackCount: stack.length,
      gridCells: gridDensity * Math.round(gridDensity * 0.6),
    },
    config: {
      name,
      repoName,
      category,
      year,
      status,
      license,
      accentMode,
      gridDensity,
      accessibility,
      mobileParity,
      openSource,
      stack,
    },
  };
}

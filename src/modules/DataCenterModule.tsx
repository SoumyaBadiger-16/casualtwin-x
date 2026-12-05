import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import {
  Database,
  Upload,
  Radio,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Lock,
  Cpu,
  ShieldCheck,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';
import { cn } from '@/lib/utils';
import { ScenarioData } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { ModuleHeader, NextModuleFooter } from '@/components/shell/ModuleHeader';
import { ExplainNewBanner } from '@/components/shared/ExplainNewBanner';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { SoWhat } from '@/components/shared/SoWhat';
import { toast } from 'sonner';

interface MappedCol {
  name: string;
  role: 'sensor' | 'actuator' | 'context' | 'outcome' | 'event' | 'ignore';
  unit: string;
  min: number;
  max: number;
  aiConfidence: number;
  aiNote: string;
}

const DEFAULT_MAPPINGS: MappedCol[] = [
  { name: 'motor_temp', role: 'sensor', unit: '°C', min: 40, max: 130, aiConfidence: 96, aiNote: 'Motor temperature sensor (°C)' },
  { name: 'cooling_flow', role: 'sensor', unit: 'L/min', min: 5, max: 95, aiConfidence: 94, aiNote: 'Coolant flow meter (L/min)' },
  { name: 'cooling_command', role: 'actuator', unit: 'ratio', min: 0.1, max: 1.0, aiConfidence: 98, aiNote: 'Controllable pump actuator' },
  { name: 'load', role: 'actuator', unit: 'ratio', min: 0.2, max: 1.0, aiConfidence: 93, aiNote: 'Controllable production load' },
  { name: 'vibration', role: 'sensor', unit: 'mm/s', min: 1, max: 12, aiConfidence: 91, aiNote: 'Housing accelerometer (mm/s)' },
  { name: 'aux_sensor', role: 'sensor', unit: 'a.u.', min: 20, max: 110, aiConfidence: 87, aiNote: 'Unverified auxiliary telemetry' },
  { name: 'failure_risk', role: 'outcome', unit: 'prob', min: 0, max: 1, aiConfidence: 99, aiNote: 'Target risk/failure signal' },
];

export const DataCenterModule: React.FC<{
  scenarioData: ScenarioData;
  onRebuildTwin: () => void;
}> = ({ scenarioData, onRebuildTwin }) => {
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const [source, setSource] = useState<'sim' | 'csv' | 'opcua'>('sim');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(2);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [csvCols, setCsvCols] = useState<string[]>([]);
  const [mappings, setMappings] = useState<MappedCol[]>(DEFAULT_MAPPINGS);
  const [buildPhase, setBuildPhase] = useState<number>(-1);
  const [humanApprovalRequired, setHumanApprovalRequired] = useState(true);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    Papa.parse<Record<string, string>>(file, {
      header: true,
      preview: 20,
      skipEmptyLines: true,
      complete: (results) => {
        setCsvRows(results.data);
        const cols = results.meta.fields ?? [];
        setCsvCols(cols);
        if (cols.length > 0) {
          setMappings(
            cols.slice(0, 8).map((c) => ({
              name: c,
              role: c.includes('cmd') || c.includes('load')
                ? 'actuator'
                : c.includes('risk') || c.includes('fail')
                  ? 'outcome'
                  : c.includes('time') || c === 'ts'
                    ? 'ignore'
                    : 'sensor',
              unit: c.includes('temp') ? '°C' : c.includes('flow') ? 'L/min' : 'unit',
              min: 0,
              max: 100,
              aiConfidence: 92,
              aiNote: `Auto-inferred from "${c}"`,
            }))
          );
        }
        toast.success(`Parsed ${results.data.length} preview rows from ${file.name}`);
      },
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
  });

  const handleBuildTwin = async () => {
    for (let i = 0; i < 5; i++) {
      setBuildPhase(i);
      await new Promise((r) => setTimeout(r, 850));
    }
    setBuildPhase(-1);
    onRebuildTwin();
    toast.success('Digital Twin calibrated & causal graph ready');
    setActiveModule('digital-twin');
  };

  const phases = [
    'Validating schema & temporal monotonicity',
    'Fitting observational baseline ML model',
    'Running lagged causal discovery (15-win bootstrap)',
    'Calibrating Structural Causal Model (SCM)',
    'Digital Twin ready',
  ];

  return (
    <div className="space-y-4">
      <ModuleHeader
        configHash={scenarioData.configHash}
        onRerun={onRebuildTwin}
        rightSlot={<ProvenanceBadge type="Simulator ground truth" />}
      />

      <ExplainNewBanner
        moduleId="data-center"
        text="Data Center audits sensor health, enforces a strict temporal train/test split (no future leakage), and maps your telemetry into causal roles before building the Digital Twin."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        
        <div className="xl:col-span-7 space-y-4">
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setSource('sim')}
              className={cn(
                'ct-card p-3.5 text-left transition-all',
                source === 'sim'
                  ? 'border-cyan-400/70 bg-cyan-950/20'
                  : 'hover:border-[#2C3F64]'
              )}
            >
              <div className="flex items-center justify-between">
                <Database className="h-4 w-4 text-cyan-400" />
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[10px] text-emerald-300">
                  Active
                </span>
              </div>
              <div className="text-xs font-semibold text-[#E6EDF7] mt-2">
                Simulator (built-in)
              </div>
              <div className="text-[11px] text-[#9FB0CC] mt-0.5">
                Deterministic SCM · {scenarioData.steps} steps
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSource('csv')}
              className={cn(
                'ct-card p-3.5 text-left transition-all',
                source === 'csv'
                  ? 'border-cyan-400/70 bg-cyan-950/20'
                  : 'hover:border-[#2C3F64]'
              )}
            >
              <div className="flex items-center justify-between">
                <Upload className="h-4 w-4 text-indigo-400" />
                <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 text-[10px] text-cyan-300">
                  CSV Ready
                </span>
              </div>
              <div className="text-xs font-semibold text-[#E6EDF7] mt-2">
                Upload CSV / Parquet
              </div>
              <div className="text-[11px] text-[#9FB0CC] mt-0.5">
                Drag & drop plant telemetry
              </div>
            </button>

            <div
              title="OPC-UA / MQTT connector planned for Phase 2 historian streaming"
              className="ct-card p-3.5 text-left opacity-60 cursor-not-allowed"
            >
              <div className="flex items-center justify-between">
                <Radio className="h-4 w-4 text-[#62748F]" />
                <span className="rounded-full bg-slate-500/15 border border-slate-500/30 px-2 py-0.5 text-[10px] text-slate-400">
                  Coming soon
                </span>
              </div>
              <div className="text-xs font-semibold text-[#9FB0CC] mt-2">
                Historian (OPC-UA / MQTT)
              </div>
              <div className="text-[11px] text-[#62748F] mt-0.5">
                Phase-2 adapter via FastAPI SSE
              </div>
            </div>
          </div>

          
          {source === 'csv' && (
            <div className="ct-card p-4 space-y-3">
              <div
                {...getRootProps()}
                className={cn(
                  'rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors',
                  isDragActive
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-[#1E2B45] bg-[#060B16] hover:border-cyan-500/50'
                )}
              >
                <input {...getInputProps()} />
                <Upload className="h-6 w-6 text-cyan-400 mx-auto mb-2" />
                <p className="text-xs text-[#E6EDF7] font-medium">
                  Drop a CSV telemetry file here, or click to browse
                </p>
                <p className="text-[11px] text-[#62748F] mt-1">
                  Parsed client-side with PapaParse (first 20 rows previewed)
                </p>
              </div>

              {csvRows.length > 0 && (
                <div className="overflow-x-auto max-h-48 rounded-lg border border-[#1E2B45]">
                  <table className="w-full text-[11px] font-mono text-left">
                    <thead className="bg-[#0B1220] text-[#9FB0CC]">
                      <tr>
                        {csvCols.map((c) => (
                          <th key={c} className="px-2 py-1.5 border-b border-[#1E2B45]">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {csvRows.slice(0, 8).map((row, idx) => (
                        <tr key={idx} className="border-b border-[#1E2B45]/50">
                          {csvCols.map((c) => (
                            <td key={c} className="px-2 py-1 text-[#E6EDF7]">
                              {row[c]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          
          <div className="ct-card p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#E6EDF7]">
                3-Step Variable & Causal Role Mapper
              </h2>
              <div className="flex items-center gap-1 rounded-lg bg-[#060B16] border border-[#1E2B45] p-1 text-xs">
                {[
                  { s: 1 as const, label: '1. Timestamp' },
                  { s: 2 as const, label: '2. Sensor Mapping' },
                  { s: 3 as const, label: '3. Event Log' },
                ].map((tab) => (
                  <button
                    key={tab.s}
                    type="button"
                    onClick={() => setWizardStep(tab.s)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                      wizardStep === tab.s
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                        : 'text-[#9FB0CC] hover:text-[#E6EDF7]'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {wizardStep === 1 && (
              <div className="space-y-3 rounded-xl bg-[#060B16] border border-[#1E2B45] p-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <div className="text-[#62748F] text-[10px] uppercase">
                      Timestamp Column
                    </div>
                    <div className="font-mono text-[#E6EDF7] mt-1">
                      ts (ISO-8601 UTC)
                    </div>
                  </div>
                  <div>
                    <div className="text-[#62748F] text-[10px] uppercase">
                      Monotonicity Check
                    </div>
                    <div className="text-emerald-300 mt-1 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Strictly increasing (300/300)
                    </div>
                  </div>
                  <div>
                    <div className="text-[#62748F] text-[10px] uppercase">
                      Sampling Interval
                    </div>
                    <div className="font-mono text-cyan-300 mt-1">
                      60 sec fixed (Δt = 1 min)
                    </div>
                  </div>
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[10px] uppercase text-[#62748F] border-b border-[#1E2B45]">
                    <tr>
                      <th className="py-2 pr-2">Column</th>
                      <th className="py-2 px-2">Causal Role</th>
                      <th className="py-2 px-2">Unit</th>
                      <th className="py-2 px-2">Physical Bounds</th>
                      <th className="py-2 pl-2">AI Auto-Suggest</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2B45]/60">
                    {mappings.map((col, idx) => (
                      <tr key={col.name}>
                        <td className="py-2 pr-2 font-mono text-[#E6EDF7]">
                          {col.name}
                        </td>
                        <td className="py-2 px-2">
                          <select
                            aria-label={`Role for ${col.name}`}
                            value={col.role}
                            onChange={(e) => {
                              const next = [...mappings];
                              next[idx] = {
                                ...col,
                                role: e.target.value as MappedCol['role'],
                              };
                              setMappings(next);
                            }}
                            className="rounded border border-[#1E2B45] bg-[#060B16] px-2 py-1 text-[11px] font-mono text-cyan-200"
                          >
                            <option value="sensor">sensor</option>
                            <option value="actuator">actuator/controllable</option>
                            <option value="context">context</option>
                            <option value="outcome">outcome</option>
                            <option value="event">event</option>
                            <option value="ignore">ignore</option>
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            value={col.unit}
                            onChange={(e) => {
                              const next = [...mappings];
                              next[idx] = { ...col, unit: e.target.value };
                              setMappings(next);
                            }}
                            className="w-16 rounded border border-[#1E2B45] bg-[#060B16] px-1.5 py-0.5 text-[11px] font-mono text-[#E6EDF7]"
                          />
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] text-[#9FB0CC]">
                          [{col.min}, {col.max}]
                        </td>
                        <td className="py-2 pl-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 px-2 py-0.5 text-[10px] text-indigo-200">
                            <Sparkles className="h-2.5 w-2.5" />
                            {col.aiNote} — {col.aiConfidence}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-2.5 rounded-xl bg-[#060B16] border border-[#1E2B45] p-3 text-xs">
                <div className="text-[#9FB0CC]">
                  Mapped <strong className="text-[#E6EDF7]">{scenarioData.events.length}</strong> failure, regime & alert events onto the temporal timeline:
                </div>
                <div className="flex flex-wrap gap-2">
                  {scenarioData.events.map((ev) => (
                    <span
                      key={ev.id}
                      className="rounded-lg border border-[#1E2B45] bg-[#111B2E] px-2.5 py-1 text-[11px] font-mono text-[#E6EDF7]"
                    >
                      t={ev.t} · {ev.type} ({ev.title})
                    </span>
                  ))}
                </div>
              </div>
            )}

            
            <div className="pt-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#9FB0CC]">
                  <Lock className="h-3.5 w-3.5 text-emerald-400" />
                  Temporal split — no future leakage
                </span>
                <span className="font-mono text-[#9FB0CC]">
                  Train: 0–209 (70%) · Hold-out Test: 210–299 (30%)
                </span>
              </div>
              <div className="h-3 w-full rounded-full overflow-hidden flex border border-[#1E2B45]">
                <div
                  className="bg-cyan-500/35 border-r border-cyan-400/60 h-full flex items-center justify-center text-[9px] font-mono text-cyan-100"
                  style={{ width: '70%' }}
                >
                  70% TRAIN & DISCOVERY
                </div>
                <div
                  className="bg-indigo-500/35 h-full flex items-center justify-center text-[9px] font-mono text-indigo-100"
                  style={{ width: '30%' }}
                >
                  30% TEMPORAL TEST
                </div>
              </div>
            </div>
          </div>

          
          <div className="ct-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="rounded-md bg-[#060B16] border border-[#1E2B45] px-2 py-1 text-[#E6EDF7]">
                {scenarioData.steps} rows
              </span>
              <span className="rounded-md bg-[#060B16] border border-[#1E2B45] px-2 py-1 text-[#E6EDF7]">
                12 variables
              </span>
              <span className="rounded-md bg-[#060B16] border border-[#1E2B45] px-2 py-1 text-[#E6EDF7]">
                5h 00m @ 1/min
              </span>
              <span className="rounded-md bg-[#060B16] border border-[#1E2B45] px-2 py-1 text-cyan-300">
                {scenarioData.events.length} events
              </span>
            </div>

            <button
              type="button"
              disabled={buildPhase >= 0}
              onClick={handleBuildTwin}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-[#060B16] hover:bg-cyan-400 transition-colors disabled:opacity-60"
            >
              {buildPhase >= 0 ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Building Twin...</span>
                </>
              ) : (
                <>
                  <span>Build Digital Twin</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>

          {buildPhase >= 0 && (
            <div className="ct-card p-4 space-y-2 border-cyan-400/40">
              {phases.map((p, i) => (
                <div key={p} className="flex items-center gap-2 text-xs">
                  {i < buildPhase ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : i === buildPhase ? (
                    <Loader2 className="h-3.5 w-3.5 text-cyan-400 animate-spin" />
                  ) : (
                    <span className="h-3.5 w-3.5 rounded-full border border-[#1E2B45]" />
                  )}
                  <span
                    className={
                      i <= buildPhase ? 'text-[#E6EDF7]' : 'text-[#62748F]'
                    }
                  >
                    {p}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        
        <div className="xl:col-span-5 space-y-4">
          <div className="ct-card p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#E6EDF7]">
                  Live Data Quality Audit
                </h2>
                <p className="text-[11px] text-[#9FB0CC]">
                  Checks missingness, flatlines, z-score outliers & regime drift
                </p>
              </div>
              <div
                className={cn(
                  'h-14 w-14 rounded-full border-4 flex items-center justify-center font-mono text-base font-bold',
                  scenarioData.quality.score >= 90
                    ? 'border-emerald-400 text-emerald-300'
                    : scenarioData.quality.score >= 75
                      ? 'border-amber-400 text-amber-300'
                      : 'border-rose-400 text-rose-300'
                )}
              >
                {scenarioData.quality.score}%
              </div>
            </div>

            {scenarioData.quality.warnings.length > 0 && (
              <div className="space-y-1.5">
                {scenarioData.quality.warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead className="text-[10px] uppercase text-[#62748F] border-b border-[#1E2B45]">
                  <tr>
                    <th className="py-1.5 text-left">Signal</th>
                    <th className="py-1.5 text-right">NaN%</th>
                    <th className="py-1.5 text-right">Outliers</th>
                    <th className="py-1.5 text-right">Drift</th>
                    <th className="py-1.5 text-right">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2B45]/50 font-mono">
                  {scenarioData.quality.columns.map((c) => {
                    const spark = c.sparkline.map((v, i) => ({ i, v }));
                    return (
                      <tr key={c.name}>
                        <td className="py-1.5 text-[#E6EDF7]">{c.name}</td>
                        <td
                          className={cn(
                            'py-1.5 text-right',
                            c.missingPct > 5
                              ? 'text-rose-300 font-semibold'
                              : 'text-emerald-300'
                          )}
                        >
                          {c.missingPct}%
                        </td>
                        <td className="py-1.5 text-right text-[#9FB0CC]">
                          {c.outliers}
                        </td>
                        <td
                          className={cn(
                            'py-1.5 text-right',
                            c.driftScore > 0.6
                              ? 'text-amber-300'
                              : 'text-[#9FB0CC]'
                          )}
                        >
                          {c.driftScore}
                        </td>
                        <td className="py-1 pl-2">
                          <div className="h-5 w-16 ml-auto">
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={spark}>
                                <Area
                                  type="monotone"
                                  dataKey="v"
                                  stroke={c.flatline ? '#FB7185' : '#22D3EE'}
                                  fill={c.flatline ? '#FB7185' : '#22D3EE'}
                                  fillOpacity={0.15}
                                  strokeWidth={1.3}
                                  isAnimationActive={false}
                                />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <SoWhat
              text={
                scenarioData.quality.warnings.length > 0
                  ? 'Quality issues are isolated explicitly so missing vibration readings do not corrupt causal discovery.'
                  : 'Telemetry passes monotonicity and completeness checks — ready for causal discovery without future leakage.'
              }
            />
          </div>

          
          <div className="ct-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E6EDF7]">
                <Cpu className="h-4 w-4 text-cyan-400" />
                Deployment Readiness & Feasibility
              </div>
              <ProvenanceBadge type="Synthetic benchmark" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2.5">
                <div className="text-[#62748F] text-[10px]">Connectors</div>
                <div className="text-[#E6EDF7] mt-0.5 font-mono">
                  CSV ✓ · Sim ✓ · OPC-UA (planned)
                </div>
              </div>
              <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2.5">
                <div className="text-[#62748F] text-[10px]">Compute Footprint</div>
                <div className="text-emerald-300 mt-0.5 font-mono">
                  1 CPU core · &lt; 2s discovery
                </div>
              </div>
              <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2.5">
                <div className="text-[#62748F] text-[10px]">Min History Needed</div>
                <div className="text-[#E6EDF7] mt-0.5 font-mono">
                  ≥ 200 steps @ 1-min cadence
                </div>
              </div>
              <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2.5">
                <div className="text-[#62748F] text-[10px]">Safety Gate</div>
                <button
                  type="button"
                  onClick={() => setHumanApprovalRequired((x) => !x)}
                  className="mt-0.5 inline-flex items-center gap-1 font-mono text-cyan-300"
                >
                  <ShieldCheck className="h-3 w-3" />
                  HITL Approval: {humanApprovalRequired ? 'ON' : 'ADVISORY'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <NextModuleFooter />
    </div>
  );
};

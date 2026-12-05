import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  RotateCcw,
  Scissors,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  CartesianGrid,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { InterventionResult, ScenarioData } from '@/types';
import { ModuleHeader, NextModuleFooter } from '@/components/shell/ModuleHeader';
import { ExplainNewBanner } from '@/components/shared/ExplainNewBanner';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { ConstraintChip } from '@/components/shared/ConstraintChip';
import { InfoTooltip } from '@/components/shared/InfoTooltip';
import { SoWhat } from '@/components/shared/SoWhat';
import { toast } from 'sonner';

type OutcomeTab =
  | 'failure_risk'
  | 'motor_temp'
  | 'cooling_flow'
  | 'vibration'
  | 'wear';

export const WhatIfSimulatorModule: React.FC<{
  scenarioData: ScenarioData;
}> = ({ scenarioData }) => {
  const {
    seed,
    interventionDraft,
    savedWhatIfs,
    setInterventionDraft,
    saveWhatIfPreset,
    setActiveModule,
  } = useAppStore();

  const [outcomeTab, setOutcomeTab] = useState<OutcomeTab>('failure_risk');
  const [simResult, setSimResult] = useState<InterventionResult | null>(null);
  const [computing, setComputing] = useState(false);
  useEffect(() => {
    setComputing(true);
    const timer = window.setTimeout(async () => {
      const res = await api.simulateIntervention(scenarioData.id, {
        variable: interventionDraft.variable,
        value: interventionDraft.value,
        t0: interventionDraft.t0,
        horizon: interventionDraft.horizon,
        seed,
      });
      setSimResult(res);
      setComputing(false);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [
    scenarioData.id,
    seed,
    interventionDraft.variable,
    interventionDraft.value,
    interventionDraft.t0,
    interventionDraft.horizon,
  ]);

  const selectLever = (variable: string, defaultVal: number) => {
    setInterventionDraft({ variable, value: defaultVal });
  };

  const chartData = (simResult?.factual ?? scenarioData.series)
    .filter((_, i) => i % 2 === 0)
    .map((fp, idx) => {
      const realIdx = idx * 2;
      const cp = simResult?.counterfactual[realIdx];
      const fVal = fp.values[outcomeTab] ?? 0;
      const cVal = cp?.values[outcomeTab] ?? fVal;
      const isRisk = outcomeTab === 'failure_risk';
      const band = isRisk && !simResult?.noCausalPath && fp.t >= interventionDraft.t0 ? 0.045 : 0;
      return {
        t: fp.t,
        factual: isRisk ? Number((fVal * 100).toFixed(1)) : fVal,
        counterfactual: isRisk ? Number((cVal * 100).toFixed(1)) : cVal,
        ciBand: isRisk
          ? [
              Number((Math.max(0, cVal - band) * 100).toFixed(1)),
              Number((Math.min(1, cVal + band) * 100).toFixed(1)),
            ]
          : undefined,
      };
    });

  const isTrap = interventionDraft.variable === 'aux_sensor';
  const targetMet =
    simResult && !simResult.noCausalPath && simResult.peakRiskAfter <= 0.3;

  return (
    <div className="space-y-4">
      <ModuleHeader
        configHash={scenarioData.configHash}
        rightSlot={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-mono text-violet-200">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse" />
              {computing ? 'Simulating...' : 'Simulation Active'}
            </span>
            <ProvenanceBadge type="Estimated (with CI)" />
          </div>
        }
      />

      <ExplainNewBanner
        moduleId="what-if"
        text="Move cooling_command or load to simulate a noise-matched counterfactual day. Then move the amber 'Test the Trap' aux_sensor slider to watch every downstream curve refuse to budge."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        
        <div className="xl:col-span-3 ct-card p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E6EDF7]">
              do() Controls
            </h2>
            <button
              type="button"
              onClick={() =>
                setInterventionDraft({
                  variable: 'cooling_command',
                  value: 0.62,
                  t0: 140,
                  horizon: 120,
                })
              }
              className="inline-flex items-center gap-1 text-[11px] text-[#9FB0CC] hover:text-cyan-300"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          
          <div
            onClick={() =>
              interventionDraft.variable !== 'cooling_command' &&
              selectLever('cooling_command', 0.88)
            }
            className={cn(
              'rounded-xl border p-3 space-y-2 cursor-pointer transition-all',
              interventionDraft.variable === 'cooling_command'
                ? 'border-cyan-400 bg-cyan-950/25'
                : 'border-[#1E2B45] bg-[#060B16] opacity-80'
            )}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-cyan-300">
                cooling_command
              </span>
              <input
                type="number"
                step={0.01}
                min={0.1}
                max={1.0}
                value={
                  interventionDraft.variable === 'cooling_command'
                    ? interventionDraft.value
                    : 0.62
                }
                onChange={(e) =>
                  setInterventionDraft({
                    variable: 'cooling_command',
                    value: Math.max(0.1, Math.min(1, Number(e.target.value))),
                  })
                }
                className="w-16 rounded border border-[#1E2B45] bg-[#0B1220] px-1.5 py-0.5 text-right font-mono text-[#E6EDF7]"
              />
            </div>
            <div className="text-[10px] text-[#9FB0CC]">
              Pump power command (safe: 0.45–0.94)
            </div>
            <input
              type="range"
              aria-label="cooling_command slider"
              min={0.1}
              max={1.0}
              step={0.01}
              value={
                interventionDraft.variable === 'cooling_command'
                  ? interventionDraft.value
                  : 0.62
              }
              onChange={(e) =>
                setInterventionDraft({
                  variable: 'cooling_command',
                  value: Number(e.target.value),
                })
              }
              className="w-full accent-cyan-400"
            />
          </div>

          
          <div
            onClick={() =>
              interventionDraft.variable !== 'load' &&
              selectLever('load', 0.65)
            }
            className={cn(
              'rounded-xl border p-3 space-y-2 cursor-pointer transition-all',
              interventionDraft.variable === 'load'
                ? 'border-cyan-400 bg-cyan-950/25'
                : 'border-[#1E2B45] bg-[#060B16] opacity-80'
            )}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-cyan-300">
                load
              </span>
              <input
                type="number"
                step={0.02}
                min={0.2}
                max={1.0}
                value={
                  interventionDraft.variable === 'load'
                    ? interventionDraft.value
                    : 0.78
                }
                onChange={(e) =>
                  setInterventionDraft({
                    variable: 'load',
                    value: Math.max(0.2, Math.min(1, Number(e.target.value))),
                  })
                }
                className="w-16 rounded border border-[#1E2B45] bg-[#0B1220] px-1.5 py-0.5 text-right font-mono text-[#E6EDF7]"
              />
            </div>
            <div className="text-[10px] text-[#9FB0CC]">
              Production load (throttling costs throughput)
            </div>
            <input
              type="range"
              aria-label="load slider"
              min={0.2}
              max={1.0}
              step={0.02}
              value={
                interventionDraft.variable === 'load'
                  ? interventionDraft.value
                  : 0.78
              }
              onChange={(e) =>
                setInterventionDraft({
                  variable: 'load',
                  value: Number(e.target.value),
                })
              }
              className="w-full accent-cyan-400"
            />
          </div>

          
          <div
            onClick={() =>
              interventionDraft.variable !== 'aux_sensor' &&
              selectLever('aux_sensor', 25)
            }
            className={cn(
              'rounded-xl border border-dashed p-3 space-y-2 cursor-pointer transition-all',
              isTrap
                ? 'border-amber-400 bg-amber-950/25'
                : 'border-amber-500/40 bg-[#060B16]'
            )}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-amber-300 flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                aux_sensor
              </span>
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-mono text-amber-200">
                Test the Trap
              </span>
            </div>
            <div className="text-[10px] text-amber-200/80">
              ⚠ Sensor reading, not a control lever
            </div>
            <input
              type="range"
              aria-label="aux_sensor trap slider"
              min={20}
              max={110}
              step={1}
              value={isTrap ? interventionDraft.value : 85}
              onChange={(e) =>
                setInterventionDraft({
                  variable: 'aux_sensor',
                  value: Number(e.target.value),
                })
              }
              className="w-full accent-amber-400"
            />
            <div className="flex justify-between font-mono text-[10px] text-amber-200">
              <span>20</span>
              <span>val = {isTrap ? interventionDraft.value : 85} a.u.</span>
              <span>110</span>
            </div>
          </div>

          
          <div className="rounded-xl border border-[#1E2B45] bg-[#060B16] p-3 space-y-2 text-xs">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-[#9FB0CC]">Window t₀ → t₀+H</span>
              <span className="text-cyan-300">
                t={interventionDraft.t0}..{interventionDraft.t0 + interventionDraft.horizon}
              </span>
            </div>
            <input
              type="range"
              min={60}
              max={220}
              value={interventionDraft.t0}
              onChange={(e) =>
                setInterventionDraft({ t0: Number(e.target.value) })
              }
              className="w-full accent-indigo-400"
            />
            <div className="flex items-center justify-between text-[10px] font-mono text-[#62748F]">
              <span>Noise-matched seed {seed}</span>
              <span className="text-emerald-300">Paired ✓</span>
            </div>
          </div>

          
          <div className="flex flex-wrap gap-1.5">
            {(simResult?.constraints ?? []).map((c) => (
              <ConstraintChip
                key={c.name}
                name={c.name}
                ok={c.ok}
                note={c.note}
              />
            ))}
          </div>

          
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveModule('optimizer')}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-3 py-2 text-xs font-semibold text-[#060B16] hover:bg-cyan-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Find minimum intervention ⚡
            </button>
            <button
              type="button"
              onClick={() => {
                saveWhatIfPreset(
                  `do(${interventionDraft.variable}=${interventionDraft.value})`
                );
                toast.success('Scenario saved to presets');
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1E2B45] bg-[#060B16] px-3 py-1.5 text-xs text-[#9FB0CC] hover:text-[#E6EDF7]"
            >
              <Bookmark className="h-3.5 w-3.5" />
              Save scenario ({savedWhatIfs.length})
            </button>
          </div>
        </div>

        
        <div className="xl:col-span-6 space-y-4">
          {simResult?.noCausalPath && (
            <div className="rounded-xl border-2 border-dashed border-amber-400 bg-amber-950/35 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              <span>
                <strong>No causal path from aux_sensor to failure_risk — effect 0.0000.</strong>{' '}
                Notice the factual and counterfactual lines are 100% identical.
              </span>
            </div>
          )}

          <div className="ct-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[#E6EDF7]">
                Factual vs Counterfactual Trajectory
              </div>
              <div className="flex flex-wrap gap-1 rounded-lg bg-[#060B16] border border-[#1E2B45] p-0.5 text-[11px] font-mono">
                {(
                  [
                    'failure_risk',
                    'motor_temp',
                    'cooling_flow',
                    'vibration',
                    'wear',
                  ] as OutcomeTab[]
                ).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setOutcomeTab(t)}
                    className={cn(
                      'rounded px-2 py-0.5 transition-colors',
                      outcomeTab === t
                        ? 'bg-violet-500/25 text-violet-200 border border-violet-400/40'
                        : 'text-[#9FB0CC]'
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid stroke="#1E2B45" strokeDasharray="3 3" />
                  <XAxis dataKey="t" tick={{ fontSize: 10, fill: '#9FB0CC' }} />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#9FB0CC' }}
                    domain={outcomeTab === 'failure_risk' ? [0, 100] : ['auto', 'auto']}
                  />
                  <RTooltip
                    contentStyle={{
                      backgroundColor: '#0B1220',
                      borderColor: '#1E2B45',
                      fontSize: '11px',
                    }}
                  />
                  <ReferenceArea
                    x1={interventionDraft.t0}
                    x2={interventionDraft.t0 + interventionDraft.horizon}
                    fill="#22D3EE"
                    fillOpacity={0.07}
                  />
                  {outcomeTab === 'failure_risk' && (
                    <>
                      <ReferenceLine
                        y={30}
                        stroke="#34D399"
                        strokeDasharray="4 3"
                        label={{ value: 'Target 30%', fill: '#34D399', fontSize: 10 }}
                      />
                      <ReferenceLine
                        y={75}
                        stroke="#FB7185"
                        strokeDasharray="4 3"
                        label={{ value: 'Alarm 75%', fill: '#FB7185', fontSize: 10 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="ciBand"
                        fill="#A78BFA"
                        stroke="none"
                        fillOpacity={0.18}
                        name="90% CI"
                        isAnimationActive={false}
                      />
                    </>
                  )}
                  <Line
                    type="monotone"
                    dataKey="factual"
                    stroke="#FB7185"
                    strokeWidth={2}
                    dot={false}
                    name="Factual (no action)"
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="counterfactual"
                    stroke="#A78BFA"
                    strokeWidth={2.4}
                    dot={false}
                    name="Counterfactual do()"
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <SoWhat
              text={
                simResult?.noCausalPath
                  ? 'Intervening on aux_sensor changes zero downstream physical states (ATE = 0.0000).'
                  : `do(${interventionDraft.variable} = ${interventionDraft.value.toFixed(2)}) cuts peak failure risk from ${Math.round((simResult?.peakRiskBefore ?? 0.85) * 100)}% to ${Math.round((simResult?.peakRiskAfter ?? 0.25) * 100)}% over the intervention window.`
              }
            />
          </div>

          
          <div className="ct-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#E6EDF7] flex items-center gap-1.5">
                <Scissors className="h-3.5 w-3.5 text-rose-400" />
                Synced Graph Surgery & Downstream Ripple
              </span>
              <span className="font-mono text-[10px] text-[#9FB0CC]">
                do({interventionDraft.variable} = {interventionDraft.value})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#060B16] border border-[#1E2B45] p-3 text-[11px] font-mono">
              {isTrap ? (
                <div className="flex items-center gap-2 text-amber-300">
                  <span className="rounded border border-rose-400/50 bg-rose-500/10 px-2 py-0.5 text-rose-200 line-through">
                    load → aux_sensor
                  </span>
                  <span className="rounded border border-amber-400 border-dashed px-2 py-0.5">
                    aux_sensor = {interventionDraft.value}
                  </span>
                  <span className="text-[#62748F]">↛ (no outgoing path to failure_risk)</span>
                </div>
              ) : (
                (interventionDraft.variable === 'cooling_command'
                  ? [
                      'cooling_command',
                      'cooling_pressure',
                      'cooling_flow',
                      'motor_temp',
                      'wear',
                      'failure_risk',
                    ]
                  : ['load', 'motor_temp', 'wear', 'failure_risk']
                ).map((n, i, arr) => {
                  const dItem = simResult?.downstream.find((x) => x.variable === n);
                  return (
                    <React.Fragment key={n}>
                      <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 px-2 py-1">
                        <div className="text-[#E6EDF7]">{n}</div>
                        {dItem && (
                          <div className="text-[10px] text-emerald-300">
                            {dItem.delta >= 0 ? `+${dItem.delta}` : dItem.delta}
                          </div>
                        )}
                      </div>
                      {i < arr.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </div>

            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono">
              {(simResult?.downstream ?? []).map((d) => (
                <div
                  key={d.variable}
                  className="rounded-lg bg-[#060B16] border border-[#1E2B45] px-2.5 py-1.5 flex items-center justify-between"
                >
                  <span className="text-[#9FB0CC] truncate">{d.variable}</span>
                  <span
                    className={cn(
                      'font-semibold',
                      d.delta === 0
                        ? 'text-[#62748F]'
                        : d.variable === 'cooling_flow' || d.variable === 'cooling_pressure'
                          ? d.delta > 0
                            ? 'text-emerald-300'
                            : 'text-rose-300'
                          : d.delta < 0
                            ? 'text-emerald-300'
                            : 'text-rose-300'
                    )}
                  >
                    {d.delta > 0 ? `+${d.delta}` : d.delta}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        
        <div className="xl:col-span-3 space-y-3">
          
          <div
            className={cn(
              'ct-card p-3.5 flex items-start gap-2.5 border',
              simResult?.noCausalPath
                ? 'border-amber-500/50 bg-amber-950/25'
                : targetMet
                  ? 'border-emerald-500/50 bg-emerald-950/25'
                  : 'border-rose-500/40 bg-rose-950/20'
            )}
          >
            {targetMet ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <div className="font-semibold text-[#E6EDF7]">
                {simResult?.noCausalPath
                  ? 'Trap Detected — Zero Effect'
                  : targetMet
                    ? `Target met ✓ (risk ${Math.round((simResult?.peakRiskAfter ?? 0) * 100)}% ≤ 30%)`
                    : `Insufficient — risk ${Math.round((simResult?.peakRiskAfter ?? 0.8) * 100)}% > 30%`}
              </div>
              <div className="text-[11px] text-[#9FB0CC] mt-0.5">
                {simResult?.noCausalPath
                  ? 'Switch to cooling_command or load.'
                  : targetMet
                    ? 'Safe operating envelope restored.'
                    : 'Increase cooling_command or run Action Optimizer.'}
              </div>
            </div>
          </div>

          
          {[
            {
              label: 'Peak Failure Risk',
              before: `${Math.round((simResult?.peakRiskBefore ?? 0.85) * 100)}%`,
              after: `${Math.round((simResult?.peakRiskAfter ?? 0.85) * 100)}%`,
              pct: Math.round((simResult?.peakRiskAfter ?? 0.85) * 100),
              good: (simResult?.peakRiskAfter ?? 1) <= 0.3,
            },
            {
              label: 'Average Treatment Effect (ATE)',
              tip: 'ATE',
              before: '0.000',
              after: `${(simResult?.ate ?? 0).toFixed(4)}`,
              sub: `90% CI [${simResult?.ci90[0] ?? 0}, ${simResult?.ci90[1] ?? 0}]`,
              pct: Math.min(100, Math.abs(simResult?.ate ?? 0) * 160),
              good: (simResult?.ate ?? 0) < -0.15,
            },
            {
              label: 'Peak Motor Temp',
              before: `${simResult?.peakTempBefore ?? 96} °C`,
              after: `${simResult?.peakTempAfter ?? 96} °C`,
              pct: Math.min(100, ((simResult?.peakTempAfter ?? 96) / 120) * 100),
              good: (simResult?.peakTempAfter ?? 96) < 82,
            },
            {
              label: 'Minimum Cooling Flow',
              before: `${simResult?.minFlowBefore ?? 31} L/m`,
              after: `${simResult?.minFlowAfter ?? 31} L/m`,
              pct: Math.min(100, ((simResult?.minFlowAfter ?? 31) / 80) * 100),
              good: (simResult?.minFlowAfter ?? 31) > 38,
            },
            {
              label: 'Time-to-Threshold Gained',
              before: '0 min',
              after: `+${simResult?.timeToThresholdGainedMin ?? 0} min`,
              pct: Math.min(100, ((simResult?.timeToThresholdGainedMin ?? 0) / 140) * 100),
              good: (simResult?.timeToThresholdGainedMin ?? 0) > 30,
            },
          ].map((card) => (
            <div key={card.label} className="ct-card p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#9FB0CC]">
                <span className="flex items-center gap-1">
                  {card.label} {card.tip && <InfoTooltip term={card.tip} />}
                </span>
              </div>
              <div className="flex items-baseline justify-between font-mono">
                <span className="text-xs text-[#62748F]">{card.before} →</span>
                <span
                  className={cn(
                    'text-base font-bold',
                    card.good ? 'text-emerald-300' : 'text-amber-300'
                  )}
                >
                  {card.after}
                </span>
              </div>
              {card.sub && (
                <div className="font-mono text-[10px] text-[#62748F]">
                  {card.sub}
                </div>
              )}
              <div className="h-1.5 rounded-full bg-[#060B16] overflow-hidden flex gap-0.5">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      'flex-1 rounded-xs',
                      (idx + 1) * 10 <= card.pct
                        ? card.good
                          ? 'bg-emerald-400'
                          : 'bg-amber-400'
                        : 'bg-[#1E2B45]/50'
                    )}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <NextModuleFooter customLabel="Next: Find Smallest Safe Action in Optimizer" />
    </div>
  );
};

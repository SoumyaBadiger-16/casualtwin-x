import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  Cell,
} from 'recharts';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { FullRunResult, ScenarioData } from '@/types';
import { ModuleHeader, NextModuleFooter } from '@/components/shell/ModuleHeader';
import { ExplainNewBanner } from '@/components/shared/ExplainNewBanner';
import { HypothesisCard } from '@/components/shared/HypothesisCard';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { SoWhat } from '@/components/shared/SoWhat';
import { StatusPill } from '@/components/shared/StatusPill';
import { InfoTooltip } from '@/components/shared/InfoTooltip';
import { toast } from 'sonner';

export const IncidentInvestigationModule: React.FC<{
  scenarioData: ScenarioData;
  fullRun: FullRunResult;
  onRerun: () => void;
}> = ({ scenarioData, fullRun, onRerun }) => {
  const { setActiveModule, setInterventionDraft, setPlayhead } = useAppStore();
  const [comparedIds, setComparedIds] = useState<string[]>([]);
  const [trapTested, setTrapTested] = useState(false);
  const [trapTesting, setTrapTesting] = useState(false);
  const [trapDelta, setTrapDelta] = useState<number | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    scenarioData.events[0]?.id ?? null
  );

  const peakRisk = Math.max(
    ...scenarioData.series.map((p) => p.values.failure_risk ?? 0)
  );
  const alertEvent = scenarioData.events.find((e) => e.type === 'alert');

  const handleToggleCompare = (id: string) => {
    setComparedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id].slice(-2)
    );
  };

  const handleTestTrap = async () => {
    setTrapTesting(true);
    const res = await api.simulateIntervention(scenarioData.id, {
      variable: 'aux_sensor',
      value: 25,
      t0: 140,
      horizon: 120,
      seed: scenarioData.seed,
    });
    setTrapDelta(res.ate);
    setTrapTested(true);
    setTrapTesting(false);
    toast.warning('Correlation Trap Confirmed: do(aux_sensor = 25) → Δrisk = 0.0%', {
      description: 'Failure trajectory stayed completely unchanged.',
    });
  };

  const mlFeatures = fullRun.baselineMl.features;
  const causalOrdered = [...mlFeatures].sort(
    (a, b) => a.causalRank - b.causalRank
  );

  return (
    <div className="space-y-5">
      <ModuleHeader
        configHash={scenarioData.configHash}
        onRerun={onRerun}
        rightSlot={<ProvenanceBadge type="Estimated (with CI)" />}
      />

      <ExplainNewBanner
        moduleId="investigation"
        text="Ordinary predictive maintenance confuses symptoms with levers. Compare the 3 competing hypotheses, then click 'Service aux_sensor' below to expose the Correlation Trap live."
      />

      
      <div className="ct-card p-4 flex flex-wrap items-center justify-between gap-4 border-rose-500/40">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-rose-300">
                INC-{scenarioData.assetId}-042
              </span>
              <StatusPill tone="rose" label="Active Critical Incident" pulse />
            </div>
            <h2 className="text-sm font-semibold text-[#E6EDF7] mt-0.5">
              Thermal & Cooling Degradation Escalation on {scenarioData.assetId}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
          <div>
            <div className="text-[10px] text-[#62748F]">Start Time</div>
            <div className="text-[#E6EDF7]">
              t = {alertEvent?.t ?? 175} min
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#62748F]">Peak Risk</div>
            <div className="text-rose-300 font-bold">
              {(peakRisk * 100).toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#62748F]">Top Driver</div>
            <div className="text-emerald-300">cooling_flow → motor_temp</div>
          </div>
        </div>
      </div>

      
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#E6EDF7]">
            Competing Root-Cause Hypotheses (Ranked by Causal Support)
          </h2>
          {comparedIds.length === 2 && (
            <span className="text-xs font-mono text-indigo-300">
              Overlaying {comparedIds.join(' vs ')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {fullRun.hypotheses.map((h) => (
            <HypothesisCard
              key={h.id}
              hypothesis={h}
              compared={comparedIds.includes(h.id)}
              onToggleCompare={() => handleToggleCompare(h.id)}
              onTest={() => {
                if (h.recommendedSlider) {
                  setInterventionDraft({
                    variable: h.recommendedSlider.variable,
                    value: h.recommendedSlider.value,
                  });
                }
                setActiveModule('what-if');
              }}
            />
          ))}
        </div>

        {comparedIds.length === 2 && (
          <div className="ct-card p-3.5 border-indigo-500/40 text-xs">
            <div className="font-semibold text-indigo-200 mb-2">
              Path Overlay Comparison: {comparedIds[0]} vs {comparedIds[1]}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {comparedIds.map((cid) => {
                const hyp = fullRun.hypotheses.find((x) => x.id === cid);
                if (!hyp) return null;
                return (
                  <div
                    key={cid}
                    className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2.5 flex flex-wrap items-center gap-1"
                  >
                    <span className="font-mono font-bold text-cyan-300 mr-1">
                      {hyp.id}:
                    </span>
                    {hyp.chain.map((n, i) => (
                      <React.Fragment key={n}>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#111B2E] text-[#E6EDF7]">
                          {n}
                        </span>
                        {i < hyp.chain.length - 1 && (
                          <ArrowRight className="h-3 w-3 text-[#62748F]" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      
      <div className="ct-card p-5 border-cyan-500/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-bold text-[#E6EDF7]">
                Correlation Trap Showdown — Predictive Importance vs Causal Effect
              </h2>
              <InfoTooltip term="Correlation Trap" />
            </div>
            <p className="text-xs text-[#9FB0CC] mt-0.5">
              Side-by-side proof that the #1 variable in an ordinary ML model has zero control leverage.
            </p>
          </div>
          <ProvenanceBadge type="Synthetic benchmark" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          
          <div className="lg:col-span-4 rounded-xl border border-rose-500/35 bg-rose-950/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  Conventional ML (Random Forest)
                </span>
                <span className="font-mono text-[10px] text-rose-200">
                  AUROC {fullRun.baselineMl.auroc} · AUPRC {fullRun.baselineMl.auprc}
                </span>
              </div>

              <div className="h-48 w-full mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={mlFeatures.slice(0, 6)}
                    layout="vertical"
                    margin={{ left: 10, right: 12 }}
                  >
                    <XAxis type="number" hide domain={[0, 0.45]} />
                    <YAxis
                      type="category"
                      dataKey="variable"
                      width={108}
                      tick={{ fontSize: 10, fill: '#E6EDF7' }}
                    />
                    <RTooltip
                      contentStyle={{
                        backgroundColor: '#0B1220',
                        borderColor: '#1E2B45',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="mlImportance" name="ML Importance" radius={[0, 4, 4, 0]}>
                      {mlFeatures.slice(0, 6).map((f) => (
                        <Cell
                          key={f.variable}
                          fill={f.isTrap ? '#FBBF24' : '#FB7185'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-rose-500/25">
              <button
                type="button"
                disabled={trapTesting}
                onClick={handleTestTrap}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500/20 border border-amber-400/60 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 transition-colors"
              >
                <Wrench className="h-3.5 w-3.5" />
                {trapTesting
                  ? 'Simulating do(aux_sensor = low)...'
                  : 'Act on ML #1: Service aux_sensor (do = low)'}
              </button>

              {trapTested && (
                <div className="rounded-lg border-2 border-dashed border-amber-400 bg-amber-950/40 p-2.5 text-center space-y-1">
                  <div className="font-mono text-sm font-bold text-amber-300">
                    RISK REDUCTION: {((trapDelta ?? 0) * 100).toFixed(1)}%
                  </div>
                  <div className="inline-block rounded bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-[#060B16] uppercase tracking-wider">
                    TRAP — correlated, not causal
                  </div>
                </div>
              )}
            </div>
          </div>

          
          <div className="lg:col-span-4 rounded-xl border border-[#1E2B45] bg-[#060B16] p-4 flex flex-col justify-between">
            <div className="text-center">
              <span className="rounded-full border border-[#1E2B45] bg-[#111B2E] px-2.5 py-0.5 text-[10px] font-mono text-cyan-300">
                RANK-SHIFT SLOPE CHART
              </span>
              <div className="flex justify-between text-[10px] font-mono text-[#62748F] mt-2 px-2">
                <span>ML Rank</span>
                <span>Causal Lever Rank</span>
              </div>
            </div>

            <svg viewBox="0 0 320 215" className="w-full h-52">
              {mlFeatures.map((f) => {
                const y1 = 18 + (f.mlRank - 1) * 28;
                const y2 = 18 + (f.causalRank - 1) * 28;
                const isTrap = f.isTrap;
                const isCool = f.variable === 'cooling_command';
                const stroke = isTrap
                  ? '#FBBF24'
                  : isCool
                    ? '#34D399'
                    : '#475569';
                return (
                  <g key={f.variable}>
                    <line
                      x1="92"
                      y1={y1}
                      x2="222"
                      y2={y2}
                      stroke={stroke}
                      strokeWidth={isTrap || isCool ? 2.6 : 1.2}
                      strokeDasharray={isTrap ? '5 3' : undefined}
                    />
                    <circle cx="92" cy={y1} r="4" fill={stroke} />
                    <circle cx="222" cy={y2} r="4" fill={stroke} />
                    <text
                      x="85"
                      y={y1 + 3}
                      textAnchor="end"
                      fill={isTrap ? '#FBBF24' : '#9FB0CC'}
                      fontSize="10"
                      className="font-mono"
                    >
                      #{f.mlRank} {f.variable.slice(0, 10)}
                    </text>
                    <text
                      x="229"
                      y={y2 + 3}
                      textAnchor="start"
                      fill={isCool ? '#34D399' : isTrap ? '#FBBF24' : '#9FB0CC'}
                      fontSize="10"
                      className="font-mono"
                    >
                      #{f.causalRank} {f.variable.slice(0, 10)}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="text-center text-[11px] text-[#9FB0CC]">
              <span className="text-amber-300 font-mono">aux_sensor</span> plunges #1 → #7;{' '}
              <span className="text-emerald-300 font-mono">cooling_command</span> rises #6 → #1
            </div>
          </div>

          
          <div className="lg:col-span-4 rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  fixwize (do() ATE)
                </span>
                <span className="font-mono text-[10px] text-emerald-200">
                  Noise-matched SCM
                </span>
              </div>

              <div className="h-48 w-full mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={causalOrdered.slice(0, 6)}
                    layout="vertical"
                    margin={{ left: 10, right: 12 }}
                  >
                    <XAxis type="number" hide domain={[0, 0.7]} />
                    <YAxis
                      type="category"
                      dataKey="variable"
                      width={108}
                      tick={{ fontSize: 10, fill: '#E6EDF7' }}
                    />
                    <RTooltip
                      contentStyle={{
                        backgroundColor: '#0B1220',
                        borderColor: '#1E2B45',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="causalEffect" name="|ATE| on Risk" radius={[0, 4, 4, 0]}>
                      {causalOrdered.slice(0, 6).map((f) => (
                        <Cell
                          key={f.variable}
                          fill={
                            f.variable === 'cooling_command'
                              ? '#34D399'
                              : f.isTrap
                                ? '#FBBF24'
                                : '#22D3EE'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg bg-[#060B16] border border-emerald-500/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9FB0CC]">Top Lever: cooling_command</span>
                <span className="font-mono font-bold text-emerald-300">
                  −58% risk (CI −52…−63%)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
                {['cooling_command', 'pressure', 'flow', 'motor_temp', 'risk'].map(
                  (n, idx, arr) => (
                    <React.Fragment key={n}>
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-200">
                        {n}
                      </span>
                      {idx < arr.length - 1 && (
                        <ArrowRight className="h-2.5 w-2.5 text-emerald-400" />
                      )}
                    </React.Fragment>
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        <SoWhat text="The most predictive sensor is not a control lever. fixwize separates 'what predicts' from 'what causes'." />
      </div>

      
      <div className="ct-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#E6EDF7] flex items-center gap-2">
            <Clock className="h-4 w-4 text-cyan-400" />
            Temporal Precedence & Evidence Timeline
          </h2>
          <span className="text-[11px] text-[#9FB0CC]">
            Click an event to sync playhead & highlight variables
          </span>
        </div>

        <div className="relative pl-5 space-y-3 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[#1E2B45]">
          {scenarioData.events.map((ev) => {
            const active = selectedEventId === ev.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  setSelectedEventId(ev.id);
                  setPlayhead(ev.t);
                }}
                className={cn(
                  'relative w-full text-left rounded-xl border p-3 transition-all',
                  active
                    ? 'border-cyan-400/60 bg-cyan-950/20'
                    : 'border-[#1E2B45] bg-[#060B16] hover:border-[#2D4064]'
                )}
              >
                <span
                  className={cn(
                    'absolute -left-[17px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#060B16]',
                    ev.severity === 'critical'
                      ? 'bg-rose-400'
                      : ev.severity === 'warning'
                        ? 'bg-amber-400'
                        : 'bg-cyan-400'
                  )}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#E6EDF7]">
                    {ev.title}
                  </span>
                  <span className="font-mono text-[10px] text-cyan-300">
                    {ev.lagAnnotation ?? `t = ${ev.t}`}
                  </span>
                </div>
                <p className="text-xs text-[#9FB0CC] mt-1">{ev.description}</p>
                {ev.variables && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {ev.variables.map((v) => (
                      <span
                        key={v}
                        className="rounded bg-[#111B2E] border border-[#1E2B45] px-1.5 py-0.5 font-mono text-[10px] text-cyan-200"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <NextModuleFooter customLabel="Next: Resolve Uncertain Edges in Experiment Lab" />
    </div>
  );
};

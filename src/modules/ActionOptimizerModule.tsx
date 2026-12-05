import React, { useEffect, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Play,
  SlidersHorizontal,
  Sparkles,
  IndianRupee,
  Settings2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  CartesianGrid,
  ReferenceLine,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts';
import { cn, formatInr } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import {
  AuditRecord,
  FullRunResult,
  OptimizerOutput,
  OptimizerSearchFrame,
  ScenarioData,
} from '@/types';
import { ModuleHeader, NextModuleFooter } from '@/components/shell/ModuleHeader';
import { ExplainNewBanner } from '@/components/shared/ExplainNewBanner';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { StatusPill } from '@/components/shared/StatusPill';
import { SoWhat } from '@/components/shared/SoWhat';
import { toast } from 'sonner';

function useCountUp(target: number, duration = 600) {
  const [val, setVal] = useState(target);
  useEffect(() => {
    const start = val;
    const diff = target - start;
    if (Math.abs(diff) < 1) {
      setVal(target);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setVal(Math.round(start + diff * p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return val;
}

export const ActionOptimizerModule: React.FC<{
  scenarioData: ScenarioData;
  fullRun: FullRunResult;
  onAuditRecorded: () => void;
}> = ({ scenarioData, fullRun, onAuditRecorded }) => {
  const {
    targetRisk,
    costModel,
    forcedRedTeamFailures,
    setTargetRisk,
    setCostModel,
    setActiveModule,
    setInterventionDraft,
    setRecommendation,
    setCopilotOpen,
  } = useAppStore();

  const [maxCostInr, setMaxCostInr] = useState(200000);
  const [allowedLevers, setAllowedLevers] = useState<string[]>([
    'cooling_command',
    'load',
  ]);
  const [enforceRateLimit, setEnforceRateLimit] = useState(true);
  const [vizTab, setVizTab] = useState<'1d' | '2d' | 'pareto'>('1d');
  const [searching, setSearching] = useState(false);
  const [scanFrame, setScanFrame] = useState<OptimizerSearchFrame | null>(null);
  const [optOutput, setOptOutput] = useState<OptimizerOutput>(
    fullRun.optimizerOutput
  );
  const [applying, setApplying] = useState(false);
  const [appliedAudit, setAppliedAudit] = useState<AuditRecord | null>(null);
  const [calcPumps, setCalcPumps] = useState(12);
  const [calcIncidentsPerYr, setCalcIncidentsPerYr] = useState(3);
  const [calcDowntimeHrs, setCalcDowntimeHrs] = useState(8);
  const [calcHrCost, setCalcHrCost] = useState(55000);

  useEffect(() => {
    setOptOutput(fullRun.optimizerOutput);
  }, [fullRun]);

  const runSearch = async (customTarget?: number) => {
    const tr = customTarget ?? targetRisk;
    setSearching(true);
    setAppliedAudit(null);
    const res = await api.optimize(
      scenarioData.id,
      {
        targetRisk: tr,
        maxCostInr,
        allowedLevers,
        enforceRateLimit,
        costModel,
        forcedRedTeamFailures,
      },
      (frame) => setScanFrame(frame)
    );
    setOptOutput(res.output);
    setRecommendation(res.recommendation);
    setSearching(false);
    setScanFrame(null);
  };

  const handleApplyAndAudit = async () => {
    setApplying(true);
    const rec = optOutput.recommendation;
    const audit = await api.applyAndAudit(scenarioData.id, rec);
    setAppliedAudit(audit);
    setApplying(false);
    onAuditRecorded();
    toast.success(`Applied ${audit.action} & recorded audit ${audit.id}`, {
      description: `Predicted ${(audit.predictedRisk * 100).toFixed(1)}% vs Actual ${(audit.actualRisk * 100).toFixed(1)}%`,
    });
  };

  const rec = optOutput.recommendation;
  const countDoNothing = useCountUp(rec.roi.doNothing);
  const countMl = useCountUp(rec.roi.baselineMl);
  const countTwin = useCountUp(rec.roi.causalTwin);
  const countSavings = useCountUp(rec.roi.netSavings);

  const annualBaselineLoss =
    calcPumps * calcIncidentsPerYr * calcDowntimeHrs * calcHrCost;
  const annualNetSavings = Math.max(
    0,
    annualBaselineLoss - calcPumps * calcIncidentsPerYr * rec.costInr
  );

  const statusTone =
    rec.status === 'RECOMMENDED'
      ? 'emerald'
      : rec.status === 'CONDITIONAL'
        ? 'amber'
        : 'rose';

  return (
    <div className="space-y-4">
      <ModuleHeader
        configHash={scenarioData.configHash}
        onRerun={() => runSearch()}
        rightSlot={<ProvenanceBadge type="Estimated (with CI)" />}
      />

      <ExplainNewBanner
        moduleId="optimizer"
        text="Action Optimizer sweeps counterfactual trajectories to find the smallest, cheapest intervention meeting your risk target — gated by 6 automated Red-Team checks. Try setting target risk to 0.1% to test infeasible handling."
      />

      
      <div className="ct-card p-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#9FB0CC]">Target Risk ≤</span>
              <span className="font-mono font-bold text-cyan-300">
                {(targetRisk * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                aria-label="Target risk slider"
                min={0.001}
                max={0.6}
                step={0.01}
                value={targetRisk}
                onChange={(e) => setTargetRisk(Number(e.target.value))}
                className="w-36 accent-cyan-400"
              />
              <button
                type="button"
                onClick={() => {
                  setTargetRisk(0.001);
                  runSearch(0.001);
                }}
                className="rounded border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-mono text-rose-200 hover:bg-rose-500/20"
              >
                Test 0.1%
              </button>
              <button
                type="button"
                onClick={() => {
                  setTargetRisk(0.3);
                  runSearch(0.3);
                }}
                className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/20"
              >
                30%
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[#9FB0CC] block">Max Cost (₹)</span>
            <input
              type="number"
              value={maxCostInr}
              step={10000}
              onChange={(e) => setMaxCostInr(Number(e.target.value) || 100000)}
              className="w-24 rounded border border-[#1E2B45] bg-[#060B16] px-2 py-1 font-mono text-[#E6EDF7]"
            />
          </div>

          <div className="space-y-1">
            <span className="text-[#9FB0CC] block">Allowed Levers</span>
            <div className="flex items-center gap-2 font-mono text-[11px]">
              {['cooling_command', 'load'].map((lv) => (
                <label
                  key={lv}
                  className="inline-flex items-center gap-1 cursor-pointer text-[#E6EDF7]"
                >
                  <input
                    type="checkbox"
                    checked={allowedLevers.includes(lv)}
                    onChange={(e) => {
                      setAllowedLevers((prev) =>
                        e.target.checked
                          ? [...prev, lv]
                          : prev.filter((x) => x !== lv)
                      );
                    }}
                    className="accent-cyan-400"
                  />
                  {lv}
                </label>
              ))}
            </div>
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#9FB0CC] cursor-pointer">
            <input
              type="checkbox"
              checked={enforceRateLimit}
              onChange={(e) => setEnforceRateLimit(e.target.checked)}
              className="accent-cyan-400"
            />
            Enforce slew limits
          </label>
        </div>

        <button
          type="button"
          disabled={searching}
          onClick={() => runSearch()}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-[#060B16] hover:bg-cyan-400 transition-colors disabled:opacity-60"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {searching ? 'Searching counterfactual space...' : 'Find minimum intervention'}
        </button>
      </div>

      
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 ct-card p-4 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-[#E6EDF7]">
              Counterfactual Search Visualisation
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#060B16] border border-[#1E2B45] p-0.5 text-[11px]">
              {[
                { id: '1d' as const, label: '1-D Risk Curve' },
                { id: '2d' as const, label: '2-D Heatmap' },
                { id: 'pareto' as const, label: 'Pareto Frontier' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setVizTab(t.id)}
                  className={cn(
                    'rounded px-2.5 py-1 font-medium transition-colors',
                    vizTab === t.id
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                      : 'text-[#9FB0CC]'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {scanFrame && (
            <div className="rounded-lg border border-cyan-500/40 bg-cyan-950/25 px-3 py-1.5 text-xs font-mono text-cyan-200 flex items-center justify-between">
              <span>{scanFrame.message}</span>
              <span>
                Step {scanFrame.step}/{scanFrame.totalSteps}
              </span>
            </div>
          )}

          {vizTab === '1d' && (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={optOutput.curve1D.map((d) => ({
                    ...d,
                    riskPct: Number((d.risk * 100).toFixed(1)),
                  }))}
                >
                  <CartesianGrid stroke="#1E2B45" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="value"
                    tick={{ fontSize: 10, fill: '#9FB0CC' }}
                    label={{
                      value: 'do(cooling_command)',
                      position: 'insideBottom',
                      offset: -2,
                      fill: '#62748F',
                      fontSize: 10,
                    }}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#9FB0CC' }}
                    domain={[0, 100]}
                    unit="%"
                  />
                  <RTooltip
                    contentStyle={{
                      backgroundColor: '#0B1220',
                      borderColor: '#1E2B45',
                      fontSize: '11px',
                    }}
                  />
                  <ReferenceLine
                    y={targetRisk * 100}
                    stroke="#34D399"
                    strokeDasharray="4 3"
                    label={{
                      value: `Target ${(targetRisk * 100).toFixed(0)}%`,
                      fill: '#34D399',
                      fontSize: 10,
                    }}
                  />
                  {scanFrame && (
                    <ReferenceLine
                      x={scanFrame.candidateValue}
                      stroke="#FBBF24"
                      strokeWidth={2}
                    />
                  )}
                  <ReferenceLine
                    x={rec.action.to}
                    stroke="#22D3EE"
                    strokeWidth={2}
                    label={{
                      value: `min do=${rec.action.to.toFixed(2)}`,
                      fill: '#22D3EE',
                      fontSize: 10,
                      position: 'top',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="riskPct"
                    stroke="#A78BFA"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#22D3EE' }}
                    name="Predicted Risk %"
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {vizTab === '2d' && (
            <div className="space-y-2">
              <div className="text-[11px] text-[#9FB0CC] flex items-center justify-between">
                <span>
                  2-D Feasible Region (cooling_command × load) — green border = risk ≤{' '}
                  {(targetRisk * 100).toFixed(0)}%
                </span>
                <span className="font-mono text-cyan-300">
                  ★ = min-cost optimum
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {optOutput.grid2D.map((cell, idx) => {
                  const isOpt =
                    Math.abs(cell.cooling - rec.action.to) < 0.04 &&
                    cell.load === 0.8;
                  const rPct = Math.round(cell.risk * 100);
                  return (
                    <div
                      key={idx}
                      title={`cmd=${cell.cooling}, load=${cell.load} → risk ${rPct}%, cost ${formatInr(cell.costInr)}`}
                      className={cn(
                        'rounded-lg p-2 text-center font-mono text-[10px] border transition-all',
                        cell.feasible
                          ? 'border-emerald-400/70'
                          : 'border-[#1E2B45]',
                        isOpt && 'ring-2 ring-cyan-400'
                      )}
                      style={{
                        backgroundColor:
                          rPct <= targetRisk * 100
                            ? 'rgba(52, 211, 153, 0.22)'
                            : rPct < 60
                              ? 'rgba(251, 191, 36, 0.18)'
                              : 'rgba(251, 113, 133, 0.22)',
                      }}
                    >
                      <div className="font-bold text-[#E6EDF7]">
                        {isOpt ? '★ ' : ''}
                        {rPct}%
                      </div>
                      <div className="text-[9px] text-[#9FB0CC]">
                        c:{cell.cooling} l:{cell.load}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {vizTab === 'pareto' && (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid stroke="#1E2B45" strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="costInr"
                    name="Cost (₹)"
                    tick={{ fontSize: 10, fill: '#9FB0CC' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="riskPct"
                    name="Risk %"
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#9FB0CC' }}
                  />
                  <ZAxis range={[60, 220]} />
                  <RTooltip
                    contentStyle={{
                      backgroundColor: '#0B1220',
                      borderColor: '#1E2B45',
                      fontSize: '11px',
                    }}
                  />
                  <Scatter
                    name="Pareto Options"
                    data={optOutput.pareto.map((p) => ({
                      ...p,
                      riskPct: Math.round(p.risk * 100),
                    }))}
                    fill="#22D3EE"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          )}

          <SoWhat
            text={
              rec.status === 'NO_FEASIBLE_ACTION'
                ? `Target risk ${(targetRisk * 100).toFixed(1)}% is unreachable under current constraints; best achievable is ${( (rec.bestAchievableRisk ?? rec.riskAfter) * 100 ).toFixed(1)}%.`
                : `Setting cooling_command = ${rec.action.to.toFixed(2)} is the smallest safe step that pushes risk below ${(targetRisk * 100).toFixed(0)}% without throttling production.`
            }
          />
        </div>

        
        <div className="xl:col-span-5 ct-card p-4 flex flex-col justify-between space-y-3 border-cyan-500/35">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <StatusPill
                tone={statusTone}
                label={rec.status}
                icon={
                  rec.status === 'RECOMMENDED'
                    ? 'check'
                    : rec.status === 'CONDITIONAL'
                      ? 'warn'
                      : 'fail'
                }
              />
              <span className="font-mono text-[11px] text-[#9FB0CC]">
                Actionability: <strong className="text-emerald-300">{rec.actionabilityScore}/100</strong> · {rec.timeToDecisionSec}s
              </span>
            </div>

            {rec.status === 'NO_FEASIBLE_ACTION' ? (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/25 p-3 space-y-1 text-xs">
                <div className="font-semibold text-rose-200">
                  No Feasible Action Meets Target
                </div>
                <p className="text-[#9FB0CC]">{rec.bindingConstraint}</p>
                <div className="font-mono text-amber-300 pt-1">
                  Best achievable risk: {((rec.bestAchievableRisk ?? rec.riskAfter) * 100).toFixed(1)}%
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#1E2B45] bg-[#060B16] p-3.5 space-y-2">
                <div className="text-[11px] uppercase tracking-wider text-[#62748F]">
                  Smallest Safe Causal Intervention
                </div>
                <div className="font-mono text-lg font-bold text-cyan-300">
                  do({rec.action.variable}: {rec.action.from.toFixed(2)} →{' '}
                  {rec.action.to.toFixed(2)})
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-rose-300">
                    Before: {(rec.riskBefore * 100).toFixed(1)}%
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#62748F]" />
                  <span className="text-emerald-300 font-bold">
                    After: {(rec.riskAfter * 100).toFixed(1)}% (CI{' '}
                    {(rec.ci[0] * 100).toFixed(0)}–{(rec.ci[1] * 100).toFixed(0)}%)
                  </span>
                </div>
              </div>
            )}

            
            <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
              {rec.causalPath.map((node, i) => (
                <React.Fragment key={node}>
                  <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-emerald-200">
                    {node}
                  </span>
                  {i < rec.causalPath.length - 1 && (
                    <ArrowRight className="h-2.5 w-2.5 text-emerald-400" />
                  )}
                </React.Fragment>
              ))}
            </div>

            
            <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-[#9FB0CC]">Causal Red Team (6 gates)</span>
              <div className="flex items-center gap-1.5">
                {rec.redTeam.map((rt) => (
                  <span
                    key={rt.id}
                    title={`${rt.name}: ${rt.status}`}
                    className={cn(
                      'h-2.5 w-2.5 rounded-full',
                      rt.status === 'PASSED'
                        ? 'bg-emerald-400'
                        : rt.status === 'WARNING'
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                    )}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setActiveModule('evidence')}
                  className="ml-1.5 font-mono text-[10px] text-cyan-300 underline"
                >
                  Inspect
                </button>
              </div>
            </div>

            
            <ul className="space-y-1 text-[11px] text-[#9FB0CC]">
              {rec.assumptions.map((a) => (
                <li key={a} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-cyan-400 shrink-0" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#1E2B45]">
            <button
              type="button"
              disabled={applying || rec.status === 'BLOCKED' || rec.status === 'NO_FEASIBLE_ACTION'}
              onClick={handleApplyAndAudit}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-[#060B16] hover:bg-emerald-400 transition-colors disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {applying
                ? 'Applying to Virtual Twin...'
                : 'Apply to Virtual Twin & Record Audit'}
            </button>

            {appliedAudit && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 text-xs font-mono flex items-center justify-between">
                <span className="text-emerald-200">
                  Predicted {(appliedAudit.predictedRisk * 100).toFixed(1)}% vs Actual{' '}
                  {(appliedAudit.actualRisk * 100).toFixed(1)}%
                </span>
                <span className="text-cyan-300">
                  err {appliedAudit.error >= 0 ? `+${(appliedAudit.error * 100).toFixed(1)}%` : `${(appliedAudit.error * 100).toFixed(1)}%`}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setInterventionDraft({
                    variable: rec.action.variable,
                    value: rec.action.to,
                  });
                  setActiveModule('what-if');
                }}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#1E2B45] bg-[#060B16] py-1.5 text-xs text-[#E6EDF7] hover:border-cyan-400"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Adjust in What-if
              </button>
              <button
                type="button"
                onClick={() => setCopilotOpen(true)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 py-1.5 text-xs text-indigo-200 hover:bg-indigo-500/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Explain (Copilot)
              </button>
            </div>
          </div>
        </div>
      </div>

      
      <div className="ct-card p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#E6EDF7] flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-emerald-400" />
              Financial Impact & ROI Comparison (Per Incident)
            </h2>
            <p className="text-xs text-[#9FB0CC]">
              Without fixwize: false fix on aux_sensor, ₹4,75,000 loss · With fixwize: ₹18,500 action, failure avoided
            </p>
          </div>

          <Popover.Root>
            <Popover.Trigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2B45] bg-[#060B16] px-2.5 py-1 text-xs text-[#9FB0CC] hover:text-cyan-300"
              >
                <Settings2 className="h-3.5 w-3.5" />
                Cost model
              </button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                sideOffset={6}
                align="end"
                className="z-50 w-72 rounded-xl border border-[#1E2B45] bg-[#0B1220] p-3.5 shadow-2xl space-y-2.5 text-xs"
              >
                <div className="font-semibold text-[#E6EDF7]">
                  Editable Cost Assumptions (INR)
                </div>
                <label className="block">
                  <span className="text-[10px] text-[#62748F]">
                    Pump seizure + downtime (₹)
                  </span>
                  <input
                    type="number"
                    value={costModel.seizureAndDowntimeInr}
                    onChange={(e) =>
                      setCostModel({
                        seizureAndDowntimeInr: Number(e.target.value) || 450000,
                      })
                    }
                    className="mt-1 w-full rounded border border-[#1E2B45] bg-[#060B16] px-2 py-1 font-mono text-[#E6EDF7]"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] text-[#62748F]">
                    Wasted aux_sensor dispatch (₹)
                  </span>
                  <input
                    type="number"
                    value={costModel.wastedAuxServiceInr}
                    onChange={(e) =>
                      setCostModel({
                        wastedAuxServiceInr: Number(e.target.value) || 25000,
                      })
                    }
                    className="mt-1 w-full rounded border border-[#1E2B45] bg-[#060B16] px-2 py-1 font-mono text-[#E6EDF7]"
                  />
                </label>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl border border-rose-500/35 bg-rose-950/15 p-4">
            <div className="text-xs text-rose-300 font-medium">Do Nothing</div>
            <div className="font-mono text-2xl font-bold text-[#E6EDF7] mt-1 tabular-nums">
              {formatInr(countDoNothing)}
            </div>
            <div className="text-[11px] text-[#9FB0CC] mt-1">
              Unplanned pump seizure + line downtime
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/40 bg-amber-950/15 p-4">
            <div className="text-xs text-amber-300 font-medium">
              Baseline ML Fix (aux_sensor)
            </div>
            <div className="font-mono text-2xl font-bold text-[#E6EDF7] mt-1 tabular-nums">
              {formatInr(countMl)}
            </div>
            <div className="text-[11px] text-[#9FB0CC] mt-1">
              ₹25,000 wasted servicing trap + pump still fails
            </div>
          </div>

          <div className="rounded-xl border-2 border-emerald-400/60 bg-emerald-950/25 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-300 font-semibold">
                fixwize Fix
              </span>
              <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-mono text-emerald-200">
                Net Savings {formatInr(countSavings)}
              </span>
            </div>
            <div className="font-mono text-2xl font-bold text-emerald-300 mt-1 tabular-nums">
              {formatInr(countTwin)}
            </div>
            <div className="text-[11px] text-emerald-100/80 mt-1">
              Incremental coolant pump power only · Failure avoided
            </div>
          </div>
        </div>
      </div>

      
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-6 ct-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#E6EDF7] flex items-center gap-2">
              <Calculator className="h-4 w-4 text-cyan-400" />
              Annualised Plant Impact Calculator
            </h3>
            <span className="rounded bg-indigo-500/15 border border-indigo-400/30 px-2 py-0.5 text-[10px] font-mono text-indigo-200">
              Illustrative projection
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
              <span className="text-[10px] text-[#62748F] block">Pumps</span>
              <input
                type="number"
                value={calcPumps}
                min={1}
                onChange={(e) => setCalcPumps(Math.max(1, Number(e.target.value)))}
                className="w-full bg-transparent font-mono text-sm font-bold text-[#E6EDF7] outline-none mt-0.5"
              />
            </label>
            <label className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
              <span className="text-[10px] text-[#62748F] block">Incidents/yr</span>
              <input
                type="number"
                value={calcIncidentsPerYr}
                min={1}
                onChange={(e) =>
                  setCalcIncidentsPerYr(Math.max(1, Number(e.target.value)))
                }
                className="w-full bg-transparent font-mono text-sm font-bold text-[#E6EDF7] outline-none mt-0.5"
              />
            </label>
            <label className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
              <span className="text-[10px] text-[#62748F] block">Downtime hrs</span>
              <input
                type="number"
                value={calcDowntimeHrs}
                min={1}
                onChange={(e) =>
                  setCalcDowntimeHrs(Math.max(1, Number(e.target.value)))
                }
                className="w-full bg-transparent font-mono text-sm font-bold text-[#E6EDF7] outline-none mt-0.5"
              />
            </label>
            <label className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
              <span className="text-[10px] text-[#62748F] block">Loss ₹/hr</span>
              <input
                type="number"
                step={5000}
                value={calcHrCost}
                min={1000}
                onChange={(e) =>
                  setCalcHrCost(Math.max(1000, Number(e.target.value)))
                }
                className="w-full bg-transparent font-mono text-sm font-bold text-[#E6EDF7] outline-none mt-0.5"
              />
            </label>
          </div>

          <div className="rounded-xl bg-emerald-950/20 border border-emerald-500/35 p-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[#9FB0CC]">
                Projected Annual Net Savings ({calcPumps} pumps × {calcIncidentsPerYr} events/yr)
              </div>
              <div className="font-mono text-xl font-bold text-emerald-300 mt-0.5">
                {formatInr(annualNetSavings)} / year
              </div>
            </div>
            <div className="text-right font-mono text-xs text-cyan-300">
              Payback &lt; 1 incident
            </div>
          </div>
        </div>

        
        <div className="xl:col-span-6 ct-card p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#E6EDF7]">
            Action Queue (Ranked Alternatives)
          </h3>
          <div className="space-y-2">
            {optOutput.queue.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#1E2B45] bg-[#060B16] px-3 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusPill
                      tone={
                        item.priority === 'Critical'
                          ? 'rose'
                          : item.priority === 'High'
                            ? 'amber'
                            : 'cyan'
                      }
                      label={item.priority}
                    />
                    <span className="text-xs font-semibold text-[#E6EDF7] truncate">
                      {item.title}
                    </span>
                    {item.manual && (
                      <span className="rounded bg-slate-500/20 px-1.5 py-0.5 text-[9px] font-mono text-slate-300">
                        Manual task
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#9FB0CC] mt-1">
                    {item.detail}
                  </p>
                </div>
                {item.variable && item.targetVal !== undefined && (
                  <button
                    type="button"
                    onClick={() => {
                      setInterventionDraft({
                        variable: item.variable!,
                        value: item.targetVal!,
                      });
                      setActiveModule('what-if');
                    }}
                    className="shrink-0 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
                  >
                    Open
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <NextModuleFooter customLabel="Next: Verify Proof in Evidence & Reports" />
    </div>
  );
};

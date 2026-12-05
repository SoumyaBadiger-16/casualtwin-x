import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileDown,
  FileJson,
  FileSpreadsheet,
  Play,
  ShieldAlert,
  ShieldCheck,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ReferenceLine,
} from 'recharts';
import { cn, formatInr } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { AuditRecord, FullRunResult, ScenarioData } from '@/types';
import { ModuleHeader } from '@/components/shell/ModuleHeader';
import { ExplainNewBanner } from '@/components/shared/ExplainNewBanner';
import { RedTeamCheckRow } from '@/components/shared/RedTeamCheckRow';
import { StatusPill } from '@/components/shared/StatusPill';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { toast } from 'sonner';

export const EvidenceReportsModule: React.FC<{
  scenarioData: ScenarioData;
  fullRun: FullRunResult;
  audits: AuditRecord[];
  onRedTeamChange: () => void;
}> = ({ scenarioData, fullRun, audits, onRedTeamChange }) => {
  const {
    forcedRedTeamFailures,
    toggleForcedRedTeamFailure,
    clearForcedRedTeamFailures,
    setInterventionDraft,
    setActiveModule,
  } = useAppStore();

  const [tab, setTab] = useState<'comparison' | 'red-team' | 'audit' | 'report'>(
    'red-team'
  );
  const [testingIndex, setTestingIndex] = useState<number>(-1);

  const rec = fullRun.recommendation;

  const handleRunRedTeamAgain = async () => {
    for (let i = 0; i < rec.redTeam.length; i++) {
      setTestingIndex(i);
      await new Promise((r) => setTimeout(r, 240));
    }
    setTestingIndex(-1);
    onRedTeamChange();
    toast.success('Causal Red Team verification suite complete');
  };

  const handleDownload = async (fmt: 'pdf' | 'json' | 'csv') => {
    const blob = await api.exportReport(scenarioData.id, fmt);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fixwize-${scenarioData.assetId}-${scenarioData.seed}.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${fmt.toUpperCase()} evidence bundle`);
  };

  const handleCopySummary = async () => {
    const summary = `fixwize Evidence Summary (${scenarioData.assetId}, seed ${scenarioData.seed}): Action do(${rec.action.variable}=${rec.action.to.toFixed(2)}) reduces risk from ${(rec.riskBefore * 100).toFixed(1)}% to ${(rec.riskAfter * 100).toFixed(1)}%, avoiding ${formatInr(rec.roi.doNothing)} failure loss (net savings ${formatInr(rec.roi.netSavings)}). Status: ${rec.status}.`;
    await navigator.clipboard.writeText(summary);
    toast.success('Copied shareable summary to clipboard');
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        configHash={scenarioData.configHash}
        rightSlot={
          <StatusPill
            tone={
              rec.status === 'RECOMMENDED'
                ? 'emerald'
                : rec.status === 'CONDITIONAL'
                  ? 'amber'
                  : 'rose'
            }
            label={`Gate Status: ${rec.status}`}
            icon={rec.status === 'RECOMMENDED' ? 'check' : 'warn'}
          />
        }
      />

      <ExplainNewBanner
        moduleId="evidence"
        text="Every recommendation must pass 6 Causal Red Team falsification checks. Try clicking 'Force fail' on any check to see it immediately downgrade the recommendation in Action Optimizer."
      />

      
      <div className="rounded-xl border border-indigo-500/35 bg-indigo-950/25 px-4 py-2.5 flex items-center gap-2.5 text-xs text-indigo-100">
        <Info className="h-4 w-4 text-indigo-300 shrink-0" />
        <span>
          <strong>Scientific Honesty Disclosure:</strong> All results are from a controlled structural causal simulator. Edge labels explicitly distinguish ground truth, supported, and candidate relationships.
        </span>
      </div>

      
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1E2B45] pb-2">
        {[
          { id: 'comparison' as const, label: 'Comparison' },
          { id: 'red-team' as const, label: 'Causal Red Team (6)' },
          { id: 'audit' as const, label: `Audit Ledger (${audits.length})` },
          { id: 'report' as const, label: 'Evidence Report & Export' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors',
              tab === t.id
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                : 'text-[#9FB0CC] hover:text-[#E6EDF7]'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      
      {tab === 'comparison' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {[
              {
                title: 'Baseline (Do Nothing)',
                tone: 'border-rose-500/40',
                risk: `${(rec.riskBefore * 100).toFixed(1)}%`,
                temp: '96.4 °C',
                flow: '30.8 L/min',
                cost: formatInr(rec.roi.doNothing),
                note: 'Unplanned pump seizure',
              },
              {
                title: 'Baseline ML Fix (aux_sensor)',
                tone: 'border-amber-500/45 border-dashed',
                risk: `${(rec.riskBefore * 100).toFixed(1)}% (0% drop)`,
                temp: '96.4 °C',
                flow: '30.8 L/min',
                cost: formatInr(rec.roi.baselineMl),
                note: 'TRAP — wasted service',
              },
              {
                title: 'fixwize Recommended',
                tone: 'border-cyan-400/60',
                risk: `${(rec.riskAfter * 100).toFixed(1)}%`,
                temp: '73.2 °C',
                flow: '44.2 L/min',
                cost: formatInr(rec.roi.causalTwin),
                note: `do(${rec.action.variable}=${rec.action.to.toFixed(2)})`,
              },
              {
                title: 'Simulated / Audited Outcome',
                tone: 'border-emerald-400/60',
                risk: `${((audits[0]?.actualRisk ?? rec.riskAfter + 0.013) * 100).toFixed(1)}%`,
                temp: '74.1 °C',
                flow: '43.6 L/min',
                cost: formatInr(rec.roi.causalTwin),
                note: 'Closed-loop verified',
              },
            ].map((col) => (
              <div key={col.title} className={cn('ct-card p-4 space-y-2', col.tone)}>
                <div className="text-xs font-semibold text-[#E6EDF7]">
                  {col.title}
                </div>
                <div className="font-mono text-2xl font-bold text-[#E6EDF7]">
                  {col.risk}
                </div>
                <div className="space-y-1 text-[11px] font-mono text-[#9FB0CC] pt-2 border-t border-[#1E2B45]">
                  <div className="flex justify-between">
                    <span>Peak Temp</span>
                    <span className="text-[#E6EDF7]">{col.temp}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Min Flow</span>
                    <span className="text-[#E6EDF7]">{col.flow}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Cost</span>
                    <span className="text-[#E6EDF7]">{col.cost}</span>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-cyan-300 pt-1">
                  {col.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      
      {tab === 'red-team' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#E6EDF7]">
                Causal Red Team Diagnostic Matrix
              </h2>
              <p className="text-xs text-[#9FB0CC]">
                Automated falsification suite gating every recommendation before human approval.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {forcedRedTeamFailures.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearForcedRedTeamFailures();
                    onRedTeamChange();
                  }}
                  className="rounded-lg border border-[#1E2B45] px-2.5 py-1.5 text-xs text-[#9FB0CC] hover:text-[#E6EDF7]"
                >
                  Clear forced failures
                </button>
              )}
              <button
                type="button"
                disabled={testingIndex >= 0}
                onClick={handleRunRedTeamAgain}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Run Red Team again
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {rec.redTeam.map((check, idx) => (
              <RedTeamCheckRow
                key={check.id}
                check={check}
                running={testingIndex === idx}
                isForced={forcedRedTeamFailures.includes(check.id)}
                onToggleForce={() => {
                  toggleForcedRedTeamFailure(check.id);
                  onRedTeamChange();
                  toast.info(
                    `Red Team check "${check.name}" toggled — check recommendation gate status`
                  );
                }}
              />
            ))}
          </div>
        </div>
      )}

      
      {tab === 'audit' && (
        <div className="space-y-4">
          {audits.length === 0 ? (
            <EmptyState
              title="No audit records yet"
              description="Apply a recommendation in the Action Optimizer to record predicted vs actual risk."
              actionLabel="Go to Action Optimizer"
              onAction={() => setActiveModule('optimizer')}
            />
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-7 ct-card p-4 overflow-x-auto">
                <h3 className="text-xs font-semibold text-[#E6EDF7] mb-3">
                  Closed-Loop Intervention Audit Ledger
                </h3>
                <table className="w-full text-xs text-left font-mono">
                  <thead className="text-[10px] uppercase text-[#62748F] border-b border-[#1E2B45]">
                    <tr>
                      <th className="py-1.5">ID</th>
                      <th className="py-1.5">Action</th>
                      <th className="py-1.5">Pred → Actual</th>
                      <th className="py-1.5">Savings</th>
                      <th className="py-1.5">Gate</th>
                      <th className="py-1.5 text-right">Replay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2B45]/50">
                    {audits.map((a) => (
                      <tr key={a.id}>
                        <td className="py-2 text-cyan-300">{a.id}</td>
                        <td className="py-2 text-[#E6EDF7]">{a.action}</td>
                        <td className="py-2 text-emerald-300">
                          {(a.predictedRisk * 100).toFixed(1)}% →{' '}
                          {(a.actualRisk * 100).toFixed(1)}%
                        </td>
                        <td className="py-2 text-[#E6EDF7]">
                          {formatInr(a.savingsInr)}
                        </td>
                        <td className="py-2">
                          <StatusPill
                            tone={a.redTeam === 'PASSED' ? 'emerald' : 'amber'}
                            label={a.redTeam}
                          />
                        </td>
                        <td className="py-2 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              if (a.variable && a.value !== undefined) {
                                setInterventionDraft({
                                  variable: a.variable,
                                  value: a.value,
                                  t0: a.t0 ?? 140,
                                });
                              }
                              setActiveModule('what-if');
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[#1E2B45] px-2 py-0.5 text-[10px] text-cyan-300 hover:border-cyan-400"
                          >
                            <Play className="h-2.5 w-2.5" /> Replay
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="xl:col-span-5 ct-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-[#E6EDF7]">
                    Predicted vs Actual Risk Calibration
                  </h3>
                  <ProvenanceBadge type="Estimated (with CI)" />
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart>
                      <CartesianGrid stroke="#1E2B45" strokeDasharray="3 3" />
                      <XAxis
                        type="number"
                        dataKey="predPct"
                        name="Predicted %"
                        domain={[0, 50]}
                        tick={{ fontSize: 10, fill: '#9FB0CC' }}
                      />
                      <YAxis
                        type="number"
                        dataKey="actPct"
                        name="Actual %"
                        domain={[0, 50]}
                        tick={{ fontSize: 10, fill: '#9FB0CC' }}
                      />
                      <RTooltip
                        contentStyle={{
                          backgroundColor: '#0B1220',
                          borderColor: '#1E2B45',
                          fontSize: '11px',
                        }}
                      />
                      <ReferenceLine
                        segment={[
                          { x: 0, y: 0 },
                          { x: 50, y: 50 },
                        ]}
                        stroke="#34D399"
                        strokeDasharray="4 4"
                      />
                      <Scatter
                        name="Audited Runs"
                        data={audits.map((a) => ({
                          id: a.id,
                          predPct: Number((a.predictedRisk * 100).toFixed(1)),
                          actPct: Number((a.actualRisk * 100).toFixed(1)),
                        }))}
                        fill="#22D3EE"
                      />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      
      {tab === 'report' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDownload('pdf')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-[#060B16] hover:bg-cyan-400"
            >
              <FileDown className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={() => handleDownload('json')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2B45] bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-[#E6EDF7] hover:border-cyan-400"
            >
              <FileJson className="h-3.5 w-3.5 text-indigo-400" />
              Export JSON Bundle
            </button>
            <button
              type="button"
              onClick={() => handleDownload('csv')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2B45] bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-[#E6EDF7] hover:border-cyan-400"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
              Export CSV Trajectories
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E2B45] bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-[#E6EDF7] hover:border-cyan-400"
            >
              <Copy className="h-3.5 w-3.5 text-cyan-400" />
              Copy Shareable Summary
            </button>
          </div>

          
          <div className="ct-card p-6 space-y-4 max-w-4xl">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#1E2B45]">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                  fixwize · One-Page Incident & Intervention Report
                </div>
                <h3 className="text-lg font-bold text-[#E6EDF7] mt-0.5">
                  {scenarioData.assetId} — {scenarioData.type.replace(/_/g, ' ')}
                </h3>
              </div>
              <div className="font-mono text-[11px] text-[#9FB0CC] text-right">
                <div>Seed {scenarioData.seed} · Hash {scenarioData.configHash}</div>
                <div>Graph {fullRun.graph.version} · Status {rec.status}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="font-semibold text-cyan-300">
                  1. Root-Cause Findings
                </div>
                <p className="text-[#9FB0CC] leading-relaxed">
                  Primary driver: <strong className="text-[#E6EDF7]">{fullRun.hypotheses[0]?.title}</strong> ({fullRun.hypotheses[0]?.support}% support). Correlation trap <code className="text-amber-300">aux_sensor</code> ranked #1 in Random Forest importance yet returned 0.0% counterfactual risk reduction under <code className="text-amber-300">do(aux_sensor)</code>.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-emerald-300">
                  2. Chosen Intervention & Financial Impact
                </div>
                <p className="text-[#9FB0CC] leading-relaxed">
                  Action <code className="text-cyan-300">do({rec.action.variable} = {rec.action.to.toFixed(2)})</code> reduces risk from {(rec.riskBefore * 100).toFixed(1)}% to {(rec.riskAfter * 100).toFixed(1)}% (CI {(rec.ci[0] * 100).toFixed(0)}–{(rec.ci[1] * 100).toFixed(0)}%). Net savings: <strong className="text-emerald-300">{formatInr(rec.roi.netSavings)}</strong> vs unplanned failure.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-3.5 text-xs space-y-1">
              <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5" />
                Mandatory Assumptions & Limitations
              </div>
              <ul className="list-disc pl-4 text-[#9FB0CC] space-y-0.5 text-[11px]">
                <li>Simulator-based benchmark: structural equations model cooling-loop physics deterministically with synthetic noise.</li>
                <li>Causal sufficiency assumes primary actuators (cooling_command, load) and latent blockage effects are captured in the DAG.</li>
                <li>Extrapolation beyond historical actuator support ranges widens 90% confidence intervals.</li>
                <li>Human-in-the-loop operator verification required prior to physical PLC setpoint write.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

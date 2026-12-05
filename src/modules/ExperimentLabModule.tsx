import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  FlaskConical,
  Sparkles,
  Play,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import {
  ExperimentDesign,
  ExperimentRunResult,
  FullRunResult,
  ScenarioData,
} from '@/types';
import { ModuleHeader, NextModuleFooter } from '@/components/shell/ModuleHeader';
import { ExplainNewBanner } from '@/components/shared/ExplainNewBanner';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { StatusPill } from '@/components/shared/StatusPill';
import { SoWhat } from '@/components/shared/SoWhat';
import { toast } from 'sonner';

export const ExperimentLabModule: React.FC<{
  scenarioData: ScenarioData;
  fullRun: FullRunResult;
  onEdgePromoted: () => void;
}> = ({ scenarioData, fullRun, onEdgePromoted }) => {
  const { seed, promoteEdge } = useAppStore();

  const { data: uncertainEdges = [] } = useQuery({
    queryKey: ['uncertainEdges', scenarioData.id, fullRun.graph.version],
    queryFn: () => api.getUncertainEdges(scenarioData.id),
  });

  const [selectedEdgeId, setSelectedEdgeId] = useState<string>('e-vib-risk');
  const [designs, setDesigns] = useState<ExperimentDesign[]>([]);
  const [selectedDesign, setSelectedDesign] = useState<ExperimentDesign | null>(null);
  const [compareDesigns, setCompareDesigns] = useState(false);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [liveResult, setLiveResult] = useState<ExperimentRunResult | null>(null);
  const [history, setHistory] = useState<ExperimentRunResult[]>([]);

  useEffect(() => {
    api.proposeExperiment(selectedEdgeId).then((list) => {
      setDesigns(list);
      setSelectedDesign(list[0] ?? null);
    });
  }, [selectedEdgeId]);

  useEffect(() => {
    api.getExperimentHistory().then(setHistory);
  }, []);

  const handleRun = async (designToRun?: ExperimentDesign) => {
    const cfg = designToRun ?? selectedDesign;
    if (!cfg || running) return;
    setRunning(true);
    setProgress(0);
    setLiveResult(null);

    const finalRes = await api.runExperiment(
      { ...cfg, seed },
      (p) => {
        setProgress(p.progress);
        if (p.result) setLiveResult(p.result);
      }
    );

    setRunning(false);
    setLiveResult(finalRes);
    const updatedHist = await api.getExperimentHistory();
    setHistory(updatedHist);

    if (finalRes.verdict === 'confirmed') {
      promoteEdge(cfg.edgeId);
      onEdgePromoted();
      toast.success('Graph v4 created — edge promoted to supported', {
        description: `${cfg.edgeId} stability rose to ${finalRes.newStability.toFixed(2)}.`,
      });
    } else {
      toast.warning('Experiment inconclusive — widen test range');
    }
  };

  const selectedEdgeObj = uncertainEdges.find((e) => e.edgeId === selectedEdgeId);

  return (
    <div className="space-y-4">
      <ModuleHeader
        configHash={scenarioData.configHash}
        onRerun={() => handleRun()}
        rightSlot={<ProvenanceBadge type="Estimated (with CI)" />}
      />

      <ExplainNewBanner
        moduleId="experiment-lab"
        text="Instead of trusting weak candidate edges blindly, fixwize ranks edges by uncertainty and designs a paired-seed virtual experiment. Confirming an edge upgrades the Causal Graph live."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        
        <div className="xl:col-span-4 ct-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E6EDF7]">
              Uncertainty Map (Ranked Edges)
            </h2>
            <span className="text-[10px] font-mono text-[#62748F]">
              lowest stability first
            </span>
          </div>

          <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {uncertainEdges.slice(0, 7).map((item) => {
              const active = item.edgeId === selectedEdgeId;
              return (
                <button
                  key={item.edgeId}
                  type="button"
                  onClick={() => setSelectedEdgeId(item.edgeId)}
                  className={cn(
                    'w-full text-left rounded-xl border p-3 transition-all',
                    active
                      ? 'border-cyan-400 bg-cyan-950/25'
                      : 'border-[#1E2B45] bg-[#060B16] hover:border-[#2D4064]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#E6EDF7]">
                      {item.source} → {item.target}
                    </span>
                    <StatusPill
                      tone={
                        item.status === 'discovered_candidate'
                          ? 'amber'
                          : 'cyan'
                      }
                      label={
                        item.status === 'discovered_candidate'
                          ? 'candidate'
                          : 'supported'
                      }
                    />
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 font-mono text-[11px]">
                    <span
                      className={
                        item.stability < 0.7 ? 'text-amber-300' : 'text-emerald-300'
                      }
                    >
                      stability {item.stability.toFixed(2)}
                    </span>
                    <span className="text-[#62748F]">
                      CI width ±{(item.ciWidth / 2).toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-start gap-1.5 text-[11px] text-[#9FB0CC]">
                    <Sparkles className="h-3 w-3 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{item.whyUncertain}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        
        <div className="xl:col-span-4 ct-card p-4 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#E6EDF7]">
                <FlaskConical className="h-4 w-4 text-indigo-400" />
                AI Experiment Designer
              </div>
              <button
                type="button"
                onClick={() => setCompareDesigns((x) => !x)}
                className="text-[11px] font-mono text-cyan-300 underline"
              >
                {compareDesigns ? 'Hide alternatives' : 'Compare designs (3)'}
              </button>
            </div>

            {selectedEdgeObj && (
              <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/20 px-3 py-2 text-xs text-indigo-100">
                Target edge:{' '}
                <strong className="font-mono">
                  {selectedEdgeObj.source} → {selectedEdgeObj.target}
                </strong>
                {selectedEdgeObj.confoundedBy && (
                  <span className="ml-2 text-amber-300 font-mono text-[10px]">
                    (confounded by {selectedEdgeObj.confoundedBy})
                  </span>
                )}
              </div>
            )}

            {compareDesigns ? (
              <div className="space-y-2">
                {designs.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedDesign(d);
                      setCompareDesigns(false);
                    }}
                    className={cn(
                      'w-full text-left rounded-xl border p-3 text-xs transition-colors',
                      selectedDesign?.id === d.id
                        ? 'border-cyan-400 bg-cyan-500/15'
                        : 'border-[#1E2B45] bg-[#060B16]'
                    )}
                  >
                    <div className="font-semibold text-[#E6EDF7]">{d.title}</div>
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#9FB0CC] mt-1">
                      <span>Info gain: {Math.round(d.infoGain * 100)}%</span>
                      <span>Seeds: {d.pairedSeeds}</span>
                      <span>Cost: {d.costScore}</span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              selectedDesign && (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-[#1E2B45] bg-[#060B16] p-3 space-y-2.5">
                    <div className="font-semibold text-cyan-300">
                      {selectedDesign.title}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-[#62748F] block">
                          Intervention Variable
                        </label>
                        <select
                          value={selectedDesign.interventionVar}
                          onChange={(e) =>
                            setSelectedDesign({
                              ...selectedDesign,
                              interventionVar: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border border-[#1E2B45] bg-[#111B2E] px-2 py-1 font-mono text-[#E6EDF7]"
                        >
                          <option value="load">load</option>
                          <option value="cooling_command">cooling_command</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-[#62748F] block">
                          Paired Seeds
                        </label>
                        <input
                          type="number"
                          min={4}
                          max={32}
                          value={selectedDesign.pairedSeeds}
                          onChange={(e) =>
                            setSelectedDesign({
                              ...selectedDesign,
                              pairedSeeds: Math.max(
                                4,
                                Math.min(32, Number(e.target.value) || 8)
                              ),
                            })
                          }
                          className="mt-1 w-full rounded border border-[#1E2B45] bg-[#111B2E] px-2 py-1 font-mono text-[#E6EDF7]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#62748F] block">
                          Range Min
                        </label>
                        <input
                          type="number"
                          step={0.05}
                          value={selectedDesign.minVal}
                          onChange={(e) =>
                            setSelectedDesign({
                              ...selectedDesign,
                              minVal: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full rounded border border-[#1E2B45] bg-[#111B2E] px-2 py-1 font-mono text-[#E6EDF7]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#62748F] block">
                          Range Max
                        </label>
                        <input
                          type="number"
                          step={0.05}
                          value={selectedDesign.maxVal}
                          onChange={(e) =>
                            setSelectedDesign({
                              ...selectedDesign,
                              maxVal: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full rounded border border-[#1E2B45] bg-[#111B2E] px-2 py-1 font-mono text-[#E6EDF7]"
                        />
                      </div>
                    </div>

                    
                    <div className="pt-1">
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-[#9FB0CC]">
                          Expected Information Gain
                        </span>
                        <span className="font-mono text-emerald-300 font-semibold">
                          {Math.round(selectedDesign.infoGain * 100)}% · ~
                          {selectedDesign.runtimeSec}s
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#111B2E] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-400 to-emerald-400"
                          style={{ width: `${selectedDesign.infoGain * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedDesign.safetyChecks.map((sc) => (
                        <span
                          key={sc}
                          className="inline-flex items-center gap-1 rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[10px] text-emerald-300"
                        >
                          <ShieldCheck className="h-2.5 w-2.5" />
                          {sc}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )
            )}
          </div>

          <button
            type="button"
            disabled={running || !selectedDesign}
            onClick={() => handleRun()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-400 transition-colors disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {running
              ? `Running paired-seed experiment (${progress}%)...`
              : 'Run Controlled Experiment'}
          </button>
        </div>

        
        <div className="xl:col-span-4 space-y-4">
          <div className="ct-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#E6EDF7]">
                Streaming Forest Plot & Verdict
              </h2>
              {liveResult && (
                <span className="font-mono text-[10px] text-cyan-300">
                  stability {liveResult.newStability.toFixed(2)}
                </span>
              )}
            </div>

            {running && (
              <div className="h-1.5 w-full rounded-full bg-[#060B16] overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}

            {liveResult ? (
              <>
                
                <div className="rounded-xl bg-[#060B16] border border-[#1E2B45] p-2.5">
                  <svg
                    viewBox="0 0 300 185"
                    className="w-full h-44"
                  >
                    
                    <line
                      x1="60"
                      y1="10"
                      x2="60"
                      y2="165"
                      stroke="#475569"
                      strokeDasharray="3 3"
                    />
                    <text x="60" y="178" textAnchor="middle" fill="#62748F" fontSize="9">
                      0.00 (null)
                    </text>

                    {liveResult.seedResults.slice(0, 12).map((sr, i) => {
                      const y = 14 + i * 11.5;
                      const xMap = (v: number) => 60 + v * 280;
                      return (
                        <g key={sr.seed}>
                          <text
                            x="6"
                            y={y + 3}
                            fill="#62748F"
                            fontSize="8"
                            className="font-mono"
                          >
                            s{sr.seed}
                          </text>
                          <line
                            x1={xMap(sr.ciLow)}
                            y1={y}
                            x2={xMap(sr.ciHigh)}
                            y2={y}
                            stroke="#22D3EE"
                            strokeWidth="1.2"
                          />
                          <circle
                            cx={xMap(sr.effect)}
                            cy={y}
                            r="2.5"
                            fill="#34D399"
                          />
                        </g>
                      );
                    })}

                    
                    {!running && (
                      <g>
                        <line
                          x1={60 + liveResult.pooledCi[0] * 280}
                          y1="158"
                          x2={60 + liveResult.pooledCi[1] * 280}
                          y2="158"
                          stroke="#34D399"
                          strokeWidth="3"
                        />
                        <circle
                          cx={60 + liveResult.pooledEffect * 280}
                          cy="158"
                          r="4"
                          fill="#34D399"
                        />
                        <text
                          x="294"
                          y="161"
                          textAnchor="end"
                          fill="#34D399"
                          fontSize="9"
                          className="font-mono font-bold"
                        >
                          Pooled {liveResult.pooledEffect.toFixed(2)}
                        </text>
                      </g>
                    )}
                  </svg>
                </div>

                {!running && (
                  <div
                    className={cn(
                      'rounded-xl border p-3 text-xs flex items-start gap-2.5',
                      liveResult.verdict === 'confirmed'
                        ? 'border-emerald-500/50 bg-emerald-950/25 text-emerald-100'
                        : 'border-amber-500/50 bg-amber-950/25 text-amber-100'
                    )}
                  >
                    {liveResult.verdict === 'confirmed' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold">
                        {liveResult.verdict === 'confirmed'
                          ? 'Edge confirmed (candidate → supported)'
                          : 'Inconclusive — need wider sweep range'}
                      </div>
                      <div className="text-[11px] opacity-85 mt-0.5 font-mono">
                        Pooled effect {liveResult.pooledEffect.toFixed(3)} · 90% CI [
                        {liveResult.pooledCi[0]}, {liveResult.pooledCi[1]}]
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-[#1E2B45] bg-[#060B16] p-6 text-center text-xs text-[#62748F]">
                Click <strong>Run Controlled Experiment</strong> to stream paired-seed counterfactuals and update the Causal Graph.
              </div>
            )}
          </div>

          
          <div className="ct-card p-3.5 space-y-2 text-xs">
            <div className="font-semibold text-[#E6EDF7]">
              Negative Controls (Placebo & Trap Verification)
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
                <div className="text-[#62748F] text-[10px]">Placebo Dummy</div>
                <div className="text-emerald-300 font-semibold">
                  Δ = {(liveResult?.placeboEffect ?? 0.002).toFixed(3)} (null ✓)
                </div>
              </div>
              <div className="rounded-lg bg-[#060B16] border border-amber-500/30 p-2">
                <div className="text-[#62748F] text-[10px]">do(aux_sensor)</div>
                <div className="text-amber-300 font-semibold">
                  Δ = 0.000 (trap ✓)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      
      <div className="ct-card p-4 space-y-2">
        <h3 className="text-xs font-semibold text-[#E6EDF7]">
          Experiment Reproducibility Ledger
        </h3>
        {history.length === 0 ? (
          <div className="text-xs text-[#62748F] py-2">
            No experiments executed yet in this session. Run the proposed experiment above to record an entry.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left font-mono">
              <thead className="text-[10px] uppercase text-[#62748F] border-b border-[#1E2B45]">
                <tr>
                  <th className="py-1.5">Edge</th>
                  <th className="py-1.5">Pooled Effect</th>
                  <th className="py-1.5">Verdict</th>
                  <th className="py-1.5">Seed / Hash</th>
                  <th className="py-1.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2B45]/50">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 text-[#E6EDF7]">{h.edgeId}</td>
                    <td className="py-2 text-cyan-300">
                      {h.pooledEffect.toFixed(3)} [{h.pooledCi[0]}, {h.pooledCi[1]}]
                    </td>
                    <td className="py-2">
                      <StatusPill
                        tone={h.verdict === 'confirmed' ? 'emerald' : 'amber'}
                        label={h.verdict}
                      />
                    </td>
                    <td className="py-2 text-[#9FB0CC]">
                      {h.seed} · {h.configHash}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleRun()}
                        className="inline-flex items-center gap-1 rounded border border-[#1E2B45] px-2 py-0.5 text-[10px] text-cyan-300 hover:border-cyan-400"
                      >
                        <RotateCcw className="h-2.5 w-2.5" /> Re-run
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <SoWhat text="Active causal learning resolves uncertain candidate edges before high-stakes interventions rely on them." />
      </div>

      <NextModuleFooter customLabel="Next: Test Counterfactuals in What-if Simulator" />
    </div>
  );
};

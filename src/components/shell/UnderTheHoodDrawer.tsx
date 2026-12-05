import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Code2, CheckCircle2, ArrowRight, Server, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

const STAGES = [
  {
    id: 'data',
    name: 'Data',
    duration: '12 ms',
    method: 'Typed ingestion + temporal split (70/30)',
    inputs: '300-step time-series + event markers',
    outputs: 'Normalized tensor & missingness mask',
  },
  {
    id: 'val',
    name: 'Validation',
    duration: '18 ms',
    method: 'Flatline, z-score outlier & drift detector',
    inputs: 'Sensor streams',
    outputs: 'Data Quality Score + column warnings',
  },
  {
    id: 'ml',
    name: 'Baseline ML',
    duration: '64 ms',
    method: 'Random Forest / Pearson correlation ranking',
    inputs: 'Observational features',
    outputs: 'AUROC 0.91 · ranks aux_sensor #1 (trap!)',
  },
  {
    id: 'disc',
    name: 'Causal Discovery',
    duration: '142 ms',
    method: 'Lagged Granger + partial corr + 15-window bootstrap',
    inputs: 'Piecewise-stationary regime windows',
    outputs: 'Layered DAG + stability scores + candidate edges',
  },
  {
    id: 'scm',
    name: 'SCM',
    duration: '22 ms',
    method: 'Structural Causal Model equations (τ=0,1)',
    inputs: 'Discovered DAG + calibrated coefficients',
    outputs: 'Noise-matched structural twin',
  },
  {
    id: 'do',
    name: 'do() Engine',
    duration: '38 ms',
    method: 'Graph surgery + paired exogenous noise replay',
    inputs: 'Intervention do(X=x, t0, H)',
    outputs: 'Factual vs Counterfactual + 90% CI + ATE',
  },
  {
    id: 'opt',
    name: 'Optimizer',
    duration: '85 ms',
    method: 'Constrained bisection + 2D grid + Pareto sweep',
    inputs: 'Target risk, slew bounds, INR cost model',
    outputs: 'Smallest safe lever (cooling_command = 0.88)',
  },
  {
    id: 'rt',
    name: 'Red Team',
    duration: '44 ms',
    method: '6 automated falsification & sensitivity gates',
    inputs: 'Recommendation + trap/placebo permutations',
    outputs: 'Status gate (RECOMMENDED / CONDITIONAL / BLOCKED)',
  },
  {
    id: 'audit',
    name: 'Audit',
    duration: '15 ms',
    method: 'Closed-loop predicted vs actual logger',
    inputs: 'Applied intervention outcome',
    outputs: 'Immutable audit ledger & residual error',
  },
];

export const UnderTheHoodDrawer: React.FC<{
  seed: number;
  configHash: string;
}> = ({ seed, configHash }) => {
  const open = useAppStore((s) => s.underTheHoodOpen);
  const setOpen = useAppStore((s) => s.setUnderTheHoodOpen);
  const [selected, setSelected] = useState(STAGES[3]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs" />
        <Dialog.Content className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-2xl border-l border-[#1E2B45] bg-[#0B1220] p-6 overflow-y-auto shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E2B45]">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-cyan-400" />
              <Dialog.Title className="text-sm font-semibold text-[#E6EDF7]">
                Under the Hood — fixwize Execution Pipeline
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg p-1 text-[#62748F] hover:text-[#E6EDF7]"
                aria-label="Close Under the Hood"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-xs text-[#9FB0CC] mt-2">
            Every recommendation passes through 9 deterministic stages. Click any stage to inspect its inputs, outputs, and mathematical method.
          </Dialog.Description>

          
          <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#1E2B45] bg-[#060B16] p-3">
            {STAGES.map((st, idx) => (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  onClick={() => setSelected(st)}
                  className={cn(
                    'flex flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition-all',
                    selected.id === st.id
                      ? 'border-cyan-400 bg-cyan-500/15 text-[#E6EDF7]'
                      : 'border-[#1E2B45] bg-[#111B2E] text-[#9FB0CC] hover:border-cyan-500/40'
                  )}
                >
                  <div className="flex items-center gap-1 text-[11px] font-semibold">
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                    {st.name}
                  </div>
                  <div className="font-mono text-[10px] text-[#62748F]">
                    {st.duration}
                  </div>
                </button>
                {idx < STAGES.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-[#62748F] shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>

          
          <div className="mt-4 ct-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-cyan-300">
                Stage: {selected.name}
              </h3>
              <span className="font-mono text-xs text-emerald-300">
                Completed in {selected.duration} · seed {seed} · {configHash}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-3">
                <div className="text-[10px] uppercase text-[#62748F] font-semibold">
                  Method
                </div>
                <div className="text-[#E6EDF7] mt-1">{selected.method}</div>
              </div>
              <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-3">
                <div className="text-[10px] uppercase text-[#62748F] font-semibold">
                  Inputs
                </div>
                <div className="text-[#9FB0CC] mt-1">{selected.inputs}</div>
              </div>
              <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-3">
                <div className="text-[10px] uppercase text-[#62748F] font-semibold">
                  Outputs
                </div>
                <div className="text-emerald-200 mt-1">{selected.outputs}</div>
              </div>
            </div>
          </div>

          
          <div className="mt-5 ct-card p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E6EDF7]">
              <Server className="h-4 w-4 text-indigo-400" />
              Production Deployment Architecture (Swap-Ready Adapter)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              {[
                { label: 'Service Architecture', val: 'Modular Monolith' },
                { label: 'Persistence Path', val: 'SQLite → Postgres' },
                { label: 'API Layer', val: 'Stateless FastAPI' },
                { label: 'Live Updates', val: 'SSE Streaming' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2.5"
                >
                  <div className="text-[#62748F] text-[10px]">{item.label}</div>
                  <div className="font-mono text-[#E6EDF7] font-medium mt-0.5">
                    {item.val}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#9FB0CC]">
              Typed <code className="text-cyan-300">CausalTwinAPI</code> contract in{' '}
              <code className="text-cyan-300">src/services/api.ts</code> maps 1:1 to{' '}
              <code className="text-cyan-300">/api/v1/*</code> endpoints. Runs on a single CPU; discovery completes in &lt; 2 s.
            </p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

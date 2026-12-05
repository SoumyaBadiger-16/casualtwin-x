import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  FlaskConical,
  GitCompare,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Hypothesis } from '@/types';
import { StatusPill } from './StatusPill';

export const HypothesisCard: React.FC<{
  hypothesis: Hypothesis;
  compared?: boolean;
  onToggleCompare?: () => void;
  onTest?: () => void;
}> = ({ hypothesis, compared, onToggleCompare, onTest }) => {
  const verdictMeta =
    hypothesis.verdict === 'causal_driver'
      ? {
          tone: 'emerald' as const,
          label: 'Causal driver · plausible',
          border: 'border-emerald-500/35',
        }
      : hypothesis.verdict === 'contributing'
        ? {
            tone: 'cyan' as const,
            label: 'Contributing factor',
            border: 'border-cyan-500/30',
          }
        : {
            tone: 'amber' as const,
            label: 'Correlated only · rejected',
            border: 'border-amber-500/40 border-dashed',
          };

  return (
    <div
      className={cn(
        'ct-card p-4 flex flex-col justify-between gap-3 transition-all',
        verdictMeta.border,
        compared && 'ring-2 ring-indigo-400/70'
      )}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#0B1220] border border-[#1E2B45] text-[#E6EDF7]">
              {hypothesis.id}
            </span>
            <StatusPill tone={verdictMeta.tone} label={verdictMeta.label} />
          </div>
          <div className="text-right">
            <div className="font-mono text-lg font-bold text-[#E6EDF7] tabular-nums">
              {hypothesis.support}%
            </div>
            <div className="text-[10px] text-[#62748F]">causal support</div>
          </div>
        </div>

        <h3 className="text-sm font-semibold text-[#E6EDF7] leading-snug">
          {hypothesis.title}
        </h3>

        
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#0B1220] border border-[#1E2B45] p-2">
          {hypothesis.chain.map((node, idx) => (
            <React.Fragment key={node}>
              <span
                className={cn(
                  'font-mono text-[10px] px-1.5 py-0.5 rounded border',
                  node === 'aux_sensor'
                    ? 'border-amber-400/50 border-dashed text-amber-300 bg-amber-500/10'
                    : node === 'failure_risk'
                      ? 'border-rose-400/50 text-rose-300 bg-rose-500/10'
                      : 'border-cyan-400/30 text-cyan-200 bg-cyan-500/10'
                )}
              >
                {node}
              </span>
              {idx < hypothesis.chain.length - 1 && (
                <ArrowRight className="h-3 w-3 text-[#62748F]" />
              )}
            </React.Fragment>
          ))}
        </div>

        
        <div className="space-y-1.5">
          {hypothesis.evidence.map((ev, i) => (
            <div key={i} className="flex items-start gap-2 text-xs">
              {ev.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span className={ev.ok ? 'text-[#9FB0CC]' : 'text-rose-200/90'}>
                {ev.text}
              </span>
            </div>
          ))}
        </div>

        
        {hypothesis.counter.length > 0 && (
          <div className="rounded-lg bg-[#0B1220]/60 px-2.5 py-2 text-[11px] text-[#9FB0CC] border border-[#1E2B45]/70">
            <span className="font-semibold text-[#62748F] uppercase text-[10px] mr-1.5">
              Counter / Context:
            </span>
            {hypothesis.counter[0]}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1E2B45]">
        {onToggleCompare && (
          <button
            type="button"
            onClick={onToggleCompare}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
              compared
                ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                : 'border-[#1E2B45] bg-[#0B1220] text-[#9FB0CC] hover:text-[#E6EDF7]'
            )}
          >
            <GitCompare className="h-3.5 w-3.5" />
            {compared ? 'Comparing' : 'Compare'}
          </button>
        )}
        {onTest && (
          <button
            type="button"
            onClick={onTest}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/40 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 transition-colors ml-auto"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Test this hypothesis
          </button>
        )}
      </div>
    </div>
  );
};

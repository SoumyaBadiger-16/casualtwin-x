import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { RedTeamCheck } from '@/types';

export const RedTeamCheckRow: React.FC<{
  check: RedTeamCheck;
  running?: boolean;
  isForced?: boolean;
  onToggleForce?: () => void;
}> = ({ check, running, isForced, onToggleForce }) => {
  const [expanded, setExpanded] = useState(false);

  const badgeClass =
    check.status === 'PASSED'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
      : check.status === 'WARNING'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
        : 'bg-rose-500/15 text-rose-300 border-rose-500/40';

  const Icon =
    check.status === 'PASSED'
      ? CheckCircle2
      : check.status === 'WARNING'
        ? AlertTriangle
        : XCircle;

  return (
    <div className="rounded-xl border border-[#1E2B45] bg-[#0B1220]/70 p-3.5 transition-colors hover:border-[#2C3F64]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {running ? (
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400 shrink-0" />
          ) : (
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                check.status === 'PASSED'
                  ? 'text-emerald-400'
                  : check.status === 'WARNING'
                    ? 'text-amber-400'
                    : 'text-rose-400'
              )}
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-[#E6EDF7]">
                {check.name}
              </span>
              <span className="font-mono text-[10px] text-[#62748F]">
                {check.id}
              </span>
            </div>
            <p className="text-xs text-[#9FB0CC] mt-0.5">{check.detail}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onToggleForce && (
            <button
              type="button"
              onClick={onToggleForce}
              className={cn(
                'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                isForced
                  ? 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                  : 'border-[#1E2B45] bg-[#111B2E] text-[#9FB0CC] hover:text-[#E6EDF7]'
              )}
            >
              {isForced ? 'Restore check' : 'Force fail'}
            </button>
          )}
          <span
            className={cn(
              'rounded-full border px-2.5 py-0.5 text-[11px] font-mono font-semibold',
              badgeClass
            )}
          >
            {running ? 'TESTING...' : check.status}
          </span>
          <button
            type="button"
            onClick={() => setExpanded((x) => !x)}
            className="p-1 text-[#62748F] hover:text-[#E6EDF7]"
            aria-label="Toggle check details"
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {check.tippingPointMultiplier !== undefined && (
        <div className="mt-3 pt-2.5 border-t border-[#1E2B45]/70">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="text-[#9FB0CC]">
              Confounding Tipping-Point Gauge (strength vs <code className="text-cyan-300">load</code>)
            </span>
            <span className="font-mono text-emerald-300 font-semibold">
              {check.status === 'FAILED' ? '1.1×' : `${check.tippingPointMultiplier.toFixed(1)}×`} required to overturn
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#111B2E] overflow-hidden flex">
            <div
              className={cn(
                'h-full transition-all duration-500',
                check.status === 'FAILED' ? 'bg-rose-400' : 'bg-emerald-400'
              )}
              style={{
                width: `${Math.min(
                  100,
                  ((check.status === 'FAILED' ? 1.1 : check.tippingPointMultiplier) / 5) * 100
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {expanded && (
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-[#1E2B45]/70 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#62748F] font-semibold">
              What it tests
            </div>
            <div className="text-[#9FB0CC] mt-0.5">{check.whatItTests}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#62748F] font-semibold">
              Why it matters
            </div>
            <div className="text-[#9FB0CC] mt-0.5">{check.whyItMatters}</div>
          </div>
        </div>
      )}
    </div>
  );
};

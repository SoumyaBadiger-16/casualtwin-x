import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';
import { cn } from '@/lib/utils';
import { ProvenanceType } from '@/types';
import { ProvenanceBadge } from './ProvenanceBadge';
import { InfoTooltip } from './InfoTooltip';

export interface MetricTileProps {
  label: string;
  value: string | number;
  unit?: string;
  delta?: string;
  deltaTone?: 'good' | 'bad' | 'neutral';
  sparkline?: number[];
  sparkColor?: string;
  provenance: ProvenanceType;
  tooltipTerm?: string;
  alert?: boolean;
  onClick?: () => void;
}

export const MetricTile: React.FC<MetricTileProps> = ({
  label,
  value,
  unit,
  delta,
  deltaTone = 'neutral',
  sparkline,
  sparkColor = '#22D3EE',
  provenance,
  tooltipTerm,
  alert,
  onClick,
}) => {
  const data = (sparkline ?? []).map((v, idx) => ({ idx, v }));
  const DeltaIcon =
    deltaTone === 'good'
      ? ArrowDownRight
      : deltaTone === 'bad'
        ? ArrowUpRight
        : Minus;

  return (
    <div
      onClick={onClick}
      className={cn(
        'ct-card p-4 flex flex-col justify-between gap-2 transition-colors',
        onClick && 'cursor-pointer hover:border-cyan-400/50',
        alert && 'border-rose-500/60 animate-alert-pulse'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#9FB0CC]">
          <span>{label}</span>
          {tooltipTerm && <InfoTooltip term={tooltipTerm} />}
        </div>
        <ProvenanceBadge type={provenance} className="shrink-0" />
      </div>

      <div className="flex items-end justify-between gap-2 mt-1">
        <div>
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-2xl font-semibold tracking-tight text-[#E6EDF7] tabular-nums">
              {value}
            </span>
            {unit && (
              <span className="text-xs font-mono text-[#62748F]">{unit}</span>
            )}
          </div>
          {delta && (
            <div
              className={cn(
                'mt-1 inline-flex items-center gap-1 text-[11px] font-mono',
                deltaTone === 'good'
                  ? 'text-emerald-300'
                  : deltaTone === 'bad'
                    ? 'text-rose-300'
                    : 'text-[#9FB0CC]'
              )}
            >
              <DeltaIcon className="h-3 w-3" />
              <span>{delta}</span>
            </div>
          )}
        </div>

        {data.length > 2 && (
          <div className="h-10 w-24 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke={sparkColor}
                  strokeWidth={1.6}
                  fill={sparkColor}
                  fillOpacity={0.14}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

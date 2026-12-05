import React from 'react';
import { cn } from '@/lib/utils';
import { ProvenanceBadge } from './ProvenanceBadge';

export const RiskGauge: React.FC<{
  risk: number; // 0..1
  target?: number;
  alarm?: number;
  size?: number;
  label?: string;
}> = ({ risk, target = 0.3, alarm = 0.75, size = 128, label = 'Failure Risk' }) => {
  const pct = Math.round(Math.max(0, Math.min(1, risk)) * 100);
  const r = 46;
  const circ = 2 * Math.PI * r;
  const arcLen = circ * 0.75; // 270 degree gauge
  const offset = arcLen * (1 - pct / 100);

  const color =
    risk >= alarm ? '#FB7185' : risk >= target ? '#FBBF24' : '#34D399';
  const tickPos = (val: number) => {
    const deg = -225 + val * 270;
    const rad = (deg * Math.PI) / 180;
    return {
      x1: 60 + Math.cos(rad) * 39,
      y1: 60 + Math.sin(rad) * 39,
      x2: 60 + Math.cos(rad) * 53,
      y2: 60 + Math.sin(rad) * 53,
    };
  };

  const tTick = tickPos(target);
  const aTick = tickPos(alarm);

  return (
    <div
      className={cn(
        'ct-card p-3 flex items-center gap-3',
        risk >= alarm && 'border-rose-500/60 animate-alert-pulse'
      )}
    >
      <svg
        width={size * 0.8}
        height={size * 0.8}
        viewBox="0 0 120 120"
        className="shrink-0"
      >
        
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#1E2B45"
          strokeWidth="10"
          strokeDasharray={`${arcLen} ${circ}`}
          strokeLinecap="round"
          transform="rotate(135 60 60)"
        />
        
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={`${arcLen} ${circ}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(135 60 60)"
          style={{ transition: 'stroke-dashoffset 450ms ease-out, stroke 300ms' }}
        />
        
        <line
          {...tTick}
          stroke="#34D399"
          strokeWidth="2"
          strokeLinecap="round"
        />
        
        <line
          {...aTick}
          stroke="#FB7185"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x="60"
          y="58"
          textAnchor="middle"
          className="font-mono font-bold fill-[#E6EDF7]"
          fontSize="24"
        >
          {pct}%
        </text>
        <text
          x="60"
          y="75"
          textAnchor="middle"
          className="fill-[#62748F]"
          fontSize="9"
        >
          {risk >= alarm ? 'CRITICAL' : risk >= target ? 'ELEVATED' : 'SAFE'}
        </text>
      </svg>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="text-xs font-medium text-[#9FB0CC]">{label}</div>
        <ProvenanceBadge type="Estimated (with CI)" />
        <div className="flex items-center gap-3 text-[10px] font-mono text-[#62748F] pt-0.5">
          <span className="flex items-center gap-1">
            <span className="h-2 w-0.5 bg-emerald-400 inline-block" /> Target{' '}
            {Math.round(target * 100)}%
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-0.5 bg-rose-400 inline-block" /> Alarm{' '}
            {Math.round(alarm * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
};

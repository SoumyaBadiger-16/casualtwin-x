import React from 'react';
import { cn } from '@/lib/utils';
import { ProvenanceType } from '@/types';

const STYLE_MAP: Record<ProvenanceType, string> = {
  'Simulator ground truth':
    'bg-slate-400/10 text-slate-200 border-slate-400/30',
  'Discovered · supported':
    'bg-cyan-400/10 text-cyan-300 border-cyan-400/30',
  'Discovered · candidate':
    'bg-amber-400/10 text-amber-300 border-amber-400/35 border-dashed',
  'Estimated (with CI)':
    'bg-violet-400/10 text-violet-300 border-violet-400/30',
  'Synthetic benchmark':
    'bg-indigo-400/10 text-indigo-300 border-indigo-400/30',
};

export const ProvenanceBadge: React.FC<{
  type: ProvenanceType;
  className?: string;
}> = ({ type, className }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase',
        STYLE_MAP[type],
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {type}
    </span>
  );
};

import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export const ConstraintChip: React.FC<{
  name: string;
  ok: boolean;
  warn?: boolean;
  note?: string;
}> = ({ name, ok, warn, note }) => {
  const tone = !ok
    ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
    : warn
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
      : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300';

  const Icon = !ok ? XCircle : warn ? AlertTriangle : CheckCircle2;

  return (
    <div
      title={note}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium',
        tone
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{name}</span>
    </div>
  );
};

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Tone = 'emerald' | 'amber' | 'rose' | 'cyan' | 'indigo' | 'slate';

const TONE_CLASSES: Record<Tone, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
  indigo: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
  slate: 'bg-slate-500/15 text-slate-300 border-slate-500/35',
};

export const StatusPill: React.FC<{
  tone: Tone;
  label: string;
  icon?: 'check' | 'warn' | 'fail' | 'ai' | 'shield' | 'none';
  pulse?: boolean;
  className?: string;
}> = ({ tone, label, icon = 'none', pulse = false, className }) => {
  const Icon =
    icon === 'check'
      ? CheckCircle2
      : icon === 'warn'
        ? AlertTriangle
        : icon === 'fail'
          ? XCircle
          : icon === 'ai'
            ? Sparkles
            : icon === 'shield'
              ? ShieldAlert
              : null;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
        TONE_CLASSES[tone],
        pulse && 'animate-alert-pulse',
        className
      )}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" />}
      {label}
    </span>
  );
};

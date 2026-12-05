import React from 'react';
import {
  Database,
  Activity,
  Network,
  SearchCode,
  FlaskConical,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MODULE_ORDER, useAppStore } from '@/store/useAppStore';
import { ModuleId } from '@/types';

export const MODULE_META: {
  id: ModuleId;
  num: number;
  label: string;
  question: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'data-center',
    num: 1,
    label: 'Data Center',
    question: 'What data do we have, and can we trust it?',
    icon: Database,
  },
  {
    id: 'digital-twin',
    num: 2,
    label: 'Digital Twin',
    question: 'What is the machine doing right now, and is its behaviour changing?',
    icon: Activity,
  },
  {
    id: 'causal-graph',
    num: 3,
    label: 'Causal Graph',
    question: 'What really drives failure risk, and how sure are we?',
    icon: Network,
  },
  {
    id: 'investigation',
    num: 4,
    label: 'Incident Investigation',
    question: 'Why is it failing? Which explanations survive the evidence?',
    icon: SearchCode,
  },
  {
    id: 'experiment-lab',
    num: 5,
    label: 'Experiment Lab',
    question: 'Which relationship are we least sure about, and how do we test it?',
    icon: FlaskConical,
  },
  {
    id: 'what-if',
    num: 6,
    label: 'What-if Simulator',
    question: 'If we change something, what happens downstream?',
    icon: SlidersHorizontal,
  },
  {
    id: 'optimizer',
    num: 7,
    label: 'Action Optimizer',
    question: 'What is the smallest, cheapest, safe adjustment below target risk?',
    icon: Sparkles,
  },
  {
    id: 'evidence',
    num: 8,
    label: 'Evidence & Reports',
    question: 'Can we trust this recommendation? Show me the proof.',
    icon: ShieldCheck,
  },
];

export const LeftRail: React.FC = () => {
  const activeModule = useAppStore((s) => s.activeModule);
  const completedModules = useAppStore((s) => s.completedModules);
  const setActiveModule = useAppStore((s) => s.setActiveModule);

  const activeIdx = MODULE_ORDER.indexOf(activeModule);

  return (
    <aside
      aria-label="Primary Causal Workflow Navigation"
      className="ct-panel border-r w-16 lg:w-56 shrink-0 flex flex-col justify-between py-3 px-2 select-none"
    >
      <div className="relative space-y-1">
        
        <div
          aria-hidden
          className="hidden lg:block absolute left-[23px] top-6 bottom-6 w-px bg-[#1E2B45]"
        />
        <div
          aria-hidden
          className="hidden lg:block absolute left-[23px] top-6 w-px bg-gradient-to-b from-cyan-400 to-emerald-400 transition-all duration-300"
          style={{ height: `${Math.max(0, activeIdx) * 44}px` }}
        />

        {MODULE_META.map((m) => {
          const Icon = m.icon;
          const isActive = activeModule === m.id;
          const isDone = completedModules.includes(m.id) && !isActive;

          return (
            <button
              key={m.id}
              type="button"
              data-tour-id={`nav-${m.id}`}
              onClick={() => setActiveModule(m.id)}
              title={`${m.num}. ${m.label} — ${m.question}`}
              className={cn(
                'relative z-10 w-full flex items-center gap-2.5 rounded-xl px-2 py-2.5 text-left transition-all group',
                isActive
                  ? 'bg-cyan-500/15 border border-cyan-400/40 text-[#E6EDF7] shadow-[0_0_16px_-6px_rgba(34,211,238,0.45)]'
                  : 'border border-transparent text-[#9FB0CC] hover:bg-[#111B2E] hover:text-[#E6EDF7]'
              )}
            >
              <div
                className={cn(
                  'h-7 w-7 rounded-lg flex items-center justify-center shrink-0 border text-xs font-mono transition-colors',
                  isActive
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : isDone
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#060B16] border-[#1E2B45] text-[#62748F] group-hover:text-[#9FB0CC]'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>

              <div className="hidden lg:flex flex-col min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-medium truncate">
                    {m.num}. {m.label}
                  </span>
                  {isDone && (
                    <Check className="h-3 w-3 text-emerald-400 shrink-0" />
                  )}
                </div>
                <span className="text-[10px] text-[#62748F] truncate">
                  {m.question.split('?')[0]}?
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="hidden lg:block px-2 pt-3 border-t border-[#1E2B45] space-y-1.5">
        <div className="text-[10px] font-mono uppercase tracking-wider text-[#62748F]">
          Story Flow ({activeIdx + 1}/8)
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#060B16] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${((activeIdx + 1) / 8) * 100}%` }}
          />
        </div>
        <div className="text-[10px] text-[#62748F]">
          Keys <kbd className="font-mono text-[#9FB0CC]">1–8</kbd> ·{' '}
          <kbd className="font-mono text-[#9FB0CC]">⌘K</kbd>
        </div>
      </div>
    </aside>
  );
};

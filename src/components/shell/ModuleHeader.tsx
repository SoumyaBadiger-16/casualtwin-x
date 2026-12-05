import React from 'react';
import { ArrowRight } from 'lucide-react';
import { MODULE_ORDER, useAppStore } from '@/store/useAppStore';
import { MODULE_META } from './LeftRail';
import { ReproChip } from '../shared/ReproChip';

export const ModuleHeader: React.FC<{
  title?: string;
  question?: string;
  configHash?: string;
  onRerun?: () => void;
  rightSlot?: React.ReactNode;
}> = ({ title, question, configHash, onRerun, rightSlot }) => {
  const activeModule = useAppStore((s) => s.activeModule);
  const asset = useAppStore((s) => s.asset);
  const seed = useAppStore((s) => s.seed);
  const graphVersion = useAppStore((s) => s.graphVersion);

  const meta = MODULE_META.find((m) => m.id === activeModule);

  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#1E2B45]">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
            Module {meta?.num} · {asset}
          </span>
        </div>
        <h1 className="text-xl font-semibold text-[#E6EDF7] tracking-tight mt-0.5">
          {title ?? meta?.label}
        </h1>
        <p className="text-xs text-[#9FB0CC] mt-0.5">
          {question ?? meta?.question}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {configHash && (
          <ReproChip
            seed={seed}
            configHash={configHash}
            graphVersion={graphVersion}
            onRerun={onRerun}
          />
        )}
        {rightSlot}
      </div>
    </div>
  );
};

export const NextModuleFooter: React.FC<{ customLabel?: string }> = ({
  customLabel,
}) => {
  const activeModule = useAppStore((s) => s.activeModule);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const idx = MODULE_ORDER.indexOf(activeModule);
  if (idx === -1 || idx >= MODULE_ORDER.length - 1) return null;

  const nextId = MODULE_ORDER[idx + 1];
  const nextMeta = MODULE_META.find((m) => m.id === nextId);

  return (
    <div className="mt-6 pt-4 border-t border-[#1E2B45] flex items-center justify-between gap-3">
      <div className="text-xs text-[#62748F]">
        Step {idx + 1} of 8 complete · Next in story:{' '}
        <span className="text-[#9FB0CC]">{nextMeta?.question}</span>
      </div>
      <button
        type="button"
        onClick={() => setActiveModule(nextId)}
        className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 border border-cyan-400/50 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 transition-all shadow-[0_0_20px_-8px_rgba(34,211,238,0.6)]"
      >
        <span>{customLabel ?? `Next: ${nextMeta?.label}`}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

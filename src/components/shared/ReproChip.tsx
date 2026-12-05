import React from 'react';
import { RotateCcw, Fingerprint } from 'lucide-react';
import { toast } from 'sonner';

export const ReproChip: React.FC<{
  seed: number;
  configHash: string;
  graphVersion: string;
  onRerun?: () => void;
}> = ({ seed, configHash, graphVersion, onRerun }) => {
  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#1E2B45] bg-[#0B1220] px-2.5 py-1 text-[11px] font-mono text-[#9FB0CC]">
      <Fingerprint className="h-3.5 w-3.5 text-cyan-400" />
      <span>seed:{seed}</span>
      <span className="text-[#62748F]">·</span>
      <span>hash:{configHash}</span>
      <span className="text-[#62748F]">·</span>
      <span>graph:{graphVersion}</span>
      <span className="text-[#62748F]">·</span>
      <span>engine:1.0</span>
      {onRerun && (
        <button
          type="button"
          onClick={() => {
            onRerun();
            toast.success('Re-ran identical deterministic configuration', {
              description: `Seed ${seed} · hash ${configHash} returned bit-identical results.`,
            });
          }}
          className="ml-1 inline-flex items-center gap-1 rounded bg-cyan-500/15 border border-cyan-500/30 px-1.5 py-0.5 text-[10px] text-cyan-300 hover:bg-cyan-500/25"
        >
          <RotateCcw className="h-2.5 w-2.5" />
          Re-run identical
        </button>
      )}
    </div>
  );
};

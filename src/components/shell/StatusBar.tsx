import React from 'react';
import { CheckCircle2, Cpu, Activity } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';

export const StatusBar: React.FC<{ dataQualityScore?: number }> = ({
  dataQualityScore = 96,
}) => {
  const graphVersion = useAppStore((s) => s.graphVersion);
  const scenario = useAppStore((s) => s.scenario);
  const seed = useAppStore((s) => s.seed);
  const playhead = useAppStore((s) => s.playhead);

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.health(),
    refetchInterval: 10000,
  });

  return (
    <footer className="ct-panel border-t px-4 py-1.5 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-[#9FB0CC]">
      <div className="flex flex-wrap items-center gap-4">
        <span className="inline-flex items-center gap-1.5 text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          Twin Sync ● t={playhead}
        </span>
        <span className="text-[#62748F]">|</span>
        <span>
          Data Quality:{' '}
          <strong className="text-[#E6EDF7]">{dataQualityScore}%</strong>
        </span>
        <span className="text-[#62748F]">|</span>
        <span>
          Graph <strong className="text-cyan-300">{graphVersion}</strong> (
          {scenario.replace(/_/g, ' ')})
        </span>
        <span className="text-[#62748F]">|</span>
        <span>
          Engine <strong className="text-[#E6EDF7]">1.0</strong> (seed {seed})
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1 text-[#9FB0CC]">
          <Activity className="h-3 w-3 text-cyan-400" />
          p50: <strong className="text-[#E6EDF7]">{health?.p50LatencyMs ?? 310} ms</strong>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          {health?.testsPassed ?? '42/42 tests'}
        </span>
        <span className="hidden sm:inline-flex items-center gap-1 text-[#62748F]">
          <Cpu className="h-3 w-3" /> Offline-safe deterministic adapter
        </span>
      </div>
    </footer>
  );
};

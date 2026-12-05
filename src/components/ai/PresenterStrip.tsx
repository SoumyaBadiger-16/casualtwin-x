import React, { useEffect, useState } from 'react';
import { Clock, FileText, X } from 'lucide-react';
import { MODULE_ORDER, useAppStore } from '@/store/useAppStore';

const SPEAKER_NOTES: Record<string, string> = {
  'data-center': 'Emphasize temporal 70/30 split with zero future leakage and automatic quality diagnostics.',
  'digital-twin': 'Point out PUMP-07 live alert (82%+ risk) and click "Investigate why" to enter the causal story.',
  'causal-graph': 'Click do() on cooling_command vs aux_sensor to prove graph surgery visually.',
  investigation: 'Show the Correlation Trap Showdown: aux_sensor #1 in ML, 0.0% effect under do().',
  'experiment-lab': 'Run the paired-seed experiment to upgrade candidate edge vibration→risk live to Graph v4.',
  'what-if': 'Drag cooling_command to 0.88 (risk < 30%) and drag aux_sensor (zero change!).',
  optimizer: 'Highlight ₹4,31,500 net savings per incident and test target 0.1% for NO_FEASIBLE_ACTION.',
  evidence: 'Force-fail one Red Team check to prove the recommendation downgrades automatically.',
};

export const PresenterStrip: React.FC = () => {
  const { presenterMode, activeModule, setPresenterMode } = useAppStore();
  const [seconds, setSeconds] = useState(0);
  const [showNotes, setShowNotes] = useState(true);

  useEffect(() => {
    if (!presenterMode) {
      setSeconds(0);
      return;
    }
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [presenterMode]);

  if (!presenterMode) return null;

  const act = MODULE_ORDER.indexOf(activeModule) + 1;
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="bg-indigo-950/70 border-b border-indigo-500/40 px-4 py-1.5 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-3 font-mono">
        <span className="rounded bg-indigo-500/25 border border-indigo-400/50 px-2 py-0.5 text-[10px] text-indigo-200 font-semibold">
          PRESENTER MODE
        </span>
        <span className="inline-flex items-center gap-1 text-cyan-300">
          <Clock className="h-3.5 w-3.5" /> {mins}:{secs}
        </span>
        <span className="text-[#E6EDF7]">Act {act} / 8</span>
      </div>

      {showNotes && (
        <div className="text-[11px] text-indigo-100 flex-1 text-center truncate px-2">
          💡 {SPEAKER_NOTES[activeModule]}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowNotes((x) => !x)}
          className="inline-flex items-center gap-1 text-[11px] text-indigo-200 hover:text-white"
        >
          <FileText className="h-3 w-3" /> {showNotes ? 'Hide note' : 'Show note'}
        </button>
        <button
          type="button"
          onClick={() => setPresenterMode(false)}
          className="text-indigo-300 hover:text-white"
          aria-label="Exit presenter mode"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export const ExplainNewBanner: React.FC<{
  moduleId: string;
  text: string;
}> = ({ moduleId, text }) => {
  const explainNewMode = useAppStore((s) => s.explainNewMode);
  const dismissed = useAppStore((s) => s.dismissedExplainers);
  const dismissExplainer = useAppStore((s) => s.dismissExplainer);

  if (!explainNewMode || dismissed.includes(moduleId)) return null;

  return (
    <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-indigo-500/30 bg-indigo-950/25 px-3.5 py-2.5 text-xs text-indigo-100/90">
      <div className="flex items-start gap-2.5">
        <Sparkles className="h-4 w-4 text-indigo-300 shrink-0 mt-0.5" />
        <p className="leading-relaxed">{text}</p>
      </div>
      <button
        type="button"
        onClick={() => dismissExplainer(moduleId)}
        className="text-indigo-300/70 hover:text-indigo-100 p-0.5"
        aria-label="Dismiss explainer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

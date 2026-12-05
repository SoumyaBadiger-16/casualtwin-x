import React from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { HelpCircle } from 'lucide-react';

export const TERM_DEFINITIONS: Record<string, string> = {
  ATE: 'Average Treatment Effect — the expected change in failure risk caused by intervening with do(X = x).',
  'do()':
    'Pearl do-operator: forces a variable to a chosen value and severs its incoming causal arrows to simulate an action.',
  SHD: 'Structural Hamming Distance — number of edge additions, deletions, or reversals away from the ground-truth causal graph (lower is better).',
  AUROC:
    'Area Under ROC Curve — measures how well a model ranks risky vs safe moments (can still be fooled by correlation traps).',
  AUPRC:
    'Area Under Precision-Recall Curve — classification accuracy emphasizing rare failure alerts.',
  Brier:
    'Brier Score — mean squared error of predicted failure probabilities (0.00 is perfect).',
  CI: 'Confidence Interval (90%) — range capturing uncertainty across paired simulation seeds and bootstrap windows.',
  DAG: 'Directed Acyclic Graph — a map of cause-to-effect relationships with no feedback loops at a single instant.',
  'Bootstrap Stability':
    'Fraction of 15 rolling time windows where a causal edge is consistently re-discovered (≥ 0.70 required).',
  'Correlation Trap':
    'A sensor strongly correlated with failure because of a common cause (load), whose manipulation has zero effect on failure.',
};

export const InfoTooltip: React.FC<{
  term: string;
  text?: string;
  className?: string;
}> = ({ term, text, className }) => {
  const def = text ?? TERM_DEFINITIONS[term] ?? term;
  return (
    <Tooltip.Provider delayDuration={180}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button
            type="button"
            aria-label={`What is ${term}?`}
            className={`inline-flex items-center text-[#62748F] hover:text-cyan-300 transition-colors align-middle ${className ?? ''}`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            sideOffset={6}
            className="z-50 max-w-xs rounded-lg border border-[#1E2B45] bg-[#0B1220] px-3 py-2 text-xs leading-relaxed text-[#E6EDF7] shadow-xl"
          >
            <div className="font-semibold text-cyan-300 mb-0.5">{term}</div>
            <div className="text-[#9FB0CC]">{def}</div>
            <Tooltip.Arrow className="fill-[#1E2B45]" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
};

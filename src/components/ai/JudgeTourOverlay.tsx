import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Pause,
  Play,
  Sparkles,
  X,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { ModuleId } from '@/types';

interface TourStepDef {
  title: string;
  module: ModuleId;
  narration: string;
  speakerNote: string;
  problemCard?: string;
  action?: () => void;
}

const INNOVATIONS = [
  { name: 'Correlation Trap Showdown', module: 'investigation' as ModuleId },
  { name: 'Live Graph Surgery do()', module: 'causal-graph' as ModuleId },
  { name: 'Active Experiment Designer', module: 'experiment-lab' as ModuleId },
  { name: 'Minimum-Intervention Search', module: 'optimizer' as ModuleId },
  { name: 'Self-Downgrading Red Team', module: 'evidence' as ModuleId },
  { name: 'Grounded vs Unconstrained Copilot', module: 'investigation' as ModuleId },
  { name: 'Regime Graph Evolution', module: 'causal-graph' as ModuleId },
];

const SCORECARD = [
  { crit: 'Technical Implementation (25%)', proof: 'Real structural equations, 15-win bootstrap, Pipeline drawer' },
  { crit: 'Innovation & Originality (20%)', proof: 'Correlation Trap, Graph Surgery, Active Experiments, Red Team' },
  { crit: 'Problem Solving & Impact (20%)', proof: '₹4,31,500 saved/incident + Annualised Calculator' },
  { crit: 'User Experience (15%)', proof: 'One-question screens, SoWhat captions, Role lens, ⌘K' },
  { crit: 'Scalability & Feasibility (10%)', proof: '24-asset Fleet view, Template Transfer, Typed API' },
  { crit: 'Presentation & Demo (10%)', proof: 'Chaos Mode, Presenter Mode, Offline-safe deterministic twin' },
];

export const JudgeTourOverlay: React.FC = () => {
  const {
    tourActive,
    tourStep,
    tourVariant,
    stopTour,
    setTourStep,
    setActiveModule,
    setInterventionDraft,
  } = useAppStore();

  const [autoPlay, setAutoPlay] = useState(true);
  const [notesOpen, setNotesOpen] = useState(false);

  const steps: TourStepDef[] = [
    {
      title: '1. Live Risk Alert on PUMP-07',
      module: 'digital-twin',
      narration:
        'PUMP-07 crosses 82% failure risk as cooling flow drops. Ordinary predictive maintenance flags aux_sensor too — but which lever actually prevents failure?',
      speakerNote:
        'Start here: point out the pulsing Risk Gauge, cooling loop pipe narrowing, and the "Investigate why" CTA.',
      problemCard: 'Predictive maintenance finds correlations; operators need levers.',
    },
    {
      title: '2. Competing Hypotheses & Correlation Trap',
      module: 'investigation',
      narration:
        'Conventional ML ranks aux_sensor #1, yet do(aux_sensor) reduces risk by 0.0%. fixwize isolates cooling flow degradation as the true root cause.',
      speakerNote:
        'Highlight the Rank-Shift Slope Chart where aux_sensor plunges from #1 ML rank to #7 causal rank.',
    },
    {
      title: '3. Layered Causal Graph & Graph Surgery',
      module: 'causal-graph',
      narration:
        'Inspect the discovered DAG across regimes. Clicking do() severs incoming arrows in rose and lights up the emerald causal chain to failure_risk.',
      speakerNote:
        'Demonstrate Graph Evolution v1→v3 at the bottom and Precision/Recall/F1 = 0.94 in Metrics.',
    },
    {
      title: '4. Uncertainty-Driven Experiment Lab',
      module: 'experiment-lab',
      narration:
        'When an edge like vibration → failure_risk is only a candidate (stability 0.58), fixwize designs a paired-seed virtual experiment to settle it.',
      speakerNote:
        'Note the negative controls (placebo & trap) always returning null effect to prove rigor.',
    },
    {
      title: '5. Live Counterfactual What-if Simulator',
      module: 'what-if',
      narration:
        'Watch the counterfactual curve drop below the 30% target line when we apply do(cooling_command = 0.88) on the exact same noise seed.',
      speakerNote:
        'Then show that dragging aux_sensor leaves the factual and counterfactual lines identical.',
      action: () =>
        setInterventionDraft({
          variable: 'cooling_command',
          value: 0.88,
          t0: 140,
          horizon: 120,
        }),
    },
    {
      title: '6. Minimum-Intervention Action Optimizer',
      module: 'optimizer',
      narration:
        'Instead of over-actuating, the optimizer locates the smallest safe setpoint (0.88) saving ₹4,31,500 net per incident vs ₹4,75,000 wasted on the trap.',
      speakerNote:
        'Show the 1-D curve, 2-D feasible contour, and Annualised Impact Calculator.',
    },
    {
      title: '7. Causal Red Team & Evidence Report',
      module: 'evidence',
      narration:
        '6 automated falsification gates audit every recommendation before human sign-off, followed by closed-loop Predicted-vs-Actual logging and PDF export.',
      speakerNote:
        'Mention that forcing any Red Team check to fail immediately downgrades the recommendation.',
    },
    {
      title: '8. Innovation Map & Judging Scorecard',
      module: 'digital-twin',
      narration:
        'fixwize unites structural causal discovery, active experimentation, counterfactual simulation, and Red-Team verification in one offline-safe console.',
      speakerNote:
        'Invite judges to click Chaos Mode to inject any live fault and prove nothing is scripted.',
    },
  ];

  const current = steps[tourStep] ?? steps[0];

  useEffect(() => {
    if (!tourActive) return;
    setActiveModule(current.module);
    current.action?.();
  }, [tourActive, tourStep]);

  useEffect(() => {
    if (!tourActive || !autoPlay) return;
    const ms = tourVariant === '90s' ? 5000 : 10000;
    const id = window.setInterval(() => {
      const curr = useAppStore.getState().tourStep;
      if (curr < steps.length - 1) {
        setTourStep(curr + 1);
      } else {
        setAutoPlay(false);
      }
    }, ms);
    return () => window.clearInterval(id);
  }, [tourActive, autoPlay, tourVariant]);

  if (!tourActive) return null;

  return (
    <div className="fixed bottom-12 right-5 z-50 w-full max-w-md rounded-2xl border border-cyan-400/60 bg-[#0B1220]/95 backdrop-blur-md p-4 shadow-[0_18px_50px_rgba(0,0,0,0.75)] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-mono text-emerald-300">
            JUDGE TOUR ({tourVariant}) · {tourStep + 1}/{steps.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setNotesOpen((x) => !x)}
            className="rounded border border-[#1E2B45] px-2 py-0.5 text-[10px] text-[#9FB0CC] hover:text-cyan-300 flex items-center gap-1"
          >
            <FileText className="h-3 w-3" /> Notes
          </button>
          <button
            type="button"
            onClick={() => setAutoPlay((x) => !x)}
            className="rounded border border-[#1E2B45] p-1 text-[#9FB0CC] hover:text-cyan-300"
            aria-label={autoPlay ? 'Pause auto-play' : 'Resume auto-play'}
          >
            {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={stopTour}
            className="rounded p-1 text-[#62748F] hover:text-[#E6EDF7]"
            aria-label="Exit Judge Tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold text-[#E6EDF7]">{current.title}</h3>
        <p className="text-xs text-[#9FB0CC] mt-1 leading-relaxed">
          {current.narration}
        </p>
      </div>

      {current.problemCard && (
        <div className="rounded-lg border border-amber-500/35 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
          <strong>Core Problem:</strong> {current.problemCard}
        </div>
      )}

      {notesOpen && (
        <div className="rounded-lg border border-indigo-500/35 bg-indigo-950/25 px-3 py-2 text-[11px] text-indigo-100">
          <strong className="text-indigo-300">Presenter Note:</strong>{' '}
          {current.speakerNote}
        </div>
      )}

      
      {tourStep === steps.length - 1 && (
        <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
          <div className="rounded-xl border border-[#1E2B45] bg-[#060B16] p-2.5 space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-cyan-300 flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> 7 Core Innovations (Try Each)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {INNOVATIONS.map((inn) => (
                <button
                  key={inn.name}
                  type="button"
                  onClick={() => {
                    setActiveModule(inn.module);
                    stopTour();
                  }}
                  className="rounded-md border border-[#1E2B45] bg-[#111B2E] px-2 py-1 text-[10px] text-[#E6EDF7] hover:border-cyan-400"
                >
                  {inn.name} →
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-2.5 space-y-1">
            <div className="text-[10px] font-mono uppercase text-emerald-300">
              Judging Criteria Scorecard
            </div>
            {SCORECARD.map((s) => (
              <div key={s.crit} className="flex items-start gap-1.5 text-[10px]">
                <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#E6EDF7]">{s.crit}:</span>{' '}
                  <span className="text-[#9FB0CC]">{s.proof}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      
      <div className="flex items-center justify-between pt-2 border-t border-[#1E2B45]">
        <button
          type="button"
          disabled={tourStep === 0}
          onClick={() => setTourStep(Math.max(0, tourStep - 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-[#1E2B45] px-2.5 py-1 text-xs text-[#9FB0CC] hover:text-[#E6EDF7] disabled:opacity-40"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </button>

        <div className="flex items-center gap-1">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setTourStep(i)}
              className={cn(
                'h-1.5 rounded-full transition-all',
                i === tourStep ? 'w-4 bg-cyan-400' : 'w-1.5 bg-[#1E2B45]'
              )}
              aria-label={`Go to tour step ${i + 1}`}
            />
          ))}
        </div>

        {tourStep < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setTourStep(tourStep + 1)}
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1 text-xs font-semibold text-[#060B16] hover:bg-cyan-400"
          >
            Next <ArrowRight className="h-3 w-3" />
          </button>
        ) : (
          <button
            type="button"
            onClick={stopTour}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-[#060B16]"
          >
            Finish
          </button>
        )}
      </div>
    </div>
  );
};

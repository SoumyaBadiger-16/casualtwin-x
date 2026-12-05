import React, { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import {
  Zap,
  Play,
  Pause,
  Sparkles,
  Command as CmdIcon,
  HelpCircle,
  Code2,
  Presentation,
  RotateCcw,
  RefreshCw,
  Eye,
  Sun,
  Moon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { AssetId, FaultType, RoleLens, ScenarioType } from '@/types';
import { toast } from 'sonner';

const ASSETS: { id: AssetId; label: string }[] = [
  { id: 'PUMP-07', label: 'PUMP-07 (Alert)' },
  { id: 'PUMP-03', label: 'PUMP-03 (Healthy)' },
  { id: 'PUMP-11', label: 'PUMP-11 (Overload)' },
];

const SCENARIOS: { id: ScenarioType; label: string }[] = [
  { id: 'cooling_degradation', label: 'cooling_degradation' },
  { id: 'normal_operation', label: 'normal_operation' },
  { id: 'overload_fault', label: 'overload_fault' },
  { id: 'regime_change', label: 'regime_change' },
  { id: 'sensor_dropout', label: 'sensor_dropout' },
];

export const TopBar: React.FC<{
  currentRisk: number;
  onRegenerate: () => void;
}> = ({ currentRisk, onRegenerate }) => {
  const {
    asset,
    scenario,
    seed,
    fault,
    playing,
    speed,
    liveMode,
    copilotOpen,
    presenterMode,
    roleLens,
    showAssumptions,
    lightTheme,
    setAsset,
    setScenario,
    setSeed,
    setFault,
    injectChaos,
    resetDemoStart,
    setPlaying,
    setSpeed,
    setLiveMode,
    setCopilotOpen,
    startTour,
    setPresenterMode,
    setRoleLens,
    setShowAssumptions,
    toggleLightTheme,
    setCommandPaletteOpen,
    setGlossaryOpen,
    setUnderTheHoodOpen,
  } = useAppStore();

  const [seedInput, setSeedInput] = useState(String(seed));
  const [chaosOpen, setChaosOpen] = useState(false);

  const riskPct = Math.round(currentRisk * 100);
  const riskColor =
    currentRisk >= 0.75
      ? 'bg-rose-500/20 text-rose-200 border-rose-500/60 animate-alert-pulse'
      : currentRisk >= 0.3
        ? 'bg-amber-500/15 text-amber-200 border-amber-500/45'
        : 'bg-emerald-500/15 text-emerald-200 border-emerald-500/45';

  const triggerChaos = (f: FaultType, label: string) => {
    injectChaos(f, label);
    setChaosOpen(false);
    toast.warning(`Fault injected (${label}) · re-running causal discovery…`, {
      description: 'Hypotheses, graph edge strengths & optimizer updated live.',
    });
  };

  return (
    <header className="ct-panel border-b px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-30">
      
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 pr-2 border-r border-[#1E2B45]">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 flex items-center justify-center text-[#060B16] font-bold text-xs shadow-md">
            FW
          </div>
          <div className="leading-none">
            <div className="text-sm font-bold tracking-tight text-[#E6EDF7]">
              fix<span className="text-cyan-400">wize</span>
            </div>
          </div>
        </div>

        
        <select
          aria-label="Asset selector"
          value={asset}
          onChange={(e) => setAsset(e.target.value as AssetId)}
          className="rounded-lg border border-[#1E2B45] bg-[#060B16] px-2 py-1 text-xs font-mono text-[#E6EDF7] outline-none focus:border-cyan-400"
        >
          {ASSETS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </select>

        
        {!presenterMode && (
          <select
            aria-label="Scenario selector"
            value={scenario}
            onChange={(e) => setScenario(e.target.value as ScenarioType)}
            className="rounded-lg border border-[#1E2B45] bg-[#060B16] px-2 py-1 text-xs font-mono text-[#9FB0CC] outline-none focus:border-cyan-400"
          >
            {SCENARIOS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.label}
              </option>
            ))}
          </select>
        )}

        
        {!presenterMode && (
          <div className="flex items-center rounded-lg border border-[#1E2B45] bg-[#060B16] overflow-hidden">
            <span className="px-1.5 text-[10px] font-mono text-[#62748F]">
              seed
            </span>
            <input
              type="number"
              aria-label="Seed"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              onBlur={() => {
                const n = Number(seedInput);
                if (!Number.isNaN(n) && n > 0) setSeed(Math.floor(n));
              }}
              className="w-12 bg-transparent py-1 text-xs font-mono text-[#E6EDF7] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const n = Number(seedInput);
                if (!Number.isNaN(n) && n > 0) setSeed(Math.floor(n));
                onRegenerate();
                toast.success('Scenario regenerated deterministically');
              }}
              title="Regenerate scenario"
              className="px-1.5 py-1 text-[#9FB0CC] hover:text-cyan-300 border-l border-[#1E2B45]"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>
        )}

        
        <div className="flex items-center rounded-lg border border-[#1E2B45] bg-[#060B16] p-0.5 gap-1">
          <button
            type="button"
            onClick={() => setLiveMode(!liveMode)}
            className={cn(
              'rounded px-2 py-0.5 text-[10px] font-mono font-semibold transition-colors',
              liveMode
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'bg-indigo-500/20 text-indigo-300'
            )}
          >
            {liveMode ? 'LIVE' : 'REPLAY'}
          </button>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            title="Play/Pause timeline (Space)"
            className="p-1 text-[#9FB0CC] hover:text-[#E6EDF7]"
          >
            {playing ? (
              <Pause className="h-3 w-3" />
            ) : (
              <Play className="h-3 w-3" />
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              setSpeed(speed === 1 ? 2 : speed === 2 ? 4 : 1)
            }
            className="px-1.5 py-0.5 text-[10px] font-mono text-[#9FB0CC] hover:text-cyan-300"
          >
            {speed}×
          </button>
        </div>

        
        <div
          className={cn(
            'rounded-full border px-2.5 py-1 text-xs font-mono font-semibold flex items-center gap-1.5',
            riskColor
          )}
        >
          <span className="h-2 w-2 rounded-full bg-current" />
          Risk {riskPct}%
        </div>
      </div>

      
      <div className="flex flex-wrap items-center gap-1.5">
        
        <div className="hidden xl:flex items-center rounded-lg border border-[#1E2B45] bg-[#060B16] p-0.5">
          {(['operator', 'engineer', 'executive'] as RoleLens[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleLens(r)}
              className={cn(
                'rounded-md px-2 py-0.5 text-[10px] font-medium capitalize transition-colors',
                roleLens === r
                  ? 'bg-[#111B2E] text-cyan-300 border border-cyan-500/30'
                  : 'text-[#62748F] hover:text-[#9FB0CC]'
              )}
            >
              {r}
            </button>
          ))}
        </div>

        
        <Popover.Root open={chaosOpen} onOpenChange={setChaosOpen}>
          <Popover.Trigger asChild>
            <button
              type="button"
              data-tour-id="btn-chaos"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                fault
                  ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
              )}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Chaos Mode</span>
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              sideOffset={6}
              align="end"
              className="z-50 w-72 rounded-xl border border-[#1E2B45] bg-[#0B1220] p-3 shadow-2xl space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5" /> Judge Chaos Mode
                </span>
                <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[9px] font-mono text-emerald-300">
                  NOT SCRIPTED
                </span>
              </div>
              <p className="text-[11px] text-[#9FB0CC]">
                Try to break it! Inject a live fault to prove the structural equations, graph & optimizer recompute dynamically.
              </p>
              <div className="space-y-1.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    triggerChaos('pipe_blockage', 'Inject Pipe Blockage')
                  }
                  className="w-full text-left rounded-lg border border-[#1E2B45] bg-[#111B2E] px-3 py-1.5 text-xs text-[#E6EDF7] hover:border-rose-400/50"
                >
                  Inject Pipe Blockage (64% restriction)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerChaos('peak_load_surge', 'Trigger Peak Load Surge')
                  }
                  className="w-full text-left rounded-lg border border-[#1E2B45] bg-[#111B2E] px-3 py-1.5 text-xs text-[#E6EDF7] hover:border-amber-400/50"
                >
                  Trigger Peak Load Surge
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerChaos('sensor_dropout', 'Simulate Sensor Dropout')
                  }
                  className="w-full text-left rounded-lg border border-[#1E2B45] bg-[#111B2E] px-3 py-1.5 text-xs text-[#E6EDF7] hover:border-cyan-400/50"
                >
                  Simulate Sensor Dropout (vibration NaN)
                </button>
                <button
                  type="button"
                  onClick={() => triggerChaos('regime_change', 'Regime Change')}
                  className="w-full text-left rounded-lg border border-[#1E2B45] bg-[#111B2E] px-3 py-1.5 text-xs text-[#E6EDF7] hover:border-indigo-400/50"
                >
                  Regime Change (Unplanned shift)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFault(undefined);
                    setChaosOpen(false);
                    toast.success('Chaos faults cleared');
                  }}
                  className="w-full text-center rounded-lg border border-[#1E2B45] px-3 py-1.5 text-xs text-[#9FB0CC] hover:text-[#E6EDF7]"
                >
                  Reset Faults
                </button>
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        
        <Popover.Root>
          <Popover.Trigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
            >
              <Play className="h-3 w-3" />
              <span>Judge Tour</span>
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              sideOffset={6}
              align="end"
              className="z-50 w-56 rounded-xl border border-[#1E2B45] bg-[#0B1220] p-2.5 shadow-2xl space-y-1.5"
            >
              <div className="text-[11px] font-semibold text-[#E6EDF7] px-1">
                Select Guided Tour Pace
              </div>
              <button
                type="button"
                onClick={() => startTour('3min')}
                className="w-full text-left rounded-lg border border-[#1E2B45] bg-[#111B2E] px-2.5 py-1.5 text-xs text-[#E6EDF7] hover:border-emerald-400/50"
              >
                ▶ Full 3-Min Judge Tour (8 acts)
              </button>
              <button
                type="button"
                onClick={() => startTour('90s')}
                className="w-full text-left rounded-lg border border-[#1E2B45] bg-[#111B2E] px-2.5 py-1.5 text-xs text-[#E6EDF7] hover:border-cyan-400/50"
              >
                ⚡ 90-Sec Sprint Tour (Auto-play)
              </button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        {!presenterMode && (
          <>
            <button
              type="button"
              onClick={() => setShowAssumptions(!showAssumptions)}
              title="Show/hide assumption chips"
              className={cn(
                'hidden md:inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px]',
                showAssumptions
                  ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200'
                  : 'border-[#1E2B45] text-[#62748F]'
              )}
            >
              <Eye className="h-3 w-3" />
              Assumptions
            </button>

            <button
              type="button"
              onClick={() => setUnderTheHoodOpen(true)}
              title="Under the hood pipeline & architecture"
              className="rounded-lg border border-[#1E2B45] bg-[#060B16] p-1.5 text-[#9FB0CC] hover:text-cyan-300"
            >
              <Code2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setGlossaryOpen(true)}
              title="Causal AI Glossary"
              className="rounded-lg border border-[#1E2B45] bg-[#060B16] p-1.5 text-[#9FB0CC] hover:text-cyan-300"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleLightTheme}
              title="Toggle theme"
              className="rounded-lg border border-[#1E2B45] bg-[#060B16] p-1.5 text-[#9FB0CC] hover:text-cyan-300"
            >
              {lightTheme ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5" />
              )}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setPresenterMode(!presenterMode)}
          title="Presenter Mode (P)"
          className={cn(
            'rounded-lg border p-1.5 transition-colors',
            presenterMode
              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
              : 'border-[#1E2B45] bg-[#060B16] text-[#9FB0CC] hover:text-[#E6EDF7]'
          )}
        >
          <Presentation className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            resetDemoStart();
            toast.success('Reset to demo start state');
          }}
          title="Reset demo (Shift+R)"
          className="rounded-lg border border-[#1E2B45] bg-[#060B16] p-1.5 text-[#9FB0CC] hover:text-cyan-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-[#1E2B45] bg-[#060B16] px-2 py-1 text-[11px] font-mono text-[#9FB0CC] hover:border-cyan-400/50"
        >
          <CmdIcon className="h-3 w-3" />K
        </button>

        <button
          type="button"
          data-tour-id="btn-copilot"
          onClick={() => setCopilotOpen(!copilotOpen)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all',
            copilotOpen
              ? 'border-indigo-400 bg-indigo-500/25 text-indigo-100'
              : 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25'
          )}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Copilot</span>
        </button>
      </div>
    </header>
  );
};

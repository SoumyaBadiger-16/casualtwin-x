import React, { useEffect, useRef } from 'react';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { Toaster, toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '@/services/api';
import { MODULE_ORDER, useAppStore } from '@/store/useAppStore';
import { TopBar } from '@/components/shell/TopBar';
import { LeftRail } from '@/components/shell/LeftRail';
import { StatusBar } from '@/components/shell/StatusBar';
import { CommandPalette } from '@/components/shell/CommandPalette';
import { GlossaryDrawer } from '@/components/shell/GlossaryDrawer';
import { UnderTheHoodDrawer } from '@/components/shell/UnderTheHoodDrawer';
import { CopilotDock } from '@/components/ai/CopilotDock';
import { JudgeTourOverlay } from '@/components/ai/JudgeTourOverlay';
import { PresenterStrip } from '@/components/ai/PresenterStrip';
import { SkeletonCard } from '@/components/shared/SkeletonCard';
import { DataCenterModule } from '@/modules/DataCenterModule';
import { DigitalTwinModule } from '@/modules/DigitalTwinModule';
import { CausalGraphModule } from '@/modules/CausalGraphModule';
import { IncidentInvestigationModule } from '@/modules/IncidentInvestigationModule';
import { ExperimentLabModule } from '@/modules/ExperimentLabModule';
import { WhatIfSimulatorModule } from '@/modules/WhatIfSimulatorModule';
import { ActionOptimizerModule } from '@/modules/ActionOptimizerModule';
import { EvidenceReportsModule } from '@/modules/EvidenceReportsModule';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

const Workspace: React.FC = () => {
  const qc = useQueryClient();
  const {
    activeModule,
    asset,
    scenario,
    seed,
    fault,
    playhead,
    presenterMode,
    lightTheme,
    forcedRedTeamFailures,
    costModel,
    promotedEdges,
    setActiveModule,
    setPlaying,
    setCopilotOpen,
    startTour,
    stopTour,
    setPresenterMode,
    setCommandPaletteOpen,
    setGlossaryOpen,
    setUnderTheHoodOpen,
    resetDemoStart,
    setRecommendation,
  } = useAppStore();

  const scenarioId = `${asset}__${scenario}__${seed}${fault ? '__' + fault : ''}`;

  const {
    data: scenarioData,
    isLoading: loadingScenario,
    isError: errorScenario,
    refetch: refetchScenario,
  } = useQuery({
    queryKey: ['scenario', scenarioId],
    queryFn: () =>
      api.generateScenario({
        assetId: asset,
        type: scenario,
        steps: 300,
        seed,
        fault,
      }),
  });

  const {
    data: fullRun,
    isLoading: loadingRun,
    isError: errorRun,
    refetch: refetchRun,
  } = useQuery({
    queryKey: [
      'fullRun',
      scenarioId,
      forcedRedTeamFailures.join(','),
      costModel.seizureAndDowntimeInr,
      costModel.wastedAuxServiceInr,
      promotedEdges.join(','),
    ],
    queryFn: () =>
      api.fullRun(scenarioId, { forcedRedTeamFailures, costModel }),
    enabled: Boolean(scenarioData),
  });

  const { data: audits = [], refetch: refetchAudits } = useQuery({
    queryKey: ['audits'],
    queryFn: () => api.getAudits(),
  });

  useEffect(() => {
    if (fullRun?.recommendation) {
      setRecommendation(fullRun.recommendation);
    }
  }, [fullRun?.recommendation, setRecommendation]);
  useEffect(() => {
    document.body.classList.toggle('presenter-mode', presenterMode);
  }, [presenterMode]);

  useEffect(() => {
    document.documentElement.classList.toggle('light', lightTheme);
    document.documentElement.classList.toggle('dark', !lightTheme);
  }, [lightTheme]);
  const alertFiredRef = useRef<string>('');
  useEffect(() => {
    if (!scenarioData) return;
    const pt =
      scenarioData.series[Math.min(playhead, scenarioData.series.length - 1)];
    const risk = pt?.values.failure_risk ?? 0;
    if (risk >= 0.75 && alertFiredRef.current !== scenarioData.id) {
      alertFiredRef.current = scenarioData.id;
      toast.error(
        `⚠ ${scenarioData.assetId} risk ${Math.round(risk * 100)}% — cooling flow ${(pt.values.cooling_flow ?? 31).toFixed(1)} L/min, motor temp ${(pt.values.motor_temp ?? 96).toFixed(1)} °C`,
        {
          duration: 7000,
          action: {
            label: 'Investigate why →',
            onClick: () => setActiveModule('investigation'),
          },
        }
      );
    }
  }, [scenarioData, playhead, setActiveModule]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!useAppStore.getState().commandPaletteOpen);
        return;
      }

      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setGlossaryOpen(false);
        setUnderTheHoodOpen(false);
        stopTour();
        return;
      }

      if (isInput) return;

      if (e.key >= '1' && e.key <= '8') {
        const mod = MODULE_ORDER[Number(e.key) - 1];
        if (mod) setActiveModule(mod);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setPlaying(!useAppStore.getState().playing);
      } else if (e.key.toLowerCase() === 'c') {
        setCopilotOpen(!useAppStore.getState().copilotOpen);
      } else if (e.key.toLowerCase() === 't') {
        startTour('3min');
      } else if (e.key.toLowerCase() === 'p') {
        setPresenterMode(!useAppStore.getState().presenterMode);
      } else if (e.shiftKey && e.key.toLowerCase() === 'r') {
        resetDemoStart();
        toast.success('Reset to demo start state');
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleInvalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['scenario'] });
    qc.invalidateQueries({ queryKey: ['fullRun'] });
    qc.invalidateQueries({ queryKey: ['uncertainEdges'] });
  };

  const currentPt =
    scenarioData?.series[
      Math.min(playhead, (scenarioData?.series.length ?? 1) - 1)
    ];
  const currentRisk = currentPt?.values.failure_risk ?? 0.84;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-0)] text-[var(--text-1)]">
      
      <div className="md:hidden bg-amber-500/15 border-b border-amber-500/40 px-3 py-1.5 text-[11px] text-amber-200 text-center">
        Best viewed on desktop (≥ 1280px) for the full causal workspace.
      </div>

      <TopBar
        currentRisk={currentRisk}
        onRegenerate={() => {
          refetchScenario();
          refetchRun();
        }}
      />

      <PresenterStrip />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftRail />

        <main className="flex-1 overflow-y-auto p-4 lg:p-5">
          {errorScenario || errorRun ? (
            <div className="ct-card p-6 max-w-lg mx-auto mt-12 text-center space-y-3 border-rose-500/40">
              <AlertCircle className="h-8 w-8 text-rose-400 mx-auto" />
              <div className="text-sm font-semibold text-[#E6EDF7]">
                Failed to load causal simulation data
              </div>
              <button
                type="button"
                onClick={() => {
                  refetchScenario();
                  refetchRun();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-[#060B16]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          ) : loadingScenario || loadingRun || !scenarioData || !fullRun ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <SkeletonCard key={i} lines={2} />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <SkeletonCard lines={6} heightClass="h-64" />
                <SkeletonCard lines={6} heightClass="h-64" />
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {activeModule === 'data-center' && (
                  <DataCenterModule
                    scenarioData={scenarioData}
                    onRebuildTwin={handleInvalidateAll}
                  />
                )}
                {activeModule === 'digital-twin' && (
                  <DigitalTwinModule
                    scenarioData={scenarioData}
                    fullRun={fullRun}
                    onRerun={handleInvalidateAll}
                  />
                )}
                {activeModule === 'causal-graph' && (
                  <CausalGraphModule
                    scenarioData={scenarioData}
                    fullRun={fullRun}
                    onRerun={handleInvalidateAll}
                  />
                )}
                {activeModule === 'investigation' && (
                  <IncidentInvestigationModule
                    scenarioData={scenarioData}
                    fullRun={fullRun}
                    onRerun={handleInvalidateAll}
                  />
                )}
                {activeModule === 'experiment-lab' && (
                  <ExperimentLabModule
                    scenarioData={scenarioData}
                    fullRun={fullRun}
                    onEdgePromoted={handleInvalidateAll}
                  />
                )}
                {activeModule === 'what-if' && (
                  <WhatIfSimulatorModule scenarioData={scenarioData} />
                )}
                {activeModule === 'optimizer' && (
                  <ActionOptimizerModule
                    scenarioData={scenarioData}
                    fullRun={fullRun}
                    onAuditRecorded={() => refetchAudits()}
                  />
                )}
                {activeModule === 'evidence' && (
                  <EvidenceReportsModule
                    scenarioData={scenarioData}
                    fullRun={fullRun}
                    audits={audits}
                    onRedTeamChange={handleInvalidateAll}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>

        <CopilotDock
          scenarioId={scenarioId}
          recommendation={fullRun?.recommendation ?? null}
        />
      </div>

      <StatusBar dataQualityScore={scenarioData?.quality.score ?? 96} />

      <CommandPalette scenarioId={scenarioId} />
      <GlossaryDrawer />
      <UnderTheHoodDrawer
        seed={seed}
        configHash={scenarioData?.configHash ?? '00000000'}
      />
      <JudgeTourOverlay />
    </div>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster theme="dark" position="top-right" richColors />
      <Workspace />
    </QueryClientProvider>
  );
}

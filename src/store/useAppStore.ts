import { create } from 'zustand';
import { DEFAULT_COST_MODEL } from '@/sim/engine';
import {
  AssetId,
  CostModel,
  FaultType,
  ModuleId,
  Recommendation,
  RoleLens,
  ScenarioType,
} from '@/types';

export interface ChaosEntry {
  id: string;
  fault: FaultType;
  at: string;
  label: string;
}

export interface InterventionDraft {
  variable: string;
  value: number;
  t0: number;
  horizon: number;
}

export interface SavedScenarioPreset {
  id: string;
  label: string;
  draft: InterventionDraft;
}

interface AppState {
  activeModule: ModuleId;
  asset: AssetId;
  scenario: ScenarioType;
  seed: number;
  fault?: FaultType;
  playhead: number; // 0..299
  playing: boolean;
  speed: 1 | 2 | 4;
  liveMode: boolean;

  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  graphVersion: string;
  viewMode: 'discovered' | 'ground_truth' | 'diff';

  interventionDraft: InterventionDraft;
  savedWhatIfs: SavedScenarioPreset[];
  recommendation: Recommendation | null;
  targetRisk: number;
  costModel: CostModel;
  forcedRedTeamFailures: string[];
  promotedEdges: string[];

  copilotOpen: boolean;
  tourActive: boolean;
  tourStep: number;
  tourVariant: '3min' | '90s';
  presenterMode: boolean;
  presenterNotesOpen: boolean;
  roleLens: RoleLens;
  showAssumptions: boolean;
  explainNewMode: boolean;
  lightTheme: boolean;

  commandPaletteOpen: boolean;
  glossaryOpen: boolean;
  underTheHoodOpen: boolean;

  chaosLog: ChaosEntry[];
  completedModules: ModuleId[];
  dismissedExplainers: string[];

  setActiveModule: (m: ModuleId) => void;
  setAsset: (a: AssetId) => void;
  setScenario: (s: ScenarioType) => void;
  setSeed: (seed: number) => void;
  setFault: (f?: FaultType) => void;
  injectChaos: (f: FaultType, label: string) => void;
  resetDemoStart: () => void;

  setPlayhead: (t: number) => void;
  setPlaying: (p: boolean) => void;
  setSpeed: (s: 1 | 2 | 4) => void;
  setLiveMode: (l: boolean) => void;

  setSelectedNodeId: (id: string | null) => void;
  setSelectedEdgeId: (id: string | null) => void;
  setGraphVersion: (v: string) => void;
  setViewMode: (m: 'discovered' | 'ground_truth' | 'diff') => void;

  setInterventionDraft: (d: Partial<InterventionDraft>) => void;
  saveWhatIfPreset: (label: string) => void;
  setRecommendation: (r: Recommendation | null) => void;
  setTargetRisk: (r: number) => void;
  setCostModel: (c: Partial<CostModel>) => void;
  toggleForcedRedTeamFailure: (id: string) => void;
  clearForcedRedTeamFailures: () => void;
  promoteEdge: (edgeId: string) => void;

  setCopilotOpen: (o: boolean) => void;
  startTour: (variant?: '3min' | '90s') => void;
  stopTour: () => void;
  setTourStep: (s: number) => void;
  setPresenterMode: (p: boolean) => void;
  setPresenterNotesOpen: (o: boolean) => void;
  setRoleLens: (r: RoleLens) => void;
  setShowAssumptions: (s: boolean) => void;
  setExplainNewMode: (e: boolean) => void;
  toggleLightTheme: () => void;

  setCommandPaletteOpen: (o: boolean) => void;
  setGlossaryOpen: (o: boolean) => void;
  setUnderTheHoodOpen: (o: boolean) => void;

  markModuleCompleted: (m: ModuleId) => void;
  dismissExplainer: (m: string) => void;
}

export const MODULE_ORDER: ModuleId[] = [
  'data-center',
  'digital-twin',
  'causal-graph',
  'investigation',
  'experiment-lab',
  'what-if',
  'optimizer',
  'evidence',
];

export const useAppStore = create<AppState>((set) => ({
  activeModule: 'digital-twin',
  asset: 'PUMP-07',
  scenario: 'cooling_degradation',
  seed: 42,
  fault: undefined,
  playhead: 245,
  playing: false,
  speed: 1,
  liveMode: true,

  selectedNodeId: null,
  selectedEdgeId: 'e-flow-temp',
  graphVersion: 'v3',
  viewMode: 'discovered',

  interventionDraft: {
    variable: 'cooling_command',
    value: 0.62,
    t0: 140,
    horizon: 120,
  },
  savedWhatIfs: [],
  recommendation: null,
  targetRisk: 0.3,
  costModel: DEFAULT_COST_MODEL,
  forcedRedTeamFailures: [],
  promotedEdges: [],

  copilotOpen: false,
  tourActive: false,
  tourStep: 0,
  tourVariant: '3min',
  presenterMode: false,
  presenterNotesOpen: false,
  roleLens: 'engineer',
  showAssumptions: true,
  explainNewMode: true,
  lightTheme: false,

  commandPaletteOpen: false,
  glossaryOpen: false,
  underTheHoodOpen: false,

  chaosLog: [],
  completedModules: ['data-center'],
  dismissedExplainers: [],

  setActiveModule: (m) =>
    set((s) => ({
      activeModule: m,
      completedModules: s.completedModules.includes(m)
        ? s.completedModules
        : [...s.completedModules, m],
    })),
  setAsset: (asset) => set({ asset, playhead: 245 }),
  setScenario: (scenario) => set({ scenario, fault: undefined, playhead: 245 }),
  setSeed: (seed) => set({ seed }),
  setFault: (fault) => set({ fault }),
  injectChaos: (fault, label) =>
    set((s) => ({
      fault,
      playhead: 245,
      chaosLog: [
        {
          id: `chaos-${Date.now()}`,
          fault,
          label,
          at: new Date().toLocaleTimeString(),
        },
        ...s.chaosLog,
      ].slice(0, 10),
    })),
  resetDemoStart: () =>
    set({
      activeModule: 'digital-twin',
      asset: 'PUMP-07',
      scenario: 'cooling_degradation',
      seed: 42,
      fault: undefined,
      playhead: 245,
      playing: false,
      selectedNodeId: null,
      selectedEdgeId: 'e-flow-temp',
      graphVersion: 'v3',
      viewMode: 'discovered',
      interventionDraft: {
        variable: 'cooling_command',
        value: 0.62,
        t0: 140,
        horizon: 120,
      },
      targetRisk: 0.3,
      forcedRedTeamFailures: [],
      chaosLog: [],
      tourActive: false,
      tourStep: 0,
    }),

  setPlayhead: (playhead) => set({ playhead }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setLiveMode: (liveMode) => set({ liveMode }),

  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  setSelectedEdgeId: (selectedEdgeId) => set({ selectedEdgeId }),
  setGraphVersion: (graphVersion) => set({ graphVersion }),
  setViewMode: (viewMode) => set({ viewMode }),

  setInterventionDraft: (d) =>
    set((s) => ({ interventionDraft: { ...s.interventionDraft, ...d } })),
  saveWhatIfPreset: (label) =>
    set((s) => ({
      savedWhatIfs: [
        {
          id: `preset-${Date.now()}`,
          label,
          draft: { ...s.interventionDraft },
        },
        ...s.savedWhatIfs,
      ].slice(0, 5),
    })),
  setRecommendation: (recommendation) => set({ recommendation }),
  setTargetRisk: (targetRisk) => set({ targetRisk }),
  setCostModel: (c) => set((s) => ({ costModel: { ...s.costModel, ...c } })),
  toggleForcedRedTeamFailure: (id) =>
    set((s) => ({
      forcedRedTeamFailures: s.forcedRedTeamFailures.includes(id)
        ? s.forcedRedTeamFailures.filter((x) => x !== id)
        : [...s.forcedRedTeamFailures, id],
    })),
  clearForcedRedTeamFailures: () => set({ forcedRedTeamFailures: [] }),
  promoteEdge: (edgeId) =>
    set((s) => ({
      promotedEdges: s.promotedEdges.includes(edgeId)
        ? s.promotedEdges
        : [...s.promotedEdges, edgeId],
      graphVersion: 'v4',
    })),

  setCopilotOpen: (copilotOpen) => set({ copilotOpen }),
  startTour: (variant = '3min') =>
    set({ tourActive: true, tourStep: 0, tourVariant: variant }),
  stopTour: () => set({ tourActive: false }),
  setTourStep: (tourStep) => set({ tourStep }),
  setPresenterMode: (presenterMode) => set({ presenterMode }),
  setPresenterNotesOpen: (presenterNotesOpen) => set({ presenterNotesOpen }),
  setRoleLens: (roleLens) => set({ roleLens }),
  setShowAssumptions: (showAssumptions) => set({ showAssumptions }),
  setExplainNewMode: (explainNewMode) => set({ explainNewMode }),
  toggleLightTheme: () => set((s) => ({ lightTheme: !s.lightTheme })),

  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setGlossaryOpen: (glossaryOpen) => set({ glossaryOpen }),
  setUnderTheHoodOpen: (underTheHoodOpen) => set({ underTheHoodOpen }),

  markModuleCompleted: (m) =>
    set((s) => ({
      completedModules: s.completedModules.includes(m)
        ? s.completedModules
        : [...s.completedModules, m],
    })),
  dismissExplainer: (m) =>
    set((s) => ({
      dismissedExplainers: s.dismissedExplainers.includes(m)
        ? s.dismissedExplainers
        : [...s.dismissedExplainers, m],
    })),
}));

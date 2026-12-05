import {
  AssetId,
  AuditRecord,
  CausalGraph,
  CopilotContext,
  CopilotResponse,
  CostModel,
  ExperimentDesign,
  ExperimentRunResult,
  FaultType,
  FleetAssetSummary,
  FullRunResult,
  InterventionRequest,
  InterventionResult,
  OptimizerSearchFrame,
  Recommendation,
  RedTeamCheck,
  ScenarioData,
  UncertainEdgeItem,
} from '@/types';
import { mockApi } from './mockApi';

export interface GenerateScenarioParams {
  assetId?: AssetId;
  type: string;
  steps: number;
  seed: number;
  fault?: FaultType;
}

export interface OptimizeConfig {
  targetRisk: number;
  maxCostInr?: number;
  allowedLevers: string[];
  enforceRateLimit: boolean;
  costModel?: CostModel;
  forcedRedTeamFailures?: string[];
}

export interface CausalTwinAPI {
  health(): Promise<{
    status: string;
    version: string;
    testsPassed: string;
    p50LatencyMs: number;
  }>;
  generateScenario(p: GenerateScenarioParams): Promise<ScenarioData>;
  getScenarioData(id: string): Promise<ScenarioData>;
  fullRun(
    id: string,
    opts?: { forcedRedTeamFailures?: string[]; costModel?: CostModel }
  ): Promise<FullRunResult>;
  getGraph(id: string, version?: string): Promise<CausalGraph>;
  getUncertainEdges(id: string): Promise<UncertainEdgeItem[]>;
  simulateIntervention(id: string, r: InterventionRequest): Promise<InterventionResult>;
  proposeExperiment(edgeId: string): Promise<ExperimentDesign[]>;
  runExperiment(
    cfg: ExperimentDesign & { seed: number },
    onProgress: (p: { progress: number; result?: ExperimentRunResult }) => void
  ): Promise<ExperimentRunResult>;
  getExperimentHistory(): Promise<ExperimentRunResult[]>;
  optimize(
    id: string,
    cfg: OptimizeConfig,
    onFrame: (f: OptimizerSearchFrame) => void
  ): Promise<{ recommendation: Recommendation; output: FullRunResult['optimizerOutput'] }>;
  runRedTeam(
    id: string,
    rec: Recommendation,
    forcedFailures?: string[]
  ): Promise<RedTeamCheck[]>;
  applyAndAudit(id: string, rec: Recommendation): Promise<AuditRecord>;
  getAudits(): Promise<AuditRecord[]>;
  getFleet(seed: number): Promise<FleetAssetSummary[]>;
  askCopilot(
    q: string,
    ctx: CopilotContext,
    onToken: (t: string) => void
  ): Promise<CopilotResponse>;
  exportReport(id: string, fmt: 'pdf' | 'json' | 'csv'): Promise<Blob>;
}
export const api: CausalTwinAPI = mockApi;

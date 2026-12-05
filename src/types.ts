export type VarRole = 'context' | 'action' | 'intermediate' | 'trap' | 'outcome';
export type EvidenceStatus =
  | 'ground_truth'
  | 'discovered_supported'
  | 'discovered_candidate'
  | 'severed';
export type RecStatus = 'RECOMMENDED' | 'CONDITIONAL' | 'NO_FEASIBLE_ACTION' | 'BLOCKED';
export type CheckStatus = 'PASSED' | 'WARNING' | 'FAILED';

export type ModuleId =
  | 'data-center'
  | 'digital-twin'
  | 'causal-graph'
  | 'investigation'
  | 'experiment-lab'
  | 'what-if'
  | 'optimizer'
  | 'evidence';

export type AssetId = 'PUMP-07' | 'PUMP-03' | 'PUMP-11';
export type ScenarioType =
  | 'cooling_degradation'
  | 'normal_operation'
  | 'overload_fault'
  | 'regime_change'
  | 'sensor_dropout';
export type FaultType =
  | 'pipe_blockage'
  | 'peak_load_surge'
  | 'sensor_dropout'
  | 'regime_change';

export type RoleLens = 'operator' | 'engineer' | 'executive';

export type ProvenanceType =
  | 'Simulator ground truth'
  | 'Discovered · supported'
  | 'Discovered · candidate'
  | 'Estimated (with CI)'
  | 'Synthetic benchmark';

export interface Variable {
  id: string;
  label: string;
  unit: string;
  role: VarRole;
  min: number;
  max: number;
  controllable: boolean;
  rateLimit?: number;
  description?: string;
}

export interface TimePoint {
  t: number;
  ts: string;
  values: Record<string, number | null>;
}

export interface TwinEvent {
  id: string;
  t: number;
  ts: string;
  type: 'fault_onset' | 'regime_change' | 'alert' | 'intervention';
  severity: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  description: string;
  variables?: string[];
  lagAnnotation?: string;
}

export interface Regime {
  id: string;
  name: string;
  startT: number;
  endT: number;
  color: string;
  description: string;
}

export interface DriftLink {
  edgeId: string;
  source: string;
  target: string;
  strengthByRegime: number[]; // one per regime
  delta: number;
}

export interface DataQualityColumn {
  name: string;
  missingPct: number;
  flatline: boolean;
  outliers: number;
  driftScore: number;
  sparkline: number[];
}

export interface DataQuality {
  score: number;
  columns: DataQualityColumn[];
  warnings: string[];
}

export interface ScenarioData {
  id: string;
  assetId: string;
  type: ScenarioType | string;
  seed: number;
  configHash: string;
  steps: number;
  series: TimePoint[];
  events: TwinEvent[];
  regimes: Regime[];
  driftLinks: DriftLink[];
  quality: DataQuality;
  fault?: FaultType;
}

export interface CausalEdge {
  id: string;
  source: string;
  target: string;
  lag: 0 | 1 | 2 | 3;
  strength: number;
  stability: number;
  method: string;
  status: EvidenceStatus;
  ci?: [number, number];
  bootstrapWindows?: number[];
  doseResponse?: { bin: string; pLow: number; pMed: number; pHigh: number }[];
  isTrap?: boolean;
  inGroundTruth?: boolean;
  inDiscovered?: boolean;
}

export interface CausalGraph {
  version: string;
  regime: string;
  nodes: Variable[];
  edges: CausalEdge[];
  assumptions: { name: string; ok: boolean; detail: string }[];
  metrics?: {
    precision: number;
    recall: number;
    f1: number;
    shd: number;
    directionAcc: number;
    tp: number;
    fp: number;
    fn: number;
    tn: number;
  };
}

export interface GraphVersionSummary {
  version: string;
  regime: string;
  timestamp: string;
  added: number;
  removed: number;
  changed: number;
  highlightNote: string;
  edges: CausalEdge[];
}

export interface Hypothesis {
  id: string;
  title: string;
  chain: string[];
  support: number;
  verdict: 'causal_driver' | 'contributing' | 'correlated_only';
  evidence: { text: string; ok: boolean }[];
  counter: string[];
  recommendedSlider?: { variable: string; value: number };
}

export interface BaselineMlFeature {
  variable: string;
  mlImportance: number; // 0..1
  mlRank: number;
  causalEffect: number; // ATE on failure_risk
  causalRank: number;
  isTrap: boolean;
  causalPath: string[];
}

export interface BaselineMlResult {
  auroc: number;
  auprc: number;
  brier: number;
  features: BaselineMlFeature[];
  trapTestDelta: number;
}

export interface InterventionRequest {
  variable: string;
  value: number;
  t0: number;
  horizon: number;
  seed: number;
  secondary?: { variable: string; value: number };
}

export interface InterventionResult {
  factual: TimePoint[];
  counterfactual: TimePoint[];
  ate: number;
  ci90: [number, number];
  severedEdges: string[];
  downstream: { variable: string; delta: number; ci: [number, number] }[];
  constraints: { name: string; ok: boolean; note?: string }[];
  peakRiskBefore: number;
  peakRiskAfter: number;
  peakTempBefore: number;
  peakTempAfter: number;
  minFlowBefore: number;
  minFlowAfter: number;
  timeToThresholdGainedMin: number;
  noCausalPath?: boolean;
}

export interface CostModel {
  seizureAndDowntimeInr: number;
  wastedAuxServiceInr: number;
  pumpPowerInrPerUnitPerHr: number;
  throughputLossInrPerUnitLoad: number;
  interventionHours: number;
}

export interface Recommendation {
  status: RecStatus;
  action: { variable: string; from: number; to: number };
  riskBefore: number;
  riskAfter: number;
  ci: [number, number];
  costInr: number;
  causalPath: string[];
  assumptions: string[];
  redTeam: RedTeamCheck[];
  roi: {
    doNothing: number;
    baselineMl: number;
    causalTwin: number;
    netSavings: number;
  };
  bestAchievableRisk?: number;
  bindingConstraint?: string;
  actionabilityScore: number;
  timeToDecisionSec: number;
}

export interface RedTeamCheck {
  id: string;
  name: string;
  status: CheckStatus;
  detail: string;
  whatItTests: string;
  whyItMatters: string;
  metric?: number;
  tippingPointMultiplier?: number;
}

export interface AuditRecord {
  id: string;
  at: string;
  assetId: string;
  action: string;
  predictedRisk: number;
  actualRisk: number;
  error: number;
  costInr: number;
  savingsInr: number;
  graphVersion: string;
  redTeam: CheckStatus;
  t0?: number;
  variable?: string;
  value?: number;
}

export interface UncertainEdgeItem {
  edgeId: string;
  source: string;
  target: string;
  stability: number;
  ciWidth: number;
  status: EvidenceStatus;
  whyUncertain: string;
  confoundedBy?: string;
}

export interface ExperimentDesign {
  id: string;
  edgeId: string;
  title: string;
  interventionVar: string;
  minVal: number;
  maxVal: number;
  horizon: number;
  pairedSeeds: number;
  infoGain: number;
  costScore: number;
  runtimeSec: number;
  safetyChecks: string[];
}

export interface ExperimentSeedResult {
  seed: number;
  effect: number;
  ciLow: number;
  ciHigh: number;
}

export interface ExperimentRunResult {
  id: string;
  edgeId: string;
  designTitle: string;
  timestamp: string;
  seed: number;
  configHash: string;
  pooledEffect: number;
  pooledCi: [number, number];
  newStability: number;
  verdict: 'confirmed' | 'rejected' | 'inconclusive';
  seedResults: ExperimentSeedResult[];
  placeboEffect: number;
  trapEffect: number;
}

export interface OptimizerSearchFrame {
  step: number;
  totalSteps: number;
  candidateValue: number;
  predictedRisk: number;
  feasible: boolean;
  costInr: number;
  message: string;
}

export interface OptimizerOutput {
  recommendation: Recommendation;
  curve1D: { value: number; risk: number; costInr: number; feasible: boolean }[];
  grid2D: { cooling: number; load: number; risk: number; costInr: number; feasible: boolean }[];
  pareto: { label: string; costInr: number; risk: number; chosen?: boolean }[];
  queue: {
    id: string;
    priority: 'Critical' | 'High' | 'Medium';
    title: string;
    detail: string;
    variable?: string;
    targetVal?: number;
    manual?: boolean;
  }[];
}

export interface FleetAssetSummary {
  id: string;
  name: string;
  zone: string;
  scenario: ScenarioType;
  seed: number;
  risk: number;
  trend: 'rising' | 'stable' | 'falling';
  topDriver: string;
  motorTemp: number;
  coolingFlow: number;
  sparkline: number[];
}

export interface CopilotContext {
  module: ModuleId;
  scenarioId: string;
  assetId: string;
  selectedNodeId?: string | null;
  selectedEdgeId?: string | null;
  targetRisk?: number;
  latestRecommendation?: Recommendation | null;
}

export interface CopilotResponse {
  answer: string;
  citations: string[];
  unconstrainedAnswer?: string;
  actionTrigger?: {
    type: 'what-if' | 'module';
    module?: ModuleId;
    variable?: string;
    value?: number;
  };
}

export interface FullRunResult {
  baselineMl: BaselineMlResult;
  graph: CausalGraph;
  graphVersions: GraphVersionSummary[];
  hypotheses: Hypothesis[];
  recommendation: Recommendation;
  redTeam: RedTeamCheck[];
  optimizerOutput: OptimizerOutput;
}

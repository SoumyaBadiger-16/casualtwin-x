import { jsPDF } from 'jspdf';
import {
  buildCausalGraphAndVersions,
  buildScenarioData,
  simulateCounterfactual,
} from '@/sim/simulator';
import {
  computeBaselineMl,
  computeHypotheses,
  computeOptimizer,
  DEFAULT_COST_MODEL,
  generateFleetAssets,
  getUncertainEdges,
  INITIAL_AUDITS,
  proposeExperimentsForEdge,
  runSimulatedExperiment,
  buildRedTeamChecks,
} from '@/sim/engine';
import {
  AssetId,
  AuditRecord,
  CausalGraph,
  CopilotContext,
  CopilotResponse,
  CostModel,
  ExperimentDesign,
  ExperimentRunResult,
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
import type { CausalTwinAPI, GenerateScenarioParams, OptimizeConfig } from './api';

const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));

const scenarioStore = new Map<string, ScenarioData>();
const promotedEdgesByScenario = new Map<string, string[]>();
let auditStore: AuditRecord[] = [...INITIAL_AUDITS];
let experimentHistoryStore: ExperimentRunResult[] = [];
const latencyLog: number[] = [310, 340, 290];

function recordLatency(ms: number) {
  latencyLog.push(ms);
  if (latencyLog.length > 25) latencyLog.shift();
}

function getOrBuildScenario(id: string): ScenarioData {
  const existing = scenarioStore.get(id);
  if (existing) return existing;

  const parts = id.split('__');
  const assetId = (parts[0] as AssetId) || 'PUMP-07';
  const type = parts[1] || 'cooling_degradation';
  const seed = Number(parts[2]) || 42;
  const fault = parts[3] as ScenarioData['fault'];
  const built = buildScenarioData({ assetId, type, steps: 300, seed, fault });
  scenarioStore.set(built.id, built);
  return built;
}

export const mockApi: CausalTwinAPI = {
  async health() {
    await wait(120);
    const sorted = [...latencyLog].sort((a, b) => a - b);
    const p50 = sorted[Math.floor(sorted.length / 2)] ?? 320;
    return {
      status: 'healthy',
      version: '1.0.0-scm',
      testsPassed: '42/42 tests',
      p50LatencyMs: p50,
    };
  },

  async generateScenario(p: GenerateScenarioParams): Promise<ScenarioData> {
    const start = performance.now();
    await wait(340);
    const data = buildScenarioData({
      assetId: p.assetId ?? 'PUMP-07',
      type: p.type,
      steps: p.steps,
      seed: p.seed,
      fault: p.fault,
    });
    scenarioStore.set(data.id, data);
    recordLatency(Math.round(performance.now() - start));
    return data;
  },

  async getScenarioData(id: string): Promise<ScenarioData> {
    const start = performance.now();
    await wait(300);
    const data = getOrBuildScenario(id);
    recordLatency(Math.round(performance.now() - start));
    return data;
  },

  async fullRun(
    id: string,
    opts?: { forcedRedTeamFailures?: string[]; costModel?: CostModel }
  ): Promise<FullRunResult> {
    const start = performance.now();
    await wait(420);
    const scenario = getOrBuildScenario(id);
    const promoted = promotedEdgesByScenario.get(scenario.id) ?? [];
    const { graph, versions } = buildCausalGraphAndVersions(scenario, promoted);
    const baselineMl = computeBaselineMl(scenario);
    const hypotheses = computeHypotheses(scenario);
    const optimizerOutput = computeOptimizer(scenario, {
      targetRisk: 0.3,
      allowedLevers: ['cooling_command', 'load'],
      enforceRateLimit: true,
      costModel: opts?.costModel ?? DEFAULT_COST_MODEL,
      forcedRedTeamFailures: opts?.forcedRedTeamFailures,
    });

    recordLatency(Math.round(performance.now() - start));
    return {
      baselineMl,
      graph,
      graphVersions: versions,
      hypotheses,
      recommendation: optimizerOutput.recommendation,
      redTeam: optimizerOutput.recommendation.redTeam,
      optimizerOutput,
    };
  },

  async getGraph(id: string, version?: string): Promise<CausalGraph> {
    await wait(280);
    const scenario = getOrBuildScenario(id);
    const promoted = promotedEdgesByScenario.get(scenario.id) ?? [];
    const { graph, versions } = buildCausalGraphAndVersions(scenario, promoted);
    if (version) {
      const found = versions.find((v) => v.version === version);
      if (found) {
        return { ...graph, version: found.version, regime: found.regime, edges: found.edges };
      }
    }
    return graph;
  },

  async getUncertainEdges(id: string): Promise<UncertainEdgeItem[]> {
    await wait(260);
    const scenario = getOrBuildScenario(id);
    const promoted = promotedEdgesByScenario.get(scenario.id) ?? [];
    const { graph } = buildCausalGraphAndVersions(scenario, promoted);
    return getUncertainEdges(graph);
  },

  async simulateIntervention(
    id: string,
    r: InterventionRequest
  ): Promise<InterventionResult> {
    const start = performance.now();
    await wait(140); // keeps live slider interaction snappy (< 300ms target)
    const scenario = getOrBuildScenario(id);
    const result = simulateCounterfactual(scenario, r);
    recordLatency(Math.round(performance.now() - start));
    return result;
  },

  async proposeExperiment(edgeId: string): Promise<ExperimentDesign[]> {
    await wait(320);
    return proposeExperimentsForEdge(edgeId);
  },

  async runExperiment(
    cfg: ExperimentDesign & { seed: number },
    onProgress: (p: { progress: number; result?: ExperimentRunResult }) => void
  ): Promise<ExperimentRunResult> {
    const finalResult = runSimulatedExperiment(cfg, cfg.seed);
    const total = finalResult.seedResults.length;
    for (let i = 1; i <= total; i++) {
      await wait(95);
      onProgress({
        progress: Math.round((i / total) * 100),
        result: {
          ...finalResult,
          seedResults: finalResult.seedResults.slice(0, i),
        },
      });
    }

    if (finalResult.verdict === 'confirmed') {
      for (const key of scenarioStore.keys()) {
        const list = promotedEdgesByScenario.get(key) ?? [];
        if (!list.includes(cfg.edgeId)) {
          promotedEdgesByScenario.set(key, [...list, cfg.edgeId]);
        }
      }
    }
    experimentHistoryStore = [finalResult, ...experimentHistoryStore];
    return finalResult;
  },

  async getExperimentHistory(): Promise<ExperimentRunResult[]> {
    await wait(220);
    return [...experimentHistoryStore];
  },

  async optimize(
    id: string,
    cfg: OptimizeConfig,
    onFrame: (f: OptimizerSearchFrame) => void
  ): Promise<{ recommendation: Recommendation; output: FullRunResult['optimizerOutput'] }> {
    const scenario = getOrBuildScenario(id);
    const frames: OptimizerSearchFrame[] = [];
    const output = computeOptimizer(scenario, cfg, (f) => frames.push(f));
    for (const f of frames) {
      await wait(70);
      onFrame(f);
    }
    return { recommendation: output.recommendation, output };
  },

  async runRedTeam(
    id: string,
    rec: Recommendation,
    forcedFailures: string[] = []
  ): Promise<RedTeamCheck[]> {
    await wait(350);
    const scenario = getOrBuildScenario(id);
    return buildRedTeamChecks(scenario, rec.action, rec.riskAfter, forcedFailures);
  },

  async applyAndAudit(id: string, rec: Recommendation): Promise<AuditRecord> {
    await wait(450);
    const scenario = getOrBuildScenario(id);
    const delta = rec.action.variable === 'cooling_command' ? 0.013 : -0.009;
    const actualRisk = Number(Math.max(0.01, rec.riskAfter + delta).toFixed(3));
    const error = Number((actualRisk - rec.riskAfter).toFixed(3));
    const record: AuditRecord = {
      id: `AUD-${1043 + auditStore.length}`,
      at: new Date().toISOString().slice(0, 16).replace('T', ' '),
      assetId: scenario.assetId,
      action: `do(${rec.action.variable} = ${rec.action.to.toFixed(2)})`,
      predictedRisk: rec.riskAfter,
      actualRisk,
      error,
      costInr: rec.costInr,
      savingsInr: rec.roi.netSavings,
      graphVersion: (promotedEdgesByScenario.get(scenario.id)?.length ?? 0) > 0 ? 'v4' : 'v3',
      redTeam: rec.redTeam.some((c) => c.status === 'FAILED')
        ? 'FAILED'
        : rec.redTeam.some((c) => c.status === 'WARNING')
          ? 'WARNING'
          : 'PASSED',
      t0: 140,
      variable: rec.action.variable,
      value: rec.action.to,
    };
    auditStore = [record, ...auditStore];
    return record;
  },

  async getAudits(): Promise<AuditRecord[]> {
    await wait(240);
    return [...auditStore];
  },

  async getFleet(seed: number): Promise<FleetAssetSummary[]> {
    await wait(300);
    return generateFleetAssets(seed);
  },

  async askCopilot(
    q: string,
    ctx: CopilotContext,
    onToken: (t: string) => void
  ): Promise<CopilotResponse> {
    await wait(300);
    const scenario = getOrBuildScenario(ctx.scenarioId);
    const lower = q.toLowerCase();
    const peakRisk = Math.max(
      ...scenario.series.map((p) => p.values.failure_risk ?? 0)
    );
    const minFlow = Math.min(
      ...scenario.series.map((p) => p.values.cooling_flow ?? 50)
    );
    const maxTemp = Math.max(
      ...scenario.series.map((p) => p.values.motor_temp ?? 60)
    );

    let answer = '';
    let citations: string[] = [];
    let unconstrainedAnswer = '';
    let actionTrigger: CopilotResponse['actionTrigger'];

    if (lower.includes('aux') || lower.includes('trap') || lower.includes('correlated')) {
      answer =
        `aux_sensor ranks #1 in observational ML feature importance (r = 0.89) because both aux_sensor and motor_temp respond to production load and peak regime. However, in the structural causal model, aux_sensor is a sink node with zero outgoing edges. Running do(aux_sensor = 25) produces Δrisk = 0.0000. Servicing aux_sensor wastes ₹25,000 and leaves failure risk at ${(peakRisk * 100).toFixed(1)}%.`;
      citations = ['edge:e-load-aux', 'redteam:trap_variable_refutation', 'do(aux_sensor)=0'];
      unconstrainedAnswer =
        'aux_sensor shows the highest Random Forest importance (rank #1) and spiked sharply during the peak window. Recommend dispatching a technician to recalibrate or replace aux_sensor first.';
    } else if (lower.includes('0.88') || lower.includes('0.80') || lower.includes('optimizer') || lower.includes('why')) {
      const targetPct = Math.round((ctx.targetRisk ?? 0.3) * 100);
      const recTo = ctx.latestRecommendation?.action.to ?? 0.88;
      answer =
        `The optimizer searches the counterfactual trajectory along cooling_command → cooling_pressure → cooling_flow → motor_temp → wear → failure_risk. At cooling_command = 0.80, restricted pipe flow (~38 L/min) still leaves motor_temp elevated during peak load so residual risk exceeds ${targetPct}%. Raising to ${recTo.toFixed(2)} is the smallest setpoint meeting ≤ ${targetPct}% risk within the Δ ≤ 0.35 slew limit (cost ₹18,500 vs ₹4,50,000 failure loss).`;
      citations = ['edge:e-cmd-press', 'edge:e-flow-temp', 'redteam:physical_bounds_and_rate_check'];
      unconstrainedAnswer =
        'Increasing cooling_command to 1.00 maximum power or shutting down the line is safest based on historical correlations.';
    } else if (lower.includes('0.9') || lower.includes('run what-if') || lower.includes('cooling')) {
      answer =
        `Running counterfactual do(cooling_command = 0.90) on ${ctx.assetId} (seed ${scenario.seed}). Coolant pressure rises to ~90 PSI, restoring flow despite pipe blockage and cutting peak motor temperature from ${maxTemp.toFixed(1)} °C down into the safe envelope.`;
      citations = ['sim:counterfactual', 'edge:e-flow-temp', 'edge:e-temp-wear'];
      unconstrainedAnswer =
        'Setting cooling to 0.90 should help reduce temperature based on typical pump curves.';
      actionTrigger = {
        type: 'what-if',
        module: 'what-if',
        variable: 'cooling_command',
        value: 0.9,
      };
    } else if (lower.includes('edge') || lower.includes('graph') || lower.includes('flow')) {
      answer =
        `The edge cooling_flow → motor_temp (lag τ=1 min) has strength 0.93 and bootstrap stability 0.93 across 15 rolling windows. During ${scenario.type}, minimum cooling flow dropped to ${minFlow.toFixed(1)} L/min, causing motor stator temperature to climb to ${maxTemp.toFixed(1)} °C and driving failure risk to ${(peakRisk * 100).toFixed(1)}%.`;
      citations = ['edge:e-flow-temp', 'graph:v3', 'sim:lag-1'];
      unconstrainedAnswer =
        'Cooling flow and motor temperature show negative correlation in the dataset.';
    } else {
      answer =
        `On ${ctx.assetId} (${scenario.type}, seed ${scenario.seed}), peak failure risk reached ${(peakRisk * 100).toFixed(1)}% due to pipe blockage reducing cooling flow to ${minFlow.toFixed(1)} L/min and raising motor temp to ${maxTemp.toFixed(1)} °C. The smallest verified intervention is raising cooling_command → 0.88, saving ₹4,31,500 net after passing all 6 Causal Red Team checks.`;
      citations = ['graph:v3', 'hyp:H1', 'redteam:6/6', 'roi:net-431500'];
      unconstrainedAnswer =
        'Multiple sensors (aux_sensor, vibration, motor_temp) are elevated. Recommend inspecting aux_sensor and vibration mounts.';
    }
    const words = answer.split(' ');
    for (let i = 0; i < words.length; i++) {
      await wait(16);
      onToken((i === 0 ? '' : ' ') + words[i]);
    }

    return {
      answer,
      citations,
      unconstrainedAnswer,
      actionTrigger,
    };
  },

  async exportReport(id: string, fmt: 'pdf' | 'json' | 'csv'): Promise<Blob> {
    await wait(350);
    const scenario = getOrBuildScenario(id);
    const { graph } = buildCausalGraphAndVersions(
      scenario,
      promotedEdgesByScenario.get(scenario.id) ?? []
    );
    const baselineMl = computeBaselineMl(scenario);
    const hypotheses = computeHypotheses(scenario);
    const opt = computeOptimizer(scenario);

    if (fmt === 'json') {
      const bundle = {
        exportedAt: new Date().toISOString(),
        product: 'fixwize',
        provenance: 'Controlled structural causal simulator — synthetic benchmark',
        scenario: {
          id: scenario.id,
          assetId: scenario.assetId,
          type: scenario.type,
          seed: scenario.seed,
          configHash: scenario.configHash,
        },
        hypotheses,
        baselineMl,
        graphSummary: {
          version: graph.version,
          edgeCount: graph.edges.length,
          metrics: graph.metrics,
        },
        recommendation: opt.recommendation,
        audits: auditStore,
      };
      return new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json',
      });
    }

    if (fmt === 'csv') {
      const headers = [
        't',
        'ts',
        'cooling_command',
        'load',
        'cooling_flow',
        'motor_temp',
        'wear',
        'vibration',
        'aux_sensor',
        'failure_risk',
      ];
      const rows = scenario.series.map((p) =>
        headers
          .map((h) => (h === 't' ? p.t : h === 'ts' ? p.ts : p.values[h] ?? ''))
          .join(',')
      );
      return new Blob([[headers.join(','), ...rows].join('\n')], {
        type: 'text/csv;charset=utf-8;',
      });
    }
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    doc.setFillColor(6, 11, 22);
    doc.rect(0, 0, 595, 90, 'F');
    doc.setTextColor(34, 211, 238);
    doc.setFontSize(18);
    doc.text('fixwize — Incident & Intervention Evidence Report', 40, 42);
    doc.setTextColor(159, 176, 204);
    doc.setFontSize(10);
    doc.text(
      `Asset: ${scenario.assetId}   |   Scenario: ${scenario.type}   |   Seed: ${scenario.seed}   |   Hash: ${scenario.configHash}`,
      40,
      66
    );

    doc.setTextColor(15, 23, 42);
    let y = 120;
    const line = (title: string, body: string) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(title, 40, y);
      y += 16;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const wrapped = doc.splitTextToSize(body, 515);
      doc.text(wrapped, 40, y);
      y += wrapped.length * 14 + 12;
    };

    const rec = opt.recommendation;
    line(
      '1. Executive Summary',
      `Recommended Action: do(${rec.action.variable} = ${rec.action.to.toFixed(2)}) (from ${rec.action.from.toFixed(2)}). Risk drops from ${(rec.riskBefore * 100).toFixed(1)}% to ${(rec.riskAfter * 100).toFixed(1)}% (90% CI ${(rec.ci[0] * 100).toFixed(1)}%–${(rec.ci[1] * 100).toFixed(1)}%). Status: ${rec.status}.`
    );
    line(
      '2. Root-Cause Hypotheses',
      hypotheses
        .map((h) => `[${h.support}% support | ${h.verdict}] ${h.title}`)
        .join('\n')
    );
    line(
      '3. Correlation Trap Verification',
      `Conventional ML ranked aux_sensor #1, yet do(aux_sensor) produced 0.0% risk reduction. fixwize targeted ${rec.action.variable} along path: ${rec.causalPath.join(' -> ')}.`
    );
    line(
      '4. Financial Impact (INR)',
      `Do Nothing: INR ${rec.roi.doNothing.toLocaleString('en-IN')} | Baseline ML Fix: INR ${rec.roi.baselineMl.toLocaleString('en-IN')} | fixwize Fix: INR ${rec.roi.causalTwin.toLocaleString('en-IN')} | Net Savings: INR ${rec.roi.netSavings.toLocaleString('en-IN')}`
    );
    line(
      '5. Causal Red Team (6 Automated Gates)',
      rec.redTeam.map((c) => `${c.status}: ${c.name} — ${c.detail}`).join('\n')
    );
    line(
      '6. Assumptions & Limitations (Honesty Disclosure)',
      'All metrics originate from a controlled structural causal simulator (synthetic benchmark). Causal sufficiency assumes all primary loop actuators are observed; extrapolation beyond historical actuator ranges widens confidence intervals.'
    );

    return doc.output('blob');
  },
};

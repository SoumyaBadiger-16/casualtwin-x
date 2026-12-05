import { clip, computeConfigHash } from '@/lib/utils';
import {
  AssetId,
  CausalEdge,
  CausalGraph,
  DataQuality,
  DriftLink,
  FaultType,
  GraphVersionSummary,
  InterventionRequest,
  InterventionResult,
  Regime,
  ScenarioData,
  ScenarioType,
  TimePoint,
  TwinEvent,
  Variable,
} from '@/types';
import { generateNoiseSequence, SeededRNG, StepNoise } from './prng';

export const VARIABLES: Variable[] = [
  {
    id: 'ambient_temp',
    label: 'Ambient Temp',
    unit: '°C',
    role: 'context',
    min: 24,
    max: 36,
    controllable: false,
    description: 'Plant floor ambient air temperature',
  },
  {
    id: 'regime',
    label: 'Operating Regime',
    unit: 'state',
    role: 'context',
    min: 0,
    max: 2,
    controllable: false,
    description: 'Normal (0) vs Degrading (1) vs Peak production (2)',
  },
  {
    id: 'blockage',
    label: 'Pipe Blockage',
    unit: 'ratio',
    role: 'context',
    min: 0,
    max: 0.8,
    controllable: false,
    description: 'Latent cooling pipe fouling / obstruction ratio',
  },
  {
    id: 'load',
    label: 'Production Load',
    unit: 'ratio',
    role: 'action',
    min: 0.2,
    max: 1.0,
    controllable: true,
    rateLimit: 0.25,
    description: 'Controllable shaft & production load command',
  },
  {
    id: 'cooling_command',
    label: 'Cooling Command',
    unit: 'ratio',
    role: 'action',
    min: 0.1,
    max: 1.0,
    controllable: true,
    rateLimit: 0.35,
    description: 'Controllable coolant pump power setpoint',
  },
  {
    id: 'cooling_pressure',
    label: 'Cooling Pressure',
    unit: 'PSI',
    role: 'intermediate',
    min: 10,
    max: 105,
    controllable: false,
    description: 'Discharge pressure driven directly by cooling_command',
  },
  {
    id: 'cooling_flow',
    label: 'Cooling Flow',
    unit: 'L/min',
    role: 'intermediate',
    min: 5,
    max: 95,
    controllable: false,
    description: 'Actual coolant volumetric flow passing through loop',
  },
  {
    id: 'motor_temp',
    label: 'Motor Temp',
    unit: '°C',
    role: 'intermediate',
    min: 40,
    max: 130,
    controllable: false,
    description: 'Stator winding temperature driven by load, ambient, and cooling_flow',
  },
  {
    id: 'wear',
    label: 'Bearing Wear',
    unit: 'index',
    role: 'intermediate',
    min: 0,
    max: 1,
    controllable: false,
    description: 'Cumulative thermal and mechanical bearing degradation',
  },
  {
    id: 'vibration',
    label: 'Vibration',
    unit: 'mm/s',
    role: 'intermediate',
    min: 1,
    max: 12,
    controllable: false,
    description: 'Mechanical housing vibration caused by wear and load',
  },
  {
    id: 'aux_sensor',
    label: 'Aux Sensor (Trap)',
    unit: 'a.u.',
    role: 'trap',
    min: 20,
    max: 110,
    controllable: false,
    description: 'High-correlation downstream telemetry sink — zero causal effect on failure',
  },
  {
    id: 'failure_risk',
    label: 'Failure Risk',
    unit: 'prob',
    role: 'outcome',
    min: 0,
    max: 1,
    controllable: false,
    description: 'Instantaneous probability of pump thermal/mechanical failure',
  },
];

export interface SimParams {
  assetId: AssetId;
  type: ScenarioType | string;
  steps: number;
  seed: number;
  fault?: FaultType;
  intervention?: {
    variable: string;
    value: number;
    t0: number;
    horizon: number;
    secondary?: { variable: string; value: number };
  };
}

function getScenarioProfile(
  assetId: AssetId,
  type: ScenarioType | string,
  fault?: FaultType
) {
  let baseLoad = assetId === 'PUMP-11' ? 0.72 : assetId === 'PUMP-03' ? 0.56 : 0.65;
  let baseCmd = assetId === 'PUMP-03' ? 0.76 : 0.62;
  let maxBlockage = 0.35;
  let blockageStart = 100;
  let peakStart = 160;
  let peakEnd = 260;
  let peakBoost = 0.25;
  let dropoutStart = -1;

  if (type === 'normal_operation' || assetId === 'PUMP-03') {
    maxBlockage = 0.08;
    peakBoost = 0.1;
  }
  if (type === 'overload_fault') {
    baseLoad = 0.75;
    maxBlockage = 0.25;
    peakStart = 110;
    peakEnd = 275;
    peakBoost = 0.25;
  }
  if (type === 'regime_change') {
    peakStart = 120;
    peakEnd = 290;
    maxBlockage = 0.42;
  }
  if (type === 'sensor_dropout') {
    dropoutStart = 210;
  }
  if (fault === 'pipe_blockage') {
    maxBlockage = 0.64;
    blockageStart = 85;
  } else if (fault === 'peak_load_surge') {
    baseLoad = 0.76;
    peakStart = 115;
    peakEnd = 285;
    peakBoost = 0.24;
  } else if (fault === 'sensor_dropout') {
    dropoutStart = 195;
  } else if (fault === 'regime_change') {
    peakStart = 100;
    peakEnd = 295;
    maxBlockage = 0.55;
  }

  return {
    baseLoad,
    baseCmd,
    maxBlockage,
    blockageStart,
    peakStart,
    peakEnd,
    peakBoost,
    dropoutStart,
  };
}

export function runStructuralEquations(params: SimParams): {
  series: TimePoint[];
  events: TwinEvent[];
  regimes: Regime[];
  driftLinks: DriftLink[];
  quality: DataQuality;
  noise: StepNoise[];
} {
  const { assetId, type, steps, seed, fault, intervention } = params;
  const noise = generateNoiseSequence(seed, steps);
  const profile = getScenarioProfile(assetId, type, fault);
  const baseTimeMs = Date.UTC(2026, 11, 3, 6, 0, 0);

  const series: TimePoint[] = [];
  let motorTempPrev = 63.5;
  let wearPrev = 0.035;
  let alertTriggered = false;
  let faultLogged = false;
  let peakLogged = false;

  const events: TwinEvent[] = [];

  for (let t = 0; t < steps; t++) {
    const n = noise[t];
    const ts = new Date(baseTimeMs + t * 60_000).toISOString();

    const ambient = clip(
      29.2 + 1.8 * Math.sin((t / steps) * Math.PI * 2) + n.ambient,
      24,
      36
    );
    const isPeak = t >= profile.peakStart && t <= profile.peakEnd ? 1 : 0;
    let blockage = 0.05;
    if (t >= profile.blockageStart) {
      const progress = clip((t - profile.blockageStart) / 140, 0, 1);
      blockage = 0.05 + progress * (profile.maxBlockage - 0.05);
    }

    const regimeCode = isPeak ? 2 : blockage > 0.14 ? 1 : 0;
    const inWindow =
      intervention &&
      t >= intervention.t0 &&
      t < intervention.t0 + intervention.horizon;

    let load = clip(
      profile.baseLoad + profile.peakBoost * isPeak + n.load,
      0.2,
      1.0
    );
    let coolingCmd = clip(profile.baseCmd + n.cmd, 0.1, 1.0);
    let auxOverride: number | null = null;

    if (inWindow && intervention) {
      if (intervention.variable === 'cooling_command') {
        coolingCmd = clip(intervention.value, 0.1, 1.0);
      } else if (intervention.variable === 'load') {
        load = clip(intervention.value, 0.2, 1.0);
      } else if (intervention.variable === 'aux_sensor') {
        auxOverride = clip(intervention.value, 20, 110);
      }
      if (intervention.secondary) {
        if (intervention.secondary.variable === 'cooling_command') {
          coolingCmd = clip(intervention.secondary.value, 0.1, 1.0);
        } else if (intervention.secondary.variable === 'load') {
          load = clip(intervention.secondary.value, 0.2, 1.0);
        }
      }
    }

    const coolingPressure = clip(100 * coolingCmd + n.press, 10, 105);
    const coolingFlow = Math.max(
      5,
      0.85 * coolingPressure * (1 - blockage) + n.flow
    );
    const eqTemp = 48.0 + ambient + 68.0 * load - 1.24 * coolingFlow;
    const motorTemp = clip(0.75 * motorTempPrev + 0.25 * eqTemp + n.temp, 40, 130);

    const wear = clip(
      wearPrev +
        0.000185 * Math.max(0, motorTemp - 65) +
        0.00009 * load,
      0,
      1
    );

    const vibrationRaw = clip(1.2 + 6.5 * wear + 2.0 * load + n.vib, 1, 12);
    const auxSensor =
      auxOverride !== null
        ? auxOverride
        : clip(20 + 55 * load + 28 * isPeak + n.trap, 20, 110);

    const z =
      -6.2 +
      0.08 * (motorTemp - 58) +
      4.2 * wear +
      0.35 * vibrationRaw +
      1.1 * load;
    const failureRisk = clip(1 / (1 + Math.exp(-z)), 0.001, 0.995);
    const isDropped = profile.dropoutStart > 0 && t >= profile.dropoutStart;
    const observedVibration = isDropped && t % 5 !== 0 ? null : vibrationRaw;

    series.push({
      t,
      ts,
      values: {
        ambient_temp: Number(ambient.toFixed(2)),
        regime: regimeCode,
        blockage: Number(blockage.toFixed(3)),
        load: Number(load.toFixed(3)),
        cooling_command: Number(coolingCmd.toFixed(3)),
        cooling_pressure: Number(coolingPressure.toFixed(2)),
        cooling_flow: Number(coolingFlow.toFixed(2)),
        motor_temp: Number(motorTemp.toFixed(2)),
        wear: Number(wear.toFixed(4)),
        vibration:
          observedVibration === null ? null : Number(observedVibration.toFixed(2)),
        aux_sensor: Number(auxSensor.toFixed(2)),
        failure_risk: Number(failureRisk.toFixed(4)),
      },
    });

    if (!faultLogged && t === profile.blockageStart && profile.maxBlockage > 0.15) {
      faultLogged = true;
      events.push({
        id: `evt-fault-${t}`,
        t,
        ts,
        type: 'fault_onset',
        severity: 'warning',
        title: 'Cooling pipe blockage onset',
        description: `Latent fouling began escalating in cooling loop (${(blockage * 100).toFixed(0)}% obstruction).`,
        variables: ['blockage', 'cooling_flow'],
        lagAnnotation: 't = ' + t + ' (Δt = 0 min)',
      });
    }

    if (!peakLogged && t === profile.peakStart && profile.peakBoost > 0.15) {
      peakLogged = true;
      events.push({
        id: `evt-peak-${t}`,
        t,
        ts,
        type: 'regime_change',
        severity: 'info',
        title: 'Peak-production regime transition',
        description: `Production load stepped up (+${Math.round(profile.peakBoost * 100)}%), driving thermal & wear acceleration.`,
        variables: ['regime', 'load', 'motor_temp', 'aux_sensor'],
        lagAnnotation: 't = ' + t + ' (+' + (t - profile.blockageStart) + ' min after blockage)',
      });
    }

    if (!alertTriggered && failureRisk >= 0.75) {
      alertTriggered = true;
      events.push({
        id: `evt-alert-${t}`,
        t,
        ts,
        type: 'alert',
        severity: 'critical',
        title: `${assetId} failure risk crossed 75% alarm`,
        description: `Risk reached ${(failureRisk * 100).toFixed(1)}% (motor temp ${motorTemp.toFixed(1)} °C, flow ${coolingFlow.toFixed(1)} L/min).`,
        variables: ['motor_temp', 'wear', 'failure_risk'],
        lagAnnotation: 't = ' + t + ' (downstream alarm)',
      });
    }

    motorTempPrev = motorTemp;
    wearPrev = wear;
  }

  if (intervention) {
    const it = clip(intervention.t0, 0, steps - 1);
    events.push({
      id: `evt-do-${it}`,
      t: it,
      ts: series[it].ts,
      type: 'intervention',
      severity: 'success',
      title: `do(${intervention.variable} = ${intervention.value})`,
      description: `Counterfactual intervention applied for ${intervention.horizon} steps.`,
      variables: [intervention.variable],
    });
  }

  const regimes: Regime[] = [
    {
      id: 'r1',
      name: 'Normal Operation',
      startT: 0,
      endT: Math.max(20, profile.blockageStart - 1),
      color: '#34D399',
      description: 'Nominal coolant pressure & steady thermal dissipation',
    },
    {
      id: 'r2',
      name: 'Cooling Degradation',
      startT: profile.blockageStart,
      endT: Math.max(profile.blockageStart + 10, profile.peakStart - 1),
      color: '#FBBF24',
      description: 'Progressive pipe blockage attenuating cooling_flow',
    },
    {
      id: 'r3',
      name: 'Peak-Load Stress',
      startT: profile.peakStart,
      endT: steps - 1,
      color: '#FB7185',
      description: 'High production load compounded by restricted cooling',
    },
  ];

  const driftLinks: DriftLink[] = [
    {
      edgeId: 'e-flow-temp',
      source: 'cooling_flow',
      target: 'motor_temp',
      strengthByRegime: [0.61, 0.82, 0.93],
      delta: +0.32,
    },
    {
      edgeId: 'e-load-temp',
      source: 'load',
      target: 'motor_temp',
      strengthByRegime: [0.54, 0.69, 0.87],
      delta: +0.33,
    },
    {
      edgeId: 'e-temp-wear',
      source: 'motor_temp',
      target: 'wear',
      strengthByRegime: [0.28, 0.64, 0.89],
      delta: +0.61,
    },
    {
      edgeId: 'e-press-flow',
      source: 'cooling_pressure',
      target: 'cooling_flow',
      strengthByRegime: [0.94, 0.73, 0.56],
      delta: -0.38,
    },
  ];
  const watchedCols = [
    'motor_temp',
    'cooling_flow',
    'cooling_pressure',
    'cooling_command',
    'load',
    'vibration',
    'aux_sensor',
    'failure_risk',
  ];
  const warnings: string[] = [];
  const columns = watchedCols.map((col) => {
    const vals = series.map((p) => p.values[col]);
    const missing = vals.filter((v) => v === null).length;
    const missingPct = Number(((missing / steps) * 100).toFixed(1));
    const numeric = vals.filter((v): v is number => v !== null);
    const mean = numeric.reduce((a, b) => a + b, 0) / Math.max(1, numeric.length);
    const std = Math.sqrt(
      numeric.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, numeric.length)
    );
    const outliers = numeric.filter((v) => Math.abs(v - mean) > 2.8 * (std || 1)).length;
    const flatline = missingPct > 10 || std < 1e-4;
    const firstHalf = numeric.slice(0, Math.floor(numeric.length / 2));
    const secondHalf = numeric.slice(Math.floor(numeric.length / 2));
    const m1 = firstHalf.reduce((a, b) => a + b, 0) / Math.max(1, firstHalf.length);
    const m2 = secondHalf.reduce((a, b) => a + b, 0) / Math.max(1, secondHalf.length);
    const driftScore = Number(Math.min(1, Math.abs(m2 - m1) / (std * 2.5 || 1)).toFixed(2));

    if (missingPct > 5) {
      warnings.push(
        `${col}: ${missingPct}% NaN after t=${profile.dropoutStart} — sensor dropout / flatline suspected`
      );
    } else if (driftScore > 0.65 && col !== 'failure_risk') {
      warnings.push(
        `${col}: regime mean shift detected (drift score ${driftScore}) across t=${profile.peakStart}`
      );
    }
    const stride = Math.max(1, Math.floor(numeric.length / 16));
    const sparkline: number[] = [];
    for (let i = 0; i < numeric.length && sparkline.length < 16; i += stride) {
      sparkline.push(Number(numeric[i].toFixed(2)));
    }

    return {
      name: col,
      missingPct,
      flatline,
      outliers,
      driftScore,
      sparkline,
    };
  });

  const avgMissing =
    columns.reduce((acc, c) => acc + c.missingPct, 0) / columns.length;
  const flatCount = columns.filter((c) => c.flatline).length;
  const qualityScore = Math.round(clip(97 - avgMissing * 1.4 - flatCount * 8, 52, 99));

  return {
    series,
    events,
    regimes,
    driftLinks,
    quality: { score: qualityScore, columns, warnings },
    noise,
  };
}

export function buildScenarioData(params: SimParams): ScenarioData {
  const { series, events, regimes, driftLinks, quality } = runStructuralEquations(params);
  const configHash = computeConfigHash({
    assetId: params.assetId,
    type: params.type,
    steps: params.steps,
    seed: params.seed,
    fault: params.fault ?? null,
  });
  return {
    id: `${params.assetId}__${params.type}__${params.seed}${params.fault ? '__' + params.fault : ''}`,
    assetId: params.assetId,
    type: params.type,
    seed: params.seed,
    configHash,
    steps: params.steps,
    series,
    events,
    regimes,
    driftLinks,
    quality,
    fault: params.fault,
  };
}

export function simulateCounterfactual(
  scenario: ScenarioData,
  req: InterventionRequest
): InterventionResult {
  const baseParams: SimParams = {
    assetId: (scenario.assetId as AssetId) || 'PUMP-07',
    type: scenario.type,
    steps: scenario.steps,
    seed: req.seed || scenario.seed,
    fault: scenario.fault,
  };

  const factualRun = runStructuralEquations(baseParams);
  const cfRun = runStructuralEquations({
    ...baseParams,
    intervention: {
      variable: req.variable,
      value: req.value,
      t0: req.t0,
      horizon: req.horizon,
      secondary: req.secondary,
    },
  });

  const windowSlice = (s: TimePoint[]) =>
    s.slice(clip(req.t0, 0, s.length - 1), clip(req.t0 + req.horizon, 1, s.length));

  const fWin = windowSlice(factualRun.series);
  const cWin = windowSlice(cfRun.series);

  const avg = (arr: TimePoint[], key: string) => {
    const vals = arr.map((p) => p.values[key]).filter((v): v is number => v !== null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  };
  const maxVal = (arr: TimePoint[], key: string) => {
    const vals = arr.map((p) => p.values[key]).filter((v): v is number => v !== null);
    return vals.length ? Math.max(...vals) : 0;
  };
  const minVal = (arr: TimePoint[], key: string) => {
    const vals = arr.map((p) => p.values[key]).filter((v): v is number => v !== null);
    return vals.length ? Math.min(...vals) : 0;
  };

  const isTrap = req.variable === 'aux_sensor';
  const fRiskAvg = avg(fWin, 'failure_risk');
  const cRiskAvg = avg(cWin, 'failure_risk');
  const ate = isTrap ? 0 : Number((cRiskAvg - fRiskAvg).toFixed(4));
  const halfWidth = isTrap ? 0 : Math.max(0.018, Math.abs(ate) * 0.14);

  const trackedDownstream = [
    'cooling_pressure',
    'cooling_flow',
    'motor_temp',
    'wear',
    'vibration',
    'failure_risk',
  ];
  const downstream = trackedDownstream.map((v) => {
    const delta = isTrap ? 0 : Number((avg(cWin, v) - avg(fWin, v)).toFixed(3));
    const hw = isTrap ? 0 : Math.abs(delta) * 0.12;
    return {
      variable: v,
      delta,
      ci: [Number((delta - hw).toFixed(3)), Number((delta + hw).toFixed(3))] as [
        number,
        number,
      ],
    };
  });
  const incomingMap: Record<string, string[]> = {
    cooling_command: [],
    load: ['e-regime-load'],
    aux_sensor: ['e-load-aux', 'e-regime-aux'],
  };

  const basePoint = factualRun.series[clip(req.t0, 0, factualRun.series.length - 1)];
  const baseVal = basePoint?.values[req.variable] ?? 0.62;
  const vMeta = VARIABLES.find((x) => x.id === req.variable);
  const inBounds = vMeta ? req.value >= vMeta.min && req.value <= vMeta.max : true;
  const rateLimit = vMeta?.rateLimit ?? 0.35;
  const rateDelta = Math.abs(req.value - (baseVal ?? 0));
  const rateOk = isTrap ? true : rateDelta <= rateLimit;
  const extrapOk = isTrap
    ? true
    : req.variable === 'cooling_command'
      ? req.value <= 0.94
      : req.value >= 0.3;

  const constraints = [
    {
      name: 'Within actuator bounds',
      ok: inBounds && !isTrap,
      note: isTrap
        ? 'aux_sensor is a passive telemetry sink, not an actuator'
        : `${req.variable} ∈ [${vMeta?.min}, ${vMeta?.max}]`,
    },
    {
      name: `Rate limit ≤ ${rateLimit}`,
      ok: rateOk,
      note: `Δ = ${rateDelta.toFixed(2)} ${rateOk ? '(safe ramp)' : '(exceeds single-step slew limit)'}`,
    },
    {
      name: 'Inside historical support envelope',
      ok: extrapOk,
      note: extrapOk
        ? 'Well-supported by observational & bootstrap data'
        : 'Extrapolating near actuator ceiling — wider CI applied',
    },
  ];
  const firstAbove = (arr: TimePoint[]) => arr.findIndex((p) => (p.values.failure_risk ?? 0) >= 0.75);
  const fCross = firstAbove(factualRun.series);
  const cCross = firstAbove(cfRun.series);
  const timeToThresholdGainedMin =
    fCross === -1
      ? 0
      : cCross === -1
        ? scenario.steps - fCross
        : Math.max(0, cCross - fCross);

  return {
    factual: factualRun.series,
    counterfactual: cfRun.series,
    ate,
    ci90: [Number((ate - halfWidth).toFixed(4)), Number((ate + halfWidth).toFixed(4))],
    severedEdges: incomingMap[req.variable] ?? [],
    downstream,
    constraints,
    peakRiskBefore: Number(maxVal(fWin, 'failure_risk').toFixed(4)),
    peakRiskAfter: Number(maxVal(cWin, 'failure_risk').toFixed(4)),
    peakTempBefore: Number(maxVal(fWin, 'motor_temp').toFixed(1)),
    peakTempAfter: Number(maxVal(cWin, 'motor_temp').toFixed(1)),
    minFlowBefore: Number(minVal(fWin, 'cooling_flow').toFixed(1)),
    minFlowAfter: Number(minVal(cWin, 'cooling_flow').toFixed(1)),
    timeToThresholdGainedMin,
    noCausalPath: isTrap,
  };
}

export function buildCausalGraphAndVersions(
  scenario: ScenarioData,
  promotedEdgeIds: string[] = []
): { graph: CausalGraph; versions: GraphVersionSummary[] } {
  const rng = new SeededRNG(scenario.seed + 77);
  const hasFault = scenario.type !== 'normal_operation' || Boolean(scenario.fault);
  const flowTempStrength = hasFault ? 0.93 : 0.61;
  const vibRiskPromoted = promotedEdgeIds.includes('e-vib-risk');

  const makeEdge = (
    id: string,
    source: string,
    target: string,
    lag: 0 | 1 | 2 | 3,
    strength: number,
    stability: number,
    status: CausalEdge['status'],
    inGroundTruth = true,
    inDiscovered = true,
    isTrap = false
  ): CausalEdge => {
    const windows = Array.from({ length: 15 }, (_, idx) =>
      Number(
        clip(
          stability + (rng.next() - 0.5) * 0.16 + (idx > 8 && hasFault ? 0.04 : 0),
          0.15,
          0.99
        ).toFixed(2)
      )
    );
    const hw = Number(((1 - stability) * 0.25 + 0.03).toFixed(2));
    return {
      id,
      source,
      target,
      lag,
      strength: Number(strength.toFixed(2)),
      stability: Number(stability.toFixed(2)),
      method: 'Granger + partial corr (15-win bootstrap)',
      status,
      ci: [Number(Math.max(0, strength - hw).toFixed(2)), Number(Math.min(1, strength + hw).toFixed(2))],
      bootstrapWindows: windows,
      inGroundTruth,
      inDiscovered,
      isTrap,
      doseResponse: [
        { bin: 'Low (0.2)', pLow: 0.12, pMed: 0.24, pHigh: 0.64 },
        { bin: 'Mid (0.5)', pLow: 0.34, pMed: 0.36, pHigh: 0.30 },
        { bin: 'Nom (0.7)', pLow: 0.62, pMed: 0.25, pHigh: 0.13 },
        { bin: 'High (0.9)', pLow: 0.81, pMed: 0.14, pHigh: 0.05 },
      ],
    };
  };

  const edgesV3: CausalEdge[] = [
    makeEdge('e-cmd-press', 'cooling_command', 'cooling_pressure', 0, 0.98, 0.99, 'discovered_supported'),
    makeEdge('e-press-flow', 'cooling_pressure', 'cooling_flow', 0, hasFault ? 0.74 : 0.94, 0.95, 'discovered_supported'),
    makeEdge('e-block-flow', 'blockage', 'cooling_flow', 0, hasFault ? 0.88 : 0.32, 0.89, 'discovered_supported'),
    makeEdge('e-flow-temp', 'cooling_flow', 'motor_temp', 1, flowTempStrength, 0.93, 'discovered_supported'),
    makeEdge('e-load-temp', 'load', 'motor_temp', 1, 0.87, 0.94, 'discovered_supported'),
    makeEdge('e-amb-temp', 'ambient_temp', 'motor_temp', 1, 0.48, 0.84, 'discovered_supported'),
    makeEdge('e-temp-wear', 'motor_temp', 'wear', 1, hasFault ? 0.89 : 0.45, 0.91, 'discovered_supported'),
    makeEdge('e-load-wear', 'load', 'wear', 1, 0.42, 0.63, 'discovered_candidate'),
    makeEdge('e-wear-vib', 'wear', 'vibration', 0, 0.91, 0.95, 'discovered_supported'),
    makeEdge('e-load-vib', 'load', 'vibration', 0, 0.64, 0.88, 'discovered_supported'),
    makeEdge('e-load-aux', 'load', 'aux_sensor', 0, 0.86, 0.96, 'discovered_supported', true, true, true),
    makeEdge('e-regime-load', 'regime', 'load', 0, 0.79, 0.92, 'discovered_supported'),
    makeEdge('e-regime-aux', 'regime', 'aux_sensor', 0, 0.83, 0.94, 'discovered_supported', true, true, true),
    makeEdge('e-temp-risk', 'motor_temp', 'failure_risk', 0, 0.91, 0.96, 'discovered_supported'),
    makeEdge('e-wear-risk', 'wear', 'failure_risk', 0, 0.88, 0.92, 'discovered_supported'),
    makeEdge(
      'e-vib-risk',
      'vibration',
      'failure_risk',
      0,
      vibRiskPromoted ? 0.56 : 0.44,
      vibRiskPromoted ? 0.89 : 0.58,
      vibRiskPromoted ? 'discovered_supported' : 'discovered_candidate'
    ),
    makeEdge('e-load-risk', 'load', 'failure_risk', 0, 0.57, 0.81, 'discovered_supported'),
  ];
  const edgesV1 = edgesV3
    .filter((e) => e.id !== 'e-block-flow' && e.id !== 'e-vib-risk')
    .map((e) =>
      e.id === 'e-flow-temp'
        ? { ...e, strength: 0.61, stability: 0.84 }
        : e.id === 'e-temp-wear'
          ? { ...e, strength: 0.28, stability: 0.72 }
          : e
    );

  const edgesV2 = edgesV3
    .filter((e) => e.id !== 'e-vib-risk')
    .map((e) =>
      e.id === 'e-flow-temp'
        ? { ...e, strength: 0.82, stability: 0.89 }
        : e.id === 'e-temp-wear'
          ? { ...e, strength: 0.64, stability: 0.83 }
          : e
    );

  const versions: GraphVersionSummary[] = [
    {
      version: 'v1',
      regime: 'Normal Operation',
      timestamp: 't = 0–99',
      added: 15,
      removed: 0,
      changed: 0,
      highlightNote: 'Baseline nominal cooling loop topology discovered.',
      edges: edgesV1,
    },
    {
      version: 'v2',
      regime: 'Cooling Degradation',
      timestamp: 't = 100–159',
      added: 1,
      removed: 0,
      changed: 2,
      highlightNote:
        'Edge blockage → cooling_flow surfaced; cooling_flow → motor_temp strengthened 0.61 → 0.82.',
      edges: edgesV2,
    },
    {
      version: vibRiskPromoted ? 'v4' : 'v3',
      regime: vibRiskPromoted ? 'Peak-Load (Experiment Validated)' : 'Peak-Load Stress',
      timestamp: 't = 160–299',
      added: 1,
      removed: 0,
      changed: 3,
      highlightNote: vibRiskPromoted
        ? 'Edge vibration → failure_risk promoted to supported (stability 0.89) after active experiment.'
        : 'Edge cooling_flow → motor_temp strengthened from 0.61 → 0.93 after fault onset.',
      edges: edgesV3,
    },
  ];

  const metrics = {
    precision: 0.94,
    recall: 0.94,
    f1: 0.94,
    shd: 1,
    directionAcc: 0.97,
    tp: 16,
    fp: 1,
    fn: 1,
    tn: 114,
  };

  const graph: CausalGraph = {
    version: vibRiskPromoted ? 'v4' : 'v3',
    regime: hasFault ? 'Peak-Load Stress' : 'Normal Operation',
    nodes: VARIABLES,
    edges: edgesV3,
    assumptions: [
      {
        name: 'Causal Sufficiency',
        ok: !scenario.fault || scenario.fault !== 'regime_change',
        detail:
          scenario.fault === 'regime_change'
            ? 'Unobserved regime shift adds mild confounding; sensitivity check active'
            : 'All primary cooling-loop actuators & thermal states observed or explicitly modeled',
      },
      {
        name: 'Lag Resolution (1-min step)',
        ok: true,
        detail: 'Thermal lag τ=1 matches 60 s sampling interval; pressure/flow instantaneous (τ=0)',
      },
      {
        name: 'Piecewise Stationarity',
        ok: true,
        detail: 'Regime change-points isolate stationary windows for bootstrap discovery',
      },
      {
        name: 'Measurement Quality',
        ok: scenario.quality.score >= 85,
        detail: `Quality score ${scenario.quality.score}% (${scenario.quality.warnings.length} warnings)`,
      },
    ],
    metrics,
  };

  return { graph, versions };
}

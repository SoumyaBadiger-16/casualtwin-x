import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Cpu,
  Gauge,
  LayoutGrid,
  Play,
  Pause,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  ReferenceLine,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { FullRunResult, ScenarioData } from '@/types';
import { ModuleHeader, NextModuleFooter } from '@/components/shell/ModuleHeader';
import { ExplainNewBanner } from '@/components/shared/ExplainNewBanner';
import { MetricTile } from '@/components/shared/MetricTile';
import { RiskGauge } from '@/components/shared/RiskGauge';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { SoWhat } from '@/components/shared/SoWhat';
import { StatusPill } from '@/components/shared/StatusPill';

const SIGNAL_META: {
  key: string;
  label: string;
  color: string;
  unit: string;
}[] = [
  { key: 'failure_risk', label: 'failure_risk', color: '#FB7185', unit: 'prob' },
  { key: 'motor_temp', label: 'motor_temp', color: '#FBBF24', unit: '°C' },
  { key: 'cooling_flow', label: 'cooling_flow', color: '#22D3EE', unit: 'L/min' },
  { key: 'vibration', label: 'vibration', color: '#818CF8', unit: 'mm/s' },
  { key: 'aux_sensor', label: 'aux_sensor (trap)', color: '#F59E0B', unit: 'a.u.' },
  { key: 'load', label: 'load', color: '#34D399', unit: 'ratio' },
];

export const DigitalTwinModule: React.FC<{
  scenarioData: ScenarioData;
  fullRun: FullRunResult;
  onRerun: () => void;
}> = ({ scenarioData, fullRun, onRerun }) => {
  const {
    asset,
    seed,
    playhead,
    playing,
    speed,
    roleLens,
    setPlayhead,
    setPlaying,
    setSpeed,
    setActiveModule,
    setAsset,
    setScenario,
  } = useAppStore();

  const [subTab, setSubTab] = useState<'twin' | 'fleet'>('twin');
  const [activeSignals, setActiveSignals] = useState<string[]>([
    'failure_risk',
    'motor_temp',
    'cooling_flow',
    'aux_sensor',
  ]);
  const [normalized, setNormalized] = useState(true);
  const [selectedPart, setSelectedPart] = useState<
    null | 'reservoir' | 'pump' | 'pipe' | 'motor' | 'hx'
  >(null);
  const [fleetSort, setFleetSort] = useState<'risk' | 'id'>('risk');

  const { data: fleet } = useQuery({
    queryKey: ['fleet', seed],
    queryFn: () => api.getFleet(seed),
    enabled: subTab === 'fleet',
  });
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const curr = useAppStore.getState().playhead;
      const next = curr + speed;
      useAppStore
        .getState()
        .setPlayhead(next >= scenarioData.steps ? 0 : next);
    }, 120);
    return () => window.clearInterval(id);
  }, [playing, speed, scenarioData.steps]);

  const pt =
    scenarioData.series[Math.min(playhead, scenarioData.series.length - 1)];
  const prevPt =
    scenarioData.series[Math.max(0, Math.min(playhead - 15, scenarioData.series.length - 1))];

  const risk = pt?.values.failure_risk ?? 0;
  const motorTemp = pt?.values.motor_temp ?? 65;
  const coolingFlow = pt?.values.cooling_flow ?? 48;
  const vibration = pt?.values.vibration ?? 2.4;
  const blockage = pt?.values.blockage ?? 0.05;
  const coolingCmd = pt?.values.cooling_command ?? 0.62;
  const auxVal = pt?.values.aux_sensor ?? 50;

  const firstAlarmIdx = scenarioData.series.findIndex(
    (s) => (s.values.failure_risk ?? 0) >= 0.75
  );
  const timeToThreshold =
    firstAlarmIdx === -1
      ? '> 300'
      : playhead >= firstAlarmIdx
        ? 'BREACHED'
        : String(firstAlarmIdx - playhead);

  const sliceSpark = (key: string) =>
    scenarioData.series
      .slice(Math.max(0, playhead - 60), playhead + 1)
      .filter((_, idx) => idx % 4 === 0)
      .map((s) => s.values[key] ?? 0);
  const ranges: Record<string, [number, number]> = {
    failure_risk: [0, 1],
    motor_temp: [40, 120],
    cooling_flow: [5, 95],
    vibration: [1, 12],
    aux_sensor: [20, 110],
    load: [0.2, 1.0],
  };

  const chartData = scenarioData.series
    .filter((_, idx) => idx % 2 === 0)
    .map((s) => {
      const row: Record<string, number | string | null> = { t: s.t };
      for (const sig of activeSignals) {
        const raw = s.values[sig];
        if (raw === null || raw === undefined) {
          row[sig] = null;
        } else if (normalized) {
          const [mn, mx] = ranges[sig] ?? [0, 1];
          row[sig] = Number((((raw - mn) / (mx - mn)) * 100).toFixed(1));
        } else {
          row[sig] = raw;
        }
      }
      return row;
    });

  const toggleSignal = (key: string) => {
    setActiveSignals((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((x) => x !== key)
          : prev
        : [...prev, key]
    );
  };

  const partDrawerInfo = {
    reservoir: {
      title: 'Coolant Reservoir',
      vars: [
        { k: 'ambient_temp', v: `${(pt?.values.ambient_temp ?? 29).toFixed(1)} °C`, note: 'Nominal 24–36 °C' },
      ],
      note: 'Context heat sink temperature feeds motor thermal equilibrium.',
    },
    pump: {
      title: 'Variable-Speed Coolant Pump',
      vars: [
        { k: 'cooling_command', v: coolingCmd.toFixed(2), note: 'Controllable lever [0.10–1.00]' },
        { k: 'cooling_pressure', v: `${(pt?.values.cooling_pressure ?? 62).toFixed(1)} PSI`, note: '100 × cooling_command' },
      ],
      note: 'Primary causal control lever. Raising cooling_command boosts pressure and downstream flow.',
    },
    pipe: {
      title: 'Feed Pipe & Restriction Segment',
      vars: [
        { k: 'blockage', v: `${(blockage * 100).toFixed(0)}%`, note: 'Latent fouling ratio' },
        { k: 'cooling_flow', v: `${coolingFlow.toFixed(1)} L/min`, note: 'Alarm < 35 L/min' },
      ],
      note: 'Latent blockage throttles coolant flow downstream of the pump.',
    },
    motor: {
      title: 'Drive Motor & Bearing Housing',
      vars: [
        { k: 'motor_temp', v: `${motorTemp.toFixed(1)} °C`, note: 'Warning > 85 °C' },
        { k: 'wear', v: (pt?.values.wear ?? 0).toFixed(3), note: 'Cumulative thermal wear' },
        { k: 'vibration', v: `${(vibration ?? 0).toFixed(2)} mm/s`, note: 'Symptom of wear + load' },
      ],
      note: 'Excess heat accelerates bearing wear, driving vibration and failure risk.',
    },
    hx: {
      title: 'Heat Exchanger Return',
      vars: [
        { k: 'load', v: (pt?.values.load ?? 0.65).toFixed(2), note: 'Controllable shaft load' },
        { k: 'aux_sensor', v: `${auxVal.toFixed(1)} a.u.`, note: 'TRAP — correlated, zero causal effect' },
      ],
      note: 'Auxiliary telemetry correlates strongly with load regime but cannot influence motor failure.',
    },
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        configHash={scenarioData.configHash}
        onRerun={onRerun}
        rightSlot={
          <div className="flex items-center gap-1 rounded-lg border border-[#1E2B45] bg-[#060B16] p-1">
            <button
              type="button"
              onClick={() => setSubTab('twin')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                subTab === 'twin'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                  : 'text-[#9FB0CC] hover:text-[#E6EDF7]'
              )}
            >
              <Gauge className="h-3.5 w-3.5" />
              {asset} Live Twin
            </button>
            <button
              type="button"
              onClick={() => setSubTab('fleet')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                subTab === 'fleet'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                  : 'text-[#9FB0CC] hover:text-[#E6EDF7]'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Fleet · 24 assets
            </button>
          </div>
        }
      />

      <ExplainNewBanner
        moduleId="digital-twin"
        text="This Digital Twin monitors PUMP-07 in real time. Notice the live failure risk alert — click 'Investigate why →' to see which sensors merely correlate versus which lever actually stops the failure."
      />

      {subTab === 'fleet' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#9FB0CC]">
              24 simulated plant cooling loops generated deterministically across 4 bays. Click any asset tile to inspect its causal twin.
            </div>
            <div className="flex items-center gap-2">
              <ProvenanceBadge type="Simulator ground truth" />
              <select
                value={fleetSort}
                onChange={(e) => setFleetSort(e.target.value as 'risk' | 'id')}
                className="rounded-lg border border-[#1E2B45] bg-[#060B16] px-2.5 py-1 text-xs font-mono text-[#E6EDF7]"
              >
                <option value="risk">Sort by Failure Risk (desc)</option>
                <option value="id">Sort by Asset ID</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(fleet ?? [])
              .slice()
              .sort((a, b) =>
                fleetSort === 'risk' ? b.risk - a.risk : a.id.localeCompare(b.id)
              )
              .map((item) => {
                const rPct = Math.round(item.risk * 100);
                const spark = item.sparkline.map((v, i) => ({ i, v }));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'PUMP-07' || item.id === 'PUMP-03' || item.id === 'PUMP-11') {
                        setAsset(item.id);
                      } else {
                        setAsset('PUMP-07');
                      }
                      setScenario(item.scenario);
                      setSubTab('twin');
                    }}
                    className={cn(
                      'ct-card p-3.5 text-left transition-all hover:border-cyan-400/60',
                      item.risk >= 0.75 && 'border-rose-500/50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#E6EDF7]">
                        {item.id}
                      </span>
                      <StatusPill
                        tone={
                          item.risk >= 0.75
                            ? 'rose'
                            : item.risk >= 0.3
                              ? 'amber'
                              : 'emerald'
                        }
                        label={`${rPct}%`}
                      />
                    </div>
                    <div className="text-[10px] text-[#62748F] mt-0.5">
                      {item.zone} · {item.trend}
                    </div>
                    <div className="h-9 w-full mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={spark}>
                          <Area
                            type="monotone"
                            dataKey="v"
                            stroke={item.risk >= 0.75 ? '#FB7185' : '#22D3EE'}
                            fill={item.risk >= 0.75 ? '#FB7185' : '#22D3EE'}
                            fillOpacity={0.14}
                            strokeWidth={1.5}
                            isAnimationActive={false}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-2 pt-2 border-t border-[#1E2B45] flex items-center justify-between text-[10px] font-mono">
                      <span className="text-[#9FB0CC] truncate">
                        {item.topDriver}
                      </span>
                      <span className="text-cyan-300">
                        {item.motorTemp.toFixed(0)}°C
                      </span>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      ) : (
        <>
          
          {risk >= 0.75 && (
            <div className="rounded-xl border border-rose-500/60 bg-rose-950/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-alert-pulse">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-rose-100">
                    {asset} Failure Risk {Math.round(risk * 100)}% — Cooling flow dropped to{' '}
                    {coolingFlow.toFixed(1)} L/min, motor temp {motorTemp.toFixed(1)} °C
                  </div>
                  <div className="text-xs text-rose-200/80">
                    Notice aux_sensor spiked too, but is it the cause or a trap?
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('investigation')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-400 transition-colors"
              >
                Investigate why
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <RiskGauge risk={risk} />
            <MetricTile
              label="Motor Temp"
              value={motorTemp.toFixed(1)}
              unit="°C"
              delta={`${(motorTemp - (prevPt?.values.motor_temp ?? motorTemp)).toFixed(1)} °C / 15m`}
              deltaTone={motorTemp > 85 ? 'bad' : 'good'}
              sparkline={sliceSpark('motor_temp')}
              sparkColor="#FBBF24"
              provenance="Simulator ground truth"
              alert={motorTemp > 92}
            />
            <MetricTile
              label="Cooling Flow"
              value={coolingFlow.toFixed(1)}
              unit="L/min"
              delta={`${(coolingFlow - (prevPt?.values.cooling_flow ?? coolingFlow)).toFixed(1)} L/m`}
              deltaTone={coolingFlow < 36 ? 'bad' : 'good'}
              sparkline={sliceSpark('cooling_flow')}
              sparkColor="#22D3EE"
              provenance="Simulator ground truth"
            />
            <MetricTile
              label="Vibration"
              value={
                pt?.values.vibration === null
                  ? 'NaN'
                  : (vibration ?? 0).toFixed(2)
              }
              unit="mm/s"
              delta={
                pt?.values.vibration === null
                  ? 'Sensor dropout'
                  : `+${Math.max(0, (vibration ?? 0) - 2.2).toFixed(2)} vs base`
              }
              deltaTone={(vibration ?? 0) > 4.5 ? 'bad' : 'neutral'}
              sparkline={sliceSpark('vibration')}
              sparkColor="#818CF8"
              provenance="Simulator ground truth"
            />
            <MetricTile
              label="Time-to-Threshold"
              value={timeToThreshold}
              unit={timeToThreshold === 'BREACHED' ? '' : 'min'}
              delta={
                timeToThreshold === 'BREACHED'
                  ? 'Above 75% alarm'
                  : 'Until 75% risk'
              }
              deltaTone={timeToThreshold === 'BREACHED' ? 'bad' : 'good'}
              provenance="Estimated (with CI)"
              tooltipTerm="CI"
            />
          </div>

          
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            
            <div className="xl:col-span-7 ct-card p-4 relative flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#E6EDF7]">
                    Cooling-Loop Spatial Digital Twin ({asset})
                  </h2>
                  <p className="text-[11px] text-[#9FB0CC]">
                    Click any component to inspect variables, thresholds & causal role
                  </p>
                </div>
                <ProvenanceBadge type="Simulator ground truth" />
              </div>

              <div className="relative rounded-xl border border-[#1E2B45] bg-[#060B16] p-3 overflow-hidden">
                <svg viewBox="0 0 720 260" className="w-full h-56 select-none">
                  <defs>
                    <linearGradient id="motorHeat" x1="0" y1="0" x2="1" y2="1">
                      <stop
                        offset="0%"
                        stopColor={motorTemp > 85 ? '#FB7185' : '#22D3EE'}
                        stopOpacity="0.35"
                      />
                      <stop
                        offset="100%"
                        stopColor={motorTemp > 85 ? '#F59E0B' : '#34D399'}
                        stopOpacity="0.15"
                      />
                    </linearGradient>
                  </defs>

                  
                  
                  <path
                    d="M 115 110 L 185 110"
                    stroke="#22D3EE"
                    strokeWidth="6"
                    strokeDasharray="10 6"
                    className="animate-flow-dash"
                    style={{
                      animationDuration: `${Math.max(0.35, 2.2 - coolingFlow / 35)}s`,
                    }}
                  />
                  
                  <path
                    d="M 280 110 L 395 110"
                    stroke={blockage > 0.25 ? '#FB7185' : '#22D3EE'}
                    strokeWidth={Math.max(2.5, 7 - blockage * 6)}
                    strokeDasharray="8 6"
                    className="animate-flow-dash"
                    style={{
                      animationDuration: `${Math.max(0.4, 2.4 - coolingFlow / 32)}s`,
                    }}
                  />
                  
                  <path
                    d="M 410 110 L 470 110"
                    stroke={blockage > 0.25 ? '#FBBF24' : '#22D3EE'}
                    strokeWidth={Math.max(2.5, 7 - blockage * 6)}
                    strokeDasharray="8 6"
                    className="animate-flow-dash"
                  />
                  
                  <path
                    d="M 560 145 L 560 205 L 65 205 L 65 150"
                    fill="none"
                    stroke="#818CF8"
                    strokeWidth="4"
                    strokeDasharray="8 8"
                    className="animate-flow-dash"
                    opacity="0.7"
                  />

                  
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedPart('reservoir')}
                  >
                    <rect
                      x="20"
                      y="68"
                      width="95"
                      height="82"
                      rx="10"
                      fill="#111B2E"
                      stroke={selectedPart === 'reservoir' ? '#22D3EE' : '#2D4064'}
                      strokeWidth="2"
                    />
                    <text x="67" y="96" textAnchor="middle" fill="#9FB0CC" fontSize="11">
                      Reservoir
                    </text>
                    <text
                      x="67"
                      y="118"
                      textAnchor="middle"
                      fill="#22D3EE"
                      fontSize="13"
                      className="font-mono font-bold"
                    >
                      {(pt?.values.ambient_temp ?? 29).toFixed(1)}°C
                    </text>
                    <text x="67" y="135" textAnchor="middle" fill="#62748F" fontSize="9">
                      ambient_temp
                    </text>
                  </g>

                  
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedPart('pump')}
                  >
                    <rect
                      x="185"
                      y="64"
                      width="105"
                      height="90"
                      rx="12"
                      fill="#111B2E"
                      stroke="#22D3EE"
                      strokeWidth="2.5"
                    />
                    <text x="237" y="88" textAnchor="middle" fill="#22D3EE" fontSize="11" fontWeight="600">
                      Pump (Lever)
                    </text>
                    <text
                      x="237"
                      y="112"
                      textAnchor="middle"
                      fill="#E6EDF7"
                      fontSize="14"
                      className="font-mono font-bold"
                    >
                      cmd {coolingCmd.toFixed(2)}
                    </text>
                    <text x="237" y="132" textAnchor="middle" fill="#9FB0CC" fontSize="10" className="font-mono">
                      {(pt?.values.cooling_pressure ?? 62).toFixed(0)} PSI
                    </text>
                    <text x="237" y="146" textAnchor="middle" fill="#22D3EE" fontSize="8">
                      CONTROLLABLE
                    </text>
                  </g>

                  
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedPart('pipe')}
                  >
                    <rect
                      x="325"
                      y="76"
                      width="105"
                      height="68"
                      rx="10"
                      fill="#111B2E"
                      stroke={blockage > 0.25 ? '#FB7185' : '#2D4064'}
                      strokeWidth="2"
                      strokeDasharray={blockage > 0.25 ? '4 2' : undefined}
                    />
                    <text x="377" y="96" textAnchor="middle" fill="#E6EDF7" fontSize="10" fontWeight="600">
                      Pipe Blockage
                    </text>
                    <text
                      x="377"
                      y="116"
                      textAnchor="middle"
                      fill={blockage > 0.25 ? '#FB7185' : '#34D399'}
                      fontSize="13"
                      className="font-mono font-bold"
                    >
                      {(blockage * 100).toFixed(0)}% foul
                    </text>
                    <text x="377" y="133" textAnchor="middle" fill="#22D3EE" fontSize="10" className="font-mono">
                      {coolingFlow.toFixed(1)} L/min
                    </text>
                  </g>

                  
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedPart('motor')}
                  >
                    <rect
                      x="470"
                      y="55"
                      width="155"
                      height="100"
                      rx="14"
                      fill="url(#motorHeat)"
                      stroke={motorTemp > 85 ? '#FB7185' : '#818CF8'}
                      strokeWidth="2.5"
                    />
                    <text x="547" y="79" textAnchor="middle" fill="#E6EDF7" fontSize="11" fontWeight="600">
                      Drive Motor ({asset})
                    </text>
                    <text
                      x="547"
                      y="104"
                      textAnchor="middle"
                      fill={motorTemp > 85 ? '#FB7185' : '#E6EDF7'}
                      fontSize="18"
                      className="font-mono font-bold"
                    >
                      {motorTemp.toFixed(1)} °C
                    </text>
                    <text x="547" y="124" textAnchor="middle" fill="#9FB0CC" fontSize="10" className="font-mono">
                      wear {(pt?.values.wear ?? 0).toFixed(2)} · vib {(vibration ?? 0).toFixed(1)}
                    </text>
                    <text x="547" y="142" textAnchor="middle" fill={risk > 0.75 ? '#FB7185' : '#34D399'} fontSize="10" className="font-mono font-bold">
                      RISK {(risk * 100).toFixed(0)}%
                    </text>
                  </g>

                  
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedPart('hx')}
                  >
                    <rect
                      x="255"
                      y="178"
                      width="205"
                      height="54"
                      rx="10"
                      fill="#111B2E"
                      stroke="#FBBF24"
                      strokeWidth="1.8"
                      strokeDasharray="5 3"
                    />
                    <text x="357" y="198" textAnchor="middle" fill="#FBBF24" fontSize="10" fontWeight="600">
                      ⚠ aux_sensor: {auxVal.toFixed(0)} a.u.
                    </text>
                    <text x="357" y="216" textAnchor="middle" fill="#9FB0CC" fontSize="9">
                      Trap sensor — see Incident Investigation
                    </text>
                  </g>
                </svg>

                
                {selectedPart && (
                  <div className="mt-2 rounded-xl border border-cyan-500/40 bg-[#0B1220] p-3 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-cyan-300">
                        {partDrawerInfo[selectedPart].title}
                      </div>
                      <p className="text-[11px] text-[#9FB0CC]">
                        {partDrawerInfo[selectedPart].note}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {partDrawerInfo[selectedPart].vars.map((v) => (
                          <div
                            key={v.k}
                            className="rounded-lg border border-[#1E2B45] bg-[#060B16] px-2.5 py-1 text-[11px] font-mono"
                          >
                            <span className="text-[#62748F]">{v.k}: </span>
                            <span className="text-[#E6EDF7] font-semibold">
                              {v.v}
                            </span>
                            <span className="text-[#62748F] ml-1.5">
                              ({v.note})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPart(null)}
                      className="text-[#62748F] hover:text-[#E6EDF7] p-1"
                      aria-label="Close component drawer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <SoWhat
                text={`At t=${playhead}, pipe blockage (${(blockage * 100).toFixed(0)}%) throttles flow to ${coolingFlow.toFixed(1)} L/min, heating the motor to ${motorTemp.toFixed(1)} °C.`}
              />
            </div>

            
            <div className="xl:col-span-5 ct-card p-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#E6EDF7]">
                    Multi-Signal Telemetry Timeline
                  </h2>
                  <button
                    type="button"
                    onClick={() => setNormalized((x) => !x)}
                    className="rounded-md border border-[#1E2B45] bg-[#060B16] px-2 py-0.5 text-[10px] font-mono text-cyan-300"
                  >
                    {normalized ? 'Axis: Normalized 0–100%' : 'Axis: Raw units'}
                  </button>
                </div>

                
                <div className="flex flex-wrap gap-1.5">
                  {SIGNAL_META.map((sig) => {
                    const active = activeSignals.includes(sig.key);
                    return (
                      <button
                        key={sig.key}
                        type="button"
                        onClick={() => toggleSignal(sig.key)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-mono transition-colors',
                          active
                            ? 'bg-[#060B16] text-[#E6EDF7] border-[#2D4064]'
                            : 'opacity-45 border-[#1E2B45] text-[#62748F]'
                        )}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: sig.color }}
                        />
                        {sig.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-56 w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid stroke="#1E2B45" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="t"
                      stroke="#62748F"
                      tick={{ fontSize: 10, fill: '#9FB0CC' }}
                    />
                    <YAxis
                      stroke="#62748F"
                      tick={{ fontSize: 10, fill: '#9FB0CC' }}
                      domain={normalized ? [0, 100] : ['auto', 'auto']}
                    />
                    <RTooltip
                      contentStyle={{
                        backgroundColor: '#0B1220',
                        borderColor: '#1E2B45',
                        fontSize: '11px',
                      }}
                    />
                    {scenarioData.events.map((ev) => (
                      <ReferenceLine
                        key={ev.id}
                        x={ev.t}
                        stroke={
                          ev.type === 'alert'
                            ? '#FB7185'
                            : ev.type === 'fault_onset'
                              ? '#FBBF24'
                              : '#818CF8'
                        }
                        strokeDasharray="3 3"
                      />
                    ))}
                    <ReferenceLine
                      x={playhead}
                      stroke="#22D3EE"
                      strokeWidth={1.5}
                    />
                    {activeSignals.map((key) => {
                      const meta = SIGNAL_META.find((s) => s.key === key);
                      return (
                        <Line
                          key={key}
                          type="monotone"
                          dataKey={key}
                          stroke={meta?.color ?? '#22D3EE'}
                          strokeWidth={key === 'failure_risk' ? 2.2 : 1.5}
                          dot={false}
                          isAnimationActive={false}
                        />
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              
              <div className="mt-2 flex items-center gap-2 pt-2 border-t border-[#1E2B45]">
                <button
                  type="button"
                  onClick={() => setPlaying(!playing)}
                  className="rounded-lg border border-[#1E2B45] bg-[#060B16] p-1.5 text-cyan-300"
                >
                  {playing ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="Timeline playhead"
                  min={0}
                  max={scenarioData.steps - 1}
                  value={playhead}
                  onChange={(e) => setPlayhead(Number(e.target.value))}
                  className="flex-1 accent-cyan-400"
                />
                <span className="font-mono text-[11px] text-[#9FB0CC] w-16 text-right">
                  t = {playhead}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSpeed(speed === 1 ? 2 : speed === 2 ? 4 : 1)
                  }
                  className="rounded border border-[#1E2B45] px-1.5 py-0.5 text-[10px] font-mono text-[#9FB0CC]"
                >
                  {speed}×
                </button>
              </div>
            </div>
          </div>

          
          {roleLens !== 'operator' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              
              <div className="xl:col-span-6 ct-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#E6EDF7] flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-amber-400" />
                      Changing System Behaviour — Regime & Drift Detector
                    </h2>
                    <p className="text-[11px] text-[#9FB0CC]">
                      Detects operating regimes and tracks how causal edge strengths shift across them
                    </p>
                  </div>
                  <ProvenanceBadge type="Discovered · supported" />
                </div>

                
                <div className="flex h-7 w-full rounded-lg overflow-hidden border border-[#1E2B45]">
                  {scenarioData.regimes.map((reg) => {
                    const widthPct =
                      ((reg.endT - reg.startT + 1) / scenarioData.steps) * 100;
                    return (
                      <div
                        key={reg.id}
                        title={`${reg.name}: t=${reg.startT}–${reg.endT}`}
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: `${reg.color}25`,
                          borderRight: '1px solid #1E2B45',
                        }}
                        className="flex items-center justify-center px-2 text-[10px] font-mono truncate"
                      >
                        <span style={{ color: reg.color }}>{reg.name}</span>
                      </div>
                    );
                  })}
                </div>

                
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[#9FB0CC]">
                    Relationship Drift Across Regimes
                  </div>
                  {scenarioData.driftLinks.map((dl) => (
                    <div
                      key={dl.edgeId}
                      className="flex items-center justify-between gap-3 rounded-lg bg-[#060B16] border border-[#1E2B45] px-3 py-1.5 text-xs font-mono"
                    >
                      <span className="text-[#E6EDF7]">
                        {dl.source} → {dl.target}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {dl.strengthByRegime.map((val, i) => (
                          <span
                            key={i}
                            className="rounded px-1.5 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: `rgba(34, 211, 238, ${0.12 + val * 0.35})`,
                              color: '#E6EDF7',
                            }}
                          >
                            R{i + 1}: {val.toFixed(2)}
                          </span>
                        ))}
                        <span
                          className={cn(
                            'ml-1 text-[10px] font-semibold',
                            dl.delta >= 0 ? 'text-amber-300' : 'text-rose-300'
                          )}
                        >
                          {dl.delta >= 0 ? `+${dl.delta.toFixed(2)}` : dl.delta.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              
              <div className="xl:col-span-6 space-y-4">
                <div className="ct-card p-4 space-y-2.5 border-indigo-500/35">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
                      <Sparkles className="h-4 w-4 text-indigo-400" />
                      Causal Copilot Brief
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill tone="emerald" label="Grounded only" icon="check" />
                      <span className="font-mono text-[10px] text-[#9FB0CC]">
                        Conf 94% · Freshness &lt; 1s
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-[#E6EDF7] leading-relaxed">
                    {asset} failure risk is driven by{' '}
                    <strong className="text-cyan-300">cooling_flow degradation</strong>{' '}
                    raising motor temperature ({motorTemp.toFixed(1)} °C) and accelerating bearing wear. Although{' '}
                    <code className="text-amber-300">aux_sensor</code> ranks #1 in ordinary ML, intervening on it has{' '}
                    <strong className="text-amber-300">0.0% effect</strong>; raising{' '}
                    <code className="text-cyan-300">cooling_command → {fullRun.recommendation.action.to.toFixed(2)}</code>{' '}
                    cuts risk below 30%.
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-[10px] text-[#62748F] flex items-center gap-1">
                      <Cpu className="h-3 w-3" /> Engine v1.0 · Graph {fullRun.graph.version}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveModule('investigation')}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/20 border border-indigo-400/40 px-3 py-1 text-xs font-medium text-indigo-200 hover:bg-indigo-500/30"
                    >
                      Investigate →
                    </button>
                  </div>
                </div>

                <div className="ct-card p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-[#E6EDF7]">
                    Live Alert & Regime Event Feed
                  </h3>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {scenarioData.events.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setPlayhead(ev.t)}
                        className="w-full text-left flex items-center justify-between gap-2 rounded-lg border border-[#1E2B45] bg-[#060B16] px-3 py-1.5 text-xs hover:border-cyan-500/40"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] text-cyan-300 mr-2">
                            t={ev.t}
                          </span>
                          <span className="text-[#E6EDF7] font-medium">
                            {ev.title}
                          </span>
                        </div>
                        <StatusPill
                          tone={
                            ev.severity === 'critical'
                              ? 'rose'
                              : ev.severity === 'warning'
                                ? 'amber'
                                : ev.severity === 'success'
                                  ? 'emerald'
                                  : 'cyan'
                          }
                          label={ev.type}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <NextModuleFooter customLabel="Next: Inspect Causal Graph" />
    </div>
  );
};

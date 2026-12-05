import React, { useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  NodeProps,
  EdgeProps,
  getBezierPath,
  EdgeLabelRenderer,
  Node,
  Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  AlertTriangle,
  Scissors,
  Sliders,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  GitBranch,
  Layers,
  Undo2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
} from 'recharts';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import {
  CausalEdge as CausalEdgeType,
  FullRunResult,
  ScenarioData,
  Variable,
} from '@/types';
import { ModuleHeader, NextModuleFooter } from '@/components/shell/ModuleHeader';
import { ExplainNewBanner } from '@/components/shared/ExplainNewBanner';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { InfoTooltip } from '@/components/shared/InfoTooltip';
import { SoWhat } from '@/components/shared/SoWhat';
import { StatusPill } from '@/components/shared/StatusPill';
import { toast } from 'sonner';
const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  regime: { x: 20, y: 40 },
  ambient_temp: { x: 20, y: 165 },
  blockage: { x: 20, y: 290 },
  load: { x: 210, y: 80 },
  cooling_command: { x: 210, y: 240 },
  cooling_pressure: { x: 405, y: 240 },
  cooling_flow: { x: 595, y: 240 },
  motor_temp: { x: 785, y: 140 },
  wear: { x: 970, y: 80 },
  vibration: { x: 970, y: 220 },
  failure_risk: { x: 1165, y: 140 },
  aux_sensor: { x: 595, y: 385 }, // visually isolated trap at bottom
};

interface CustomNodeData extends Record<string, unknown> {
  variable: Variable;
  liveVal: number | null;
  highlight: 'none' | 'hovered' | 'ancestor' | 'descendant' | 'active_path' | 'surgery';
  surgeryActive: boolean;
  onTriggerDo: (id: string) => void;
}

const CausalNodeComponent: React.FC<NodeProps<Node<CustomNodeData>>> = ({
  data,
  selected,
}) => {
  const { variable, liveVal, highlight, surgeryActive, onTriggerDo } = data;
  const isAction = variable.role === 'action';
  const isTrap = variable.role === 'trap';
  const isOutcome = variable.role === 'outcome';
  const isInterm = variable.role === 'intermediate';

  const borderStyle = surgeryActive
    ? 'border-cyan-400 ring-2 ring-cyan-400/50 bg-cyan-950/40'
    : highlight === 'active_path'
      ? 'border-emerald-400 ring-2 ring-emerald-400/40 bg-emerald-950/25'
      : highlight === 'ancestor'
        ? 'border-cyan-400/80 bg-cyan-950/20'
        : highlight === 'descendant'
          ? 'border-violet-400/80 bg-violet-950/20'
          : isTrap
            ? 'border-amber-400/80 border-dashed bg-amber-950/20'
            : isAction
              ? 'border-cyan-400/80 ring-1 ring-cyan-400/40 bg-[#111B2E]'
              : isOutcome
                ? 'border-rose-400/80 bg-rose-950/25'
                : isInterm
                  ? 'border-indigo-400/50 bg-[#111B2E]'
                  : 'border-slate-500/60 bg-[#111B2E]';

  const formattedVal =
    liveVal === null
      ? 'NaN'
      : variable.id === 'failure_risk'
        ? `${(liveVal * 100).toFixed(0)}%`
        : liveVal.toFixed(variable.max <= 1 ? 2 : 1);

  return (
    <div
      className={cn(
        'w-40 rounded-xl border-2 px-3 py-2 shadow-lg transition-all text-left',
        borderStyle,
        selected && 'ring-2 ring-white/50',
        isOutcome && (liveVal ?? 0) > 0.75 && 'animate-alert-pulse'
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !bg-cyan-400 !border-[#060B16]"
      />
      <div className="flex items-center justify-between gap-1">
        <span className="font-mono text-[11px] font-semibold text-[#E6EDF7] truncate">
          {variable.id}
        </span>
        {isTrap && <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
        {isAction && <Sliders className="h-3 w-3 text-cyan-400 shrink-0" />}
      </div>

      <div className="flex items-baseline justify-between mt-1">
        <span className="font-mono text-sm font-bold text-[#E6EDF7] tabular-nums">
          {formattedVal}
          <span className="text-[10px] font-normal text-[#62748F] ml-1">
            {variable.unit}
          </span>
        </span>
        {(isAction || isTrap) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTriggerDo(variable.id);
            }}
            className={cn(
              'rounded px-1.5 py-0.5 text-[9px] font-mono font-semibold border transition-colors',
              surgeryActive
                ? 'bg-cyan-400 text-[#060B16] border-cyan-300'
                : isTrap
                  ? 'bg-amber-500/15 text-amber-300 border-amber-400/40 hover:bg-amber-500/30'
                  : 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40 hover:bg-cyan-500/30'
            )}
          >
            do()
          </button>
        )}
      </div>
      <div className="text-[9px] uppercase tracking-wider text-[#62748F] mt-0.5">
        {variable.role}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !bg-cyan-400 !border-[#060B16]"
      />
    </div>
  );
};

interface CustomEdgeData extends Record<string, unknown> {
  edge: CausalEdgeType;
  severed: boolean;
  activePath: boolean;
  diffState?: 'match' | 'missed' | 'spurious' | 'reversed';
}

const CausalEdgeComponent: React.FC<EdgeProps<Edge<CustomEdgeData>>> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const edge = data?.edge;
  const severed = data?.severed;
  const activePath = data?.activePath;
  const diffState = data?.diffState;

  let stroke = '#22D3EE';
  let dash: string | undefined;
  let width = 1.5 + (edge?.stability ?? 0.8) * 1.8;

  if (severed) {
    stroke = '#FB7185';
    dash = '5 4';
    width = 2.2;
  } else if (activePath) {
    stroke = '#34D399';
    dash = '6 4';
    width = 3.2;
  } else if (diffState) {
    stroke =
      diffState === 'match'
        ? '#34D399'
        : diffState === 'missed'
          ? '#FB7185'
          : diffState === 'spurious'
            ? '#FBBF24'
            : '#60A5FA';
    if (diffState !== 'match') dash = '5 4';
  } else if (edge?.status === 'discovered_candidate') {
    stroke = '#FBBF24';
    dash = '5 4';
  } else if (edge?.status === 'ground_truth') {
    stroke = '#CBD5E1';
  }

  return (
    <>
      <path
        id={id}
        d={edgePath}
        fill="none"
        stroke={stroke}
        strokeWidth={selected ? width + 1.4 : width}
        strokeDasharray={dash}
        className={activePath ? 'animate-flow-dash' : undefined}
        style={{
          opacity: severed ? 0.85 : selected ? 1 : 0.78,
          transition: 'stroke 300ms, opacity 300ms',
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          {severed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-950/95 border border-rose-400 px-1.5 py-0.5 text-[9px] font-mono text-rose-200 shadow">
              <Scissors className="h-2.5 w-2.5 text-rose-400" />
              SEVERED by do()
            </span>
          ) : (
            <span
              className={cn(
                'rounded px-1 py-0.5 text-[9px] font-mono border bg-[#060B16]/90',
                activePath
                  ? 'border-emerald-400 text-emerald-200'
                  : 'border-[#1E2B45] text-[#9FB0CC]'
              )}
            >
              τ={edge?.lag ?? 0} · {(edge?.stability ?? 0).toFixed(2)}
            </span>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

const NODE_TYPES = { causal: CausalNodeComponent };
const EDGE_TYPES = { causalEdge: CausalEdgeComponent };

export const CausalGraphModule: React.FC<{
  scenarioData: ScenarioData;
  fullRun: FullRunResult;
  onRerun: () => void;
}> = ({ scenarioData, fullRun, onRerun }) => {
  const {
    playhead,
    selectedNodeId,
    selectedEdgeId,
    viewMode,
    graphVersion,
    showAssumptions,
    setSelectedNodeId,
    setSelectedEdgeId,
    setViewMode,
    setGraphVersion,
    setAsset,
  } = useAppStore();

  const [inspectorTab, setInspectorTab] = useState<
    'edge' | 'node' | 'versions' | 'metrics'
  >('edge');
  const [filterAncestors, setFilterAncestors] = useState(false);
  const [hideTrap, setHideTrap] = useState(false);
  const [actionsOnly, setActionsOnly] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [surgeryNode, setSurgeryNode] = useState<string | null>(null);
  const [surgeryValue, setSurgeryValue] = useState<number>(0.88);
  const [traceStart, setTraceStart] = useState<string>('cooling_command');
  const [traceActive, setTraceActive] = useState(false);
  const [compareVersions, setCompareVersions] = useState(false);
  const [evoIdx, setEvoIdx] = useState(fullRun.graphVersions.length - 1);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);

  const activeVersionObj =
    fullRun.graphVersions[evoIdx] ??
    fullRun.graphVersions[fullRun.graphVersions.length - 1];

  const activeEdges = activeVersionObj?.edges ?? fullRun.graph.edges;
  const pt =
    scenarioData.series[Math.min(playhead, scenarioData.series.length - 1)];
  const getDescendants = (start: string): Set<string> => {
    const res = new Set<string>();
    const queue = [start];
    while (queue.length) {
      const curr = queue.shift()!;
      for (const e of activeEdges) {
        if (e.source === curr && !res.has(e.target)) {
          res.add(e.target);
          queue.push(e.target);
        }
      }
    }
    return res;
  };

  const getAncestors = (target: string): Set<string> => {
    const res = new Set<string>();
    const queue = [target];
    while (queue.length) {
      const curr = queue.shift()!;
      for (const e of activeEdges) {
        if (e.target === curr && !res.has(e.source)) {
          res.add(e.source);
          queue.push(e.source);
        }
      }
    }
    return res;
  };

  const ancestorsOfRisk = useMemo(
    () => getAncestors('failure_risk'),
    [activeEdges]
  );

  const surgeryDescendants = useMemo(() => {
    if (!surgeryNode) return new Set<string>();
    return getDescendants(surgeryNode);
  }, [surgeryNode, activeEdges]);

  const traceDescendants = useMemo(() => {
    if (!traceActive) return new Set<string>();
    return getDescendants(traceStart);
  }, [traceActive, traceStart, activeEdges]);

  const hoveredAncestors = useMemo(
    () => (hoveredNode ? getAncestors(hoveredNode) : new Set<string>()),
    [hoveredNode, activeEdges]
  );
  const hoveredDescendants = useMemo(
    () => (hoveredNode ? getDescendants(hoveredNode) : new Set<string>()),
    [hoveredNode, activeEdges]
  );

  const triggerDo = (nodeId: string) => {
    if (surgeryNode === nodeId) {
      setSurgeryNode(null);
      return;
    }
    setSurgeryNode(nodeId);
    setTraceActive(false);
    if (nodeId === 'aux_sensor') {
      setSurgeryValue(25);
      toast.warning(
        'do(aux_sensor): No outgoing edges → cannot influence failure_risk',
        {
          description:
            'Incoming arrows from load & regime are severed; downstream risk stays unchanged.',
        }
      );
    } else if (nodeId === 'cooling_command') {
      setSurgeryValue(0.88);
      toast.success('Graph surgery: do(cooling_command = 0.88)', {
        description:
          'Emerald causal path highlighted to failure_risk.',
      });
    } else {
      setSurgeryValue(0.6);
      toast.success('Graph surgery: do(load = 0.60)', {
        description: 'Incoming edge regime→load severed.',
      });
    }
  };

  const visibleVariables = fullRun.graph.nodes.filter((v) => {
    if (hideTrap && v.role === 'trap') return false;
    if (actionsOnly && v.role !== 'action' && v.role !== 'outcome') return false;
    if (filterAncestors && v.id !== 'failure_risk' && !ancestorsOfRisk.has(v.id))
      return false;
    return true;
  });

  const visibleIds = new Set(visibleVariables.map((v) => v.id));

  const rfNodes: Node<CustomNodeData>[] = visibleVariables.map((v) => {
    let highlight: CustomNodeData['highlight'] = 'none';
    if (surgeryNode === v.id) highlight = 'surgery';
    else if (
      (surgeryNode && surgeryNode !== 'aux_sensor' && surgeryDescendants.has(v.id)) ||
      (traceActive && (v.id === traceStart || traceDescendants.has(v.id)))
    ) {
      highlight = 'active_path';
    } else if (hoveredNode === v.id) highlight = 'hovered';
    else if (hoveredAncestors.has(v.id)) highlight = 'ancestor';
    else if (hoveredDescendants.has(v.id)) highlight = 'descendant';

    const liveVal =
      surgeryNode === v.id ? surgeryValue : (pt?.values[v.id] ?? null);

    return {
      id: v.id,
      type: 'causal',
      position: NODE_POSITIONS[v.id] ?? { x: 100, y: 100 },
      data: {
        variable: v,
        liveVal,
        highlight,
        surgeryActive: surgeryNode === v.id,
        onTriggerDo: triggerDo,
      },
    };
  });

  const rfEdges: Edge<CustomEdgeData>[] = activeEdges
    .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
    .map((e) => {
      const severed = surgeryNode !== null && e.target === surgeryNode;
      const inSurgeryPath =
        surgeryNode !== null &&
        surgeryNode !== 'aux_sensor' &&
        (e.source === surgeryNode || surgeryDescendants.has(e.source)) &&
        surgeryDescendants.has(e.target);
      const inTracePath =
        traceActive &&
        (e.source === traceStart || traceDescendants.has(e.source)) &&
        traceDescendants.has(e.target);

      const diffState: CustomEdgeData['diffState'] =
        viewMode === 'diff'
          ? e.id === 'e-vib-risk' && e.status === 'discovered_candidate'
            ? 'spurious'
            : 'match'
          : undefined;

      return {
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'causalEdge',
        selected: selectedEdgeId === e.id,
        data: {
          edge:
            viewMode === 'ground_truth'
              ? { ...e, status: 'ground_truth' }
              : e,
          severed,
          activePath: !severed && (inSurgeryPath || inTracePath),
          diffState,
        },
      };
    });

  const selectedEdge =
    activeEdges.find((e) => e.id === selectedEdgeId) ?? activeEdges[0];
  const selectedNode =
    fullRun.graph.nodes.find((n) => n.id === selectedNodeId) ??
    fullRun.graph.nodes[4];

  return (
    <div className="space-y-4">
      <ModuleHeader
        configHash={scenarioData.configHash}
        onRerun={onRerun}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            
            <div className="flex items-center rounded-lg border border-[#1E2B45] bg-[#060B16] p-0.5 text-xs">
              {(
                [
                  { id: 'discovered', label: 'Discovered' },
                  { id: 'ground_truth', label: 'Ground truth' },
                  { id: 'diff', label: 'Diff' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                    viewMode === m.id
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                      : 'text-[#9FB0CC] hover:text-[#E6EDF7]'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <ProvenanceBadge
              type={
                viewMode === 'ground_truth'
                  ? 'Simulator ground truth'
                  : 'Discovered · supported'
              }
            />
          </div>
        }
      />

      <ExplainNewBanner
        moduleId="causal-graph"
        text="This layered Causal DAG reads left-to-right from causes to failure_risk. Click 'do()' on any Action node (or aux_sensor) to perform live Graph Surgery and sever incoming arrows."
      />

      
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterAncestors((x) => !x)}
            className={cn(
              'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
              filterAncestors
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-[#1E2B45] bg-[#0B1220] text-[#9FB0CC]'
            )}
          >
            Only causal ancestors of failure_risk
          </button>
          <button
            type="button"
            onClick={() => setHideTrap((x) => !x)}
            className={cn(
              'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
              hideTrap
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-[#1E2B45] bg-[#0B1220] text-[#9FB0CC]'
            )}
          >
            Hide trap (aux_sensor)
          </button>
          <button
            type="button"
            onClick={() => setActionsOnly((x) => !x)}
            className={cn(
              'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
              actionsOnly
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-[#1E2B45] bg-[#0B1220] text-[#9FB0CC]'
            )}
          >
            Actions + Outcome only
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Trace causal path source"
            value={traceStart}
            onChange={(e) => setTraceStart(e.target.value)}
            className="rounded-lg border border-[#1E2B45] bg-[#060B16] px-2 py-1 text-xs font-mono text-[#E6EDF7]"
          >
            <option value="cooling_command">cooling_command</option>
            <option value="load">load</option>
            <option value="blockage">blockage</option>
            <option value="aux_sensor">aux_sensor</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setTraceActive((x) => !x);
              setSurgeryNode(null);
            }}
            className={cn(
              'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
              traceActive
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-[#1E2B45] bg-[#0B1220] text-[#9FB0CC] hover:text-[#E6EDF7]'
            )}
          >
            Trace causal path
          </button>

          {surgeryNode && (
            <div className="flex items-center gap-2 rounded-lg border border-cyan-400/50 bg-cyan-950/30 px-2.5 py-1">
              <span className="font-mono text-[11px] text-cyan-200">
                do({surgeryNode} = {surgeryValue})
              </span>
              {surgeryNode !== 'aux_sensor' && (
                <input
                  type="range"
                  min={0.2}
                  max={1.0}
                  step={0.02}
                  value={surgeryValue}
                  onChange={(e) => setSurgeryValue(Number(e.target.value))}
                  className="w-20 accent-cyan-400"
                />
              )}
              <button
                type="button"
                onClick={() => setSurgeryNode(null)}
                className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-200"
              >
                <Undo2 className="h-3 w-3" />
                Undo surgery
              </button>
            </div>
          )}
        </div>
      </div>

      
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 ct-card overflow-hidden flex flex-col">
          <div className="h-[465px] w-full bg-[#060B16] relative">
            <ReactFlow
              nodes={rfNodes}
              edges={rfEdges}
              nodeTypes={NODE_TYPES}
              edgeTypes={EDGE_TYPES}
              fitView
              fitViewOptions={{ padding: 0.14 }}
              onNodeClick={(_, node) => {
                setSelectedNodeId(node.id);
                setInspectorTab('node');
              }}
              onNodeMouseEnter={(_, node) => setHoveredNode(node.id)}
              onNodeMouseLeave={() => setHoveredNode(null)}
              onEdgeClick={(_, edge) => {
                setSelectedEdgeId(edge.id);
                setInspectorTab('edge');
              }}
            >
              <Background color="#1E2B45" gap={20} size={1} />
              <Controls />
            </ReactFlow>

            
            <div className="absolute bottom-3 left-14 right-3 pointer-events-none flex flex-wrap gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-lg border border-[#1E2B45] bg-[#0B1220]/90 px-3 py-1.5 text-[10px] text-[#9FB0CC]">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-cyan-400" /> Action / Supported
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> Candidate / Trap (dashed)
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Active path
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-400" /> Severed by do() / Outcome
                </span>
              </div>
            </div>
          </div>

          {surgeryNode === 'aux_sensor' && (
            <div className="border-t border-amber-500/40 bg-amber-950/30 px-4 py-2 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              <span>
                <strong>No outgoing edges from aux_sensor → cannot influence failure_risk.</strong>{' '}
                Severing incoming arrows proves aux_sensor is a pure telemetry sink.
              </span>
            </div>
          )}

          {traceActive && traceStart === 'cooling_command' && (
            <div className="border-t border-emerald-500/40 bg-emerald-950/25 px-4 py-2 text-xs text-emerald-200 flex items-center justify-between">
              <span>
                Total path effect: <code className="font-mono">cooling_command → cooling_pressure → cooling_flow → motor_temp → wear → failure_risk</code>
              </span>
              <span className="font-mono font-bold text-emerald-300">
                ATE = −0.58 (−58% risk)
              </span>
            </div>
          )}
        </div>

        
        <div className="xl:col-span-4 ct-card p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-1 rounded-lg bg-[#060B16] border border-[#1E2B45] p-1 text-[11px] mb-3">
              {(['edge', 'node', 'versions', 'metrics'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInspectorTab(tab)}
                  className={cn(
                    'flex-1 rounded-md py-1 font-medium capitalize transition-colors',
                    inspectorTab === tab
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                      : 'text-[#9FB0CC] hover:text-[#E6EDF7]'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            {inspectorTab === 'edge' && selectedEdge && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-xs font-semibold text-[#E6EDF7] flex items-center gap-1.5">
                    <span>{selectedEdge.source}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
                    <span>{selectedEdge.target}</span>
                  </div>
                  <StatusPill
                    tone={
                      selectedEdge.status === 'discovered_candidate'
                        ? 'amber'
                        : 'cyan'
                    }
                    label={
                      selectedEdge.status === 'discovered_candidate'
                        ? 'Candidate'
                        : 'Supported'
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
                    <div className="text-[10px] text-[#62748F]">Lag</div>
                    <div className="font-mono text-[#E6EDF7] font-semibold">
                      τ = {selectedEdge.lag} min
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
                    <div className="text-[10px] text-[#62748F]">Method</div>
                    <div className="text-[#E6EDF7] text-[11px] truncate">
                      {selectedEdge.method}
                    </div>
                  </div>
                </div>

                
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#9FB0CC]">Causal Strength</span>
                    <span className="font-mono text-cyan-300 font-semibold">
                      {selectedEdge.strength.toFixed(2)} (CI {selectedEdge.ci?.[0]}–{selectedEdge.ci?.[1]})
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#060B16] overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 rounded-full"
                      style={{ width: `${selectedEdge.strength * 100}%` }}
                    />
                  </div>
                </div>

                
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#9FB0CC] flex items-center gap-1">
                      Bootstrap Stability <InfoTooltip term="Bootstrap Stability" />
                    </span>
                    <span
                      className={cn(
                        'font-mono font-semibold',
                        selectedEdge.stability >= 0.7
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      )}
                    >
                      {selectedEdge.stability.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-end gap-1 h-8 rounded-lg bg-[#060B16] border border-[#1E2B45] p-1.5">
                    {(selectedEdge.bootstrapWindows ?? []).map((w, i) => (
                      <div
                        key={i}
                        title={`Window ${i + 1}: ${w}`}
                        className={cn(
                          'flex-1 rounded-xs',
                          w >= 0.7 ? 'bg-emerald-400/80' : 'bg-amber-400/80'
                        )}
                        style={{ height: `${Math.max(18, w * 100)}%` }}
                      />
                    ))}
                  </div>
                </div>

                
                <div>
                  <div className="text-[11px] font-medium text-[#9FB0CC] mb-1">
                    Dose-Response: {selectedEdge.source} bins vs P(failure)
                  </div>
                  <div className="h-32 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={selectedEdge.doseResponse ?? []}>
                        <XAxis
                          dataKey="bin"
                          tick={{ fontSize: 9, fill: '#9FB0CC' }}
                        />
                        <YAxis hide domain={[0, 1]} />
                        <RTooltip
                          contentStyle={{
                            backgroundColor: '#0B1220',
                            borderColor: '#1E2B45',
                            fontSize: '11px',
                          }}
                        />
                        <Bar dataKey="pLow" stackId="a" fill="#34D399" name="Low Risk" />
                        <Bar dataKey="pMed" stackId="a" fill="#FBBF24" name="Med Risk" />
                        <Bar dataKey="pHigh" stackId="a" fill="#FB7185" name="High Risk" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {inspectorTab === 'node' && selectedNode && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-[#E6EDF7]">
                    {selectedNode.id}
                  </span>
                  <StatusPill
                    tone={
                      selectedNode.role === 'trap'
                        ? 'amber'
                        : selectedNode.role === 'action'
                          ? 'cyan'
                          : selectedNode.role === 'outcome'
                            ? 'rose'
                            : 'indigo'
                    }
                    label={selectedNode.role}
                  />
                </div>
                <p className="text-[#9FB0CC] leading-relaxed">
                  {selectedNode.description}
                </p>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
                    <div className="text-[10px] text-[#62748F]">Bounds</div>
                    <div className="text-[#E6EDF7]">
                      [{selectedNode.min}, {selectedNode.max}] {selectedNode.unit}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2">
                    <div className="text-[10px] text-[#62748F]">Controllable</div>
                    <div
                      className={
                        selectedNode.controllable ? 'text-emerald-300' : 'text-amber-300'
                      }
                    >
                      {selectedNode.controllable ? 'YES (do-able)' : 'NO (passive)'}
                    </div>
                  </div>
                </div>
                {(selectedNode.controllable || selectedNode.role === 'trap') && (
                  <button
                    type="button"
                    onClick={() => triggerDo(selectedNode.id)}
                    className="w-full rounded-lg bg-cyan-500/20 border border-cyan-400/50 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30"
                  >
                    Simulate Graph Surgery: do({selectedNode.id})
                  </button>
                )}
              </div>
            )}

            {inspectorTab === 'versions' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#E6EDF7] flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
                    Regime Graph Versions
                  </span>
                  <button
                    type="button"
                    onClick={() => setCompareVersions((x) => !x)}
                    className="text-[10px] font-mono text-cyan-300 underline"
                  >
                    {compareVersions ? 'Hide compare' : 'Side-by-side compare'}
                  </button>
                </div>

                <div className="space-y-2">
                  {fullRun.graphVersions.map((ver, idx) => (
                    <button
                      key={ver.version}
                      type="button"
                      onClick={() => {
                        setEvoIdx(idx);
                        setGraphVersion(ver.version);
                      }}
                      className={cn(
                        'w-full text-left rounded-xl border p-2.5 transition-colors',
                        evoIdx === idx
                          ? 'border-cyan-400 bg-cyan-500/15'
                          : 'border-[#1E2B45] bg-[#060B16]'
                      )}
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-bold text-[#E6EDF7]">
                          {ver.version} · {ver.regime}
                        </span>
                        <span className="text-[10px] text-emerald-300">
                          +{ver.added} −{ver.removed} ~{ver.changed}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9FB0CC] mt-1">
                        {ver.highlightNote}
                      </p>
                    </button>
                  ))}
                </div>

                {compareVersions && (
                  <div className="rounded-lg border border-[#1E2B45] bg-[#060B16] p-2.5 text-[11px] space-y-1">
                    <div className="font-semibold text-cyan-300">
                      Diff: v1 (Normal) → {activeVersionObj?.version}
                    </div>
                    <div className="text-emerald-300 font-mono">
                      + blockage → cooling_flow (new fault driver)
                    </div>
                    <div className="text-amber-300 font-mono">
                      ~ cooling_flow → motor_temp (0.61 → 0.93)
                    </div>
                  </div>
                )}

                
                <div className="rounded-xl border border-indigo-500/35 bg-indigo-950/25 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-200">
                    <Layers className="h-3.5 w-3.5 text-indigo-400" />
                    Template Twin Transfer: PUMP-07 → PUMP-11
                  </div>
                  <p className="text-[11px] text-[#9FB0CC]">
                    15/17 core cooling-loop edges transfer directly; 2 load-wear edges flagged for local re-validation.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAsset('PUMP-11');
                      toast.success('Transferred causal template to PUMP-11');
                    }}
                    className="rounded-lg bg-indigo-500/25 border border-indigo-400/50 px-2.5 py-1 text-[11px] font-medium text-indigo-100 hover:bg-indigo-500/35"
                  >
                    Reuse graph on PUMP-11 →
                  </button>
                </div>
              </div>
            )}

            {inspectorTab === 'metrics' && fullRun.graph.metrics && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#E6EDF7]">
                    Discovery Accuracy vs Ground Truth
                  </span>
                  <ProvenanceBadge type="Synthetic benchmark" />
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  {[
                    { k: 'Precision', v: `${Math.round(fullRun.graph.metrics.precision * 100)}%` },
                    { k: 'Recall', v: `${Math.round(fullRun.graph.metrics.recall * 100)}%` },
                    { k: 'F1 Score', v: fullRun.graph.metrics.f1.toFixed(2) },
                    { k: 'SHD', v: String(fullRun.graph.metrics.shd), tip: 'SHD' },
                    { k: 'Direction Acc', v: `${Math.round(fullRun.graph.metrics.directionAcc * 100)}%` },
                  ].map((m) => (
                    <div
                      key={m.k}
                      className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2.5"
                    >
                      <div className="text-[10px] text-[#62748F] flex items-center gap-1">
                        {m.k} {m.tip && <InfoTooltip term={m.tip} />}
                      </div>
                      <div className="text-base font-bold text-cyan-300 mt-0.5">
                        {m.v}
                      </div>
                    </div>
                  ))}
                </div>

                
                <div className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2.5">
                  <div className="text-[10px] uppercase text-[#62748F] mb-1.5">
                    Edge Confusion Matrix
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-center">
                    <div className="rounded bg-emerald-500/15 text-emerald-300 py-1">
                      TP: {fullRun.graph.metrics.tp}
                    </div>
                    <div className="rounded bg-amber-500/15 text-amber-300 py-1">
                      FP: {fullRun.graph.metrics.fp}
                    </div>
                    <div className="rounded bg-rose-500/15 text-rose-300 py-1">
                      FN: {fullRun.graph.metrics.fn}
                    </div>
                    <div className="rounded bg-slate-500/15 text-slate-300 py-1">
                      TN: {fullRun.graph.metrics.tn}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <SoWhat text="Causal discovery recovers the true cooling-loop structure (F1 = 0.94) and isolates aux_sensor as a zero-effect sink." />
        </div>
      </div>

      
      <div className="ct-card p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#E6EDF7]">
              Graph Evolution Timeline
            </span>
            <span className="rounded-full bg-cyan-500/15 border border-cyan-500/35 px-2 py-0.5 text-[10px] font-mono text-cyan-300">
              {activeVersionObj?.version} · {activeVersionObj?.regime}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAssumptionsOpen((x) => !x)}
            className="text-xs text-[#9FB0CC] hover:text-cyan-300 font-mono"
          >
            {assumptionsOpen ? 'Hide assumptions ▲' : 'Model assumptions (4) ▼'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {fullRun.graphVersions.map((ver, idx) => (
            <button
              key={ver.version}
              type="button"
              onClick={() => {
                setEvoIdx(idx);
                setGraphVersion(ver.version);
              }}
              className={cn(
                'rounded-lg border px-3 py-2 text-left text-xs transition-all',
                evoIdx === idx
                  ? 'border-cyan-400 bg-cyan-500/15'
                  : 'border-[#1E2B45] bg-[#060B16] hover:border-[#2D4064]'
              )}
            >
              <div className="flex justify-between font-mono text-[11px]">
                <span className="font-bold text-[#E6EDF7]">
                  {ver.version}: {ver.regime}
                </span>
                <span className="text-[#62748F]">{ver.timestamp}</span>
              </div>
              <div className="text-[11px] text-[#9FB0CC] mt-0.5 truncate">
                {ver.highlightNote}
              </div>
            </button>
          ))}
        </div>

        {(assumptionsOpen || showAssumptions) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-[#1E2B45]">
            {fullRun.graph.assumptions.map((a) => (
              <div
                key={a.name}
                className="rounded-lg bg-[#060B16] border border-[#1E2B45] p-2 text-[11px]"
              >
                <div className="flex items-center gap-1.5 font-medium text-[#E6EDF7]">
                  {a.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span>{a.name}</span>
                </div>
                <p className="text-[10px] text-[#9FB0CC] mt-0.5">{a.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <NextModuleFooter customLabel="Next: Investigate Root Cause" />
    </div>
  );
};

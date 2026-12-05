import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { ModuleId, Recommendation } from '@/types';
import { toast } from 'sonner';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: string[];
  unconstrained?: string;
  vote?: 'up' | 'down';
}

const QUICK_PROMPTS: Record<ModuleId, string[]> = {
  'data-center': [
    'Can we trust this dataset without leakage?',
    'Why does sensor dropout trigger warnings?',
  ],
  'digital-twin': [
    'Why is PUMP-07 alerting right now?',
    'Run what-if with cooling 0.9',
  ],
  'causal-graph': [
    'Why is there an edge from cooling_flow to motor_temp?',
    'Why does aux_sensor have no outgoing edges?',
  ],
  investigation: [
    "Why isn't aux_sensor the cause?",
    'Explain the Correlation Trap',
  ],
  'experiment-lab': [
    'Why test vibration → failure_risk next?',
    'How does paired-seed randomization help?',
  ],
  'what-if': [
    'Run what-if with cooling 0.9',
    "Why doesn't aux_sensor change risk?",
  ],
  optimizer: [
    'Why 0.88 and not 0.80?',
    "Why isn't aux_sensor recommended?",
  ],
  evidence: [
    'Summarize proof & red team gates',
    "Why isn't aux_sensor the cause?",
  ],
};

export const CopilotDock: React.FC<{
  scenarioId: string;
  recommendation: Recommendation | null;
}> = ({ scenarioId, recommendation }) => {
  const {
    activeModule,
    asset,
    selectedNodeId,
    selectedEdgeId,
    targetRisk,
    copilotOpen,
    setCopilotOpen,
    setActiveModule,
    setInterventionDraft,
  } = useAppStore();

  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [compareUnconstrained, setCompareUnconstrained] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text: `I am the grounded Causal Copilot for ${asset}. Every answer cites verified engine outputs — ask me about any edge, hypothesis, trap variable, or optimizer threshold.`,
      citations: ['graph:v3', 'redteam:6/6'],
      unconstrained:
        'Unconstrained LLM mode simulates a typical chatbot that relies on raw correlation rankings without causal graph verification.',
    },
  ]);

  if (!copilotOpen) return null;

  const sendPrompt = async (promptText: string) => {
    const q = promptText.trim();
    if (!q || streaming) return;
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
    };
    const botId = `a-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: botId, role: 'assistant', text: '' },
    ]);
    setStreaming(true);

    const res = await api.askCopilot(
      q,
      {
        module: activeModule,
        scenarioId,
        assetId: asset,
        selectedNodeId,
        selectedEdgeId,
        targetRisk,
        latestRecommendation: recommendation,
      },
      (token) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === botId ? { ...m, text: m.text + token } : m))
        );
      }
    );

    setMessages((prev) =>
      prev.map((m) =>
        m.id === botId
          ? {
              ...m,
              text: res.answer,
              citations: res.citations,
              unconstrained: res.unconstrainedAnswer,
            }
          : m
      )
    );
    setStreaming(false);

    if (res.actionTrigger?.type === 'what-if' && res.actionTrigger.variable) {
      setInterventionDraft({
        variable: res.actionTrigger.variable,
        value: res.actionTrigger.value ?? 0.9,
      });
      setActiveModule('what-if');
      toast.success(
        `Copilot ran What-if: do(${res.actionTrigger.variable} = ${res.actionTrigger.value})`
      );
    }
  };

  const prompts = QUICK_PROMPTS[activeModule] ?? QUICK_PROMPTS['digital-twin'];

  return (
    <aside
      aria-label="Causal Copilot Dock"
      className="fixed xl:static right-0 top-12 bottom-7 z-40 w-80 sm:w-96 xl:w-88 border-l border-[#1E2B45] bg-[#0B1220] flex flex-col shadow-2xl xl:shadow-none"
    >
      
      <div className="p-3 border-b border-[#1E2B45] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-400" />
          <span className="text-xs font-semibold text-[#E6EDF7]">
            Causal Copilot
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-1.5 py-0.5 text-[9px] font-mono text-emerald-300">
            <CheckCircle2 className="h-2.5 w-2.5" /> Grounded ✓
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCopilotOpen(false)}
          className="text-[#62748F] hover:text-[#E6EDF7] p-1"
          aria-label="Close Copilot"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      
      <div className="px-3 py-2 border-b border-[#1E2B45] bg-[#060B16]/70 flex items-center justify-between text-[11px]">
        <span className="text-[#9FB0CC]">Compare unconstrained LLM</span>
        <button
          type="button"
          onClick={() => setCompareUnconstrained((x) => !x)}
          className={cn(
            'rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors',
            compareUnconstrained
              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
              : 'border-[#1E2B45] text-[#62748F]'
          )}
        >
          {compareUnconstrained ? 'ON (side-by-side)' : 'OFF'}
        </button>
      </div>

      
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              'rounded-xl p-3 text-xs space-y-2',
              m.role === 'user'
                ? 'bg-cyan-500/15 border border-cyan-500/30 text-[#E6EDF7] ml-6'
                : 'bg-[#111B2E] border border-[#1E2B45] text-[#E6EDF7]'
            )}
          >
            <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>

            {m.role === 'assistant' &&
              compareUnconstrained &&
              m.unconstrained && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/25 p-2.5 space-y-1">
                  <div className="flex items-center gap-1 text-[10px] font-mono font-semibold text-rose-300">
                    <AlertTriangle className="h-3 w-3" />
                    Unconstrained LLM (falls for trap!)
                  </div>
                  <p className="text-[11px] text-rose-100/80 leading-relaxed">
                    {m.unconstrained}
                  </p>
                </div>
              )}

            {m.citations && m.citations.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {m.citations.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      if (c.startsWith('edge:') || c.startsWith('graph:'))
                        setActiveModule('causal-graph');
                      else if (c.startsWith('redteam:'))
                        setActiveModule('evidence');
                      else if (c.startsWith('sim:'))
                        setActiveModule('what-if');
                      else if (c.startsWith('hyp:'))
                        setActiveModule('investigation');
                    }}
                    className="rounded bg-[#060B16] border border-[#1E2B45] px-1.5 py-0.5 font-mono text-[9px] text-cyan-300 hover:border-cyan-400"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {m.role === 'assistant' && m.text && (
              <div className="flex items-center justify-end gap-2 pt-1 text-[#62748F]">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(m.text);
                    toast.success('Copied answer');
                  }}
                  className="hover:text-[#E6EDF7]"
                  aria-label="Copy response"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMessages((prev) =>
                      prev.map((x) =>
                        x.id === m.id ? { ...x, vote: 'up' } : x
                      )
                    )
                  }
                  className={cn(
                    'hover:text-emerald-300',
                    m.vote === 'up' && 'text-emerald-400'
                  )}
                  aria-label="Thumbs up"
                >
                  <ThumbsUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMessages((prev) =>
                      prev.map((x) =>
                        x.id === m.id ? { ...x, vote: 'down' } : x
                      )
                    )
                  }
                  className={cn(
                    'hover:text-rose-300',
                    m.vote === 'down' && 'text-rose-400'
                  )}
                  aria-label="Thumbs down"
                >
                  <ThumbsDown className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      
      <div className="p-3 border-t border-[#1E2B45] space-y-2 bg-[#060B16]">
        <div className="flex flex-wrap gap-1.5">
          {prompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendPrompt(p)}
              className="rounded-full border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1 text-[10px] text-indigo-200 hover:bg-indigo-500/20 text-left"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex items-center gap-1.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask grounded Copilot..."
            className="flex-1 rounded-lg border border-[#1E2B45] bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#E6EDF7] placeholder-[#62748F] outline-none focus:border-indigo-400"
          />
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            className="rounded-lg bg-indigo-500 p-1.5 text-white hover:bg-indigo-400 disabled:opacity-50"
            aria-label="Send message"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
};

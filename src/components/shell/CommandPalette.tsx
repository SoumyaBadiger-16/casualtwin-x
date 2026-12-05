import React from 'react';
import { Command } from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Sparkles,
  Play,
  Zap,
  FileDown,
  AlertTriangle,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { MODULE_META } from './LeftRail';
import { toast } from 'sonner';
import { api } from '@/services/api';

export const CommandPalette: React.FC<{ scenarioId: string }> = ({
  scenarioId,
}) => {
  const open = useAppStore((s) => s.commandPaletteOpen);
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const setInterventionDraft = useAppStore((s) => s.setInterventionDraft);
  const injectChaos = useAppStore((s) => s.injectChaos);
  const startTour = useAppStore((s) => s.startTour);
  const resetDemoStart = useAppStore((s) => s.resetDemoStart);

  const runAndClose = (fn: () => void) => {
    fn();
    setOpen(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-24 z-50 w-full max-w-lg -translate-x-1/2 rounded-2xl border border-[#1E2B45] bg-[#0B1220] shadow-2xl overflow-hidden">
          <Dialog.Title className="sr-only">Command Palette</Dialog.Title>
          <Command className="w-full">
            <div className="flex items-center border-b border-[#1E2B45] px-3">
              <Search className="h-4 w-4 text-[#62748F] mr-2" />
              <Command.Input
                placeholder="Type a module or causal action..."
                className="w-full bg-transparent py-3 text-sm text-[#E6EDF7] placeholder-[#62748F] outline-none"
              />
            </div>
            <Command.List className="max-h-80 overflow-y-auto p-2 space-y-1">
              <Command.Empty className="py-6 text-center text-xs text-[#62748F]">
                No matching actions.
              </Command.Empty>

              <Command.Group
                heading="Quick Causal Actions"
                className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[#62748F]"
              >
                <Command.Item
                  onSelect={() =>
                    runAndClose(() => setActiveModule('optimizer'))
                  }
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[#E6EDF7] cursor-pointer aria-selected:bg-cyan-500/20 aria-selected:text-cyan-200"
                >
                  <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                  Find minimum intervention
                </Command.Item>
                <Command.Item
                  onSelect={() =>
                    runAndClose(() => {
                      setInterventionDraft({
                        variable: 'aux_sensor',
                        value: 25,
                      });
                      setActiveModule('what-if');
                      toast.info('Loaded Correlation Trap test: do(aux_sensor = 25)');
                    })
                  }
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[#E6EDF7] cursor-pointer aria-selected:bg-amber-500/20 aria-selected:text-amber-200"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  Test the correlation trap (aux_sensor)
                </Command.Item>
                <Command.Item
                  onSelect={() =>
                    runAndClose(() => {
                      injectChaos('pipe_blockage', 'Inject Pipe Blockage');
                      toast.warning(
                        'Fault injected at t=85 · re-running causal discovery…'
                      );
                    })
                  }
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[#E6EDF7] cursor-pointer aria-selected:bg-rose-500/20 aria-selected:text-rose-200"
                >
                  <Zap className="h-3.5 w-3.5 text-rose-400" />
                  Inject blockage (Chaos Mode)
                </Command.Item>
                <Command.Item
                  onSelect={() => runAndClose(() => startTour('3min'))}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[#E6EDF7] cursor-pointer aria-selected:bg-cyan-500/20 aria-selected:text-cyan-200"
                >
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  Start Guided Judge Tour
                </Command.Item>
                <Command.Item
                  onSelect={() =>
                    runAndClose(async () => {
                      const blob = await api.exportReport(scenarioId, 'pdf');
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `fixwize-Report-${scenarioId}.pdf`;
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success('Exported PDF evidence report');
                    })
                  }
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[#E6EDF7] cursor-pointer aria-selected:bg-cyan-500/20 aria-selected:text-cyan-200"
                >
                  <FileDown className="h-3.5 w-3.5 text-indigo-400" />
                  Export PDF evidence report
                </Command.Item>
                <Command.Item
                  onSelect={() =>
                    runAndClose(() => {
                      resetDemoStart();
                      toast.success('Reset to demo start state');
                    })
                  }
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[#E6EDF7] cursor-pointer aria-selected:bg-cyan-500/20 aria-selected:text-cyan-200"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#9FB0CC]" />
                  Reset to demo start state (Shift+R)
                </Command.Item>
              </Command.Group>

              <Command.Group
                heading="Modules (1–8)"
                className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[#62748F]"
              >
                {MODULE_META.map((m) => {
                  const Icon = m.icon;
                  return (
                    <Command.Item
                      key={m.id}
                      onSelect={() => runAndClose(() => setActiveModule(m.id))}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs text-[#E6EDF7] cursor-pointer aria-selected:bg-[#111B2E]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-3.5 w-3.5 text-cyan-400" />
                        <span>
                          {m.num}. {m.label}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] text-[#62748F]">
                        Key {m.num}
                      </span>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

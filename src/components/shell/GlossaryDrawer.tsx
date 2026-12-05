import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, X } from 'lucide-react';
import { TERM_DEFINITIONS } from '@/components/shared/InfoTooltip';
import { useAppStore } from '@/store/useAppStore';

export const GlossaryDrawer: React.FC = () => {
  const open = useAppStore((s) => s.glossaryOpen);
  const setOpen = useAppStore((s) => s.setGlossaryOpen);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs" />
        <Dialog.Content className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md border-l border-[#1E2B45] bg-[#0B1220] p-5 overflow-y-auto shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E2B45]">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-cyan-400" />
              <Dialog.Title className="text-sm font-semibold text-[#E6EDF7]">
                Causal AI Glossary
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg p-1 text-[#62748F] hover:text-[#E6EDF7]"
                aria-label="Close glossary"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-xs text-[#9FB0CC] mt-2 mb-4">
            Plain-English definitions of every statistical and causal term used across fixwize.
          </Dialog.Description>

          <div className="space-y-3">
            {Object.entries(TERM_DEFINITIONS).map(([term, def]) => (
              <div
                key={term}
                className="rounded-xl border border-[#1E2B45] bg-[#111B2E] p-3"
              >
                <div className="font-mono text-xs font-semibold text-cyan-300">
                  {term}
                </div>
                <p className="text-xs text-[#9FB0CC] mt-1 leading-relaxed">
                  {def}
                </p>
              </div>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

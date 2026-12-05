import React from 'react';
import { Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';

export const SoWhat: React.FC<{ text: string; className?: string }> = ({
  text,
  className,
}) => {
  return (
    <div
      className={cn(
        'mt-3 flex items-start gap-2 rounded-lg border border-cyan-500/20 bg-cyan-950/20 px-3 py-2 text-xs text-[#9FB0CC]',
        className
      )}
    >
      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-300 mt-0.5" />
      <span>
        <strong className="text-[#E6EDF7] font-medium">So what? </strong>
        {text}
      </span>
    </div>
  );
};

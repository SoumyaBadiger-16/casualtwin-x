import React from 'react';
import { LucideIcon, Inbox } from 'lucide-react';

export const EmptyState: React.FC<{
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon: Icon = Inbox, title, description, actionLabel, onAction }) => {
  return (
    <div className="ct-card p-8 flex flex-col items-center justify-center text-center gap-3">
      <div className="h-11 w-11 rounded-full bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-300">
        <Icon className="h-5 w-5" />
      </div>
      <div className="space-y-1 max-w-md">
        <h4 className="text-sm font-semibold text-[#E6EDF7]">{title}</h4>
        <p className="text-xs text-[#9FB0CC] leading-relaxed">{description}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 px-3.5 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/30 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

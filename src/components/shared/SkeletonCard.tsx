import React from 'react';
import { cn } from '@/lib/utils';

export const SkeletonCard: React.FC<{
  lines?: number;
  heightClass?: string;
  className?: string;
}> = ({ lines = 3, heightClass, className }) => {
  return (
    <div className={cn('ct-card p-4 animate-pulse space-y-3', heightClass, className)}>
      <div className="h-3.5 w-1/3 rounded bg-[#1E2B45]" />
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-3 rounded bg-[#1A253B]"
          style={{ width: `${90 - i * 15}%` }}
        />
      ))}
    </div>
  );
};

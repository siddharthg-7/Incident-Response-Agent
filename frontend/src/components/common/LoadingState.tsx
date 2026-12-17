import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading telemetry & incident records...',
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 space-y-3 text-zinc-500">
      <div className="p-2.5 rounded-full bg-emerald-50 border border-emerald-100">
        <Loader2 className={`${sizeClasses[size]} animate-spin text-emerald-600`} />
      </div>
      <div className="text-center space-y-0.5">
        <p className="text-xs font-medium text-zinc-700">{message}</p>
        <p className="text-[11px] text-zinc-400">Synchronizing Sentinel telemetry</p>
      </div>
    </div>
  );
};

export default LoadingState;

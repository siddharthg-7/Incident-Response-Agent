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
    lg: 'w-6 h-6',
  };

  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 space-y-3 text-[#666662]">
      <div className="p-2.5 rounded-full bg-[#F7F7F5] border border-[#E5E5E0]">
        <Loader2 className={`${sizeClasses[size]} animate-spin text-[#141413]`} />
      </div>
      <div className="text-center space-y-0.5">
        <p className="text-xs font-medium text-[#141413]">{message}</p>
        <p className="text-[11px] font-mono text-[#666662]">Synchronizing Sentinel telemetry</p>
      </div>
    </div>
  );
};

export default LoadingState;

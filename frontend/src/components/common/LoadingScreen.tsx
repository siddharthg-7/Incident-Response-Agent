import React, { useEffect, useState } from 'react';
import { ShieldCheck, Brain, Activity, Lock } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
  subtitle?: string;
  fullScreen?: boolean;
  showSkeleton?: boolean;
}

const PIPELINE_STAGES = [
  { label: 'Verifying scope', icon: Lock },
  { label: 'Recalling Hindsight', icon: Brain },
  { label: 'Syncing telemetry', icon: Activity },
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Initializing Sentinel Memory',
  subtitle = 'Connecting project memory banks and live incident telemetry',
  fullScreen = false,
  showSkeleton = true,
}) => {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % PIPELINE_STAGES.length);
    }, 850);
    return () => window.clearInterval(timer);
  }, []);

  const containerClass = fullScreen
    ? 'min-h-screen w-full bg-[#F7F7F5] flex items-center justify-center p-6'
    : 'w-full max-w-4xl mx-auto py-8 px-4 flex items-center justify-center';

  return (
    <div className={containerClass} role="status" aria-live="polite" aria-busy="true">
      <div className="w-full max-w-xl bg-white border border-[#E5E5E0] rounded-xl p-8 space-y-6">
        {/* Emblem + Title */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-[#E5E5E0]" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#141413] border-r-[#6D28D9]/50 animate-spin" />
            <div className="w-11 h-11 rounded-full bg-[#F7F7F5] border border-[#E5E5E0] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#141413]" strokeWidth={1.75} />
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#6D28D9] ring-4 ring-white animate-pulse" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#F5F3FF] border border-[#E5E5E0] text-[11px] font-mono text-[#6D28D9]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9] animate-pulse" />
              SENTINEL · HINDSIGHT ENGINE
            </div>
            <h2 className="text-base font-semibold tracking-tight text-[#141413]">
              {message}
            </h2>
            <p className="text-xs text-[#666662] max-w-sm mx-auto leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>

        {/* 3-Step Pipeline Indicator */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {PIPELINE_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const isActive = idx === stageIndex;
              const isDone = idx < stageIndex;
              return (
                <div
                  key={stage.label}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md border text-[11px] font-medium transition-colors duration-200 ${
                    isActive
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : isDone
                      ? 'bg-[#F0FDF4] text-[#16A34A] border-[#E5E5E0]'
                      : 'bg-[#F7F7F5] text-[#666662] border-[#E5E5E0]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">{stage.label}</span>
                </div>
              );
            })}
          </div>

          {/* Hairline Progress Track */}
          <div className="h-1 w-full bg-[#EFEFEA] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#141413] transition-all duration-500 ease-out rounded-full"
              style={{ width: `${((stageIndex + 1) / PIPELINE_STAGES.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Structured Swiss Skeleton Preview */}
        {showSkeleton && (
          <div className="pt-2 border-t border-[#E5E5E0] space-y-2.5">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="h-11 rounded-md bg-[#F7F7F5] border border-[#E5E5E0] animate-pulse" />
              <div className="h-11 rounded-md bg-[#F7F7F5] border border-[#E5E5E0] animate-pulse" />
              <div className="h-11 rounded-md bg-[#F7F7F5] border border-[#E5E5E0] animate-pulse" />
            </div>
            <div className="h-8 rounded-md bg-[#EFEFEA]/70 animate-pulse" />
          </div>
        )}
      </div>
    </div>
  );
};

export default LoadingScreen;

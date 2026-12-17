import React from 'react';
import { AlertCircle, CheckCircle2, Inbox, Loader2, RefreshCw } from 'lucide-react';

export const SOC_COLORS = {
  critical: '#DC2626',
  high: '#D97706',
  medium: '#3B82F6',
  low: '#9CA3AF',
  emerald: '#10B981',
  emeraldDark: '#059669',
  violet: '#7C3AED',
  slate: '#64748B',
  ink: '#18181B',
  grid: '#F3F4F6',
  axis: '#9CA3AF',
} as const;

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
  unit?: string;
}

export const ChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label, unit }) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-white border border-zinc-200 rounded-lg px-3 py-2 shadow-md text-[11px] text-zinc-800 space-y-1">
      {label && <div className="font-semibold text-zinc-900 border-b border-zinc-100 pb-1">{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-zinc-600">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color || SOC_COLORS.ink }}
            />
            <span>{entry.name || entry.dataKey}</span>
          </span>
          <span className="font-mono font-semibold text-zinc-900 tabular-nums">
            {entry.value}
            {unit ? ` ${unit}` : ''}
          </span>
        </div>
      ))}
    </div>
  );
};

interface ChartCardProps {
  title: string;
  subtitle?: string;
  rightBadge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  rightBadge,
  children,
  className = '',
}) => {
  return (
    <div
      className={`bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:border-zinc-300/80 ${className}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-xs font-semibold text-zinc-900">{title}</h2>
          {subtitle && <p className="text-[11px] text-zinc-500 mt-0.5">{subtitle}</p>}
        </div>
        {rightBadge && <div className="shrink-0">{rightBadge}</div>}
      </div>
      {children}
    </div>
  );
};

export const ChartEmptyFallback: React.FC<{ message?: string }> = ({
  message = 'No telemetry data available for this visualization yet.',
}) => (
  <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center px-4 rounded-lg bg-zinc-50/70 border border-dashed border-zinc-200 text-zinc-400">
    <Inbox className="w-4 h-4 mb-1.5 text-zinc-400" />
    <span className="text-[11px]">{message}</span>
  </div>
);

export const InlineStatusBanner: React.FC<{
  type: 'success' | 'error' | 'info';
  message: string;
  onRetry?: () => void;
}> = ({ type, message, onRetry }) => {
  const styles =
    type === 'success'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : type === 'error'
      ? 'bg-red-50 border-red-200 text-red-700'
      : 'bg-blue-50 border-blue-200 text-blue-800';

  const Icon = type === 'success' ? CheckCircle2 : type === 'error' ? AlertCircle : Loader2;

  return (
    <div className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${styles}`}>
      <span className="inline-flex items-center gap-2">
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{message}</span>
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-2 py-1 rounded bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 text-[11px] font-medium inline-flex items-center gap-1 shrink-0"
        >
          <RefreshCw className="w-3 h-3" />
          Retry
        </button>
      )}
    </div>
  );
};

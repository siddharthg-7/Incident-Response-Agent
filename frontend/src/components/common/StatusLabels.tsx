import React from 'react';

export function formatStatusLabel(status: string): string {
  const s = (status || '').toUpperCase();
  if (s === 'NEW' || s === 'OPEN') return 'New';
  if (s === 'ANALYZED') return 'Analyzed';
  if (s === 'RECOMMENDATION_READY') return 'Fix ready';
  if (s === 'RESOLVED') return 'Resolved';
  if (s === 'POSTMORTEM_COMPLETE') return 'Resolved';
  if (s === 'OVERRIDDEN') return 'Overridden';
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

export const SeverityDot: React.FC<{ severity: string }> = ({ severity }) => {
  const s = (severity || '').toUpperCase();
  const color =
    s === 'CRITICAL' || s === 'P0'
      ? 'bg-[#D9381E]'
      : s === 'HIGH' || s === 'P1'
      ? 'bg-[#D97706]'
      : s === 'LOW'
      ? 'bg-[#666662]'
      : 'bg-[#141413]';
  const label = s === 'CRITICAL' ? 'Critical' : s === 'HIGH' ? 'High' : s === 'MEDIUM' ? 'Medium' : s === 'LOW' ? 'Low' : s;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413]">
      <span className={`w-1.5 h-1.5 rounded-full ${color}`} />
      {label}
    </span>
  );
};

export const StatusDot: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || '').toUpperCase();
  const dotColor =
    s === 'RESOLVED' || s === 'POSTMORTEM_COMPLETE'
      ? 'bg-[#16A34A]'
      : s === 'RECOMMENDATION_READY'
      ? 'bg-[#6D28D9]'
      : s === 'OVERRIDDEN'
      ? 'bg-[#D97706]'
      : 'bg-[#141413]';
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413]">
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      {formatStatusLabel(status)}
    </span>
  );
};

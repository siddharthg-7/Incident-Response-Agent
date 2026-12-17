import React from 'react';
import { IncidentStatus, Severity } from '../../types';

export const formatSeverityLabel = (severity: Severity | string): string => {
  switch (severity?.toUpperCase()) {
    case 'CRITICAL':
      return 'Critical';
    case 'HIGH':
      return 'High';
    case 'MEDIUM':
      return 'Medium';
    case 'LOW':
      return 'Low';
    default:
      return severity || 'Medium';
  }
};

export const SeverityIndicator: React.FC<{ severity: Severity | string }> = ({ severity }) => {
  const norm = severity?.toUpperCase();
  const dotClass =
    norm === 'CRITICAL'
      ? 'bg-red-600'
      : norm === 'HIGH'
      ? 'bg-amber-500'
      : norm === 'MEDIUM'
      ? 'bg-blue-500'
      : 'bg-zinc-400';

  const textClass =
    norm === 'CRITICAL'
      ? 'text-red-700'
      : norm === 'HIGH'
      ? 'text-amber-700'
      : norm === 'MEDIUM'
      ? 'text-blue-700'
      : 'text-zinc-600';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${textClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
      <span>{formatSeverityLabel(severity)}</span>
    </span>
  );
};

export const formatStatusLabel = (status: IncidentStatus | string): string => {
  switch (status?.toUpperCase()) {
    case 'NEW':
    case 'OPEN':
      return 'New';
    case 'ANALYZING':
      return 'Analyzing';
    case 'ANALYZED':
      return 'Analyzed';
    case 'INVESTIGATING':
    case 'IN_PROGRESS':
      return 'Investigating';
    case 'RECOMMENDATION_READY':
      return 'Fix ready';
    case 'ACTION_REQUIRED':
      return 'Action required';
    case 'RESOLVED':
      return 'Resolved';
    case 'POSTMORTEM_COMPLETE':
      return 'Resolved';
    case 'OVERRIDDEN':
      return 'Overridden';
    default:
      return status || 'Open';
  }
};

export const StatusIndicator: React.FC<{ status: IncidentStatus | string; showDot?: boolean }> = ({
  status,
  showDot = true,
}) => {
  const norm = status?.toUpperCase();
  const isResolved = norm === 'RESOLVED' || norm === 'POSTMORTEM_COMPLETE';
  const isReady = norm === 'RECOMMENDATION_READY' || norm === 'ACTION_REQUIRED';
  const isNew = norm === 'NEW' || norm === 'OPEN';

  const dotClass = isResolved
    ? 'bg-emerald-500'
    : isReady
    ? 'bg-amber-500'
    : isNew
    ? 'bg-blue-500'
    : 'bg-zinc-400';

  const textClass = isResolved
    ? 'text-emerald-700'
    : isReady
    ? 'text-zinc-700'
    : isNew
    ? 'text-blue-700'
    : 'text-zinc-700';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${textClass}`}>
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />}
      <span>{formatStatusLabel(status)}</span>
    </span>
  );
};

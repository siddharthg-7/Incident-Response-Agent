export const APP_NAME = 'Sentinel Memory';
export const APP_SUBTITLE = 'Hindsight-Powered Incident Response Agent';

export const DEFAULT_API_URL = 'http://localhost:8000';

export const SEVERITY_COLORS = {
  LOW: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  MEDIUM: 'bg-blue-50 text-blue-700 border-blue-200',
  HIGH: 'bg-amber-50 text-amber-700 border-amber-200',
  CRITICAL: 'bg-red-50 text-red-700 border-red-200',
} as const;

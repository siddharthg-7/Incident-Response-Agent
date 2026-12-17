import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ShieldAlert, 
  Brain, 
  CheckCircle2, 
  ArrowRight, 
  Play, 
  Sparkles, 
  Layers, 
  History
} from 'lucide-react';
import { api } from '../services/api';
import { Incident } from '../types';
import { LoadingState, EmptyState } from '../components/common';

export const DashboardPage: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMock = api.isMockMode();

  useEffect(() => {
    api.listIncidents()
      .then((data) => {
        setIncidents(data);
        setError(null);
      })
      .catch((err) => {
        setIncidents([]);
        setError(err instanceof Error ? err.message : 'Failed to load incidents from backend');
      })
      .finally(() => setLoading(false));
  }, []);

  const demoIncidentId = isMock
    ? 'INC-009'
    : incidents.find((i) => i.id === 'INC-2026-002')?.id || incidents[0]?.id || 'INC-2026-002';

  const activeIncidents = incidents.filter(
    (i) => i.status !== 'RESOLVED' && i.status !== 'POSTMORTEM_COMPLETE'
  );
  const resolvedIncidents = incidents.filter(
    (i) => i.status === 'RESOLVED' || i.status === 'POSTMORTEM_COMPLETE'
  );

  const criticalCount = incidents.filter((i) => i.severity === 'CRITICAL').length;
  const highCount = incidents.filter((i) => i.severity === 'HIGH').length;
  const mediumCount = incidents.filter((i) => i.severity === 'MEDIUM').length;
  const lowCount = incidents.filter((i) => i.severity === 'LOW').length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-100 tracking-tight">Operations Overview</h1>
          <p className="text-sm text-slate-400 mt-1">
            Active alerts, Hindsight recall coverage, and resolved post-mortems.
          </p>
        </div>
      </div>

      {/* Primary KPI Summary Cards */}
      {error && (
        <div className="p-4 rounded-xl bg-red-950/50 border border-red-800/60 text-xs text-red-200">
          Backend error: {error}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#12161F] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Active Incidents</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-semibold text-white mt-2 tabular-nums">{activeIncidents.length}</div>
          <p className="text-xs text-slate-400 mt-1">
            {criticalCount} Critical, {highCount} High
          </p>
        </div>

        <div className="bg-[#12161F] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Retained Post-Mortems</span>
            <Brain className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-semibold text-white mt-2 tabular-nums">
            {resolvedIncidents.length}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Stored in Hindsight memory
          </p>
        </div>

        <div className="bg-[#12161F] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Incident Patterns</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-3xl font-semibold text-white mt-2 tabular-nums">
            {new Set(incidents.map((i) => i.incident_type)).size}
          </div>
          <p className="text-xs text-slate-400 mt-1">Distinct failure &amp; attack types</p>
        </div>

        <div className="bg-[#12161F] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Memory Influence Rate</span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-semibold text-white mt-2 tabular-nums">
            {(() => {
              const withRec = incidents.filter((i) => i.recommendation);
              if (withRec.length === 0) return '0%';
              const influenced = withRec.filter((i) => (i.recommendation?.recalled_experiences?.length || 0) > 0);
              return `${Math.round((influenced.length / withRec.length) * 100)}%`;
            })()}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Enriched by prior post-mortems
          </p>
        </div>
      </div>

      {/* Severity Summary Breakdown (Section 2.B) */}
      <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <h2 className="text-sm font-semibold text-white">Incident Queue Severity Breakdown</h2>
          <span className="text-xs font-mono text-slate-400">Total Cases: {incidents.length}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-3.5 bg-danger/10 border border-danger/25 rounded-lg flex items-center justify-between">
            <div>
              <span className="text-xs text-danger font-medium block">Critical</span>
              <span className="text-xl font-semibold text-white mt-0.5 block tabular-nums">{criticalCount}</span>
            </div>
            <span className="text-xs text-danger/80">Immediate</span>
          </div>

          <div className="p-3.5 bg-warning/10 border border-warning/25 rounded-lg flex items-center justify-between">
            <div>
              <span className="text-xs text-warning font-medium block">High</span>
              <span className="text-xl font-semibold text-white mt-0.5 block tabular-nums">{highCount}</span>
            </div>
            <span className="text-xs text-warning/80">Urgent</span>
          </div>

          <div className="p-3.5 bg-background border border-border rounded-lg flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-300 font-medium block">Medium</span>
              <span className="text-xl font-semibold text-white mt-0.5 block tabular-nums">{mediumCount}</span>
            </div>
            <span className="text-xs text-slate-400">Standard</span>
          </div>

          <div className="p-3.5 bg-background border border-border rounded-lg flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-medium block">Low</span>
              <span className="text-xl font-semibold text-white mt-0.5 block tabular-nums">{lowCount}</span>
            </div>
            <span className="text-xs text-slate-400">Info</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-5 bg-[#12161F] border border-white/10 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-white">Next Investigation: {demoIncidentId}</h3>
          <p className="text-xs text-slate-400">
            Analyze telemetry, recall similar past incidents from Hindsight, and retain the post-mortem lesson.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/incidents/${demoIncidentId}`}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-semibold transition flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" />
            Investigate {demoIncidentId}
          </Link>
          <Link
            to="/memory"
            className="px-3.5 py-2 bg-[#0B0D12] hover:bg-white/5 text-slate-200 border border-white/10 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
          >
            <Brain className="w-3.5 h-3.5 text-slate-400" />
            View Memory Bank
          </Link>
          <Link
            to="/learning"
            className="px-3.5 py-2 bg-[#0B0D12] hover:bg-white/5 text-slate-200 border border-white/10 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
          >
            <History className="w-3.5 h-3.5 text-slate-400" />
            Learning Timeline
          </Link>
        </div>
      </div>

      {/* Active Incidents Table (Section 2.A) */}
      <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Active Incidents Requiring Triage</h2>
            <p className="text-xs text-slate-400 mt-0.5">Live detections under investigation by SOC team</p>
          </div>
          <Link to="/incidents" className="text-xs text-primary-light hover:underline flex items-center gap-1 font-medium">
            View full incident queue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <LoadingState message="Loading SOC operational telemetry..." />
        ) : activeIncidents.length === 0 ? (
          <EmptyState
            title="All Clear: No Active Incidents"
            description="There are currently no active alerts requiring triage."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-slate-900/60 font-mono uppercase text-slate-400">
                  <th className="py-3 px-6">Incident ID</th>
                  <th className="py-3 px-6">Type & Description</th>
                  <th className="py-3 px-6">Severity</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6">Source / Target</th>
                  <th className="py-3 px-6">Detection Time</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {activeIncidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-surfaceHover/50 transition">
                    <td className="py-3.5 px-6 font-mono font-bold text-primary-light whitespace-nowrap">
                      {inc.id}
                    </td>
                    <td className="py-3.5 px-6 max-w-sm">
                      <div className="font-semibold text-slate-200">{inc.title}</div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">{inc.description}</div>
                    </td>
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold ${
                        inc.severity === 'CRITICAL'
                          ? 'bg-danger/20 text-danger border border-danger/30'
                          : inc.severity === 'HIGH'
                          ? 'bg-amber-950/40 text-warning border border-warning/30'
                          : 'bg-blue-950/40 text-blue-400 border border-blue-800/40'
                      }`}>
                        {inc.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                        {inc.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                      <div>Src: {inc.source || 'N/A'}</div>
                      <div>Tgt: {inc.target || 'N/A'}</div>
                    </td>
                    <td className="py-3.5 px-6 text-slate-400 whitespace-nowrap">
                      {new Date(inc.detected_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <Link
                        to={`/incidents/${inc.id}`}
                        className="px-3 py-1.5 bg-primary/20 hover:bg-primary/30 text-primary-light border border-primary/40 rounded font-medium transition inline-flex items-center gap-1"
                      >
                        Investigate <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Incidents (Active & Resolved) (Section 2.C) */}
      <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-semibold text-white">Recently Handled & Resolved Cases</h2>
          </div>
          <span className="text-xs text-slate-400">Retained in Sentinel Memory</span>
        </div>

        {resolvedIncidents.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No resolved incidents recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {resolvedIncidents.map((res) => (
              <div
                key={res.id}
                className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-purple-400 font-bold">{res.id}</span>
                    <span className="font-medium text-slate-200">{res.title}</span>
                    <span className="text-[10px] px-2 py-0.2 rounded bg-emerald-950/40 text-emerald-300 border border-emerald-800/40 font-mono">
                      {res.status}
                    </span>
                  </div>
                  <p className="text-slate-400 mt-1 text-[11px]">
                    <strong>Outcome:</strong> {res.resolution?.outcome || res.postmortem?.final_outcome || 'Threat neutralized.'}
                  </p>
                </div>
                <Link
                  to={`/incidents/${res.id}`}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition shrink-0 self-start sm:self-auto"
                >
                  Review Post-Mortem
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

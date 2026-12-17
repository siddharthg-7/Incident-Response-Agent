import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { Incident } from '../types';
import { SeverityDot, StatusDot } from '../components/common/StatusLabels';

export const DashboardPage: React.FC = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const activeIncidents = incidents.filter(
    (i) => i.status !== 'RESOLVED' && i.status !== 'POSTMORTEM_COMPLETE' && String(i.status) !== 'OVERRIDDEN'
  );
  const resolvedIncidents = incidents.filter(
    (i) => i.status === 'RESOLVED' || i.status === 'POSTMORTEM_COMPLETE'
  );

  const criticalCount = incidents.filter((i) => i.severity === 'CRITICAL').length;
  const highCount = incidents.filter((i) => i.severity === 'HIGH').length;
  const mediumCount = incidents.filter((i) => i.severity === 'MEDIUM').length;
  const lowCount = incidents.filter((i) => i.severity === 'LOW').length;
  const totalCount = Math.max(1, incidents.length);

  const knownPatterns = new Set(incidents.map((i) => i.incident_type)).size;
  const withRec = incidents.filter((i) => i.recommendation);
  const influencedCount = withRec.filter((i) => (i.recommendation?.recalled_experiences?.length || 0) > 0).length;
  const influenceRate = withRec.length > 0 ? Math.round((influencedCount / withRec.length) * 100) : 0;

  const nextIncident = activeIncidents[0] || incidents[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6 max-w-6xl mx-auto"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#141413] tracking-tight">Operations Overview</h1>
          <p className="text-sm text-[#666662] mt-1">
            Always-on alert triage, secret redaction, and Hindsight memory retention.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#D9381E]">
          Backend error: {error}
        </div>
      )}

      {/* Unified 4-Column KPI Strip */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E0]">
        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Active Incidents</div>
          <div className="text-2xl font-semibold text-[#141413] mt-2 font-mono tabular-nums">
            {loading ? '—' : activeIncidents.length}
          </div>
          <div className="text-xs text-[#666662] mt-1">
            {criticalCount} Critical · {highCount} High
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Retained Lessons</div>
          <div className="text-2xl font-semibold text-[#141413] mt-2 font-mono tabular-nums">
            {loading ? '—' : resolvedIncidents.length}
          </div>
          <div className="text-xs text-[#666662] mt-1">Committed to Hindsight</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Known Patterns</div>
          <div className="text-2xl font-semibold text-[#141413] mt-2 font-mono tabular-nums">
            {loading ? '—' : knownPatterns}
          </div>
          <div className="text-xs text-[#666662] mt-1">Distinct attack vectors</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Memory Influence</div>
          <div className="text-2xl font-semibold text-[#141413] mt-2 font-mono tabular-nums">
            {loading ? '—' : `${influenceRate}%`}
          </div>
          <div className="text-xs text-[#666662] mt-1">Backed by prior post-mortems</div>
        </div>
      </div>

      {/* Razor-Thin 6px Stacked Severity Bar */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-5">
            <span className="font-medium text-[#141413]">Severity Breakdown</span>
            <span className="inline-flex items-center gap-1.5 text-[#666662]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D9381E]" /> Critical <strong className="font-mono text-[#141413]">{criticalCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#666662]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" /> High <strong className="font-mono text-[#141413]">{highCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#666662]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#141413]" /> Medium <strong className="font-mono text-[#141413]">{mediumCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#666662]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#A8A8A0]" /> Low <strong className="font-mono text-[#141413]">{lowCount}</strong>
            </span>
          </div>
          <span className="font-mono text-[#666662] tabular-nums">Total cases: {incidents.length}</span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#EFEFEA] overflow-hidden flex">
          {criticalCount > 0 && <div style={{ width: `${(criticalCount / totalCount) * 100}%` }} className="bg-[#D9381E]" />}
          {highCount > 0 && <div style={{ width: `${(highCount / totalCount) * 100}%` }} className="bg-[#D97706]" />}
          {mediumCount > 0 && <div style={{ width: `${(mediumCount / totalCount) * 100}%` }} className="bg-[#141413]" />}
          {lowCount > 0 && <div style={{ width: `${(lowCount / totalCount) * 100}%` }} className="bg-[#A8A8A0]" />}
        </div>
      </div>

      {/* Single-Line Next Investigation Banner */}
      {nextIncident && (
        <div className="bg-white border border-[#E5E5E0] rounded-lg px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#EFEFEA] text-[#141413] shrink-0">
              {nextIncident.id}
            </span>
            <span className="text-sm font-medium text-[#141413] truncate">{nextIncident.title}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to={`/incidents/${nextIncident.id}`}
              className="h-8 px-3.5 rounded-md bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
            >
              Investigate <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/memory"
              className="h-8 px-3 rounded-md border border-[#E5E5E0] bg-white hover:bg-[#F7F7F5] text-[#141413] text-xs font-medium inline-flex items-center"
            >
              View Memory Bank
            </Link>
            <Link
              to="/learning"
              className="h-8 px-3 rounded-md border border-[#E5E5E0] bg-white hover:bg-[#F7F7F5] text-[#141413] text-xs font-medium inline-flex items-center"
            >
              Learning Timeline
            </Link>
          </div>
        </div>
      )}

      {/* Active Incidents Requiring Triage */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5E5E0] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#141413]">Active Incidents Requiring Triage</h2>
          <Link to="/incidents" className="text-xs font-medium text-[#666662] hover:text-[#141413]">
            View full queue →
          </Link>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            <div className="h-8 bg-[#EFEFEA] rounded animate-pulse" />
            <div className="h-8 bg-[#EFEFEA] rounded animate-pulse" />
          </div>
        ) : activeIncidents.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#666662]">No active incidents requiring triage.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E0] bg-[#F7F7F5] text-[#666662] font-medium">
                  <th className="py-2.5 px-5">Incident ID</th>
                  <th className="py-2.5 px-5">Summary</th>
                  <th className="py-2.5 px-5">Severity</th>
                  <th className="py-2.5 px-5">Status</th>
                  <th className="py-2.5 px-5">Source / Target</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0]">
                {activeIncidents.slice(0, 8).map((inc) => (
                  <tr key={inc.id} className="hover:bg-[#F7F7F5]/60 transition-colors">
                    <td className="py-3 px-5 font-mono text-[#141413] font-medium">{inc.id}</td>
                    <td className="py-3 px-5">
                      <div className="font-medium text-[#141413]">{inc.title}</div>
                      <div className="text-[#666662] truncate max-w-md mt-0.5">{inc.description}</div>
                    </td>
                    <td className="py-3 px-5"><SeverityDot severity={inc.severity} /></td>
                    <td className="py-3 px-5"><StatusDot status={inc.status} /></td>
                    <td className="py-3 px-5 font-mono text-[#666662]">
                      {inc.source || 'webhook'} → {inc.target || 'service'}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <Link
                        to={`/incidents/${inc.id}`}
                        className="inline-flex items-center px-2.5 py-1 rounded border border-[#E5E5E0] bg-white hover:bg-[#EFEFEA] text-[#141413] font-medium"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recently Resolved */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5E5E0]">
          <h2 className="text-sm font-semibold text-[#141413]">Recently Resolved</h2>
        </div>
        {resolvedIncidents.length === 0 ? (
          <div className="p-6 text-xs text-[#666662]">No resolved incidents yet.</div>
        ) : (
          <div className="divide-y divide-[#E5E5E0]">
            {resolvedIncidents.slice(0, 5).map((inc) => (
              <div key={inc.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[#666662] shrink-0">{inc.id}</span>
                  <span className="font-medium text-[#141413] truncate">{inc.title}</span>
                  <StatusDot status={inc.status} />
                </div>
                <Link
                  to={`/incidents/${inc.id}`}
                  className="px-2.5 py-1 rounded border border-[#E5E5E0] bg-white hover:bg-[#EFEFEA] text-[#141413] font-medium shrink-0"
                >
                  Review
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

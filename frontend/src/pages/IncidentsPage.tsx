import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RefreshCw, Search, Plus } from 'lucide-react';
import { api } from '../services/api';
import { Incident, Severity } from '../types';
import { SeverityDot, StatusDot } from '../components/common/StatusLabels';
import { IncidentCreateModal } from '../components/incidents/IncidentCreateModal';

const TYPE_CHIPS = ['All', 'SSH', 'PowerShell', 'Outbound', 'Authentication', 'Privilege'];

export const IncidentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'detected_at' | 'severity'>('detected_at');

  const loadData = () => {
    setLoading(true);
    setError(null);
    api.listIncidents()
      .then(setIncidents)
      .catch((err: any) => setError(err?.message || 'Failed to load incidents'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredIncidents = useMemo(() => {
    const sevWeight: Record<Severity, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    return incidents
      .filter((inc) => {
        if (searchTerm) {
          const q = searchTerm.toLowerCase();
          const hit =
            inc.id.toLowerCase().includes(q) ||
            inc.title.toLowerCase().includes(q) ||
            inc.description.toLowerCase().includes(q) ||
            (inc.source || '').toLowerCase().includes(q) ||
            (inc.target || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (severityFilter !== 'ALL' && inc.severity !== severityFilter) return false;
        if (statusFilter !== 'ALL' && inc.status !== statusFilter) return false;
        if (typeFilter !== 'All') {
          const hay = `${inc.incident_type} ${inc.title}`.toLowerCase();
          if (!hay.includes(typeFilter.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'severity') return (sevWeight[b.severity] || 0) - (sevWeight[a.severity] || 0);
        return new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime();
      });
  }, [incidents, searchTerm, severityFilter, statusFilter, typeFilter, sortBy]);

  const demoCaseId = incidents.find((i) => i.id === 'INC-2026-002')?.id || incidents[0]?.id || 'INC-2026-002';

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-5 max-w-6xl mx-auto pb-12"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#141413] tracking-tight">Security Incident Queue</h1>
          <p className="text-sm text-[#666662] mt-1">
            Triage incoming detections, inspect Hindsight matches, and track post-mortem retention.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="h-8 px-3.5 rounded-md bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Ingest Incident
          </button>
          <button
            onClick={() => navigate(`/incidents/${demoCaseId}`)}
            className="h-8 px-3 rounded-md border border-[#E5E5E0] bg-white hover:bg-[#EFEFEA] text-[#141413] text-xs font-medium"
          >
            Demo Case ({demoCaseId})
          </button>
          <button
            onClick={loadData}
            className="h-8 px-3 rounded-md border border-[#E5E5E0] bg-white hover:bg-[#EFEFEA] text-[#141413] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#D9381E]">
          {error}
        </div>
      )}

      {/* Unified Filter Bar */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-3.5 h-3.5 text-[#666662] absolute left-3 top-2.5" />
            <input
              aria-label="Search incidents"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search ID, title, source IP, or target..."
              className="w-full h-8 pl-8 pr-3 rounded-md border border-[#E5E5E0] bg-white text-xs text-[#141413]"
            />
          </div>
          <select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="h-8 px-2.5 rounded-md border border-[#E5E5E0] bg-white text-xs text-[#141413]"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <div className="flex gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 h-8 px-2.5 rounded-md border border-[#E5E5E0] bg-white text-xs text-[#141413]"
            >
              <option value="ALL">All Statuses</option>
              <option value="NEW">New</option>
              <option value="ANALYZED">Analyzed</option>
              <option value="RECOMMENDATION_READY">Fix ready</option>
              <option value="RESOLVED">Resolved</option>
              <option value="POSTMORTEM_COMPLETE">Post-mortem complete</option>
            </select>
            <select
              aria-label="Sort incidents"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'detected_at' | 'severity')}
              className="h-8 px-2.5 rounded-md border border-[#E5E5E0] bg-white text-xs text-[#141413]"
            >
              <option value="detected_at">Newest</option>
              <option value="severity">Severity</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E5E5E0]">
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPE_CHIPS.map((chip) => (
              <button
                key={chip}
                onClick={() => setTypeFilter(chip)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  typeFilter === chip
                    ? 'bg-[#141413] text-white'
                    : 'bg-[#EFEFEA] text-[#666662] hover:text-[#141413]'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-[#666662] tabular-nums">
            Showing {filteredIncidents.length} of {incidents.length} cases
          </span>
        </div>
      </div>

      {/* High-Density Scannable Table */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            <div className="h-8 bg-[#EFEFEA] rounded animate-pulse" />
            <div className="h-8 bg-[#EFEFEA] rounded animate-pulse" />
          </div>
        ) : filteredIncidents.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#666662]">No matching incidents found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E0] bg-[#F7F7F5] text-[#666662] font-medium">
                  <th className="py-2.5 px-5">Incident</th>
                  <th className="py-2.5 px-5">Severity</th>
                  <th className="py-2.5 px-5">Status</th>
                  <th className="py-2.5 px-5">Asset</th>
                  <th className="py-2.5 px-5">Hindsight Recall</th>
                  <th className="py-2.5 px-5 text-right">Detected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0]">
                {filteredIncidents.map((inc) => {
                  const matchCount = inc.recommendation?.recalled_experiences?.length || 0;
                  const isRetained = inc.status === 'POSTMORTEM_COMPLETE';
                  return (
                    <tr key={inc.id} className="hover:bg-[#F7F7F5]/60">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-2">
                          <Link to={`/incidents/${inc.id}`} className="font-mono font-medium text-[#141413] hover:underline">
                            {inc.id}
                          </Link>
                          <span className="px-1.5 py-0.5 rounded bg-[#EFEFEA] text-[#666662] text-[11px]">
                            {inc.incident_type}
                          </span>
                        </div>
                        <div className="font-medium text-[#141413] mt-0.5">{inc.title}</div>
                      </td>
                      <td className="py-3 px-5"><SeverityDot severity={inc.severity} /></td>
                      <td className="py-3 px-5"><StatusDot status={inc.status} /></td>
                      <td className="py-3 px-5 font-mono text-[#666662]">{inc.target || 'service'}</td>
                      <td className="py-3 px-5">
                        {isRetained ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#F0FDF4] text-[#16A34A]">
                            ✓ Retained
                          </span>
                        ) : matchCount > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#F5F3FF] text-[#6D28D9]">
                            {matchCount} Past {matchCount === 1 ? 'Match' : 'Matches'}
                          </span>
                        ) : (
                          <span className="text-[#666662]">No recall</span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-[#666662] tabular-nums">
                        {new Date(inc.detected_at).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <IncidentCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={async (payload) => {
          const inc = await api.createIncident(payload);
          setIsCreateModalOpen(false);
          navigate(`/incidents/${inc.id}`);
        }}
      />
    </motion.div>
  );
};

import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Search,
  Brain,
  AlertTriangle,
  Plus,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../services/api';
import { Incident, Severity } from '../types';
import {
  LoadingState,
  ErrorState,
  EmptyState,
  SeverityIndicator,
  StatusIndicator,
} from '../components/common';
import { IncidentCreateModal } from '../components/incidents/IncidentCreateModal';

export const IncidentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'detected_at' | 'severity'>('detected_at');

  const isMock = api.isMockMode();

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

  const demoIncidentId = useMemo(() => {
    if (isMock) {
      return incidents.find((i) => i.id === 'INC-009')?.id || incidents[0]?.id || 'INC-009';
    }
    return incidents.find((i) => i.id === 'INC-2026-002')?.id || incidents[0]?.id || 'INC-2026-002';
  }, [incidents, isMock]);

  const filteredIncidents = useMemo(() => {
    return incidents
      .filter((inc) => {
        if (searchTerm) {
          const query = searchTerm.toLowerCase();
          const matches =
            inc.id.toLowerCase().includes(query) ||
            inc.title.toLowerCase().includes(query) ||
            inc.description.toLowerCase().includes(query) ||
            (inc.source && inc.source.toLowerCase().includes(query)) ||
            (inc.target && inc.target.toLowerCase().includes(query)) ||
            inc.incident_type.toLowerCase().includes(query);
          if (!matches) return false;
        }

        if (severityFilter !== 'ALL' && inc.severity !== severityFilter) {
          return false;
        }

        if (statusFilter !== 'ALL') {
          if (statusFilter === 'OPEN') {
            if (inc.status !== 'OPEN' && inc.status !== 'NEW') return false;
          } else if (inc.status !== statusFilter) {
            return false;
          }
        }

        if (typeFilter !== 'ALL') {
          const q = typeFilter.toLowerCase();
          const matchesType =
            inc.incident_type.toLowerCase().includes(q) ||
            inc.title.toLowerCase().includes(q) ||
            (q === 'authentication' &&
              (inc.incident_type.toLowerCase().includes('auth') ||
                inc.incident_type.toLowerCase().includes('credential') ||
                inc.incident_type.toLowerCase().includes('session'))) ||
            (q === 'outbound' &&
              (inc.incident_type.toLowerCase().includes('egress') ||
                inc.incident_type.toLowerCase().includes('outbound') ||
                inc.incident_type.toLowerCase().includes('secret')));
          if (!matchesType) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'severity') {
          const rank: Record<Severity, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
          return rank[b.severity] - rank[a.severity];
        }
        return new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime();
      });
  }, [incidents, searchTerm, severityFilter, statusFilter, typeFilter, sortBy]);

  // Filter-reactive queue analytics
  const queueStats = useMemo(() => {
    const total = filteredIncidents.length;
    const crit = filteredIncidents.filter((i) => i.severity === 'CRITICAL').length;
    const high = filteredIncidents.filter((i) => i.severity === 'HIGH').length;
    const med = filteredIncidents.filter((i) => i.severity === 'MEDIUM').length;
    const low = filteredIncidents.filter((i) => i.severity === 'LOW').length;

    const categoryMap = new Map<string, number>();
    for (const inc of filteredIncidents) {
      const cat = inc.incident_type || 'general';
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    }
    const topCategories = Array.from(categoryMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const resolved = filteredIncidents.filter(
      (i) => i.status === 'RESOLVED' || i.status === 'POSTMORTEM_COMPLETE'
    ).length;
    const inTriage = filteredIncidents.filter(
      (i) =>
        i.status === 'ANALYZING' ||
        i.status === 'ANALYZED' ||
        i.status === 'INVESTIGATING' ||
        i.status === 'IN_PROGRESS' ||
        i.status === 'RECOMMENDATION_READY' ||
        i.status === 'ACTION_REQUIRED'
    ).length;
    const fresh = Math.max(0, total - resolved - inTriage);
    const withRecall = filteredIncidents.filter(
      (i) => (i.recommendation?.recalled_experiences?.length || 0) > 0
    ).length;

    return {
      total,
      crit,
      high,
      med,
      low,
      topCategories,
      resolved,
      inTriage,
      fresh,
      withRecall,
    };
  }, [filteredIncidents]);

  const handleCreateIncident = async (payload: any) => {
    const created = await api.createIncident(payload);
    loadData();
    navigate(`/incidents/${created.id}`);
  };

  return (
    <div className="space-y-4 max-w-[1200px] mx-auto pb-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-zinc-900 tracking-tight">Security Incident Queue</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Real-time security telemetry, active threat investigations, and retained historical response cases.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ingest Incident</span>
          </button>
          <Link
            to={`/incidents/${demoIncidentId}`}
            className="px-3 py-1.5 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-lg text-xs font-medium transition-colors"
          >
            Demo Case ({demoIncidentId === 'INC-2026-002' ? 'INC-002' : demoIncidentId})
          </Link>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-1.5 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-zinc-500" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-zinc-200 rounded-xl p-3.5 space-y-3 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex flex-col lg:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by ID, keyword, IP, host, or attack pattern..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Severity filter"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Severity: All Severities</option>
              <option value="CRITICAL">Severity: Critical</option>
              <option value="HIGH">Severity: High</option>
              <option value="MEDIUM">Severity: Medium</option>
              <option value="LOW">Severity: Low</option>
            </select>

            <select
              aria-label="Status filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Status: All Statuses</option>
              <option value="OPEN">Status: Open / New</option>
              <option value="ANALYZING">Status: Analyzing</option>
              <option value="INVESTIGATING">Status: Investigating</option>
              <option value="RECOMMENDATION_READY">Status: Fix Ready</option>
              <option value="ACTION_REQUIRED">Status: Action Required</option>
              <option value="RESOLVED">Status: Resolved</option>
              <option value="POSTMORTEM_COMPLETE">Status: Post-Mortem Complete</option>
            </select>

            <select
              aria-label="Sort order"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'detected_at' | 'severity')}
              className="bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="detected_at">Sort: Detection Time</option>
              <option value="severity">Sort: Severity Rank</option>
            </select>
          </div>
        </div>

        {/* Type Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-zinc-100 text-xs">
          <span className="text-zinc-500 text-[11px] mr-1">Type Filters:</span>
          {['ALL', 'SSH', 'PowerShell', 'Outbound', 'Authentication', 'Privilege'].map((t) => {
            const label = t === 'ALL' ? 'All' : t;
            const active = typeFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-900'
                }`}
              >
                {label}
              </button>
            );
          })}
          <span className="ml-auto text-[11px] text-zinc-500 tabular-nums">
            Showing {filteredIncidents.length} of {incidents.length} cases
          </span>
        </div>
      </div>

      {/* Compact Filter-Reactive Analytics Strip */}
      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Severity Breakdown */}
          <div className="bg-white border border-zinc-200 rounded-xl p-3.5 space-y-2 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-zinc-800">Filtered Severity Mix</span>
              <span className="text-zinc-500 tabular-nums">{queueStats.total} cases</span>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-100 overflow-hidden flex">
              {queueStats.total > 0 && (
                <>
                  {queueStats.crit > 0 && (
                    <div
                      className="bg-red-600 h-full"
                      style={{ width: `${(queueStats.crit / queueStats.total) * 100}%` }}
                    />
                  )}
                  {queueStats.high > 0 && (
                    <div
                      className="bg-amber-500 h-full"
                      style={{ width: `${(queueStats.high / queueStats.total) * 100}%` }}
                    />
                  )}
                  {queueStats.med > 0 && (
                    <div
                      className="bg-blue-500 h-full"
                      style={{ width: `${(queueStats.med / queueStats.total) * 100}%` }}
                    />
                  )}
                  {queueStats.low > 0 && (
                    <div
                      className="bg-zinc-400 h-full"
                      style={{ width: `${(queueStats.low / queueStats.total) * 100}%` }}
                    />
                  )}
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-zinc-600 tabular-nums">
              <span>{queueStats.crit} Crit</span>
              <span>{queueStats.high} High</span>
              <span>{queueStats.med} Med</span>
              <span>{queueStats.low} Low</span>
            </div>
          </div>

          {/* Top Categories */}
          <div className="bg-white border border-zinc-200 rounded-xl p-3.5 space-y-2 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-zinc-800">Top Incident Categories</span>
              <span className="text-zinc-500">Active filter</span>
            </div>
            {queueStats.topCategories.length > 0 ? (
              <div className="space-y-1.5">
                {queueStats.topCategories.map(([cat, count]) => (
                  <div key={cat} className="flex items-center gap-2 text-[11px]">
                    <span className="font-mono text-zinc-700 truncate w-28">{cat}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-zinc-100 overflow-hidden">
                      <div
                        className="h-full bg-zinc-800 rounded-full"
                        style={{ width: `${queueStats.total ? (count / queueStats.total) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="font-mono text-zinc-600 tabular-nums w-5 text-right">{count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-zinc-400">No categories in current filter.</div>
            )}
          </div>

          {/* Investigation Status */}
          <div className="bg-white border border-zinc-200 rounded-xl p-3.5 space-y-2 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-zinc-800">Investigation Status</span>
              <span className="text-violet-700 font-medium tabular-nums">
                {queueStats.withRecall} with recall
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-100 overflow-hidden flex">
              {queueStats.total > 0 && (
                <>
                  {queueStats.fresh > 0 && (
                    <div
                      className="bg-blue-500 h-full"
                      style={{ width: `${(queueStats.fresh / queueStats.total) * 100}%` }}
                    />
                  )}
                  {queueStats.inTriage > 0 && (
                    <div
                      className="bg-amber-500 h-full"
                      style={{ width: `${(queueStats.inTriage / queueStats.total) * 100}%` }}
                    />
                  )}
                  {queueStats.resolved > 0 && (
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${(queueStats.resolved / queueStats.total) * 100}%` }}
                    />
                  )}
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-zinc-600 tabular-nums">
              <span>{queueStats.fresh} New</span>
              <span>{queueStats.inTriage} In Triage</span>
              <span className="text-emerald-700 font-medium">{queueStats.resolved} Resolved</span>
            </div>
          </div>
        </div>
      )}

      {/* Incidents Queue Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        {loading ? (
          <LoadingState message="Loading incident telemetry queue..." />
        ) : error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={loadData} />
          </div>
        ) : filteredIncidents.length === 0 ? (
          <EmptyState
            title="No Incidents Match Selected Filters"
            description="Try relaxing your search terms or clearing active severity and status filters."
            icon={<AlertTriangle className="w-5 h-5 text-zinc-400" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 px-4">ID &amp; Classification</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Affected Asset / IP</th>
                  <th className="py-2.5 px-4">Hindsight Recall</th>
                  <th className="py-2.5 px-4 text-right">Detected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredIncidents.map((inc) => {
                  const recalledCount = inc.recommendation?.recalled_experiences?.length || 0;
                  const topSimilarity = inc.recommendation?.recalled_experiences?.[0]?.similarity_score;
                  const isRetained = inc.status === 'POSTMORTEM_COMPLETE' || inc.status === 'RESOLVED';

                  return (
                    <tr
                      key={inc.id}
                      onClick={() => navigate(`/incidents/${inc.id}`)}
                      className="hover:bg-zinc-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 max-w-md">
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/incidents/${inc.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-mono text-[11px] font-medium text-zinc-700 hover:text-zinc-900 hover:underline"
                          >
                            {inc.id}
                          </Link>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
                            {inc.incident_type}
                          </span>
                        </div>
                        <div className="font-semibold text-zinc-900 mt-1 truncate">{inc.title}</div>
                        <div className="text-[11px] text-zinc-500 truncate mt-0.5">{inc.description}</div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <SeverityIndicator severity={inc.severity} />
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusIndicator status={inc.status} />
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                        <div className="font-medium text-zinc-800">{inc.target || 'N/A'}</div>
                        <div className="text-[11px] text-zinc-500">{inc.source || 'N/A'}</div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {recalledCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-violet-700 font-medium bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-md">
                            <Brain className="w-3 h-3 text-violet-600" />
                            <span>
                              {recalledCount} {recalledCount === 1 ? 'Match' : 'Matches'}
                              {typeof topSimilarity === 'number' ? ` · ${Math.round(topSimilarity * 100)}%` : ''}
                            </span>
                          </span>
                        ) : isRetained ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Retained
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-400">No recall</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right text-[11px] text-zinc-500 whitespace-nowrap tabular-nums">
                        <div>
                          {new Date(inc.detected_at).toLocaleDateString([], {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </div>
                        <div className="text-zinc-400">
                          {new Date(inc.detected_at)
                            .toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                            .toLowerCase()}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Ingestion Modal */}
      <IncidentCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateIncident}
      />
    </div>
  );
};

export default IncidentsPage;

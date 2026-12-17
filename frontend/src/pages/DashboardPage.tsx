import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../services/api';
import { Incident } from '../types';
import {
  LoadingState,
  EmptyState,
  SeverityIndicator,
  formatStatusLabel,
  SOC_COLORS,
  ChartTooltip,
  ChartCard,
  ChartEmptyFallback,
} from '../components/common';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [retainedCount, setRetainedCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMock = api.isMockMode();

  useEffect(() => {
    Promise.all([
      api.listIncidents(),
      api.getMemoryItems().catch(() => []),
    ])
      .then(([incData, memData]) => {
        setIncidents(incData);
        setRetainedCount(memData.length);
        setError(null);
      })
      .catch((err) => {
        setIncidents([]);
        setError(err instanceof Error ? err.message : 'Failed to load incidents from backend');
      })
      .finally(() => setLoading(false));
  }, []);

  const activeIncidents = useMemo(
    () =>
      incidents.filter(
        (i) => i.status !== 'RESOLVED' && i.status !== 'POSTMORTEM_COMPLETE' && i.status !== 'OVERRIDDEN'
      ),
    [incidents]
  );

  const resolvedIncidents = useMemo(
    () => incidents.filter((i) => i.status === 'RESOLVED' || i.status === 'POSTMORTEM_COMPLETE'),
    [incidents]
  );

  const nextIncident =
    activeIncidents.find((i) => i.id === 'INC-2026-002') ||
    activeIncidents[0] ||
    incidents.find((i) => i.id === 'INC-2026-002') ||
    incidents[0];

  const criticalCount = incidents.filter((i) => i.severity === 'CRITICAL').length;
  const highCount = incidents.filter((i) => i.severity === 'HIGH').length;
  const mediumCount = incidents.filter((i) => i.severity === 'MEDIUM').length;
  const lowCount = incidents.filter((i) => i.severity === 'LOW').length;
  const totalCount = incidents.length || 1;

  const knownPatternsCount = new Set(incidents.map((i) => i.incident_type)).size;

  const { memoryInfluencePct, withRecCount, influencedCount } = useMemo(() => {
    const withRec = incidents.filter((i) => i.recommendation);
    const influenced = withRec.filter((i) => (i.recommendation?.recalled_experiences?.length || 0) > 0);
    return {
      memoryInfluencePct: withRec.length === 0 ? 0 : Math.round((influenced.length / withRec.length) * 100),
      withRecCount: withRec.length,
      influencedCount: influenced.length,
    };
  }, [incidents]);

  const displayedRetainedLessons = Math.max(retainedCount, resolvedIncidents.length);

  // Daily Active vs Resolved stacked trend from real detected_at timestamps
  const dailyTrendData = useMemo(() => {
    const map = new Map<string, { dateKey: string; label: string; Active: number; Resolved: number }>();
    const sorted = [...incidents].sort(
      (a, b) => new Date(a.detected_at).getTime() - new Date(b.detected_at).getTime()
    );
    for (const inc of sorted) {
      const d = new Date(inc.detected_at);
      if (Number.isNaN(d.getTime())) continue;
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      if (!map.has(dateKey)) {
        map.set(dateKey, { dateKey, label, Active: 0, Resolved: 0 });
      }
      const bucket = map.get(dateKey)!;
      const isResolved = inc.status === 'RESOLVED' || inc.status === 'POSTMORTEM_COMPLETE';
      if (isResolved) {
        bucket.Resolved += 1;
      } else {
        bucket.Active += 1;
      }
    }
    return Array.from(map.values());
  }, [incidents]);

  const severityDonutData = useMemo(
    () =>
      [
        { name: 'Critical', value: criticalCount, color: SOC_COLORS.critical },
        { name: 'High', value: highCount, color: SOC_COLORS.high },
        { name: 'Medium', value: mediumCount, color: SOC_COLORS.medium },
        { name: 'Low', value: lowCount, color: SOC_COLORS.low },
      ].filter((d) => d.value > 0),
    [criticalCount, highCount, mediumCount, lowCount]
  );

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-zinc-900 tracking-tight">Operations Overview</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Active alerts, Hindsight recall coverage, and resolved post-mortems.
          </p>
        </div>
        {isMock && (
          <span className="self-start sm:self-auto text-[11px] font-medium px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
            Mock Mode Data
          </span>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          Backend error: {error}
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2">
          <div className="text-xs font-medium text-zinc-500">Active Incidents</div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-bold text-zinc-900 tabular-nums">{activeIncidents.length}</div>
            <span className="text-[11px] text-zinc-500 tabular-nums">of {incidents.length} total</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all duration-300"
              style={{ width: `${incidents.length ? (activeIncidents.length / totalCount) * 100 : 0}%` }}
            />
          </div>
          <div className="text-[11px] text-zinc-500">
            {criticalCount} Critical · {highCount} High
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2">
          <div className="text-xs font-medium text-zinc-500">Retained Lessons</div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-bold text-zinc-900 tabular-nums">{displayedRetainedLessons}</div>
            <span className="text-[11px] text-emerald-700 font-medium tabular-nums">
              {resolvedIncidents.length} resolved
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${incidents.length ? Math.min(100, (resolvedIncidents.length / totalCount) * 100) : 0}%` }}
            />
          </div>
          <div className="text-[11px] text-zinc-500">Stored in Hindsight memory</div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2">
          <div className="text-xs font-medium text-zinc-500">Known Patterns</div>
          <div className="text-2xl font-bold text-zinc-900 tabular-nums">{knownPatternsCount}</div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${incidents.length ? Math.min(100, (knownPatternsCount / totalCount) * 100) : 0}%` }}
            />
          </div>
          <div className="text-[11px] text-zinc-500">Distinct failure &amp; attack types</div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2">
          <div className="text-xs font-medium text-zinc-500">Memory Influence</div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-bold text-zinc-900 tabular-nums">{memoryInfluencePct}%</div>
            <span className="text-[11px] text-violet-700 font-medium tabular-nums">
              {influencedCount}/{withRecCount} triaged
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full bg-violet-600 rounded-full transition-all duration-300"
              style={{ width: `${memoryInfluencePct}%` }}
            />
          </div>
          <div className="text-[11px] text-zinc-500">Enriched by prior post-mortems</div>
        </div>
      </div>

      {/* Incident Queue Severity Breakdown */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="text-xs font-semibold text-zinc-900">Incident Queue Severity Breakdown</div>

        <div className="h-2.5 w-full rounded-full bg-zinc-100 overflow-hidden flex">
          {criticalCount > 0 && (
            <div
              className="bg-red-600 h-full transition-all"
              style={{ width: `${(criticalCount / totalCount) * 100}%` }}
              title={`Critical: ${criticalCount}`}
            />
          )}
          {highCount > 0 && (
            <div
              className="bg-amber-500 h-full transition-all"
              style={{ width: `${(highCount / totalCount) * 100}%` }}
              title={`High: ${highCount}`}
            />
          )}
          {mediumCount > 0 && (
            <div
              className="bg-blue-500 h-full transition-all"
              style={{ width: `${(mediumCount / totalCount) * 100}%` }}
              title={`Medium: ${mediumCount}`}
            />
          )}
          {lowCount > 0 && (
            <div
              className="bg-zinc-400 h-full transition-all"
              style={{ width: `${(lowCount / totalCount) * 100}%` }}
              title={`Low: ${lowCount}`}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-600">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              {criticalCount} Critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              {highCount} High
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              {mediumCount} Medium
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-zinc-400" />
              {lowCount} Low
            </span>
          </div>
          <span className="text-zinc-500 font-medium tabular-nums">Total cases: {incidents.length}</span>
        </div>
      </div>

      {/* Data Visualizations Row: Daily Active vs Resolved + Severity Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard
          title="Incident Activity & Resolution Trend"
          subtitle="Active vs. resolved detections grouped by detection date"
          className="lg:col-span-2"
          rightBadge={
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200 tabular-nums">
              {activeIncidents.length} Active · {resolvedIncidents.length} Resolved
            </span>
          }
        >
          <div className="h-48">
            {dailyTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyTrendData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke={SOC_COLORS.axis}
                    fontSize={10}
                    tickLine={false}
                    axisLine={{ stroke: '#E5E7EB' }}
                  />
                  <YAxis
                    stroke={SOC_COLORS.axis}
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip unit="cases" />} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                  <Bar dataKey="Active" stackId="inc" fill={SOC_COLORS.high} radius={[0, 0, 0, 0]} barSize={28} />
                  <Bar dataKey="Resolved" stackId="inc" fill={SOC_COLORS.emerald} radius={[4, 4, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyFallback message="No dated incident detections available yet." />
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Severity Distribution"
          subtitle="Share of incident queue by severity"
          rightBadge={
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">{incidents.length} total</span>
          }
        >
          <div className="h-48 flex items-center">
            {severityDonutData.length > 0 ? (
              <div className="w-full h-full flex items-center gap-2">
                <div className="flex-1 h-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={severityDonutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={38}
                        outerRadius={60}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {severityDonutData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip unit="cases" />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-base font-bold text-zinc-900 tabular-nums">{incidents.length}</span>
                    <span className="text-[10px] text-zinc-500">Cases</span>
                  </div>
                </div>
                <div className="space-y-1.5 pr-1 text-[11px] shrink-0">
                  {severityDonutData.map((d) => (
                    <div key={d.name} className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-zinc-600">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                        {d.name}
                      </span>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <ChartEmptyFallback message="No severity data available." />
            )}
          </div>
        </ChartCard>
      </div>

      {/* Next Investigation Callout */}
      {nextIncident && (
        <div className="bg-white border border-zinc-200 rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-sm font-semibold text-zinc-900 truncate">
              Next Investigation: {nextIncident.id} · {nextIncident.title}
            </h2>
            <p className="text-xs text-zinc-500">
              Analyze telemetry, recall similar past incidents from Hindsight, and retain the post-mortem lesson.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to={`/incidents/${nextIncident.id}`}
              className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium transition-colors"
            >
              Investigate
            </Link>
            <Link
              to="/memory"
              className="px-3 py-1.5 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-lg text-xs font-medium transition-colors"
            >
              View Memory Bank
            </Link>
            <Link
              to="/learning"
              className="px-3 py-1.5 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-lg text-xs font-medium transition-colors"
            >
              Learning Timeline
            </Link>
          </div>
        </div>
      )}

      {/* Active Incidents Requiring Triage Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Active Incidents Requiring Triage</h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">Live detections under investigation by SOC team</p>
          </div>
          <Link
            to="/incidents"
            className="text-xs text-zinc-700 hover:text-zinc-900 font-medium inline-flex items-center gap-1 shrink-0"
          >
            View full queue <ArrowRight className="w-3.5 h-3.5" />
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
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium text-zinc-500">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Type &amp; Description</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Source / Target</th>
                  <th className="py-2.5 px-4 text-right">Detected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {activeIncidents.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => navigate(`/incidents/${inc.id}`)}
                    className="hover:bg-zinc-50/80 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono text-[11px] font-medium text-zinc-600 whitespace-nowrap">
                      <Link
                        to={`/incidents/${inc.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-zinc-900 hover:underline"
                      >
                        {inc.id}
                      </Link>
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-semibold text-zinc-900 truncate">{inc.title}</div>
                      <div className="text-[11px] text-zinc-500 truncate mt-0.5">{inc.description}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <SeverityIndicator severity={inc.severity} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-zinc-700 font-medium">
                      {formatStatusLabel(inc.status)}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-600 whitespace-nowrap">
                      <div>Src: {inc.source || 'N/A'}</div>
                      <div className="text-zinc-500">Tgt: {inc.target || 'N/A'}</div>
                    </td>
                    <td className="py-3 px-4 text-right text-[11px] text-zinc-500 whitespace-nowrap tabular-nums">
                      {new Date(inc.detected_at)
                        .toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                        .toLowerCase()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recently Resolved */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">Recently Resolved</h2>
          <span className="text-[11px] text-zinc-500">Retained in Sentinel Memory</span>
        </div>

        {resolvedIncidents.length === 0 ? (
          <div className="p-5 text-xs text-zinc-500 italic">No resolved incidents recorded yet.</div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {resolvedIncidents.map((res) => (
              <div
                key={res.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 truncate">
                    <span className="font-mono font-medium text-zinc-600">{res.id}</span>
                    <span className="mx-1.5 text-zinc-400">·</span>
                    <span>{res.title}</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                    Resolved · {res.resolution?.outcome || res.postmortem?.final_outcome || 'Threat neutralized.'}
                  </p>
                </div>
                <Link
                  to={`/incidents/${res.id}`}
                  className="px-3 py-1 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-md text-xs font-medium transition-colors shrink-0 self-start sm:self-auto"
                >
                  Review
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;

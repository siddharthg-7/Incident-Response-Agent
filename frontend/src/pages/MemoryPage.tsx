import React, { useEffect, useState, useMemo } from 'react';
import {
  Search,
  AlertCircle,
  Zap,
  BookOpen,
  Calendar,
  ArrowRight,
  Monitor,
  Info,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api';
import { RecalledExperience } from '../types';
import {
  LoadingState,
  EmptyState,
  SOC_COLORS,
  ChartTooltip,
  ChartCard,
  ChartEmptyFallback,
} from '../components/common';

export const MemoryPage: React.FC = () => {
  const [memories, setMemories] = useState<RecalledExperience[]>([]);
  const [bankId, setBankId] = useState<string>('sentinel-incident-memory');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'id' | 'type'>('recent');

  useEffect(() => {
    Promise.all([
      api.getMemoryItems(),
      api.getHealth().catch(() => null),
    ])
      .then(([memData, health]) => {
        setMemories(memData);
        if (health?.hindsight?.bank_id) {
          setBankId(health.hindsight.bank_id);
        }
        setError(null);
      })
      .catch((err) => {
        setMemories([]);
        setError(err instanceof Error ? err.message : 'Failed to load Hindsight memory items');
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredMemories = useMemo(() => {
    const filtered = memories.filter((mem) => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return (
        mem.source_incident_id.toLowerCase().includes(q) ||
        mem.title.toLowerCase().includes(q) ||
        mem.incident_pattern.toLowerCase().includes(q) ||
        mem.what_happened.toLowerCase().includes(q) ||
        mem.past_root_cause.toLowerCase().includes(q) ||
        mem.lesson_learned.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'id') {
        return a.source_incident_id.localeCompare(b.source_incident_id);
      }
      if (sortBy === 'type') {
        return a.incident_pattern.localeCompare(b.incident_pattern);
      }
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });
  }, [memories, searchTerm, sortBy]);

  const recallAccuracyPct = useMemo(() => {
    if (memories.length === 0) return 0;
    const withOutcome = memories.filter((m) => Boolean(m.past_outcome)).length;
    return Math.round((withOutcome / memories.length) * 100);
  }, [memories]);

  // Pattern distribution chart from filtered memories
  const patternChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of filteredMemories) {
      const label = m.incident_pattern || 'General Pattern';
      const shortLabel = label.length > 26 ? `${label.slice(0, 24)}…` : label;
      counts.set(shortLabel, (counts.get(shortLabel) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([pattern, capsules]) => ({ pattern, capsules }))
      .sort((a, b) => b.capsules - a.capsules)
      .slice(0, 6);
  }, [filteredMemories]);

  // Capsule quality & completeness metrics
  const coverageMetrics = useMemo(() => {
    const total = filteredMemories.length || 1;
    const count = filteredMemories.length;
    const rootCauseCount = filteredMemories.filter((m) => Boolean(m.past_root_cause)).length;
    const actionsCount = filteredMemories.filter((m) => (m.past_actions_taken?.length || 0) > 0).length;
    const outcomeCount = filteredMemories.filter((m) => Boolean(m.past_outcome)).length;
    const lessonCount = filteredMemories.filter((m) => Boolean(m.lesson_learned)).length;
    return [
      { label: 'Root Cause Documented', count: rootCauseCount, pct: count ? Math.round((rootCauseCount / total) * 100) : 0 },
      { label: 'Remediation Playbook Captured', count: actionsCount, pct: count ? Math.round((actionsCount / total) * 100) : 0 },
      { label: 'Verified Historical Outcome', count: outcomeCount, pct: count ? Math.round((outcomeCount / total) * 100) : 0 },
      { label: 'Prevention Lesson Retained', count: lessonCount, pct: count ? Math.round((lessonCount / total) * 100) : 0 },
    ];
  }, [filteredMemories]);

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-zinc-900 tracking-tight">Hindsight Memory Bank</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Recalled incident patterns, retained post-mortems, and learned response capsules.
          </p>
        </div>

        <Link
          to="/learning"
          className="px-3.5 py-1.5 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          <span>View Learning Timeline</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          Backend error: {error}
        </div>
      )}

      {/* 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="text-xs font-medium text-zinc-500">Retained Experience Capsules</div>
          <div className="text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">
            {memories.length} {memories.length === 1 ? 'Capsule' : 'Capsules'}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">
            Incident resolutions, code fixes, and prevention rules.
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="text-xs font-medium text-zinc-500">Delivered Recall Accuracy</div>
          <div className="text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">{recallAccuracyPct}%</div>
          <p className="text-[11px] text-zinc-500 mt-1">
            Capsules with verified historical outcomes.
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="text-xs font-medium text-zinc-500">Active Memory Bank</div>
          <div className="text-xl font-bold text-zinc-900 font-mono mt-1.5 truncate">{bankId}</div>
          <p className="text-[11px] text-zinc-500 mt-1">
            Distributed memory bank queried during triage.
          </p>
        </div>
      </div>

      {/* Memory Distribution & Capsule Coverage Visualizations */}
      {!loading && memories.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ChartCard
            title="Retained Patterns Distribution"
            subtitle="Capsule count grouped by incident pattern"
            rightBadge={
              <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                {patternChartData.length} patterns
              </span>
            }
          >
            <div className="h-44">
              {patternChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={patternChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} horizontal={false} />
                    <XAxis type="number" stroke={SOC_COLORS.axis} fontSize={10} allowDecimals={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="pattern"
                      stroke={SOC_COLORS.axis}
                      fontSize={10}
                      width={130}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<ChartTooltip unit="capsules" />} />
                    <Bar dataKey="capsules" name="Capsules" fill={SOC_COLORS.violet} radius={[0, 4, 4, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyFallback message="No matching pattern data." />
              )}
            </div>
          </ChartCard>

          <ChartCard
            title="Experience Capsule Completeness"
            subtitle="Structured lesson fidelity across displayed capsules"
            rightBadge={
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded tabular-nums">
                {filteredMemories.length} evaluated
              </span>
            }
          >
            <div className="space-y-3 pt-1">
              {coverageMetrics.map((metric) => (
                <div key={metric.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-zinc-700">{metric.label}</span>
                    <span className="font-mono text-zinc-600 tabular-nums">
                      {metric.count}/{filteredMemories.length} ({metric.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                      style={{ width: `${metric.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      )}

      {/* Search & Sort Row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search retained experience capsules by symptom, root cause, or resolution..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-zinc-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <select
            aria-label="Sort capsules"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'id' | 'type')}
            className="bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-700 focus:outline-none focus:border-emerald-500"
          >
            <option value="recent">Sort: Most Recent Pattern</option>
            <option value="id">Sort: Incident ID</option>
            <option value="type">Sort: Incident Type</option>
          </select>

          <span className="text-[11px] text-zinc-500 tabular-nums whitespace-nowrap">
            Showing {filteredMemories.length} of {memories.length} retained capsules
          </span>
        </div>
      </div>

      {/* Historical Experience Capsule Cards */}
      {loading ? (
        <LoadingState message="Loading Hindsight experience capsules..." />
      ) : filteredMemories.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-6">
          <EmptyState
            title="No Retained Memories Found"
            description="No experience capsules match your search criteria."
          />
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredMemories.map((mem, idx) => (
            <div
              key={`${mem.source_incident_id}-${idx}`}
              className="bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl p-4 space-y-2.5 transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
            >
              {/* Top Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/incidents/${mem.source_incident_id}`}
                    className="font-mono text-xs font-bold text-zinc-900 hover:underline"
                  >
                    {mem.source_incident_id}
                  </Link>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
                    {mem.incident_pattern}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-600" />
                    Recalled · {Math.round((mem.similarity_score || 1) * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1 font-mono truncate max-w-[200px]">
                    <Monitor className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span className="truncate">{mem.target_asset || mem.title}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Calendar className="w-3 h-3 text-zinc-400" />
                    {new Date(mem.timestamp).toLocaleDateString([], {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>

              {/* Structured Capsule Fields */}
              <div className="space-y-1.5 text-xs text-zinc-600">
                <div className="flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                  <p className="leading-relaxed">
                    <strong className="text-zinc-800 font-medium">Incident Symptom:</strong> {mem.what_happened}
                  </p>
                </div>

                {mem.past_root_cause && (
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                    <p className="leading-relaxed">
                      <strong className="text-zinc-800 font-medium">Discovered Root Cause:</strong> {mem.past_root_cause}
                    </p>
                  </div>
                )}

                <div className="flex items-start gap-2">
                  <Zap className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                  <p className="leading-relaxed">
                    <strong className="text-zinc-800 font-medium">Response &amp; Recovery:</strong>{' '}
                    {mem.past_actions_taken?.length
                      ? mem.past_actions_taken.join('. ')
                      : mem.past_outcome}
                  </p>
                </div>

                {mem.lesson_learned && (
                  <div className="flex items-start gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-zinc-500 mt-0.5 shrink-0" />
                    <p className="leading-relaxed text-zinc-800">
                      <strong className="font-semibold text-zinc-900">Retained Lesson:</strong> {mem.lesson_learned}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MemoryPage;

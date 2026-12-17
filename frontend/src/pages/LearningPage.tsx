import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  XCircle,
  CheckCircle2,
  Play,
  ArrowRight,
  Brain,
  Loader2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api';
import { Incident, LearningEvent } from '../types';
import {
  LoadingState,
  SOC_COLORS,
  ChartTooltip,
  ChartCard,
  ChartEmptyFallback,
} from '../components/common';

export const LearningPage: React.FC = () => {
  const [timeline, setTimeline] = useState<LearningEvent[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<Incident | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const isMock = api.isMockMode();
  const demoTargetId = isMock
    ? incidents.find((i) => i.id === 'INC-009')?.id || 'INC-009'
    : incidents.find((i) => i.id === 'INC-2026-002')?.id || incidents[0]?.id || 'INC-2026-002';

  const loadData = () => {
    Promise.all([
      api.getLearningTimeline().catch(() => []),
      api.listIncidents().catch(() => []),
    ])
      .then(([tl, incs]) => {
        setTimeline(tl);
        setIncidents(incs);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTestExperience = async () => {
    setTesting(true);
    setTestError(null);
    try {
      const target = await api.getIncident(demoTargetId);
      if (!target.analysis) {
        await api.analyzeIncident(demoTargetId);
      }
      const recommended = await api.getRecommendation(demoTargetId);
      setTestResult(recommended);
      const updatedTimeline = await api.getLearningTimeline().catch(() => timeline);
      setTimeline(updatedTimeline);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Failed to execute Hindsight recall workflow');
    } finally {
      setTesting(false);
    }
  };

  const mttdValues = incidents
    .map((i) => i.mttd_seconds)
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const computedAvgResolution =
    mttdValues.length > 0
      ? `~${Math.round(mttdValues.reduce((a, b) => a + b, 0) / mttdValues.length)}s`
      : null;

  // Cumulative learning progression over chronological timeline events
  const learningCurveData = useMemo(() => {
    const sorted = [...timeline].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    let cumulative = 0;
    return sorted.map((evt) => {
      cumulative += 1;
      return {
        label: new Date(evt.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }),
        incident: evt.incident_id,
        retainedLessons: cumulative,
        recalledMatches: evt.matched_subsequent_incidents?.length || 0,
      };
    });
  }, [timeline]);

  // Real measured MTTD chart if available, otherwise Retained Lessons by Attack Type from timeline
  const measuredMttdChartData = useMemo(() => {
    return incidents
      .filter((i) => typeof i.mttd_seconds === 'number' && i.mttd_seconds! > 0)
      .sort((a, b) => new Date(a.detected_at).getTime() - new Date(b.detected_at).getTime())
      .map((i) => ({
        name: i.id,
        seconds: i.mttd_seconds!,
      }));
  }, [incidents]);

  const lessonsByAttackType = useMemo(() => {
    const counts = new Map<string, number>();
    for (const evt of timeline) {
      const key = evt.attack_type || 'General';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([type, count]) => ({
      type: type.length > 20 ? `${type.slice(0, 18)}…` : type,
      lessons: count,
    }));
  }, [timeline]);

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-zinc-900 tracking-tight">Learning &amp; Evolution</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            How retained post-mortems improve future incident diagnosis and containment speed.
          </p>
        </div>

        <button
          type="button"
          onClick={handleTestExperience}
          disabled={testing}
          className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 self-start sm:self-auto shrink-0"
        >
          {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          <span>{testing ? `Running Recall on ${demoTargetId}...` : `Test Experience on ${demoTargetId}`}</span>
        </button>
      </div>

      {/* Live Test Experience Workflow Output */}
      {testError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {testError}
        </div>
      )}

      {testResult && (
        <div className="bg-white border border-emerald-200 rounded-xl p-4 space-y-2.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold text-zinc-900">
                Live Hindsight Workflow Result for {testResult.id}
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                {testResult.recommendation?.recalled_experiences?.length || 0} Past Matches Recalled
              </span>
            </div>
            <Link
              to={`/incidents/${testResult.id}`}
              className="text-xs font-medium text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              Open Investigation <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {testResult.recommendation && (
            <div className="text-xs text-zinc-600 space-y-1 bg-zinc-50 border border-zinc-200 rounded-lg p-3">
              <div>
                <strong className="text-zinc-900">Memory Influence:</strong>{' '}
                {testResult.recommendation.memory_influence}
              </div>
              <div>
                <strong className="text-zinc-900">Synthesized Response:</strong>{' '}
                {testResult.recommendation.recommended_response}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Comparison Cards: Stateless Triage vs Memory-Augmented */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-900">Stateless Triage (No Memory)</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                No Context · Slower MTTR
              </span>
            </div>

            <ul className="space-y-2 text-xs text-zinc-600">
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Treats repeat incidents as entirely new, unlearned events</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Requires manual log digging and redundant troubleshooting</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Misses known patterns &amp; previous engineering fixes</span>
              </li>
            </ul>
          </div>

          <div className="p-3 rounded-lg bg-red-50/70 border border-red-200/80 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-red-800">
              <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>Avg. Resolution: ~420s</span>
            </div>
            <div className="text-[11px] text-red-700/80 mt-0.5 pl-5">
              (Manual triage reference baseline without Hindsight recall)
            </div>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-900">Memory-Augmented (With Hindsight)</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                Memory Enabled · Faster MTTR
              </span>
            </div>

            <ul className="space-y-2 text-xs text-zinc-600">
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Instantly recalls previous playbooks and past post-mortems</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Surfaces proven root causes &amp; containment workflows</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Prevents repeat human errors and redundant investigations</span>
              </li>
            </ul>
          </div>

          <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/80 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Avg. Resolution: {computedAvgResolution || '~35s'}</span>
            </div>
            <div className="text-[11px] text-emerald-700/80 mt-0.5 pl-5">
              {computedAvgResolution
                ? '(Computed average from resolved incident MTTD)'
                : '(Memory-assisted containment reference benchmark)'}
            </div>
          </div>
        </div>
      </div>

      {/* Learning Analytics Charts Row */}
      {!loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ChartCard
            title="Cumulative Memory Growth"
            subtitle="Retained lessons accumulated chronologically across milestones"
            rightBadge={
              <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                {timeline.length} milestones
              </span>
            }
          >
            <div className="h-48">
              {learningCurveData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={learningCurveData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="learningGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={SOC_COLORS.emerald} stopOpacity={0.22} />
                        <stop offset="95%" stopColor={SOC_COLORS.emerald} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} vertical={false} />
                    <XAxis dataKey="label" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                    <YAxis stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip unit="lessons" />} />
                    <Area
                      type="monotone"
                      dataKey="retainedLessons"
                      name="Retained Lessons"
                      stroke={SOC_COLORS.emeraldDark}
                      fill="url(#learningGrowthGrad)"
                      strokeWidth={2}
                      dot={{ r: 3.5, fill: SOC_COLORS.emeraldDark, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyFallback message="Complete post-mortems to build the learning growth curve." />
              )}
            </div>
          </ChartCard>

          <ChartCard
            title={measuredMttdChartData.length > 0 ? 'Measured Resolution Speed by Incident' : 'Retained Lessons by Attack Category'}
            subtitle={
              measuredMttdChartData.length > 0
                ? 'Actual MTTD (seconds) recorded on resolved incidents'
                : 'Distribution of retained Hindsight lessons across incident types'
            }
          >
            <div className="h-48">
              {measuredMttdChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={measuredMttdChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} vertical={false} />
                    <XAxis dataKey="name" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                    <YAxis stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTooltip unit="s" />} />
                    <Bar dataKey="seconds" name="MTTD" fill={SOC_COLORS.emerald} radius={[4, 4, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              ) : lessonsByAttackType.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={lessonsByAttackType} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} vertical={false} />
                    <XAxis dataKey="type" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                    <YAxis stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip unit="lessons" />} />
                    <Bar dataKey="lessons" name="Retained Lessons" fill={SOC_COLORS.violet} radius={[4, 4, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyFallback message="No attack category lessons retained yet." />
              )}
            </div>
          </ChartCard>
        </div>
      )}

      {/* Memory Evolution Timeline */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Memory Evolution Timeline</h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Chronological progression of learning across historical incident patterns.
            </p>
          </div>
          <span className="text-[11px] font-medium text-zinc-600 bg-zinc-50 border border-zinc-200 px-2.5 py-1 rounded-md self-start sm:self-auto">
            {timeline.length} Retained Lessons
          </span>
        </div>

        {loading ? (
          <LoadingState message="Loading learning timeline..." />
        ) : timeline.length === 0 ? (
          <p className="text-xs text-zinc-500 italic">No learning milestones recorded yet.</p>
        ) : (
          <div className="relative border-l border-zinc-200 ml-2.5 pl-6 space-y-4">
            {timeline.map((evt) => (
              <div key={evt.id} className="relative">
                <span className="absolute -left-[29px] top-3.5 w-2.5 h-2.5 rounded-full bg-white border-2 border-emerald-500" />

                <div className="border border-zinc-200 hover:border-zinc-300 rounded-xl p-4 space-y-2.5 bg-white transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/incidents/${evt.incident_id}`}
                        className="font-mono text-xs text-zinc-600 hover:text-zinc-900 hover:underline"
                      >
                        {evt.incident_id}
                      </Link>
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
                        {evt.attack_type}
                      </span>
                      <span className="text-xs font-semibold text-zinc-900">{evt.title}</span>
                    </div>
                    <span className="text-[11px] text-zinc-500 tabular-nums">
                      {new Date(evt.timestamp).toLocaleString([], {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="bg-zinc-50/70 border border-zinc-200/80 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1 text-zinc-700">
                      <p>
                        <span className="text-zinc-400 mr-1.5">•</span>
                        <strong className="font-semibold text-zinc-900">Root Cause:</strong> {evt.root_cause}
                      </p>
                      <p>
                        <span className="text-zinc-400 mr-1.5">•</span>
                        <strong className="font-semibold text-zinc-900">Retained Lesson:</strong>{' '}
                        {evt.lessons_learned}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Check className="w-3 h-3" />
                        Resolved
                      </span>
                    </div>
                  </div>

                  {evt.matched_subsequent_incidents && evt.matched_subsequent_incidents.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                      <span className="text-zinc-500">Recalled in subsequent incidents:</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {evt.matched_subsequent_incidents.map((subId) => (
                          <Link
                            key={subId}
                            to={`/incidents/${subId}`}
                            className="font-mono text-emerald-700 hover:underline bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded"
                          >
                            {subId}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LearningPage;

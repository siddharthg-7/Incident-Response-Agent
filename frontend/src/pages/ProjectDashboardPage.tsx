import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  BarChart,
  Bar,
  Cell,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from 'recharts';
import { api } from '../services/api';
import { ProjectDashboardData } from '../types';
import {
  LoadingState,
  StatusIndicator,
  SOC_COLORS,
  ChartTooltip,
  ChartCard,
  ChartEmptyFallback,
} from '../components/common';

export const ProjectDashboardPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [dashboard, setDashboard] = useState<ProjectDashboardData | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Onboarding Q&A
  const [onboardQ, setOnboardQ] = useState('');
  const [onboardAnswer, setOnboardAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  // Resolve & Save Lesson Modal
  const [resolveTargetId, setResolveTargetId] = useState<string | null>(null);
  const [rootCause, setRootCause] = useState('');
  const [whatWorked, setWhatWorked] = useState('');
  const [whatFailed, setWhatFailed] = useState('');
  const [savingResolve, setSavingResolve] = useState(false);

  // Override Modal
  const [overrideTarget, setOverrideTarget] = useState<{ incidentId: string; auditLogId?: string } | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [allowlistPath, setAllowlistPath] = useState('');
  const [savingOverride, setSavingOverride] = useState(false);

  const loadData = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [dash, sugg] = await Promise.all([
        api.getProjectDashboard(projectId),
        api.getProjectSuggestions(projectId),
      ]);
      setDashboard(dash);
      setSuggestions(sugg.suggestions || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load project dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setOnboardQ('');
    setOnboardAnswer(null);
    loadData();
  }, [projectId]);

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveTargetId || !rootCause.trim()) return;
    setSavingResolve(true);
    try {
      await api.resolveIncident(resolveTargetId, {
        actions_taken: [whatWorked || 'Applied verified manual fix'],
        outcome: 'Resolved and verified by engineer',
      });
      await api.createPostmortem(resolveTargetId, {
        what_happened: 'Detected via Sentinel Memory pipeline',
        root_cause: rootCause.trim(),
        what_was_done: whatWorked.trim() || 'Applied manual fix',
        what_worked: whatWorked.trim(),
        what_did_not_work: whatFailed.trim(),
        final_outcome: 'Threat contained and lesson retained in Hindsight',
        lessons_learned: `${whatWorked.trim()}${whatFailed.trim() ? ` (Avoid: ${whatFailed.trim()})` : ''}`,
      });
      setResolveTargetId(null);
      setRootCause('');
      setWhatWorked('');
      setWhatFailed('');
      await loadData();
    } finally {
      setSavingResolve(false);
    }
  };

  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget || !overrideReason.trim()) return;
    setSavingOverride(true);
    try {
      await api.overrideContainment(
        overrideTarget.incidentId,
        overrideTarget.auditLogId,
        overrideReason.trim(),
        'security_lead',
        allowlistPath.trim() || undefined
      );
      setOverrideTarget(null);
      setOverrideReason('');
      setAllowlistPath('');
      await loadData();
    } finally {
      setSavingOverride(false);
    }
  };

  const askQuestion = async (questionText: string) => {
    if (!projectId || !questionText.trim()) return;
    setAsking(true);
    try {
      const res = await api.askOnboarding(projectId, questionText.trim());
      setOnboardAnswer(res.answer);
    } finally {
      setAsking(false);
    }
  };

  const handleAskOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    await askQuestion(onboardQ);
  };

  const incidentMttdSeries = useMemo(() => {
    if (!dashboard?.recent_incidents) return [];
    return [...dashboard.recent_incidents]
      .filter((i) => typeof i.mttd_seconds === 'number' && i.mttd_seconds! > 0)
      .sort((a, b) => {
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
        return ta - tb;
      })
      .map((i) => ({
        id: i.id,
        mttd: i.mttd_seconds!,
        resolved: i.status === 'POSTMORTEM_COMPLETE' || i.status === 'RESOLVED',
      }));
  }, [dashboard]);

  if (loading) {
    return <LoadingState message="Loading project dashboard..." />;
  }

  if (error || !dashboard) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error || 'Project dashboard unavailable'}
        </div>
      </div>
    );
  }

  const {
    project,
    security_health_score,
    blocked_leaks_count,
    memory_patterns_count,
    open_incidents,
    resolved_incidents,
    avg_mttd_seconds,
    security_rate_trend = [],
    downfall_trend = [],
    recent_incidents = [],
    audit_logs = [],
    is_mock,
  } = dashboard;

  const isDemoOrMock = Boolean(is_mock || api.isMockMode());

  const quickOnboardingPrompts =
    project.slug === 'auth-service'
      ? [
          'What breaks most often?',
          'What is the token rotation grace window?',
          'How is SSH restricted?',
        ]
      : [
          `What breaks most often in ${project.name}?`,
          'What containment policies apply?',
          'Which fixes failed previously?',
        ];

  const parseSuggestion = (raw: string, idx: number) => {
    const parts = raw.split('|').map((s) => s.trim());
    if (parts.length > 1) {
      return {
        heading: `${idx + 1}. ${parts[0]}`,
        details: parts.slice(1),
      };
    }
    return {
      heading: `${idx + 1}. ${raw}`,
      details: [] as string[],
    };
  };

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto pb-10">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Global Overview</span>
        </Link>
        {isDemoOrMock && (
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
            Demo / Mock Mode Data
          </span>
        )}
      </div>

      {/* Project Header */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[22px] font-semibold text-zinc-900 tracking-tight">{project.name}</h1>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">
            {project.repo_name}
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
            bank: project-{project.slug}
          </span>
        </div>
        {project.description && (
          <p className="text-xs text-zinc-500 mt-1">{project.description}</p>
        )}
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2">
          <div className="text-xs font-medium text-zinc-500">Security Health</div>
          <div className="text-2xl font-bold text-zinc-900 tabular-nums">{security_health_score}/100</div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, security_health_score))}%` }}
            />
          </div>
          <div>
            <span
              className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full ${
                open_incidents === 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {open_incidents === 0 ? 'Computed · Optimal' : `Computed · ${open_incidents} open`}
            </span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2">
          <div className="text-xs font-medium text-zinc-500">Blocked Leaks</div>
          <div className="text-2xl font-bold text-zinc-900 tabular-nums">{blocked_leaks_count ?? 0}</div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all duration-300"
              style={{ width: `${blocked_leaks_count ? Math.min(100, blocked_leaks_count * 20) : 0}%` }}
            />
          </div>
          <div className="text-[11px] text-zinc-500">Contained threats</div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2">
          <div className="text-xs font-medium text-zinc-500">Avg. Time to Diagnose</div>
          <div className="text-2xl font-bold text-zinc-900 tabular-nums">
            {avg_mttd_seconds > 0 ? `${avg_mttd_seconds}s` : 'N/A'}
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full bg-zinc-900 rounded-full transition-all duration-300"
              style={{ width: `${avg_mttd_seconds > 0 ? Math.min(100, Math.max(15, 100 - avg_mttd_seconds / 6)) : 0}%` }}
            />
          </div>
          <div>
            <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
              {avg_mttd_seconds > 0 ? 'Computed mean MTTD' : 'Awaiting resolved cases'}
            </span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-2">
          <div className="text-xs font-medium text-zinc-500">Learned Patterns</div>
          <div className="text-2xl font-bold text-zinc-900 tabular-nums">{memory_patterns_count ?? 0}</div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full bg-violet-600 rounded-full transition-all duration-300"
              style={{
                width: `${recent_incidents.length ? Math.min(100, ((memory_patterns_count ?? 0) / recent_incidents.length) * 100) : 0}%`,
              }}
            />
          </div>
          <div className="text-[11px] text-zinc-500">Retained in Hindsight</div>
        </div>
      </div>

      {/* Dual Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="Security Rate Trend"
          subtitle="Composite project security score progression"
          rightBadge={
            security_rate_trend.length > 0 ? (
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                {security_rate_trend[security_rate_trend.length - 1].score}/100 ·{' '}
                {security_health_score >= 90 ? 'Optimal' : 'Monitored'}
              </span>
            ) : null
          }
        >
          <div className="h-52">
            {security_rate_trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={security_rate_trend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="securityRateGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={SOC_COLORS.emerald} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={SOC_COLORS.emerald} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} vertical={false} />
                  <XAxis dataKey="date" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                  <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={false} />
                  <ReferenceLine y={80} stroke="#D1D5DB" strokeDasharray="4 4" />
                  <Tooltip content={<ChartTooltip unit="/ 100" />} />
                  <Area
                    type="monotone"
                    dataKey="score"
                    name="Security Score"
                    stroke={SOC_COLORS.emeraldDark}
                    fill="url(#securityRateGrad)"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: SOC_COLORS.emeraldDark, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyFallback message="No security score history yet." />
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Downfall & MTTD Trend"
          subtitle="Incident volume vs. mean time to diagnose"
          rightBadge={<span className="text-[11px] text-zinc-500">Incidents &amp; MTTD (s)</span>}
        >
          <div className="h-52">
            {downfall_trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={downfall_trend} margin={{ top: 8, right: 0, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} vertical={false} />
                  <XAxis dataKey="date" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                  <YAxis yAxisId="left" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis yAxisId="right" orientation="right" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                  <Bar yAxisId="left" dataKey="incidents" name="Incidents" fill="#94A3B8" radius={[4, 4, 0, 0]} barSize={28} />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="mttd_seconds"
                    name="MTTD (s)"
                    stroke={SOC_COLORS.ink}
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: SOC_COLORS.ink, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyFallback message="No incident trend data yet." />
            )}
          </div>
        </ChartCard>
      </div>

      {/* Per-Incident Diagnosis Time Progression (real mttd_seconds from project incidents) */}
      {incidentMttdSeries.length > 0 && (
        <ChartCard
          title="Diagnosis Acceleration Across Recorded Mistakes"
          subtitle="Observed Mean Time to Diagnose (seconds) chronologically across project incidents"
          rightBadge={
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200 tabular-nums">
              {incidentMttdSeries.length} measured incidents
            </span>
          }
        >
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incidentMttdSeries} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} vertical={false} />
                <XAxis dataKey="id" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                <YAxis stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip unit="s" />} />
                <Bar dataKey="mttd" name="Time to Diagnose" radius={[4, 4, 0, 0]} barSize={34}>
                  {incidentMttdSeries.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.resolved ? SOC_COLORS.emerald : SOC_COLORS.high}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}

      {/* Previous Mistakes & Post-Mortem Ledger */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">Previous Mistakes &amp; Post-Mortem Ledger</h2>
          <span className="text-xs text-zinc-500 tabular-nums">
            Open: {open_incidents} · Resolved: {resolved_incidents}
          </span>
        </div>

        {recent_incidents.length === 0 ? (
          <p className="p-5 text-xs text-zinc-500">No incidents recorded for this project yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 px-4">Tier</th>
                  <th className="py-2.5 px-4">Source</th>
                  <th className="py-2.5 px-4">Redacted Summary</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Count</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recent_incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-zinc-50/70 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-zinc-800">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            inc.tier === 'P0' ? 'bg-red-600' : inc.tier === 'P1' ? 'bg-amber-500' : 'bg-blue-500'
                          }`}
                        />
                        {inc.tier}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                      {inc.source || 'webhook'}
                    </td>
                    <td className="py-3 px-4 max-w-lg">
                      <Link to={`/incidents/${inc.id}`} className="font-semibold text-zinc-900 hover:underline">
                        {inc.title}
                      </Link>
                      {inc.postmortem && (
                        <div className="text-[11px] text-zinc-500 mt-0.5 leading-relaxed">
                          Root cause: {inc.postmortem.root_cause}
                          {inc.postmortem.what_did_not_work && (
                            <span> Avoid: {inc.postmortem.what_did_not_work}</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusIndicator status={inc.status} />
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-600 whitespace-nowrap">
                      {inc.occurrence_count || 1}x
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {inc.status !== 'POSTMORTEM_COMPLETE' && (
                          <button
                            type="button"
                            onClick={() => setResolveTargetId(inc.id)}
                            className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-medium inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Resolve
                          </button>
                        )}
                        {inc.status !== 'OVERRIDDEN' && (
                          <button
                            type="button"
                            onClick={() => setOverrideTarget({ incidentId: inc.id })}
                            className="px-2.5 py-1 rounded-md bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-700 text-[11px] font-medium inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3 text-zinc-500" /> Rollback
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom Row: Smart Suggestion Box + New-Hire Onboarding Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">Smart Suggestion Box</h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">Synthesized from project incident history</p>
            </div>

            <div className="space-y-2.5">
              {suggestions.slice(0, 3).map((s, idx) => {
                const parsed = parseSuggestion(s, idx);
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-zinc-50/70 border border-zinc-200/90 text-xs space-y-1"
                  >
                    <div className="font-semibold text-zinc-900">{parsed.heading}</div>
                    {parsed.details.map((line, dIdx) => (
                      <div key={dIdx} className="text-[11px] text-zinc-600 leading-relaxed">
                        {line}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 text-[11px] text-zinc-500">
            {audit_logs.length > 0 ? (
              <>
                Latest Audit Entry:{' '}
                <span className="font-mono text-zinc-800">{audit_logs[0].action_type}</span> on{' '}
                {audit_logs[0].target} ({audit_logs[0].status})
              </>
            ) : (
              <span>No active containment audit entries recorded for this project yet.</span>
            )}
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-start gap-2">
            <BookOpen className="w-4 h-4 text-zinc-700 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">New-Hire Onboarding Panel</h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Queries both <code className="text-zinc-700">kb-{project.slug}</code> and{' '}
                <code className="text-zinc-700">project-{project.slug}</code> · Ask about architecture or past incidents
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {quickOnboardingPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setOnboardQ(prompt);
                  void askQuestion(prompt);
                }}
                className="px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200/80 text-[11px] text-zinc-700 font-medium transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleAskOnboard} className="flex gap-2">
            <input
              id="onboard-question"
              type="text"
              value={onboardQ}
              onChange={(e) => setOnboardQ(e.target.value)}
              placeholder={`What breaks most often in ${project.name} and what should I avoid?`}
              className="flex-1 px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={asking}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
            >
              <span>{asking ? 'Asking...' : 'Ask'}</span>
              <Send className="w-3 h-3" />
            </button>
          </form>

          {onboardAnswer && (
            <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-700 leading-relaxed">
              {onboardAnswer}
            </div>
          )}
        </div>
      </div>

      {/* Resolve & Save Lesson Modal */}
      {resolveTargetId && (
        <div
          className="fixed inset-0 bg-zinc-900/40 backdrop-blur-[1px] flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Mark Resolved and Save Lesson"
        >
          <form
            onSubmit={handleResolveSubmit}
            className="bg-white border border-zinc-200 rounded-xl p-6 max-w-md w-full space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-semibold text-zinc-900">
                Mark Resolved &amp; Save Lesson ({resolveTargetId})
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setResolveTargetId(null)}
                className="p-1 rounded text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="resolve-root-cause" className="block text-xs font-medium text-zinc-700 mb-1">
                Root Cause
              </label>
              <input
                id="resolve-root-cause"
                required
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="e.g. Hardcoded Stripe key in checkout_worker.py"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="resolve-what-worked" className="block text-xs font-medium text-zinc-700 mb-1">
                What Worked
              </label>
              <input
                id="resolve-what-worked"
                required
                value={whatWorked}
                onChange={(e) => setWhatWorked(e.target.value)}
                placeholder="e.g. Moved key to env vault & rotated token"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="resolve-what-failed" className="block text-xs font-medium text-zinc-700 mb-1">
                What Did Not Work (Optional)
              </label>
              <input
                id="resolve-what-failed"
                value={whatFailed}
                onChange={(e) => setWhatFailed(e.target.value)}
                placeholder="e.g. Restarting pods did not fix it"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={savingResolve}
              className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
            >
              {savingResolve ? 'Saving to Hindsight...' : 'Save Lesson to Hindsight'}
            </button>
          </form>
        </div>
      )}

      {/* Override Modal */}
      {overrideTarget && (
        <div
          className="fixed inset-0 bg-zinc-900/40 backdrop-blur-[1px] flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Security Lead Override"
        >
          <form
            onSubmit={handleOverrideSubmit}
            className="bg-white border border-zinc-200 rounded-xl p-6 max-w-md w-full space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-semibold text-zinc-900">
                Security Lead Override ({overrideTarget.incidentId})
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setOverrideTarget(null)}
                className="p-1 rounded text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="override-reason" className="block text-xs font-medium text-zinc-700 mb-1">
                Override Reason
              </label>
              <input
                id="override-reason"
                required
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="e.g. False positive mock JWT in tests/fixtures/auth.json"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label htmlFor="override-allowlist" className="block text-xs font-medium text-zinc-700 mb-1">
                Allowlist Pattern (Optional)
              </label>
              <input
                id="override-allowlist"
                value={allowlistPath}
                onChange={(e) => setAllowlistPath(e.target.value)}
                placeholder="e.g. tests/fixtures/auth.json"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="submit"
              disabled={savingOverride}
              className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition-colors"
            >
              {savingOverride ? 'Applying Override...' : 'Confirm Override & Teach Hindsight'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ProjectDashboardPage;

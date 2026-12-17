import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  ArrowLeft,
  Cpu,
  Sparkles,
  Server,
  Globe,
  Clock,
  UserCheck,
  FileText,
  AlertCircle,
  Search,
  Cloud,
  Terminal,
  AlertTriangle,
  HelpCircle,
  Brain,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api';
import { Incident, ActionStatus, IncidentStatus } from '../types';
import {
  LoadingState,
  ErrorState,
  formatSeverityLabel,
  formatStatusLabel,
  SOC_COLORS,
  ChartTooltip,
  ChartEmptyFallback,
} from '../components/common';
import { MemoryMatchCard } from '../components/memory/MemoryMatchCard';
import { MemoryComparisonView } from '../components/memory/MemoryComparisonView';
import { HindsightExplanationCard } from '../components/memory/HindsightExplanationCard';
import { RecommendationSection } from '../components/recommendations/RecommendationSection';
import { InvestigationPipelineStepper } from '../components/incidents/InvestigationPipelineStepper';
import { ResolutionModal } from '../components/incidents/ResolutionModal';
import { PostmortemModal } from '../components/incidents/PostmortemModal';

export const IncidentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals
  const [isResolutionOpen, setIsResolutionOpen] = useState(false);
  const [isPostmortemOpen, setIsPostmortemOpen] = useState(false);

  const fetchIncident = () => {
    if (!id) return;
    setLoading(true);
    api.getIncident(id)
      .then(setIncident)
      .catch(() => setIncident(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchIncident();
  }, [id]);

  const showNotification = (msg: string) => {
    setErrorMsg(null);
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleAnalyze = async () => {
    if (!incident) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const updated = await api.analyzeIncident(incident.id);
      setIncident(updated);
      showNotification('AI Threat Analysis completed successfully.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to analyze threat');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRecallAndRecommend = async () => {
    if (!incident) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const updated = await api.getRecommendation(incident.id);
      setIncident(updated);
      showNotification('Hindsight recalled relevant historical incident experience and synthesized recommendation.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to recall and synthesize recommendation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSynthesizeWorkflow = async () => {
    if (!incident) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      if (!incident.analysis) {
        await api.analyzeIncident(incident.id);
      }
      const updated = await api.getRecommendation(incident.id);
      setIncident(updated);
      showNotification('Automated response workflow synthesized from telemetry and Hindsight memory.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to synthesize recommendation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateAction = async (actionId: string, newStatus: ActionStatus) => {
    if (!incident) return;
    const updated = await api.updateActionStatus(incident.id, actionId, newStatus);
    setIncident(updated);
    showNotification(`Action ${actionId} marked as ${newStatus}.`);
  };

  const handleResolutionSubmit = async (data: {
    status: IncidentStatus;
    actions_taken: string[];
    outcome: string;
    notes: string;
  }) => {
    if (!incident) return;
    const updated = await api.resolveIncident(incident.id, data);
    setIncident(updated);
    showNotification(`Incident ${incident.id} marked as ${data.status}.`);
  };

  const handlePostmortemSubmit = async (data: {
    what_happened: string;
    root_cause: string;
    what_was_done: string;
    what_worked: string;
    what_did_not_work: string;
    final_outcome: string;
    lessons_learned: string;
  }) => {
    if (!incident) return;
    const updated = await api.createPostmortem(incident.id, data);
    setIncident(updated);
    showNotification('Post-Mortem completed. Experience retained in sentinel-incident-memory!');
  };

  const failedAttempts = Number(incident?.evidence?.failed_attempts || 0);
  const windowMinutes = useMemo(() => {
    if (!incident) return 8;
    if (typeof incident.evidence?.time_window_minutes === 'number') {
      return Math.max(1, incident.evidence.time_window_minutes);
    }
    const rawWin = String(incident.evidence?.time_window || '');
    const m = rawWin.match(/(\d+)/);
    return m ? Math.max(1, parseInt(m[1], 10)) : 8;
  }, [incident]);

  const ratePerMin = failedAttempts > 0 ? Math.round(failedAttempts / windowMinutes) : 0;

  const { attemptSeries, isExplicitSeries } = useMemo(() => {
    if (!incident) return { attemptSeries: [], isExplicitSeries: false };
    const explicit = incident.evidence?.attempts_timeline;
    if (Array.isArray(explicit) && explicit.length > 0) {
      return { attemptSeries: explicit, isExplicitSeries: true };
    }
    if (failedAttempts <= 0) return { attemptSeries: [], isExplicitSeries: false };
    const end = new Date(incident.detected_at);
    const steps = 4;
    const weights = [0.02, 0.05, 0.14, 1.0];
    const generated = weights.map((w, idx) => {
      const t = new Date(end.getTime() - (steps - 1 - idx) * Math.round((windowMinutes * 60000) / (steps - 1)));
      return {
        time: t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        attempts: Math.round(failedAttempts * w),
      };
    });
    return { attemptSeries: generated, isExplicitSeries: false };
  }, [incident, failedAttempts, windowMinutes]);

  // Only show exact shares when evidence supplies account_distribution; otherwise show observed target names honestly
  const { accountDist, targetedNames } = useMemo(() => {
    if (!incident) return { accountDist: [] as Array<{ name: string; share: number }>, targetedNames: [] as string[] };
    const explicit = incident.evidence?.account_distribution;
    if (Array.isArray(explicit) && explicit.length > 0) {
      return { accountDist: explicit as Array<{ name: string; share: number }>, targetedNames: [] };
    }
    const list =
      (Array.isArray(incident.evidence?.attempted_usernames) && incident.evidence.attempted_usernames.length > 0
        ? incident.evidence.attempted_usernames
        : []) as string[];
    return { accountDist: [], targetedNames: list.map(String) };
  }, [incident]);

  if (loading) {
    return <LoadingState message="Loading incident telemetry and memory context..." />;
  }

  if (!incident) {
    return (
      <div className="py-8 max-w-4xl mx-auto">
        <ErrorState
          title="Incident Record Not Found"
          message={`Incident "${id}" could not be retrieved from the active data store.`}
          onRetry={fetchIncident}
        />
        <div className="text-center mt-4">
          <Link to="/incidents" className="text-zinc-700 hover:underline text-xs inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to incident queue
          </Link>
        </div>
      </div>
    );
  }

  const recalledList = incident.recommendation?.recalled_experiences || [];
  const primaryMemoryMatch = recalledList[0];
  const hasAnalysis = Boolean(incident.analysis);
  const hasRecommendation = Boolean(incident.recommendation);
  const hasResolution = Boolean(incident.resolution);
  const hasPostmortem = Boolean(incident.postmortem);

  const severityPointerLeft =
    incident.severity === 'CRITICAL'
      ? '88%'
      : incident.severity === 'HIGH'
      ? '68%'
      : incident.severity === 'MEDIUM'
      ? '42%'
      : '15%';

  const severityPillClass =
    incident.severity === 'CRITICAL'
      ? 'bg-red-50 text-red-700 border-red-200'
      : incident.severity === 'HIGH'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : incident.severity === 'MEDIUM'
      ? 'bg-blue-50 text-blue-700 border-blue-200'
      : 'bg-zinc-100 text-zinc-700 border-zinc-200';

  const statusPillClass =
    hasResolution || hasPostmortem
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : 'bg-blue-50 text-blue-700 border-blue-200';

  const activeConfidencePct = incident.analysis
    ? Math.round(incident.analysis.confidence * 100)
    : incident.recommendation
    ? Math.round(incident.recommendation.confidence * 100)
    : null;

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto pb-12">
      {/* Top Breadcrumb & Feedback */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <Link
          to="/incidents"
          className="text-xs text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Incidents Queue</span>
        </Link>

        {feedbackMsg && (
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs inline-flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{feedbackMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs inline-flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Top Incident Header & 4-Stage Workflow Stepper */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                {incident.id}
              </span>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">
                {incident.incident_type}
              </span>
              <span className={`text-[11px] font-medium px-2 py-0.5 rounded border ${severityPillClass}`}>
                {formatSeverityLabel(incident.severity)} Severity
              </span>
              <span className={`text-[11px] font-medium px-2 py-0.5 rounded border ${statusPillClass}`}>
                Status: {formatStatusLabel(incident.status)}
              </span>
            </div>

            <h1 className="text-xl font-bold text-zinc-900 tracking-tight">{incident.title}</h1>
            <p className="text-xs text-zinc-500 max-w-2xl leading-relaxed">{incident.description}</p>
          </div>

          {/* 4-Stage Workflow Stepper Controls */}
          <div className="flex flex-wrap items-center gap-1 bg-zinc-50 border border-zinc-200 p-1 rounded-lg shrink-0 self-start">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={actionLoading}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                hasAnalysis
                  ? 'text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100'
                  : 'bg-white text-zinc-900 border border-zinc-200 shadow-xs hover:bg-zinc-50'
              }`}
            >
              {hasAnalysis && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
              <span>1. Analyze Threat</span>
            </button>

            <button
              type="button"
              onClick={handleRecallAndRecommend}
              disabled={actionLoading}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                hasRecommendation
                  ? 'text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100'
                  : hasAnalysis
                  ? 'bg-white text-zinc-900 border border-zinc-200 shadow-xs hover:bg-zinc-50'
                  : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {hasRecommendation && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
              <span>2. Recall &amp; Recommend</span>
            </button>

            <button
              type="button"
              onClick={() => setIsResolutionOpen(true)}
              disabled={actionLoading}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                hasResolution
                  ? 'text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100'
                  : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {hasResolution && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
              <span>3. Resolve Incident</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPostmortemOpen(true)}
              disabled={actionLoading}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                hasPostmortem
                  ? 'text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100'
                  : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {hasPostmortem && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
              <span>4. Post-Mortem &amp; Retain</span>
            </button>
          </div>
        </div>

        {/* Telemetry Metadata Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-zinc-100 text-xs">
          <div className="flex items-center justify-between pr-2">
            <div>
              <span className="text-[11px] text-zinc-500 block">Attacker Source IP</span>
              <span className="font-mono font-semibold text-zinc-900 mt-0.5 block">
                {incident.source || 'N/A'}
              </span>
            </div>
            <Globe className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>

          <div className="flex items-center justify-between pr-2">
            <div>
              <span className="text-[11px] text-zinc-500 block">Target Infrastructure</span>
              <span className="font-mono font-semibold text-zinc-900 mt-0.5 block">
                {incident.target || 'N/A'}
              </span>
            </div>
            <Server className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>

          <div className="flex items-center justify-between pr-2">
            <div>
              <span className="text-[11px] text-zinc-500 block">Detection Timestamp</span>
              <span className="font-medium text-zinc-900 mt-0.5 block tabular-nums">
                {new Date(incident.detected_at).toLocaleString([], {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>
            <Clock className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] text-zinc-500 block">Assigned SOC Analyst</span>
              <span className="font-mono font-semibold text-zinc-900 mt-0.5 block">
                {incident.analyst_assigned || 'soc_lead_analyst'}
              </span>
            </div>
            <UserCheck className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* Investigation Journey */}
      <InvestigationPipelineStepper incident={incident} />

      {/* Main 2-Column Workspace */}
      <div id="section-evidence" className="grid grid-cols-1 lg:grid-cols-2 gap-5 scroll-mt-16">
        {/* LEFT COLUMN: Incident Evidence & Telemetry */}
        <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-900">Incident Evidence &amp; Telemetry</h2>
              <span className="text-[11px] font-mono text-zinc-600 bg-zinc-50 border border-zinc-200 px-2 py-0.5 rounded">
                Log Source: {incident.evidence.log_source || 'Syslog'}
              </span>
            </div>

            {/* Failed Attempts Over Time Chart */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-medium text-zinc-700 block">
                    Failed Attempts Over Time ({windowMinutes} Minutes)
                  </span>
                  {failedAttempts > 0 && !isExplicitSeries && (
                    <span className="text-[10px] text-zinc-400">
                      Cumulative burst curve derived from total ({failedAttempts.toLocaleString()}) in {windowMinutes}m window
                    </span>
                  )}
                </div>
                {failedAttempts > 0 && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-zinc-900 text-white tabular-nums">
                    {failedAttempts.toLocaleString()} attempts · {ratePerMin.toLocaleString()}/min
                  </span>
                )}
              </div>

              <div className="h-44 border border-zinc-200/80 rounded-lg p-2 bg-zinc-50/40">
                {attemptSeries.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={attemptSeries} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="attemptsFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={SOC_COLORS.ink} stopOpacity={0.16} />
                          <stop offset="95%" stopColor={SOC_COLORS.ink} stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={SOC_COLORS.grid} vertical={false} />
                      <XAxis dataKey="time" stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                      <YAxis stroke={SOC_COLORS.axis} fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTooltip unit="attempts" />} />
                      <Area
                        type="monotone"
                        dataKey="attempts"
                        name="Failed Attempts"
                        stroke={SOC_COLORS.ink}
                        fill="url(#attemptsFill)"
                        strokeWidth={1.75}
                        dot={{ r: 3, fill: SOC_COLORS.ink, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmptyFallback message="No failed login count reported in incident evidence." />
                )}
              </div>
            </div>

            {/* Targeted Accounts & Protocol/Method */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="border border-zinc-200 rounded-lg p-3 space-y-2.5">
                <div className="text-xs font-semibold text-zinc-900">
                  {accountDist.length > 0 ? 'Targeted Accounts Distribution' : 'Targeted Accounts Observed'}
                </div>
                {accountDist.length > 0 ? (
                  <div className="space-y-2">
                    {accountDist.map((item) => (
                      <div key={item.name} className="flex items-center gap-2 text-[11px]">
                        <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
                          <div className="h-full bg-zinc-800 rounded-full" style={{ width: `${item.share}%` }} />
                        </div>
                        <span className="font-mono text-zinc-600 w-14 truncate text-right">{item.name}</span>
                        <span className="font-mono text-zinc-500 w-8 text-right tabular-nums">{item.share}%</span>
                      </div>
                    ))}
                  </div>
                ) : targetedNames.length > 0 ? (
                  <div className="space-y-1.5">
                    {targetedNames.map((name) => (
                      <div
                        key={name}
                        className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-zinc-50 border border-zinc-200/80"
                      >
                        <span className="font-mono font-medium text-zinc-800">{name}</span>
                        <span className="text-[10px] text-zinc-500">Observed target</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-zinc-500">No targeted usernames recorded in evidence.</div>
                )}
              </div>

              <div className="border border-zinc-200 rounded-lg p-3 space-y-3">
                <div className="text-xs font-semibold text-zinc-900">Protocol &amp; Method</div>
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-md bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0">
                    <Terminal className="w-3.5 h-3.5 text-zinc-700" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900">
                      {incident.incident_type.toLowerCase().includes('ssh') ? 'Port 22 · SSH' : incident.incident_type}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      {incident.evidence.authentication_method || 'Automated Detection'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <svg className="w-8 h-8 shrink-0 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#E5E7EB" strokeWidth="3.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke={failedAttempts > 0 ? SOC_COLORS.critical : SOC_COLORS.emerald}
                      strokeWidth="3.5"
                      strokeDasharray={failedAttempts > 0 ? '88 88' : '70 88'}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="text-[11px]">
                    <div className="font-semibold text-zinc-900">
                      {failedAttempts > 0 ? '100% Failure Rate' : 'Telemetry Logged'}
                    </div>
                    <div className="text-zinc-500">
                      {failedAttempts > 0
                        ? `${failedAttempts.toLocaleString()} failed / 0 successful`
                        : incident.evidence.time_window || 'Active telemetry stream'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Network Attack Vector */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-zinc-900">Network Attack Vector</div>
              <div className="border border-zinc-200 rounded-lg p-3 bg-zinc-50/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Cloud className="w-4 h-4 text-red-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-zinc-900 truncate">{incident.source || 'External IP'}</div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      {incident.evidence.geo_origin || 'External Source'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center px-2">
                  <span className="text-[11px] font-semibold text-red-600">{incident.incident_type}</span>
                  <div className="w-24 h-0.5 bg-red-300 relative my-1">
                    <span className="absolute -right-1 -top-1 text-red-500 text-[10px]">▸</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <Server className="w-4 h-4 text-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-zinc-900 truncate">{incident.target || 'Target Node'}</div>
                    <div className="text-[11px] text-zinc-500">Protected Infrastructure</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Indicators */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-zinc-900">Indicators</div>
              <div className="flex flex-wrap gap-1.5">
                {incident.indicators.length > 0 ? (
                  incident.indicators.map((ioc, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 bg-zinc-50 border border-zinc-200 text-[11px] font-mono text-zinc-700 rounded"
                    >
                      {ioc}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-zinc-500">No indicators extracted.</span>
                )}
              </div>
            </div>

            {/* Raw Evidence Payload */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-zinc-900">Raw Evidence Payload</div>
              <pre className="p-3 bg-zinc-50 border border-zinc-200 rounded-lg text-[11px] text-zinc-700 font-mono overflow-x-auto max-h-48">
                {JSON.stringify(incident.evidence, null, 2)}
              </pre>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100 text-[11px] text-zinc-500">
            Target: Zero Recurrence · Memory bank isolation enforced
          </div>
        </div>

        {/* RIGHT COLUMN: AI Threat Analysis & Memory Triage */}
        <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900">AI Threat Analysis &amp; Memory Triage</h2>

            {/* Threat Assessment & Severity Matrix */}
            <div className="border border-zinc-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-zinc-900">Threat Assessment &amp; Severity Matrix</div>
                {activeConfidencePct !== null && (
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {activeConfidencePct}% AI Confidence
                  </span>
                )}
              </div>

              <div className="pt-2 space-y-1.5 relative">
                <div className="flex items-center justify-between text-[11px] font-medium text-zinc-800 mb-1">
                  <span>{formatSeverityLabel(incident.severity)} Threat Level</span>
                  {ratePerMin > 0 && (
                    <span className="font-mono text-zinc-600">Rate: {ratePerMin.toLocaleString()} attempts/min</span>
                  )}
                </div>

                <div className="relative">
                  <span
                    className="absolute -top-2 -translate-x-1/2 text-[10px] text-zinc-900"
                    style={{ left: severityPointerLeft }}
                  >
                    ▼
                  </span>
                  <div className="grid grid-cols-4 gap-1 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 rounded-l-full" />
                    <div className="bg-lime-400" />
                    <div className="bg-amber-400" />
                    <div className="bg-red-600 rounded-r-full" />
                  </div>
                </div>

                <div className="flex justify-between text-[10px] text-zinc-500 pt-0.5">
                  <span>Low</span>
                  <span>Medium</span>
                  <span>High</span>
                  <span>Critical</span>
                </div>
              </div>

              {/* Compact 4-tier severity matrix cells */}
              <div className="grid grid-cols-4 gap-1.5 pt-1 text-[10px] text-center">
                {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((tier) => {
                  const isActive = incident.severity === tier;
                  return (
                    <div
                      key={tier}
                      className={`py-1 px-1.5 rounded border font-mono ${
                        isActive
                          ? tier === 'CRITICAL'
                            ? 'bg-red-50 border-red-300 text-red-800 font-bold'
                            : tier === 'HIGH'
                            ? 'bg-amber-50 border-amber-300 text-amber-800 font-bold'
                            : tier === 'MEDIUM'
                            ? 'bg-blue-50 border-blue-300 text-blue-800 font-bold'
                            : 'bg-zinc-100 border-zinc-300 text-zinc-800 font-bold'
                          : 'bg-zinc-50 border-zinc-200/70 text-zinc-400'
                      }`}
                    >
                      {formatSeverityLabel(tier)}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  <AlertTriangle className="w-3 h-3" />
                  {incident.analysis?.classification || incident.incident_type}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">
                  Target: {incident.target || 'Infrastructure'}
                </span>
              </div>
            </div>

            {/* Hindsight Cognitive Memory Scanning & Recall Graph */}
            <div className="border border-zinc-200 rounded-xl p-4 space-y-4">
              <div className="text-xs font-semibold text-zinc-900">Hindsight Cognitive Memory Scanning</div>

              {recalledList.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="text-[11px] text-zinc-500">
                    Recall relationship graph from <code className="font-mono text-zinc-700">sentinel-incident-memory</code>:
                  </div>
                  <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-2">
                    {recalledList.map((exp, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-semibold px-2 py-1 rounded bg-white border border-zinc-200 text-zinc-800 shrink-0">
                          {incident.id}
                        </span>
                        <div className="flex-1 flex items-center gap-1 min-w-0">
                          <div className="h-px flex-1 bg-violet-300" />
                          <span className="px-1.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-violet-700 font-mono text-[10px] font-semibold shrink-0">
                            {Math.round(exp.similarity_score * 100)}% Match
                          </span>
                          <ArrowRight className="w-3 h-3 text-violet-500 shrink-0" />
                        </div>
                        <a
                          href="#section-memory"
                          className="font-mono font-semibold px-2 py-1 rounded bg-violet-50 border border-violet-200 text-violet-800 hover:bg-violet-100 shrink-0"
                        >
                          {exp.source_incident_id}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-2">
                  <svg viewBox="0 0 240 130" className="w-56 h-28 overflow-visible">
                    <path d="M 20 115 A 100 100 0 0 1 220 115" fill="none" stroke="#E5E7EB" strokeWidth="1" />
                    <path d="M 45 115 A 75 75 0 0 1 195 115" fill="none" stroke="#E5E7EB" strokeWidth="1" />
                    <path d="M 70 115 A 50 50 0 0 1 170 115" fill="none" stroke="#E5E7EB" strokeWidth="1" />
                    <path d="M 95 115 A 25 25 0 0 1 145 115" fill="none" stroke="#E5E7EB" strokeWidth="1" />
                    <line x1="20" y1="115" x2="220" y2="115" stroke="#E5E7EB" strokeWidth="1" />
                    <line x1="120" y1="115" x2="120" y2="15" stroke="#F3F4F6" strokeWidth="1" />
                    <line x1="120" y1="115" x2="185" y2="45" stroke="#9CA3AF" strokeWidth="1.5" />
                    <circle cx="155" cy="70" r="3" fill="#71717A" />
                    <circle cx="88" cy="60" r="2.5" fill="#A1A1AA" />
                    <circle cx="172" cy="88" r="2.5" fill="#A1A1AA" />
                    <circle cx="120" cy="115" r="3.5" fill="#18181B" />
                  </svg>
                  <div className="font-mono text-[11px] text-zinc-500 mt-1">sentinel-incident-memory</div>
                  <div className="text-xs font-medium text-zinc-700 mt-1">
                    {actionLoading ? 'Querying Hindsight Memory Bank...' : 'Ready to Scan Retained Experience Capsules'}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-xs">
                <div className="flex items-start gap-2">
                  <HelpCircle className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-medium text-zinc-900">
                      {recalledList.length} Direct {recalledList.length === 1 ? 'Match' : 'Matches'} for Pattern
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono">
                      [{incident.source || 'Source'} → {incident.target || 'Target'}]
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRecallAndRecommend}
                disabled={actionLoading}
                className="w-full py-2 px-4 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{actionLoading ? 'Recalling Memory...' : 'Recall & Recommend'}</span>
              </button>
            </div>

            {/* Automated Response Workflow */}
            <div className="border border-zinc-200 rounded-xl p-4 space-y-3">
              <div className="text-xs font-semibold text-zinc-900">Automated Response Workflow</div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div
                  className={`px-2.5 py-1.5 rounded-md border font-medium text-center flex-1 inline-flex items-center justify-center gap-1 ${
                    recalledList.length > 0
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-800'
                  }`}
                >
                  <Brain className="w-3 h-3 shrink-0" />
                  <span>Hindsight</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500">
                  {recalledList.length > 0 ? 'Done' : 'Pending'}
                </span>
                <div
                  className={`px-2.5 py-1.5 rounded-md border font-medium text-center flex-1 ${
                    hasRecommendation
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-800'
                  }`}
                >
                  LLM Synthesis
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500">
                  {hasRecommendation ? 'Done' : 'Pending'}
                </span>
                <div
                  className={`px-2.5 py-1.5 rounded-md border font-medium text-center flex-1 ${
                    hasRecommendation
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-800'
                  }`}
                >
                  Recommended Fix
                </div>
              </div>

              <button
                type="button"
                onClick={handleSynthesizeWorkflow}
                disabled={actionLoading}
                className="w-full py-2 px-4 bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-200 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-zinc-600" />
                <span>Synthesize Recommendation</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed AI Analysis Output (when run) */}
      {incident.analysis && (
        <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-zinc-900">AI Threat Analysis Findings</h2>
            </div>
            <span className="text-[11px] font-mono font-semibold text-emerald-700 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
              {(incident.analysis.confidence * 100).toFixed(0)}% Confidence
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-3">
              <div>
                <span className="text-zinc-500 font-semibold block mb-1">Threat Classification:</span>
                <span className="px-2.5 py-1 rounded bg-zinc-50 border border-zinc-200 font-mono font-semibold text-zinc-900 inline-block">
                  {incident.analysis.classification}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 font-semibold block mb-1">Investigation Summary:</span>
                <p className="text-zinc-700 leading-relaxed bg-zinc-50 p-3 rounded-lg border border-zinc-200">
                  {incident.analysis.investigation_summary}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {incident.analysis.suspected_root_cause && (
                <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200 text-amber-900">
                  <div className="flex items-center gap-1.5 font-semibold mb-1 text-amber-800">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Suspected Root Cause:</span>
                  </div>
                  <p className="leading-relaxed text-[11px]">{incident.analysis.suspected_root_cause}</p>
                </div>
              )}

              {incident.analysis.tactics && incident.analysis.tactics.length > 0 && (
                <div>
                  <span className="text-zinc-500 font-semibold block mb-1">MITRE ATT&amp;CK Tactics:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {incident.analysis.tactics.map((t, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-700 rounded font-mono text-[11px]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hindsight Memory Recall Section */}
      <div id="section-memory" className="space-y-4 scroll-mt-16">
        <HindsightExplanationCard match={primaryMemoryMatch} incident={incident} />
        {recalledList.length > 0 && (
          <div className="space-y-4">
            {recalledList.map((exp, idx) => (
              <MemoryMatchCard key={idx} match={exp} />
            ))}
          </div>
        )}
      </div>

      {/* Memory Comparison View */}
      {primaryMemoryMatch && (
        <div id="section-comparison" className="scroll-mt-16">
          <MemoryComparisonView currentIncident={incident} matchedExperience={primaryMemoryMatch} />
        </div>
      )}

      {/* Adaptive Recommendation & Interactive Action Controls */}
      {incident.recommendation && (
        <div id="section-recommendation" className="scroll-mt-16">
          <RecommendationSection
            recommendation={incident.recommendation}
            onUpdateActionStatus={handleUpdateAction}
          />
        </div>
      )}

      {/* Recorded Resolution & Post-Mortem */}
      {(incident.resolution || incident.postmortem) && (
        <div id="section-resolution" className="grid grid-cols-1 md:grid-cols-2 gap-5 scroll-mt-16">
          {incident.resolution && (
            <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3 text-xs shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Recorded Resolution Details</span>
                </div>
                <span className="font-mono text-[11px] text-zinc-500">
                  Resolved by: {incident.resolution.resolved_by}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block font-semibold mb-1">Actions Executed:</span>
                <ul className="space-y-1 text-zinc-700">
                  {incident.resolution.actions_taken.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-zinc-100">
                <span className="text-zinc-500 block font-semibold mb-0.5">Final Outcome:</span>
                <p className="text-zinc-900 font-medium">{incident.resolution.outcome}</p>
              </div>
            </div>
          )}

          {incident.postmortem && (
            <div
              id="section-learning"
              className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3 text-xs scroll-mt-16 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-2 text-violet-700 font-semibold">
                  <FileText className="w-4 h-4 text-violet-600" />
                  <span>Retained Post-Mortem Capsule</span>
                </div>
                <span className="font-mono text-[10px] text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200 font-bold">
                  HINDSIGHT RETAINED
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block font-semibold mb-0.5">Discovered Root Cause:</span>
                <p className="text-zinc-700">{incident.postmortem.root_cause}</p>
              </div>
              <div>
                <span className="text-violet-700 block font-semibold mb-0.5">Lessons Learned:</span>
                <p className="text-zinc-800 leading-relaxed bg-violet-50/50 p-2.5 rounded border border-violet-200">
                  {incident.postmortem.lessons_learned}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <ResolutionModal
        isOpen={isResolutionOpen}
        onClose={() => setIsResolutionOpen(false)}
        onSubmit={handleResolutionSubmit}
        incidentId={incident.id}
        defaultActions={
          incident.recommendation?.recommended_actions || [
            'Applied edge firewall DROP rule for attacker IP',
            'Audited sshd_config and enforced PasswordAuthentication no',
            'Restarted sshd service',
          ]
        }
      />

      <PostmortemModal
        isOpen={isPostmortemOpen}
        onClose={() => setIsPostmortemOpen(false)}
        onSubmit={handlePostmortemSubmit}
        incidentId={incident.id}
        incidentTitle={incident.title}
      />
    </div>
  );
};

export default IncidentDetailPage;

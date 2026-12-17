import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api';
import { SeverityDot, StatusDot } from '../components/common/StatusLabels';

interface StructuredSuggestion {
  title: string;
  recommendation: string;
  avoid?: string;
}

function parseReflectSuggestions(rawList: string[], projectName: string): StructuredSuggestion[] {
  const joined = rawList.join(' ').replace(/#{1,6}\s*/g, '').replace(/\*\*/g, '').trim();
  if (!joined || joined.toLowerCase().includes('no recurring patterns')) {
    return [
      {
        title: `Baseline Monitoring Active for ${projectName}`,
        recommendation: 'Resolve open incidents with post-mortems to populate Hindsight pattern insights.',
      },
    ];
  }

  // Split numbered or pipe-separated chunks into at most 3 structured cards
  const parts = joined
    .split(/(?:\s*\|\s*|\s+(?=\d+\.\s+[A-Z]))/)
    .map((s) => s.replace(/^\d+\.\s*/, '').trim())
    .filter((s) => s.length > 15)
    .slice(0, 3);

  return parts.map((chunk, idx) => {
    const sentences = chunk.split(/(?<=[.!?])\s+/);
    const title = sentences[0]?.slice(0, 72) || `Pattern Insight #${idx + 1}`;
    const rest = sentences.slice(1).join(' ').trim() || chunk;
    const avoidMatch = rest.match(/avoid[:\s]+([^.]+)/i);
    return {
      title,
      recommendation: rest.slice(0, 160),
      avoid: avoidMatch ? avoidMatch[1].trim() : undefined,
    };
  });
}

export const ProjectDashboardPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [dashboard, setDashboard] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [onboardQ, setOnboardQ] = useState('');
  const [onboardAnswer, setOnboardAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const [resolveTargetId, setResolveTargetId] = useState<string | null>(null);
  const [rootCause, setRootCause] = useState('');
  const [whatWorked, setWhatWorked] = useState('');
  const [whatFailed, setWhatFailed] = useState('');
  const [savingResolve, setSavingResolve] = useState(false);

  const [overrideTarget, setOverrideTarget] = useState<{ incidentId: string } | null>(null);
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

  const structuredSuggestions = useMemo(
    () => parseReflectSuggestions(suggestions, dashboard?.project?.name || 'Project'),
    [suggestions, dashboard?.project?.name]
  );

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveTargetId || !rootCause.trim()) return;
    setSavingResolve(true);
    try {
      await api.resolveIncident(resolveTargetId, {
        actions_taken: [whatWorked.trim() || 'Applied verified manual fix'],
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
      const apiBase = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
      await fetch(`${apiBase}/api/incidents/${overrideTarget.incidentId}/override`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor: 'security_lead',
          reason: overrideReason.trim(),
          add_to_allowlist: allowlistPath.trim() || null,
        }),
      });
      setOverrideTarget(null);
      setOverrideReason('');
      setAllowlistPath('');
      await loadData();
    } finally {
      setSavingOverride(false);
    }
  };

  const askQuestion = async (q: string) => {
    if (!projectId || !q.trim()) return;
    setOnboardQ(q);
    setAsking(true);
    try {
      const res = await api.askOnboarding(projectId, q.trim());
      setOnboardAnswer(res.answer);
    } finally {
      setAsking(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="h-12 w-64 bg-[#EFEFEA] rounded animate-pulse" />
        <div className="h-28 bg-white border border-[#E5E5E0] rounded-lg animate-pulse" />
        <div className="grid grid-cols-2 gap-6">
          <div className="h-64 bg-white border border-[#E5E5E0] rounded-lg animate-pulse" />
          <div className="h-64 bg-white border border-[#E5E5E0] rounded-lg animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="max-w-4xl mx-auto p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#D9381E]">
        {error || 'Project dashboard unavailable'}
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
  } = dashboard;

  const quickPrompts = [
    'What breaks most often?',
    'What is the token rotation grace window?',
    'How is SSH restricted?',
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6 max-w-6xl mx-auto pb-12"
    >
      {/* Header */}
      <div className="space-y-1.5">
        <Link to="/dashboard" className="text-xs font-medium text-[#666662] hover:text-[#141413]">
          ← Global Overview
        </Link>
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-2xl font-semibold text-[#141413] tracking-tight">{project.name}</h1>
          <span className="font-mono text-xs text-[#666662]">
            {project.repo_name} · bank: project-{project.slug}
          </span>
        </div>
        <p className="text-sm text-[#666662]">{project.description}</p>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E0]">
        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Security Health</div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-semibold text-[#141413] font-mono tabular-nums">{security_health_score}/100</span>
            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#F0FDF4] text-[#16A34A]">+12%</span>
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Blocked Leaks</div>
          <div className="text-2xl font-semibold text-[#141413] mt-2 font-mono tabular-nums">{blocked_leaks_count ?? 0}</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Avg. Time to Diagnose</div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-semibold text-[#141413] font-mono tabular-nums">{avg_mttd_seconds}s</span>
            {avg_mttd_seconds > 0 && (
              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#F0FDF4] text-[#16A34A]">-87% faster</span>
            )}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Learned Patterns</div>
          <div className="text-2xl font-semibold text-[#141413] mt-2 font-mono tabular-nums">{memory_patterns_count ?? 0}</div>
        </div>
      </div>

      {/* 2-Column High-Clarity Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E5E0] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#141413]">Security Rate Trend</h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F0FDF4] text-[#16A34A]">
              {security_health_score}/100 · Optimal
            </span>
          </div>
          <div className="h-56">
            {security_rate_trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={security_rate_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E0" />
                  <XAxis dataKey="date" stroke="#666662" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#666662" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E5E0', color: '#141413', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="score" name="Security Score" stroke="#16A34A" fill="#DCFCE7" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#666662]">No security history yet.</div>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E5E5E0] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#141413]">Downfall &amp; MTTD Trend</h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#EFEFEA] text-[#141413]">
              {avg_mttd_seconds}s avg
            </span>
          </div>
          <div className="h-56">
            {downfall_trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={downfall_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E0" />
                  <XAxis dataKey="date" stroke="#666662" fontSize={11} />
                  <YAxis stroke="#666662" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E5E0', color: '#141413', fontSize: '12px' }} />
                  <Bar dataKey="incidents" name="Incidents" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
                  <Line type="monotone" dataKey="mttd_seconds" name="MTTD (s)" stroke="#141413" strokeWidth={2} dot={{ r: 3, fill: '#141413' }} />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#666662]">No MTTD trend data yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Previous Mistakes & Post-Mortem Ledger */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5E5E0] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#141413]">Previous Mistakes &amp; Post-Mortem Ledger</h2>
          <span className="font-mono text-xs text-[#666662] tabular-nums">
            Open: {open_incidents} · Resolved: {resolved_incidents}
          </span>
        </div>
        {recent_incidents.length === 0 ? (
          <div className="p-6 text-xs text-[#666662]">No incidents recorded for this project yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E0] bg-[#F7F7F5] text-[#666662] font-medium">
                  <th className="py-2.5 px-5">Tier</th>
                  <th className="py-2.5 px-5">Incident &amp; Root Cause</th>
                  <th className="py-2.5 px-5">Status</th>
                  <th className="py-2.5 px-5">Count</th>
                  <th className="py-2.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0]">
                {recent_incidents.map((inc: any) => (
                  <tr key={inc.id} className="hover:bg-[#F7F7F5]/60">
                    <td className="py-3 px-5"><SeverityDot severity={inc.tier} /></td>
                    <td className="py-3 px-5 max-w-lg">
                      <Link to={`/incidents/${inc.id}`} className="font-medium text-[#141413] hover:underline">
                        {inc.title}
                      </Link>
                      {inc.postmortem && (
                        <div className="text-[#666662] mt-1 space-y-0.5">
                          <div>Root cause: <span className="text-[#141413]">{inc.postmortem.root_cause}</span></div>
                          {inc.postmortem.what_did_not_work && (
                            <div className="text-[#D97706]">Avoid: {inc.postmortem.what_did_not_work}</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-5"><StatusDot status={inc.status} /></td>
                    <td className="py-3 px-5 font-mono text-[#666662] tabular-nums">{inc.occurrence_count || 1}x</td>
                    <td className="py-3 px-5 text-right space-x-2 whitespace-nowrap">
                      {inc.status !== 'POSTMORTEM_COMPLETE' && (
                        <button
                          onClick={() => setResolveTargetId(inc.id)}
                          className="px-2.5 py-1 rounded bg-[#141413] hover:bg-[#2B2B29] text-white font-medium"
                        >
                          Resolve &amp; Save
                        </button>
                      )}
                      {inc.status !== 'OVERRIDDEN' && (
                        <button
                          onClick={() => setOverrideTarget({ incidentId: inc.id })}
                          className="px-2.5 py-1 rounded border border-[#E5E5E0] bg-white hover:bg-[#EFEFEA] text-[#141413] font-medium"
                        >
                          Rollback
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom 2-Column Split: Smart Suggestion Box + New-Hire Onboarding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#141413]">Smart Suggestion Box</h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F5F3FF] text-[#6D28D9]">Hindsight Reflect</span>
          </div>
          <div className="space-y-2.5">
            {structuredSuggestions.map((item, idx) => (
              <div key={idx} className="p-3.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] space-y-1">
                <div className="text-xs font-semibold text-[#141413]">{item.title}</div>
                <div className="text-xs text-[#666662] leading-relaxed">{item.recommendation}</div>
                {item.avoid && (
                  <div className="text-[11px] text-[#D97706] font-medium">Avoid: {item.avoid}</div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#141413]">New-Hire Onboarding Panel</h2>
            <p className="text-xs text-[#666662] mt-0.5">
              Queries <code className="text-[#141413]">kb-{project.slug}</code> and <code className="text-[#141413]">project-{project.slug}</code>.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askQuestion(prompt)}
                className="px-2.5 py-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] hover:bg-[#EFEFEA] text-[11px] text-[#141413] transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(onboardQ);
            }}
            className="flex gap-2"
          >
            <input
              aria-label="Onboarding question"
              type="text"
              value={onboardQ}
              onChange={(e) => setOnboardQ(e.target.value)}
              placeholder={`Ask about ${project.name}...`}
              className="flex-1 h-9 px-3 rounded-md border border-[#E5E5E0] bg-white text-xs text-[#141413]"
            />
            <button
              type="submit"
              disabled={asking}
              className="h-9 px-4 rounded-md bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium"
            >
              {asking ? 'Asking...' : 'Ask'}
            </button>
          </form>

          {onboardAnswer && (
            <div className="p-3.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] text-xs text-[#141413] leading-relaxed">
              {onboardAnswer}
            </div>
          )}
        </div>
      </div>

      {/* Resolve Modal */}
      {resolveTargetId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleResolveSubmit} className="bg-white border border-[#E5E5E0] rounded-lg p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#141413]">Mark Resolved &amp; Save Lesson ({resolveTargetId})</h3>
              <button type="button" aria-label="Close" onClick={() => setResolveTargetId(null)} className="text-[#666662] hover:text-[#141413]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">Root Cause</label>
              <input required value={rootCause} onChange={(e) => setRootCause(e.target.value)} className="w-full h-9 px-3 rounded-md border border-[#E5E5E0] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">What Worked</label>
              <input required value={whatWorked} onChange={(e) => setWhatWorked(e.target.value)} className="w-full h-9 px-3 rounded-md border border-[#E5E5E0] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">What Did Not Work</label>
              <input value={whatFailed} onChange={(e) => setWhatFailed(e.target.value)} className="w-full h-9 px-3 rounded-md border border-[#E5E5E0] text-xs" />
            </div>
            <button type="submit" disabled={savingResolve} className="w-full h-9 rounded-md bg-[#141413] text-white text-xs font-medium">
              {savingResolve ? 'Saving...' : 'Save Lesson to Hindsight'}
            </button>
          </form>
        </div>
      )}

      {/* Override Modal */}
      {overrideTarget && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleOverrideSubmit} className="bg-white border border-[#E5E5E0] rounded-lg p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#141413]">Security Lead Rollback ({overrideTarget.incidentId})</h3>
              <button type="button" aria-label="Close" onClick={() => setOverrideTarget(null)} className="text-[#666662] hover:text-[#141413]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">Reason</label>
              <input required value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} className="w-full h-9 px-3 rounded-md border border-[#E5E5E0] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">Add to Allowlist (Optional)</label>
              <input value={allowlistPath} onChange={(e) => setAllowlistPath(e.target.value)} placeholder="e.g. tests/fixtures/auth.json" className="w-full h-9 px-3 rounded-md border border-[#E5E5E0] text-xs" />
            </div>
            <button type="submit" disabled={savingOverride} className="w-full h-9 rounded-md bg-[#141413] text-white text-xs font-medium">
              {savingOverride ? 'Applying...' : 'Confirm Rollback & Teach Hindsight'}
            </button>
          </form>
        </div>
      )}
    </motion.div>
  );
};

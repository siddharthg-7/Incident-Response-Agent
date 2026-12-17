import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  Brain,
  Sparkles,
  RotateCcw,
  BookOpen,
  Send,
  CheckCircle2,
  X,
} from 'lucide-react';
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
  Legend,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api';

export const ProjectDashboardPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [dashboard, setDashboard] = useState<any>(null);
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
      await fetch(`${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/api/incidents/${overrideTarget.incidentId}/override`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audit_log_id: overrideTarget.auditLogId,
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

  const handleAskOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !onboardQ.trim()) return;
    setAsking(true);
    try {
      const res = await api.askOnboarding(projectId, onboardQ.trim());
      setOnboardAnswer(res.answer);
    } finally {
      setAsking(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-400">Loading project dashboard...</div>;
  }
  if (error || !dashboard) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="p-4 rounded-xl bg-red-950/50 border border-red-800/60 text-sm text-red-200">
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
  } = dashboard;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white">{project.name}</h1>
            <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-700/50">
              bankId: project-{project.slug}
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Repo: <code className="text-slate-300">{project.repo_name}</code> — {project.description}
          </p>
        </div>
        <Link to="/dashboard" className="text-xs font-mono text-emerald-400 hover:underline">
          ← Global Overview
        </Link>
      </div>

      {/* Module 1: Top KPI Row (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-xl p-5 hover:border-white/20 transition-colors duration-150">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Security Health Score</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-semibold text-white mt-2 tabular-nums">{security_health_score}/100</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-5 hover:border-white/20 transition-colors duration-150">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Blocked Leaks / Contained</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-semibold text-white mt-2 tabular-nums">{blocked_leaks_count ?? 0}</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-5 hover:border-white/20 transition-colors duration-150">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Avg. Time to Diagnose</span>
            <Clock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-semibold text-white mt-2 tabular-nums">{avg_mttd_seconds}s</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-5 hover:border-white/20 transition-colors duration-150">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Learned Memory Patterns</span>
            <Brain className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-semibold text-white mt-2 tabular-nums">{memory_patterns_count ?? 0}</div>
        </div>
      </div>

      {/* Module 2: Dual Charts (Security Rate Trend + Downfall & MTTD Trend) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111118] border border-white/10 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Security Rate Trend</h2>
          <div className="h-56">
            {security_rate_trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={security_rate_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0A0A0F', borderColor: '#334155', color: '#fff' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                  <Area type="monotone" dataKey="score" name="Security Score" stroke="#10b981" fill="#10b98133" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No security score history yet.</div>
            )}
          </div>
        </div>

        <div className="bg-[#111118] border border-white/10 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Downfall &amp; MTTD Trend</h2>
          <div className="h-56">
            {downfall_trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={downfall_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0A0A0F', borderColor: '#334155', color: '#fff' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                  <Bar dataKey="incidents" name="Incidents" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="mttd_seconds" name="Avg MTTD (s)" stroke="#10b981" strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No incident trend data yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Module 3: Previous Mistakes & Post-Mortem Ledger */}
      <div className="bg-[#111118] border border-white/10 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Previous Mistakes &amp; Post-Mortem Ledger</h2>
          <span className="text-xs font-mono text-slate-400">
            Open: {open_incidents} | Resolved: {resolved_incidents}
          </span>
        </div>
        {recent_incidents.length === 0 ? (
          <p className="text-xs text-slate-400">No incidents recorded for this project yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-white/10 font-mono uppercase">
                <tr>
                  <th className="py-2 pr-3">Tier</th>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2 pr-3">Redacted Summary</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Count</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {recent_incidents.map((inc: any) => (
                  <tr key={inc.id}>
                    <td className="py-3 pr-3 font-mono font-bold text-amber-300">{inc.tier}</td>
                    <td className="py-3 pr-3 font-mono text-slate-400">{inc.source || 'webhook'}</td>
                    <td className="py-3 pr-3 max-w-md">
                      <Link to={`/incidents/${inc.id}`} className="font-semibold text-white hover:underline">
                        {inc.title}
                      </Link>
                      {inc.postmortem && (
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Root cause: {inc.postmortem.root_cause}
                          {inc.postmortem.what_did_not_work && (
                            <span className="text-amber-300"> | Failed: {inc.postmortem.what_did_not_work}</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-mono">{inc.status}</td>
                    <td className="py-3 pr-3 font-mono">{inc.occurrence_count || 1}x</td>
                    <td className="py-3 flex flex-wrap gap-2">
                      {inc.status !== 'POSTMORTEM_COMPLETE' && (
                        <button
                          onClick={() => setResolveTargetId(inc.id)}
                          className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Mark Resolved &amp; Save Lesson
                        </button>
                      )}
                      {inc.status !== 'OVERRIDDEN' && (
                        <button
                          onClick={() => setOverrideTarget({ incidentId: inc.id })}
                          className="px-2.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" /> Override / Rollback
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

      {/* Module 4 & 5: Smart Suggestion Box (Reflect) + New-Hire Onboarding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#12161F] border border-white/10 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">Smart Suggestion Box</h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-300">
            {suggestions.slice(0, 3).map((s, idx) => (
              <li key={idx} className="p-2.5 rounded-lg bg-[#0A0A0F] border border-white/10">
                {s}
              </li>
            ))}
          </ul>
          {audit_logs.length > 0 && (
            <div className="pt-2 border-t border-white/10 text-[11px] text-slate-400">
              Latest Audit Entry: <span className="font-mono text-emerald-300">{audit_logs[0].action_type}</span> on {audit_logs[0].target} ({audit_logs[0].status})
            </div>
          )}
        </div>

        <div className="bg-[#111118] border border-white/10 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">New-Hire Onboarding Panel</h2>
          </div>
          <p className="text-xs text-slate-400">
            Queries both <code className="text-slate-300">kb-{project.slug}</code> and <code className="text-slate-300">project-{project.slug}</code>.
          </p>
          <form onSubmit={handleAskOnboard} className="space-y-2">
            <label htmlFor="onboard-question" className="block text-xs font-medium text-slate-300">
              Ask about architecture or past incidents
            </label>
            <div className="flex gap-2">
              <input
                id="onboard-question"
                type="text"
                value={onboardQ}
                onChange={(e) => setOnboardQ(e.target.value)}
                placeholder={`What breaks most often in ${project.name} and what should I avoid?`}
                className="flex-1 px-3 py-2 rounded-lg bg-[#0A0A0F] border border-white/15 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              />
              <button
                type="submit"
                disabled={asking}
                className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <Send className="w-3.5 h-3.5" /> {asking ? 'Asking...' : 'Ask'}
              </button>
            </div>
          </form>
          {onboardAnswer && (
            <div className="p-3 rounded-lg bg-[#0A0A0F] border border-white/10 text-xs text-slate-200">
              {onboardAnswer}
            </div>
          )}
        </div>
      </div>

      {/* Resolve & Save Lesson Modal */}
      {resolveTargetId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-label="Mark Resolved and Save Lesson">
          <form onSubmit={handleResolveSubmit} className="bg-[#12161F] border border-white/15 rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Mark Resolved &amp; Save Lesson ({resolveTargetId})</h3>
              <button type="button" aria-label="Close modal" onClick={() => setResolveTargetId(null)} className="p-1 rounded text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="resolve-root-cause" className="block text-xs font-medium text-slate-300 mb-1">Root Cause</label>
              <input
                id="resolve-root-cause"
                required
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="e.g. Hardcoded Stripe key in checkout_worker.py"
                className="w-full px-3 py-2 rounded-lg bg-[#0A0A0F] border border-white/15 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              />
            </div>
            <div>
              <label htmlFor="resolve-what-worked" className="block text-xs font-medium text-slate-300 mb-1">What Worked</label>
              <input
                id="resolve-what-worked"
                required
                value={whatWorked}
                onChange={(e) => setWhatWorked(e.target.value)}
                placeholder="e.g. Moved key to env vault & rotated token"
                className="w-full px-3 py-2 rounded-lg bg-[#0A0A0F] border border-white/15 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              />
            </div>
            <div>
              <label htmlFor="resolve-what-failed" className="block text-xs font-medium text-slate-300 mb-1">What Did Not Work (Optional)</label>
              <input
                id="resolve-what-failed"
                value={whatFailed}
                onChange={(e) => setWhatFailed(e.target.value)}
                placeholder="e.g. Restarting pods did not fix it"
                className="w-full px-3 py-2 rounded-lg bg-[#0A0A0F] border border-white/15 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              />
            </div>
            <button
              type="submit"
              disabled={savingResolve}
              className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              {savingResolve ? 'Saving to Hindsight...' : 'Save Lesson to Hindsight'}
            </button>
          </form>
        </div>
      )}

      {/* Override Modal */}
      {overrideTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-label="Security Lead Override">
          <form onSubmit={handleOverrideSubmit} className="bg-[#12161F] border border-white/15 rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Security Lead Override ({overrideTarget.incidentId})</h3>
              <button type="button" aria-label="Close modal" onClick={() => setOverrideTarget(null)} className="p-1 rounded text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="override-reason" className="block text-xs font-medium text-slate-300 mb-1">Override Reason</label>
              <input
                id="override-reason"
                required
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="e.g. False positive mock JWT in tests/fixtures/auth.json"
                className="w-full px-3 py-2 rounded-lg bg-[#0A0A0F] border border-white/15 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              />
            </div>
            <div>
              <label htmlFor="override-allowlist" className="block text-xs font-medium text-slate-300 mb-1">Allowlist Pattern (Optional)</label>
              <input
                id="override-allowlist"
                value={allowlistPath}
                onChange={(e) => setAllowlistPath(e.target.value)}
                placeholder="e.g. tests/fixtures/auth.json"
                className="w-full px-3 py-2 rounded-lg bg-[#0A0A0F] border border-white/15 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              />
            </div>
            <button
              type="submit"
              disabled={savingOverride}
              className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {savingOverride ? 'Applying Override...' : 'Confirm Override & Teach Hindsight'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

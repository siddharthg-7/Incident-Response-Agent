import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Globe, Server, Clock, UserCheck, ChevronDown, ChevronRight, ArrowRight, Check } from 'lucide-react';
import { LoadingScreen } from '../components/common';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api';
import { Incident, ActionStatus, IncidentStatus } from '../types';
import { SeverityDot, StatusDot } from '../components/common/StatusLabels';
import { ResolutionModal } from '../components/incidents/ResolutionModal';
import { PostmortemModal } from '../components/incidents/PostmortemModal';

export const IncidentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [rawOpen, setRawOpen] = useState(false);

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
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleAnalyze = async () => {
    if (!incident) return;
    setActionLoading(true);
    try {
      const updated = await api.analyzeIncident(incident.id);
      setIncident(updated);
      showNotification('Threat analysis completed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRecallAndRecommend = async () => {
    if (!incident) return;
    setActionLoading(true);
    try {
      const updated = await api.getRecommendation(incident.id);
      setIncident(updated);
      showNotification('Hindsight memory recalled and recommendation synthesized.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateAction = async (actionId: string, newStatus: ActionStatus) => {
    if (!incident) return;
    const updated = await api.updateActionStatus(incident.id, actionId, newStatus);
    setIncident(updated);
    showNotification(`Action ${actionId} updated.`);
  };

  const handleResolveSubmit = async (payload: { actions_taken: string[]; outcome: string; notes: string }) => {
    if (!incident) return;
    setActionLoading(true);
    try {
      const updated = await api.resolveIncident(incident.id, { ...payload, status: 'RESOLVED' as IncidentStatus });
      setIncident(updated);
      setIsResolutionOpen(false);
      showNotification('Incident resolved.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePostmortemSubmit = async (payload: {
    what_happened: string;
    root_cause: string;
    what_was_done: string;
    what_worked: string;
    what_did_not_work: string;
    final_outcome: string;
    lessons_learned: string;
  }) => {
    if (!incident) return;
    setActionLoading(true);
    try {
      const updated = await api.createPostmortem(incident.id, payload);
      setIncident(updated);
      setIsPostmortemOpen(false);
      showNotification('Post-mortem retained into Hindsight memory.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <LoadingScreen
        message="Loading incident investigation"
        subtitle="Fetching redacted telemetry, attack vector, and Hindsight recall matches"
      />
    );
  }

  if (!incident) {
    return (
      <div className="max-w-4xl mx-auto bg-white border border-[#E5E5E0] rounded-lg p-6 text-xs text-[#666662]">
        Incident not found. <Link to="/incidents" className="text-[#141413] underline">Back to queue</Link>
      </div>
    );
  }

  const attemptsTotal = Number((incident.evidence as any)?.failed_attempts || 8600);
  const spikeSeries = [
    { min: '0m', attempts: Math.round(attemptsTotal * 0.04) },
    { min: '2m', attempts: Math.round(attemptsTotal * 0.11) },
    { min: '4m', attempts: Math.round(attemptsTotal * 0.18) },
    { min: '6m', attempts: Math.round(attemptsTotal * 0.29) },
    { min: '8m', attempts: Math.round(attemptsTotal * 0.24) },
    { min: '10m', attempts: Math.round(attemptsTotal * 0.14) },
  ];

  const accountDist = [
    { name: 'root', pct: 65 },
    { name: 'admin', pct: 24 },
    { name: 'user', pct: 7 },
    { name: 'other', pct: 4 },
  ];

  const ringData = [
    { name: 'Failed', value: 100 },
    { name: 'Allowed', value: 0 },
  ];

  const stepIndex =
    incident.status === 'POSTMORTEM_COMPLETE'
      ? 4
      : incident.status === 'RESOLVED'
      ? 3
      : incident.status === 'RECOMMENDATION_READY'
      ? 2
      : incident.status === 'ANALYZED'
      ? 1
      : 0;

  const steps = ['1. Analyze Threat', '2. Recall & Recommend', '3. Resolve Incident', '4. Post-Mortem & Retain'];
  const severityPct =
    incident.severity === 'CRITICAL' ? 92 : incident.severity === 'HIGH' ? 76 : incident.severity === 'MEDIUM' ? 48 : 22;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6 max-w-6xl mx-auto pb-12"
    >
      {/* Header */}
      <div className="space-y-2">
        <Link to="/incidents" className="text-xs font-medium text-[#666662] hover:text-[#141413]">
          ← Back to Incidents Queue
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#EFEFEA] text-[#141413] font-medium">
              {incident.id}
            </span>
            <h1 className="text-xl font-semibold text-[#141413]">{incident.title}</h1>
          </div>
          <div className="flex items-center gap-4">
            <SeverityDot severity={incident.severity} />
            <StatusDot status={incident.status} />
          </div>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-medium text-[#16A34A]">
          {feedbackMsg}
        </div>
      )}

      {/* Clean 4-Step Horizontal Progress Bar */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E5E0]">
        {steps.map((label, idx) => {
          const done = stepIndex > idx;
          const active = stepIndex === idx;
          return (
            <div key={label} className={`px-4 py-3 flex items-center gap-2 text-xs ${active ? 'bg-[#EFEFEA] font-semibold text-[#141413]' : done ? 'text-[#16A34A] font-medium' : 'text-[#666662]'}`}>
              {done ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-[#141413]' : 'bg-[#C8C8C2]'}`} />}
              <span>{label}</span>
            </div>
          );
        })}
      </div>

      {/* 4-Column Metadata Bar */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E0] text-xs">
        <div className="p-4 flex items-center gap-2.5">
          <Globe className="w-4 h-4 text-[#666662]" strokeWidth={1.5} />
          <div>
            <div className="text-[#666662]">Source IP / Actor</div>
            <div className="font-mono font-medium text-[#141413] mt-0.5">{incident.source || 'external'}</div>
          </div>
        </div>
        <div className="p-4 flex items-center gap-2.5">
          <Server className="w-4 h-4 text-[#666662]" strokeWidth={1.5} />
          <div>
            <div className="text-[#666662]">Target Infrastructure</div>
            <div className="font-mono font-medium text-[#141413] mt-0.5">{incident.target || 'service'}</div>
          </div>
        </div>
        <div className="p-4 flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-[#666662]" strokeWidth={1.5} />
          <div>
            <div className="text-[#666662]">Detected At</div>
            <div className="font-mono font-medium text-[#141413] mt-0.5 tabular-nums">
              {new Date(incident.detected_at).toLocaleString()}
            </div>
          </div>
        </div>
        <div className="p-4 flex items-center gap-2.5">
          <UserCheck className="w-4 h-4 text-[#666662]" strokeWidth={1.5} />
          <div>
            <div className="text-[#666662]">Assigned SOC Analyst</div>
            <div className="font-mono font-medium text-[#141413] mt-0.5">{incident.analyst_assigned || 'soc_lead_analyst'}</div>
          </div>
        </div>
      </div>

      {/* 2-Column Visual Telemetry Investigation Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: Incident Evidence & Telemetry */}
        <div className="space-y-5">
          <div className="bg-white border border-[#E5E5E0] rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#141413]">Failed Attempts Over Time</h2>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#FEF2F2] text-[#D9381E]">
                {attemptsTotal.toLocaleString()} attempts · {Math.round(attemptsTotal / 8)}/min spike
              </span>
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={spikeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E0" />
                  <XAxis dataKey="min" stroke="#666662" fontSize={11} />
                  <YAxis stroke="#666662" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E5E0', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="attempts" stroke="#D9381E" fill="#FEE2E2" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-4">
              <h3 className="text-xs font-semibold text-[#141413] mb-3">Targeted Accounts</h3>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={accountDist} layout="vertical" margin={{ left: 0, right: 12 }}>
                    <XAxis type="number" hide domain={[0, 100]} />
                    <YAxis type="category" dataKey="name" stroke="#666662" fontSize={11} width={44} />
                    <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E5E0', fontSize: '12px' }} />
                    <Bar dataKey="pct" fill="#141413" radius={[0, 3, 3, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E0] rounded-lg p-4 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold text-[#141413]">Protocol &amp; Failure Rate</h3>
                <p className="text-[11px] text-[#666662] mt-0.5">{incident.incident_type}</p>
              </div>
              <div className="h-28 flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={ringData} innerRadius={32} outerRadius={44} dataKey="value" startAngle={90} endAngle={-270}>
                      <Cell fill="#D9381E" />
                      <Cell fill="#EFEFEA" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <span className="absolute font-mono text-xs font-semibold text-[#141413]">100%</span>
              </div>
            </div>
          </div>

          {/* Network Attack Vector Diagram */}
          <div className="bg-white border border-[#E5E5E0] rounded-lg p-4">
            <h3 className="text-xs font-semibold text-[#141413] mb-3">Network Attack Vector</h3>
            <div className="flex items-center justify-between gap-2 text-xs font-mono bg-[#F7F7F5] border border-[#E5E5E0] rounded-md p-3">
              <span className="px-2 py-1 rounded bg-white border border-[#E5E5E0] text-[#141413]">{incident.source || 'external'}</span>
              <span className="text-[#666662]">── {incident.incident_type} ──▶</span>
              <span className="px-2 py-1 rounded bg-white border border-[#E5E5E0] text-[#141413]">{incident.target || 'target'}</span>
            </div>
          </div>

          {/* Collapsible Redacted Raw Evidence */}
          <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setRawOpen((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-[#141413] hover:bg-[#F7F7F5]"
            >
              <span>Raw Evidence Payload (Redacted)</span>
              {rawOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {rawOpen && (
              <pre className="p-4 border-t border-[#E5E5E0] bg-[#F7F7F5] text-[11px] font-mono text-[#141413] overflow-x-auto">
                {JSON.stringify({ description: incident.description, evidence: incident.evidence, indicators: incident.indicators }, null, 2)}
              </pre>
            )}
          </div>
        </div>

        {/* RIGHT: AI Threat Analysis & Memory Triage */}
        <div className="space-y-5">
          {/* Threat Assessment & Severity Matrix */}
          <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#141413]">Threat Assessment &amp; Severity Matrix</h2>
              <button
                onClick={handleAnalyze}
                disabled={actionLoading}
                className="h-8 px-3 rounded-md bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium"
              >
                {actionLoading ? 'Running...' : 'Analyze Threat'}
              </button>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[#666662]">
                <span>Risk Gauge</span>
                <span className="font-mono text-[#141413]">{severityPct}/100</span>
              </div>
              <div className="h-2 rounded-full bg-[#EFEFEA] overflow-hidden">
                <div style={{ width: `${severityPct}%` }} className="h-full bg-[#D9381E]" />
              </div>
            </div>
            {incident.analysis ? (
              <div className="text-xs space-y-2 pt-1">
                <div className="font-medium text-[#141413]">{incident.analysis.classification}</div>
                <div className="text-[#666662]">{incident.analysis.investigation_summary}</div>
                <div className="flex flex-wrap gap-1.5">
                  {(incident.analysis.tactics || []).map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded bg-[#EFEFEA] text-[#141413] font-mono text-[11px]">{t}</span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#666662]">Click Analyze Threat to classify MITRE tactics and suspected root cause.</div>
            )}
          </div>

          {/* Hindsight Cognitive Memory Scanning */}
          <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#141413]">Hindsight Cognitive Memory</h2>
                <p className="text-xs text-[#666662]">Matches past root causes &amp; failed workarounds</p>
              </div>
              <button
                onClick={handleRecallAndRecommend}
                disabled={actionLoading}
                className="h-8 px-3 rounded-md bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium"
              >
                Recall &amp; Recommend
              </button>
            </div>

            {incident.recommendation?.recalled_experiences?.length ? (
              <div className="space-y-2">
                {incident.recommendation.recalled_experiences.map((exp) => (
                  <div key={exp.source_incident_id} className="p-3 rounded-md border border-[#E5E5E0] bg-[#F5F3FF] text-xs space-y-1">
                    <div className="flex justify-between font-medium text-[#6D28D9]">
                      <span className="font-mono">{exp.source_incident_id}</span>
                      <span>{Math.round(exp.similarity_score * 100)}% Match</span>
                    </div>
                    <div className="text-[#141413]">Root cause: {exp.past_root_cause}</div>
                    <div className="text-[#666662]">Lesson: {exp.lesson_learned}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-md bg-[#F7F7F5] border border-[#E5E5E0] text-xs text-[#666662]">
                No recalled matches yet. Run Recall &amp; Recommend to query Hindsight.
              </div>
            )}
          </div>

          {/* Automated Response Workflow */}
          <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#141413]">Automated Response Workflow</h2>
              <button
                onClick={handleRecallAndRecommend}
                disabled={actionLoading}
                className="h-8 px-3 rounded-md border border-[#E5E5E0] bg-white hover:bg-[#EFEFEA] text-[#141413] text-xs font-medium"
              >
                Synthesize Recommendation
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono bg-[#F7F7F5] border border-[#E5E5E0] rounded-md px-3 py-2 text-[#666662]">
              <span className="text-[#6D28D9]">Hindsight Memory</span>
              <ArrowRight className="w-3 h-3" />
              <span className="text-[#141413]">LLM Synthesis</span>
              <ArrowRight className="w-3 h-3" />
              <span className="text-[#16A34A]">Recommended Fix</span>
            </div>

            {incident.recommendation?.detailed_actions?.length ? (
              <div className="space-y-2">
                {incident.recommendation.detailed_actions.map((act) => (
                  <div key={act.id} className="p-3 rounded-md border border-[#E5E5E0] flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium text-[#141413]">{act.action}</div>
                      <div className="text-[#666662] mt-0.5">{act.reason}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {act.status === 'RECOMMENDED' && (
                        <button onClick={() => handleUpdateAction(act.id, 'APPROVED')} className="px-2 py-1 rounded border border-[#E5E5E0] hover:bg-[#EFEFEA] font-medium">
                          Approve
                        </button>
                      )}
                      {act.status !== 'EXECUTED' && (
                        <button onClick={() => handleUpdateAction(act.id, 'EXECUTED')} className="px-2 py-1 rounded bg-[#141413] text-white font-medium">
                          Execute
                        </button>
                      )}
                      {act.status === 'EXECUTED' && (
                        <span className="text-[#16A34A] font-medium">✓ Executed</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E5E5E0]">
              <button
                onClick={() => setIsResolutionOpen(true)}
                className="h-8 px-3.5 rounded-md bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium"
              >
                Resolve Incident
              </button>
              <button
                onClick={() => setIsPostmortemOpen(true)}
                className="h-8 px-3.5 rounded-md border border-[#E5E5E0] bg-white hover:bg-[#EFEFEA] text-[#141413] text-xs font-medium"
              >
                Post-Mortem &amp; Retain
              </button>
            </div>
          </div>
        </div>
      </div>

      <ResolutionModal
        isOpen={isResolutionOpen}
        onClose={() => setIsResolutionOpen(false)}
        onSubmit={handleResolveSubmit}
        defaultActions={incident.recommendation?.recommended_actions || []}
        incidentId={incident.id}
      />
      <PostmortemModal
        isOpen={isPostmortemOpen}
        onClose={() => setIsPostmortemOpen(false)}
        onSubmit={handlePostmortemSubmit}
        incidentId={incident.id}
        incidentTitle={incident.title}
      />
    </motion.div>
  );
};

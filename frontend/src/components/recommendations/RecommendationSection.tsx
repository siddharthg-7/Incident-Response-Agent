import React from 'react';
import { Sparkles, Brain, Check, Clock, AlertTriangle } from 'lucide-react';
import { IncidentRecommendation, ActionStatus } from '../../types';

interface Props {
  recommendation: IncidentRecommendation;
  onUpdateActionStatus?: (actionId: string, status: ActionStatus) => void;
}

export const RecommendationSection: React.FC<Props> = ({
  recommendation,
  onUpdateActionStatus,
}) => {
  const actionsToRender =
    recommendation.detailed_actions && recommendation.detailed_actions.length > 0
      ? recommendation.detailed_actions
      : recommendation.recommended_actions.map((act, idx) => {
          const isAudit = act.includes('CRITICAL AUDIT') || act.toLowerCase().includes('audit');
          const isFirewall =
            act.toLowerCase().includes('firewall') ||
            act.toLowerCase().includes('drop') ||
            act.toLowerCase().includes('block');
          const isRunbook = act.includes('PREVENTION RUNBOOK');
          return {
            id: `ACT-0${idx + 1}`,
            action: act,
            reason: isAudit
              ? 'Derived from root cause in recalled historical incident'
              : isRunbook
              ? 'Preventative guideline derived from historical post-mortem'
              : 'Immediate perimeter containment directive',
            status: 'RECOMMENDED' as ActionStatus,
            risk_level: isFirewall ? ('LOW' as const) : isAudit ? ('LOW' as const) : ('MEDIUM' as const),
            requires_approval: isFirewall,
            category: isAudit ? ('audit' as const) : isFirewall ? ('containment' as const) : ('eradication' as const),
          };
        });

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200">
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Adaptive Response Recommendation</h2>
            <p className="text-xs text-zinc-500">Synthesized from telemetry evidence and Hindsight memory bank</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-violet-50 text-violet-700 border border-violet-200">
            <Brain className="w-3.5 h-3.5 text-violet-600" />
            Memory-informed recommendation
          </span>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">
            {(recommendation.confidence * 100).toFixed(0)}% Confidence
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-3 bg-zinc-50 p-4 rounded-lg border border-zinc-200">
          <div>
            <span className="text-zinc-500 block font-semibold mb-1">Recommended Response:</span>
            <p className="text-zinc-900 leading-relaxed font-medium">{recommendation.recommended_response}</p>
          </div>
          <div className="pt-2 border-t border-zinc-200">
            <span className="text-emerald-700 block font-semibold mb-1">Why this response?</span>
            <p className="text-zinc-700 leading-relaxed">{recommendation.why_this_response}</p>
          </div>
        </div>

        <div className="space-y-3 bg-zinc-50 p-4 rounded-lg border border-zinc-200">
          <div>
            <span className="text-blue-700 block font-semibold mb-1">Expected Objective:</span>
            <p className="text-zinc-700 leading-relaxed">{recommendation.expected_objective}</p>
          </div>
          <div className="pt-2 border-t border-zinc-200">
            <div className="flex items-center gap-1 text-amber-700 font-semibold mb-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Potential Operational Risks:</span>
            </div>
            <p className="text-zinc-600 leading-relaxed">{recommendation.potential_risks}</p>
          </div>
        </div>
      </div>

      {recommendation.memory_influence && (
        <div className="p-3.5 rounded-lg bg-violet-50/50 border border-violet-200 flex items-start gap-3 text-xs">
          <Brain className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="text-violet-800 font-semibold block font-mono text-[11px] uppercase tracking-wider">
              Memory Influence Provenance:
            </span>
            <p className="text-zinc-700 leading-relaxed text-[11px]">{recommendation.memory_influence}</p>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="text-xs font-semibold text-zinc-900 flex items-center gap-2">
            <span>Actionable Response Directives</span>
            <span className="text-[10px] font-medium text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200">
              Interactive SOC Controls
            </span>
          </h3>
          <span className="text-[11px] text-zinc-500">
            Human-in-the-loop: SOC Analyst approval required for containment actions
          </span>
        </div>

        <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-lg overflow-hidden bg-white">
          {actionsToRender.map((act) => {
            const isMemoryDerived =
              act.action.includes('CRITICAL AUDIT') ||
              act.action.includes('PREVENTION RUNBOOK') ||
              act.action.includes('INC-2026-001') ||
              act.action.toLowerCase().includes('prior incident') ||
              act.action.toLowerCase().includes('lesson learned');

            return (
              <div
                key={act.id}
                className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-zinc-50/70 transition-colors ${
                  isMemoryDerived ? 'border-l-4 border-l-violet-500 bg-violet-50/20' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] text-zinc-600 px-1.5 py-0.5 rounded bg-zinc-100 border border-zinc-200">
                      {act.id}
                    </span>
                    <span className="font-semibold text-zinc-900">{act.action}</span>

                    {isMemoryDerived && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200 inline-flex items-center gap-1">
                        <Brain className="w-3 h-3 text-violet-600" />
                        Hindsight Precedent
                      </span>
                    )}

                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold border ${
                        act.risk_level === 'HIGH'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : act.risk_level === 'MEDIUM'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      Risk: {act.risk_level}
                    </span>

                    {act.requires_approval ? (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        Approval Required
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
                        Auto-Permitted
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-500 text-[11px] font-mono">{act.reason}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[11px] font-mono px-2.5 py-1 rounded font-medium inline-flex items-center gap-1.5 border ${
                      act.status === 'EXECUTED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : act.status === 'APPROVED'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                    }`}
                  >
                    {act.status === 'EXECUTED' && <Check className="w-3 h-3 text-emerald-600" />}
                    {act.status === 'APPROVED' && <Clock className="w-3 h-3 text-blue-600" />}
                    {act.status}
                  </span>

                  {onUpdateActionStatus && act.status === 'RECOMMENDED' && (
                    <button
                      type="button"
                      onClick={() => onUpdateActionStatus(act.id, 'APPROVED')}
                      className="px-2.5 py-1 text-[11px] bg-zinc-900 hover:bg-zinc-800 text-white rounded font-medium transition-colors"
                    >
                      Approve
                    </button>
                  )}

                  {onUpdateActionStatus && act.status === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => onUpdateActionStatus(act.id, 'EXECUTED')}
                      className="px-2.5 py-1 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium transition-colors"
                    >
                      Mark Executed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

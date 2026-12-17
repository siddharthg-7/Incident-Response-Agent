import React from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert, History } from 'lucide-react';
import { Incident, RecalledExperience } from '../../types';

interface Props {
  currentIncident: Incident;
  matchedExperience: RecalledExperience;
}

export const MemoryComparisonView: React.FC<Props> = ({ currentIncident, matchedExperience }) => {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-violet-600" />
          <h3 className="text-sm font-semibold text-zinc-900">
            Experience Juxtaposition: Current Evidence vs. Past Outcome
          </h3>
        </div>
        <span className="text-[11px] font-mono text-zinc-500">
          Match Confidence: {(matchedExperience.similarity_score * 100).toFixed(0)}%
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-700 font-semibold border-b border-zinc-200 pb-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span>CURRENT INCIDENT EVIDENCE ({currentIncident.id})</span>
          </div>

          <ul className="space-y-2 text-zinc-700">
            <li className="flex items-start gap-2">
              <span className="font-mono text-amber-600 font-bold">•</span>
              <span>
                <strong>Attack Pattern:</strong>{' '}
                {currentIncident.analysis?.classification || currentIncident.incident_type}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono text-amber-600 font-bold">•</span>
              <span>
                <strong>Targeted Asset:</strong> {currentIncident.target || 'Infrastructure Node'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono text-amber-600 font-bold">•</span>
              <span>
                <strong>Observed Telemetry:</strong>{' '}
                {currentIncident.evidence.failed_attempts
                  ? `${currentIncident.evidence.failed_attempts} failed attempts`
                  : currentIncident.description}{' '}
                from {currentIncident.source || 'external source'}
              </span>
            </li>
          </ul>

          <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
            Active ongoing threat. Rapid remediation required to prevent compromise.
          </div>
        </div>

        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-violet-700 font-semibold border-b border-zinc-200 pb-2">
            <CheckCircle2 className="w-4 h-4 text-violet-600" />
            <span>PAST EXPERIENCE &amp; PROVEN OUTCOME ({matchedExperience.source_incident_id})</span>
          </div>

          <ul className="space-y-2 text-zinc-700">
            <li className="flex items-start gap-2">
              <span className="font-mono text-violet-600 font-bold">•</span>
              <span>
                <strong>Discovered Root Cause:</strong> {matchedExperience.past_root_cause}
              </span>
            </li>
            {matchedExperience.past_actions_taken.length > 0 && (
              <li className="flex items-start gap-2">
                <span className="font-mono text-violet-600 font-bold">•</span>
                <span>
                  <strong>Validated Response:</strong>{' '}
                  {matchedExperience.past_actions_taken.slice(0, 2).join(' & ')}
                </span>
              </li>
            )}
            <li className="flex items-start gap-2">
              <span className="font-mono text-violet-600 font-bold">•</span>
              <span>
                <strong>Historical Outcome:</strong> {matchedExperience.past_outcome}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono text-violet-600 font-bold">•</span>
              <span>
                <strong>Retained Lesson:</strong> {matchedExperience.lesson_learned}
              </span>
            </li>
          </ul>

          <div className="p-2.5 rounded bg-violet-50 border border-violet-200 text-violet-800 text-[11px] flex items-center justify-between">
            <span>Enriches response recommendation</span>
            <ArrowRight className="w-3.5 h-3.5 text-violet-600" />
          </div>
        </div>
      </div>
    </div>
  );
};

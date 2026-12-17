import React from 'react';
import { Brain, Cpu, Database, CheckCircle2, Shield, Info, ArrowRight } from 'lucide-react';
import { RecalledExperience, Incident } from '../../types';

interface Props {
  match?: RecalledExperience;
  incident: Incident;
}

export const HindsightExplanationCard: React.FC<Props> = ({ match, incident }) => {
  const percentage = match ? Math.round(match.similarity_score * 100) : 0;

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-violet-50 border border-violet-200 text-violet-600">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              Hindsight Cognitive Engine Explanation
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200">
                Experiential Memory
              </span>
            </h3>
            <p className="text-xs text-zinc-500">
              Why and how this past incident was recalled from memory bank{' '}
              <code className="text-zinc-700 font-mono text-[11px]">sentinel-incident-memory</code>
            </p>
          </div>
        </div>

        {match && (
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <span className="text-[10px] text-zinc-500 font-mono block">Semantic Overlap</span>
              <span className="text-xs font-mono font-bold text-emerald-700">{percentage}% Match Confidence</span>
            </div>
            <div className="w-16 h-2 bg-zinc-100 rounded-full overflow-hidden border border-zinc-200">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {match ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1">
            <span className="text-violet-700 font-mono font-semibold flex items-center gap-1.5 text-[11px]">
              <Database className="w-3.5 h-3.5 text-violet-600" />
              1. Vector Similarity
            </span>
            <p className="text-zinc-600 text-[11px] leading-relaxed">
              Cosine similarity over threat telemetry and attack characteristics matched previous case{' '}
              <strong className="text-zinc-900 font-mono">{match.source_incident_id}</strong>.
            </p>
          </div>

          <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1">
            <span className="text-amber-700 font-mono font-semibold flex items-center gap-1.5 text-[11px]">
              <Shield className="w-3.5 h-3.5 text-amber-600" />
              2. Matched Attack Vector
            </span>
            <p className="text-zinc-600 text-[11px] leading-relaxed">
              Target asset (<code className="text-zinc-800">{incident.target || 'Infrastructure node'}</code>) and
              telemetry pattern align with recalled historical case.
            </p>
          </div>

          <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1">
            <span className="text-emerald-700 font-mono font-semibold flex items-center gap-1.5 text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              3. Outcome Relevance
            </span>
            <p className="text-zinc-600 text-[11px] leading-relaxed">
              The historical resolution (<strong className="text-zinc-900">{match.past_outcome}</strong>) provides
              actionable precedent that prevents repeating prior missteps.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-600 flex items-center gap-3">
          <Info className="w-4 h-4 text-violet-600 shrink-0" />
          <span>
            Hindsight evaluates incoming incident telemetry against embeddings of prior resolved incidents. Run
            &ldquo;Recall &amp; Recommend&rdquo; to query the memory bank.
          </span>
        </div>
      )}

      <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2">
          <Cpu className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
          <p className="text-zinc-600 text-[11px] leading-relaxed">
            <strong className="text-zinc-900">Why this is not generic search:</strong> Hindsight recalls what your
            organization <em>did</em>, what <em>worked</em>, and what <em>failed</em>—not just static documentation.
          </p>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-mono text-zinc-700 font-semibold shrink-0">
          <span>Target: Zero Recurrence</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};

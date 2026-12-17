import React from 'react';
import { Brain, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';
import { RecalledExperience } from '../../types';

interface Props {
  match: RecalledExperience;
}

export const MemoryMatchCard: React.FC<Props> = ({ match }) => {
  const percentage = Math.round(match.similarity_score * 100);

  return (
    <div className="bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl p-5 space-y-4 transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-violet-50 border border-violet-200">
            <Brain className="w-4 h-4 text-violet-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-violet-700 font-bold">{match.source_incident_id}</span>
              <span className="text-xs text-zinc-900 font-semibold">{match.title}</span>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">{match.incident_pattern}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200">
            {match.relevance_label || 'Relevant past experience'}
          </span>
          <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
            {percentage}% Match
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-3 bg-zinc-50 p-3.5 rounded-lg border border-zinc-200">
          <div>
            <span className="text-zinc-500 block font-semibold mb-1">What Happened Previously:</span>
            <p className="text-zinc-700 leading-relaxed">{match.what_happened}</p>
          </div>
          {match.past_root_cause && (
            <div className="pt-2 border-t border-zinc-200">
              <div className="flex items-center gap-1.5 text-amber-700 font-semibold mb-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Identified Root Cause:</span>
              </div>
              <p className="text-zinc-700 leading-relaxed">{match.past_root_cause}</p>
            </div>
          )}
        </div>

        <div className="space-y-3 bg-zinc-50 p-3.5 rounded-lg border border-zinc-200">
          <div>
            <span className="text-zinc-500 block font-semibold mb-1">Previous Response Taken:</span>
            <ul className="space-y-1 text-zinc-700">
              {match.past_actions_taken.map((action, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-mono font-bold">•</span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>
          {match.past_outcome && (
            <div className="pt-2 border-t border-zinc-200">
              <div className="flex items-center gap-1.5 text-emerald-700 font-semibold mb-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Historical Outcome:</span>
              </div>
              <p className="text-zinc-700 leading-relaxed">{match.past_outcome}</p>
            </div>
          )}
        </div>
      </div>

      {match.lesson_learned && (
        <div className="p-3 bg-violet-50/50 border border-violet-200 rounded-lg flex items-start gap-2.5 text-xs">
          <Sparkles className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
          <div>
            <span className="text-violet-800 font-semibold block mb-0.5">Lesson Retained in Memory:</span>
            <p className="text-zinc-700 leading-relaxed">{match.lesson_learned}</p>
          </div>
        </div>
      )}
    </div>
  );
};

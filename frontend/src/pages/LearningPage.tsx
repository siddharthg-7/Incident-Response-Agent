import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../services/api';
import { LearningEvent } from '../types';
import { LoadingState } from '../components/common';

export const LearningPage: React.FC = () => {
  const [timeline, setTimeline] = useState<LearningEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const demoTargetId = 'INC-2026-002';

  useEffect(() => {
    api.getLearningTimeline()
      .then(setTimeline)
      .catch(() => setTimeline([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6 max-w-6xl mx-auto pb-12"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#141413] tracking-tight">Learning &amp; Evolution</h1>
          <p className="text-sm text-[#666662] mt-1">
            Measurable improvement from stateless triage to Hindsight-augmented incident response.
          </p>
        </div>

        <Link
          to={`/incidents/${demoTargetId}`}
          className="h-8 px-3.5 rounded-md bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium inline-flex items-center shrink-0"
        >
          Test Experience on {demoTargetId}
        </Link>
      </div>

      {/* Before vs. After Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
            <h2 className="text-sm font-semibold text-[#141413]">Stateless Triage (No Memory)</h2>
            <span className="text-[11px] text-[#D9381E] font-medium">Baseline</span>
          </div>
          <ul className="space-y-2 text-xs text-[#666662] list-disc pl-4">
            <li>Resets to zero on every prompt and repeats generic textbook steps.</li>
            <li>No awareness of past configuration drift or failed workarounds.</li>
            <li>Senior tribal knowledge leaves when engineers switch teams.</li>
          </ul>
          <div className="p-3 rounded-md bg-[#FEF2F2] text-xs font-medium text-[#D9381E]">
            Avg. Resolution: ~420s · Manual triage from scratch
          </div>
        </div>

        <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
            <h2 className="text-sm font-semibold text-[#141413]">Memory-Augmented (With Hindsight)</h2>
            <span className="text-[11px] text-[#16A34A] font-medium">Adaptive</span>
          </div>
          <ul className="space-y-2 text-xs text-[#666662] list-disc pl-4">
            <li>Recalls exact past root causes from <code className="text-[#141413]">project-&lt;slug&gt;</code> in milliseconds.</li>
            <li>Warns engineers against repeating dead-end fixes (<code className="text-[#141413]">what_did_not_work</code>).</li>
            <li>Retains organizational lessons permanently for new-hire onboarding.</li>
          </ul>
          <div className="p-3 rounded-md bg-[#F0FDF4] text-xs font-medium text-[#16A34A]">
            Avg. Resolution: ~35s · 91% faster containment
          </div>
        </div>
      </div>

      {/* Memory Evolution Timeline */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#141413]">Memory Evolution Timeline</h2>
        {loading ? (
          <LoadingState message="Loading memory evolution timeline..." />
        ) : timeline.length === 0 ? (
          <div className="text-xs text-[#666662]">No learning events recorded yet.</div>
        ) : (
          <div className="space-y-4 border-l border-[#E5E5E0] pl-5">
            {timeline.map((ev) => (
              <div key={ev.id} className="relative p-4 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] space-y-1.5">
                <span className="w-2 h-2 rounded-full bg-[#16A34A] absolute -left-[25px] top-5" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link to={`/incidents/${ev.incident_id}`} className="font-mono text-xs font-semibold text-[#141413] hover:underline">
                      {ev.incident_id}
                    </Link>
                    <span className="text-xs font-medium text-[#141413]">{ev.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-[#666662]">
                      {new Date(ev.timestamp).toLocaleDateString()}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F0FDF4] text-[#16A34A]">
                      ✓ Resolved
                    </span>
                  </div>
                </div>
                <div className="text-xs text-[#666662]">
                  <strong className="text-[#141413] font-medium">Root Cause:</strong> {ev.root_cause}
                </div>
                <div className="text-xs text-[#666662]">
                  <strong className="text-[#141413] font-medium">Retained Lesson:</strong> {ev.lessons_learned}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

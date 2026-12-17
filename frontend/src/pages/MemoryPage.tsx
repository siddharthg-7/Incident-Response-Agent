import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, AlertCircle, Wrench, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { RecalledExperience } from '../types';
import { LoadingScreen } from '../components/common';

export const MemoryPage: React.FC = () => {
  const [memories, setMemories] = useState<RecalledExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'score'>('newest');

  useEffect(() => {
    api.getMemoryItems()
      .then((data) => {
        setMemories(data);
        setError(null);
      })
      .catch((err) => {
        setMemories([]);
        setError(err instanceof Error ? err.message : 'Failed to load Hindsight memory items');
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredMemories = useMemo(() => {
    return memories
      .filter((mem) => {
        if (!searchTerm) return true;
        const q = searchTerm.toLowerCase();
        return (
          mem.source_incident_id.toLowerCase().includes(q) ||
          mem.title.toLowerCase().includes(q) ||
          mem.what_happened.toLowerCase().includes(q) ||
          mem.past_root_cause.toLowerCase().includes(q) ||
          mem.lesson_learned.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortOrder === 'score') return (b.similarity_score || 0) - (a.similarity_score || 0);
        return new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime();
      });
  }, [memories, searchTerm, sortOrder]);

  const retentionRate =
    memories.length === 0
      ? 0
      : Math.round((memories.filter((m) => Boolean(m.past_outcome)).length / memories.length) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6 max-w-6xl mx-auto pb-12"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#141413] tracking-tight">Hindsight Memory Bank</h1>
          <p className="text-sm text-[#666662] mt-1">
            Structured Experience Capsules retained from human-verified post-mortems.
          </p>
        </div>
        <Link
          to="/learning"
          className="h-8 px-3.5 rounded-md border border-[#E5E5E0] bg-white hover:bg-[#EFEFEA] text-[#141413] text-xs font-medium inline-flex items-center shrink-0"
        >
          View Learning Timeline →
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#D9381E]">
          {error}
        </div>
      )}

      {/* 3-Column KPI Strip */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E0]">
        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Retained Experience Capsules</div>
          <div className="text-2xl font-semibold text-[#141413] mt-2 font-mono tabular-nums">{memories.length}</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Delivered Recall Accuracy</div>
          <div className="text-2xl font-semibold text-[#141413] mt-2 font-mono tabular-nums">{retentionRate}%</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-[#666662]">Active Memory Bank</div>
          <div className="text-base font-semibold text-[#141413] mt-2.5 font-mono">sentinel-incident-memory</div>
        </div>
      </div>

      {/* Search & Sort Bar */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#666662] absolute left-3 top-2.5" />
          <input
            aria-label="Search memory capsules"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by incident ID, root cause, or lesson learned..."
            className="w-full h-8 pl-8 pr-3 rounded-md border border-[#E5E5E0] bg-white text-xs text-[#141413]"
          />
        </div>
        <select
          aria-label="Sort capsules"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'score')}
          className="h-8 px-2.5 rounded-md border border-[#E5E5E0] bg-white text-xs text-[#141413]"
        >
          <option value="newest">Newest retained</option>
          <option value="score">Highest relevance</option>
        </select>
      </div>

      {/* Clean White Experience Capsule Cards */}
      {loading ? (
        <LoadingScreen
          showSkeleton={false}
          message="Loading Hindsight Memory Bank"
          subtitle="Retrieving retained experience capsules and recall accuracy metrics"
        />
      ) : filteredMemories.length === 0 ? (
        <div className="bg-white border border-[#E5E5E0] rounded-lg p-8 text-center text-xs text-[#666662]">
          No retained memory capsules match your search.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMemories.map((mem) => (
            <div key={mem.source_incident_id} className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E5E5E0]">
                <div className="flex items-center gap-2.5">
                  <Link to={`/incidents/${mem.source_incident_id}`} className="font-mono text-xs font-semibold text-[#141413] hover:underline">
                    {mem.source_incident_id}
                  </Link>
                  <span className="text-sm font-medium text-[#141413]">{mem.title}</span>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F5F3FF] text-[#6D28D9]">
                  {mem.incident_pattern}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-3.5 h-3.5 text-[#666662] mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div><span className="font-medium text-[#666662]">Incident Symptom: </span><span className="text-[#141413]">{mem.what_happened}</span></div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Wrench className="w-3.5 h-3.5 text-[#D97706] mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div><span className="font-medium text-[#666662]">Discovered Root Cause: </span><span className="text-[#141413]">{mem.past_root_cause}</span></div>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div>
                    <span className="font-medium text-[#666662]">Response &amp; Recovery: </span>
                    <span className="text-[#141413]">{mem.past_actions_taken?.join('; ') || mem.past_outcome}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#6D28D9] mt-0.5 shrink-0" strokeWidth={1.5} />
                  <div><span className="font-medium text-[#666662]">Retained Lesson: </span><span className="text-[#141413]">{mem.lesson_learned}</span></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

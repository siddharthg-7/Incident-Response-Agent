import React, { useState } from 'react';
import { Brain, X, Sparkles } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    what_happened: string;
    root_cause: string;
    what_was_done: string;
    what_worked: string;
    what_did_not_work: string;
    final_outcome: string;
    lessons_learned: string;
  }) => Promise<void>;
  incidentId: string;
  incidentTitle: string;
}

export const PostmortemModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSubmit,
  incidentId,
  incidentTitle,
}) => {
  const [whatHappened, setWhatHappened] = useState(
    'High-volume dictionary brute-force attack from external IP targeted bastion port 22 with 437 attempts within 8 minutes.'
  );
  const [rootCause, setRootCause] = useState(
    'Recent automated package update reset sshd_config to defaults, re-enabling password authentication on internet-facing interface.'
  );
  const [whatWasDone, setWhatWasDone] = useState(
    'Blocked attacker IP at perimeter firewall, restricted port 22 access to VPN CIDR, and re-enforced PasswordAuthentication no.'
  );
  const [whatWorked, setWhatWorked] = useState(
    'Rapid IP containment stopped attack stream immediately. SSH configuration audit caught the drift before credentials could be guessed.'
  );
  const [whatDidNotWork, setWhatDidNotWork] = useState(
    'Configuration drift was not alerted prior to attack traffic hitting the server.'
  );
  const [finalOutcome, setFinalOutcome] = useState(
    'Contained successfully within 10 minutes. Zero unauthorized sessions established. Security compliance checks added to cron.'
  );
  const [lessonsLearned, setLessonsLearned] = useState(
    'Enforce automated Ansible compliance check on all perimeter servers every 15 minutes to guarantee PasswordAuthentication no is permanently set. Deploy fail2ban as an immediate perimeter circuit breaker.'
  );
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        what_happened: whatHappened,
        root_cause: rootCause,
        what_was_done: whatWasDone,
        what_worked: whatWorked,
        what_did_not_work: whatDidNotWork,
        final_outcome: finalOutcome,
        lessons_learned: lessonsLearned,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-[1px] overflow-y-auto">
      <div className="bg-white border border-zinc-200 rounded-xl w-full max-w-2xl overflow-hidden shadow-xl my-8">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-violet-50 border border-violet-200">
              <Brain className="w-4 h-4 text-violet-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Create Post-Mortem &amp; Retain in Memory</h3>
              <p className="text-[11px] text-zinc-500 font-mono">{incidentId} · {incidentTitle}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="text-zinc-400 hover:text-zinc-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-zinc-700 font-medium mb-1">1. What Happened?</label>
            <textarea
              rows={2}
              value={whatHappened}
              onChange={(e) => setWhatHappened(e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-lg p-2.5 text-zinc-900 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-zinc-700 font-medium mb-1">2. Discovered Root Cause</label>
            <textarea
              rows={2}
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-lg p-2.5 text-zinc-900 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-zinc-700 font-medium mb-1">3. What Was Done?</label>
            <textarea
              rows={2}
              value={whatWasDone}
              onChange={(e) => setWhatWasDone(e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-lg p-2.5 text-zinc-900 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-emerald-700 font-medium mb-1">4. What Worked?</label>
              <textarea
                rows={2}
                value={whatWorked}
                onChange={(e) => setWhatWorked(e.target.value)}
                className="w-full bg-white border border-zinc-200 rounded-lg p-2.5 text-zinc-900 focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-amber-700 font-medium mb-1">5. What Did Not Work?</label>
              <textarea
                rows={2}
                value={whatDidNotWork}
                onChange={(e) => setWhatDidNotWork(e.target.value)}
                className="w-full bg-white border border-zinc-200 rounded-lg p-2.5 text-zinc-900 focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-700 font-medium mb-1">6. Final Outcome</label>
            <input
              type="text"
              value={finalOutcome}
              onChange={(e) => setFinalOutcome(e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-violet-700 font-medium mb-1">
              7. Lessons Learned (Retained Experience for Future Incidents)
            </label>
            <textarea
              rows={3}
              value={lessonsLearned}
              onChange={(e) => setLessonsLearned(e.target.value)}
              className="w-full bg-violet-50/40 border border-violet-200 rounded-lg p-2.5 text-zinc-900 focus:outline-none focus:border-violet-500"
              required
            />
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200">
            <span className="text-[11px] text-zinc-500 font-mono">
              Target Bank: sentinel-incident-memory
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-medium rounded-lg transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {submitting ? 'Retaining in Hindsight...' : 'Retain in Hindsight Memory'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

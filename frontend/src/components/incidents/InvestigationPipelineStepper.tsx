import React from 'react';
import { Activity, Cpu, Lock, Award, CheckCircle2 } from 'lucide-react';
import { Incident } from '../../types';
import { formatSeverityLabel } from '../common';

interface Props {
  incident: Incident;
  onNavigateSection?: (sectionId: string) => void;
}

export const InvestigationPipelineStepper: React.FC<Props> = ({ incident, onNavigateSection }) => {
  const primaryMatch = incident.recommendation?.recalled_experiences?.[0];
  const recalledCount = incident.recommendation?.recalled_experiences?.length || 0;
  const hasAnalysis = Boolean(incident.analysis);
  const hasRecall = recalledCount > 0;
  const hasRecommendation = Boolean(incident.recommendation);

  const steps = [
    {
      id: 'section-evidence',
      num: '1',
      title: 'Current Incident',
      subtitle: `${incident.id} · ${hasAnalysis ? 'Analyzed' : 'Detected'}`,
      detail: `${formatSeverityLabel(incident.severity)} · ${incident.incident_type}`,
      pill: `${formatSeverityLabel(incident.severity)} · ${incident.incident_type}`,
      pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Activity,
      done: true,
    },
    {
      id: 'section-memory',
      num: '2',
      title: 'Hindsight Memory',
      subtitle: hasRecall ? 'Memory Recalled' : 'Memory Lookup Pending',
      detail: 'sentinel-incident-memory',
      pill: 'sentinel-incident-memory',
      pillClass: hasRecall
        ? 'bg-violet-50 text-violet-700 border-violet-200'
        : 'bg-zinc-100 text-zinc-600 border-zinc-200',
      icon: Cpu,
      done: hasRecall,
    },
    {
      id: 'section-comparison',
      num: '3',
      title: 'Past Resolution',
      subtitle: primaryMatch ? `Matched ${primaryMatch.source_incident_id}` : 'Awaiting Memory Context',
      detail: `${recalledCount} past ${recalledCount === 1 ? 'case' : 'cases'} matched`,
      pill: `${recalledCount} past ${recalledCount === 1 ? 'case' : 'cases'} matched`,
      pillClass: hasRecall
        ? 'bg-blue-50 text-blue-700 border-blue-200'
        : 'bg-zinc-100 text-zinc-600 border-zinc-200',
      icon: Lock,
      done: hasRecall,
    },
    {
      id: 'section-recommendation',
      num: '4',
      title: 'Recommended Action',
      subtitle: hasRecommendation ? 'Synthesis Complete' : 'Synthesis Pending',
      detail: hasRecommendation ? 'Ready for analyst action' : 'Ready upon memory recall',
      pill: hasRecommendation
        ? `${Math.round((incident.recommendation?.confidence || 0.9) * 100)}% confidence runbook`
        : 'Ready upon memory recall',
      pillClass: hasRecommendation
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-zinc-100 text-zinc-600 border-zinc-200',
      icon: Award,
      done: hasRecommendation,
    },
  ];

  const handleStepClick = (sectionId: string) => {
    if (onNavigateSection) {
      onNavigateSection(sectionId);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900">Sentinel Memory Investigation Journey</h2>
        <p className="text-[11px] text-zinc-500 mt-0.5">
          Current stage of live threat analysis &amp; memory lookup
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => handleStepClick(step.id)}
              className="text-left p-3.5 rounded-xl border border-zinc-200 bg-white hover:border-zinc-300 transition-colors flex flex-col justify-between space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-semibold text-zinc-900">
                    {step.num}. {step.title}
                  </div>
                  <div className="text-[11px] font-medium text-zinc-700 truncate">{step.subtitle}</div>
                  <div className="text-[11px] text-zinc-500 truncate">{step.detail}</div>
                </div>
                <span className="w-6 h-6 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0">
                  {step.done && step.num !== '1' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 text-zinc-600" />
                  )}
                </span>
              </div>

              <div>
                <span
                  className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-md border truncate max-w-full ${step.pillClass}`}
                >
                  {step.pill}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

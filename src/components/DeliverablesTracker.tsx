import React, { useState } from 'react';
import { ProjectSpec } from '../types/project';

interface DeliverablesTrackerProps {
  projects: ProjectSpec[];
  onToggleDeliverable: (projectId: string, deliverableId: string) => void;
  onSelectProject: (project: ProjectSpec) => void;
}

export const DeliverablesTracker: React.FC<DeliverablesTrackerProps> = ({
  projects,
  onToggleDeliverable,
  onSelectProject,
}) => {
  const [filter, setFilter] = useState<'All' | 'Open' | 'Completed'>('All');

  const rows = projects.map((project) => {
    const completed = project.deliverables.filter((d) => d.completed).length;
    const total = project.deliverables.length;
    const filteredDeliverables = project.deliverables.filter((d) => {
      if (filter === 'Open') return !d.completed;
      if (filter === 'Completed') return d.completed;
      return true;
    });
    return { project, completed, total, filteredDeliverables };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-lg px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Industry-Grade Deliverables & Acceptance Checklist
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track Python packages, Oracle DDL scripts, Power BI semantic models, and documentation artifacts per project.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          {(['All', 'Open', 'Completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead>
              <tr className="bg-[#1B4973] text-white text-xs font-semibold">
                <th className="w-[70px] px-4 py-3 border-r border-white/15">#</th>
                <th className="w-[280px] px-4 py-3 border-r border-white/15">
                  Professional Project Title
                </th>
                <th className="w-[140px] px-4 py-3 border-r border-white/15">
                  Completion
                </th>
                <th className="px-4 py-3 border-r border-white/15">
                  Industry-Grade Deliverables
                </th>
                <th className="w-[300px] px-4 py-3">
                  Measurable Acceptance Criteria
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px] text-slate-700">
              {rows.map(({ project, completed, total, filteredDeliverables }) => (
                <tr key={project.id} className="hover:bg-slate-50/70 align-top">
                  <td className="px-4 py-4 border-r border-slate-200 font-mono text-xs text-slate-500 tabular-nums">
                    {String(project.index).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-4 border-r border-slate-200">
                    <button
                      type="button"
                      onClick={() => onSelectProject(project)}
                      className="text-left font-semibold text-slate-900 hover:text-[#1B4973] hover:underline cursor-pointer"
                    >
                      {project.title}
                    </button>
                    <div className="text-xs text-slate-500 mt-1">{project.domain}</div>
                  </td>
                  <td className="px-4 py-4 border-r border-slate-200 font-mono text-xs tabular-nums">
                    <span
                      className={
                        completed === total && total > 0
                          ? 'text-emerald-700 font-semibold'
                          : 'text-slate-700 font-medium'
                      }
                    >
                      {completed} / {total}
                    </span>
                    <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1B4973] transition-all"
                        style={{
                          width: `${total > 0 ? Math.round((completed / total) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-4 border-r border-slate-200">
                    {filteredDeliverables.length === 0 ? (
                      <span className="text-xs text-slate-400">
                        No {filter.toLowerCase()} deliverables
                      </span>
                    ) : (
                      <ul className="space-y-2">
                        {filteredDeliverables.map((del) => (
                          <li key={del.id} className="flex items-start gap-2.5">
                            <input
                              type="checkbox"
                              id={`del-chk-${del.id}`}
                              checked={del.completed}
                              onChange={() => onToggleDeliverable(project.id, del.id)}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1B4973] focus:ring-[#1B4973] cursor-pointer shrink-0"
                            />
                            <label
                              htmlFor={`del-chk-${del.id}`}
                              className={`cursor-pointer select-none ${
                                del.completed
                                  ? 'text-slate-400 line-through'
                                  : 'text-slate-800'
                              }`}
                            >
                              {del.label}
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
                      {project.acceptanceCriteria.map((criterion, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-slate-400 shrink-0">·</span>
                          <span>{criterion}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

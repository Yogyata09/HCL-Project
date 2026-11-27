import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { ProjectSpec, TestCaseStatus } from '../types/project';

interface VerificationLedgerProps {
  projects: ProjectSpec[];
  onToggleTestStatus: (
    projectId: string,
    testCaseId: string,
    nextStatus: TestCaseStatus
  ) => void;
  onSelectProject: (project: ProjectSpec) => void;
}

export const VerificationLedger: React.FC<VerificationLedgerProps> = ({
  projects,
  onToggleTestStatus,
  onSelectProject,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | TestCaseStatus>('All');

  const statuses: TestCaseStatus[] = ['Pending', 'Verified', 'Needs Review'];

  const allCases = projects.flatMap((project) =>
    project.testCases.map((tc) => ({
      project,
      tc,
    }))
  );

  const filteredCases =
    statusFilter === 'All'
      ? allCases
      : allCases.filter((item) => item.tc.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-lg px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Test Case & Acceptance Verification Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Update verification states across every project test case and review acceptance benchmarks.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          {(['All', 'Verified', 'Needs Review', 'Pending'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === tab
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
                <th className="w-[260px] px-4 py-3 border-r border-white/15">
                  Project & Domain
                </th>
                <th className="px-4 py-3 border-r border-white/15">Key Test Case</th>
                <th className="w-[280px] px-4 py-3 border-r border-white/15">
                  Data Source & Verification Approach
                </th>
                <th className="w-[240px] px-4 py-3">Verification State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px] text-slate-700">
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-500">
                    No test cases match the selected status filter.
                  </td>
                </tr>
              ) : (
                filteredCases.map(({ project, tc }) => (
                  <tr key={`${project.id}-${tc.id}`} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 border-r border-slate-200 font-mono text-xs text-slate-500 tabular-nums align-top">
                      {String(project.index).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3 border-r border-slate-200 align-top">
                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className="text-left font-semibold text-slate-900 hover:text-[#1B4973] hover:underline cursor-pointer"
                      >
                        {project.title}
                      </button>
                      <div className="text-xs text-slate-500 mt-1">{project.domain}</div>
                    </td>
                    <td className="px-4 py-3 border-r border-slate-200 align-top text-slate-800">
                      {tc.label}
                    </td>
                    <td className="px-4 py-3 border-r border-slate-200 align-top text-xs text-slate-600 leading-relaxed">
                      {project.dataSourceVerification}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-1">
                        {statuses.map((st) => {
                          const active = tc.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => onToggleTestStatus(project.id, tc.id, st)}
                              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                                active && st === 'Verified'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : active && st === 'Needs Review'
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : active && st === 'Pending'
                                  ? 'bg-slate-100 text-slate-900 border-slate-300'
                                  : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {st === 'Verified' ? (
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              ) : st === 'Needs Review' ? (
                                <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              ) : (
                                <Clock className="w-3 h-3" aria-hidden="true" />
                              )}
                              <span>{st === 'Needs Review' ? 'Review' : st}</span>
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

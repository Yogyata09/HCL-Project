import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Pencil,
  Plus,
  X,
} from 'lucide-react';
import { GridDensity, ProjectSpec } from '../types/project';

export type SortField = 'index' | 'title' | 'domain';
export type SortDirection = 'asc' | 'desc';

interface MatrixGridProps {
  projects: ProjectSpec[];
  density: GridDensity;
  sortField: SortField;
  sortDirection: SortDirection;
  selectedProjectId: string | null;
  onSort: (field: SortField) => void;
  onSelectProject: (project: ProjectSpec) => void;
  onQuickUpdateField: (
    projectId: string,
    field: 'title' | 'domain' | 'stackFocus' | 'dataSourceVerification',
    value: string
  ) => void;
  onResetFilters: () => void;
  onNewProject: () => void;
  hasActiveFilters: boolean;
}

interface EditingCell {
  projectId: string;
  field: 'title' | 'domain' | 'stackFocus' | 'dataSourceVerification';
  value: string;
}

export const MatrixGrid: React.FC<MatrixGridProps> = ({
  projects,
  density,
  sortField,
  sortDirection,
  selectedProjectId,
  onSort,
  onSelectProject,
  onQuickUpdateField,
  onResetFilters,
  onNewProject,
  hasActiveFilters,
}) => {
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);

  const cellPad = density === 'compact' ? 'px-3.5 py-2.5' : 'px-4 py-4';
  const textLeading = density === 'compact' ? 'leading-snug' : 'leading-relaxed';

  const startEditing = (
    e: React.MouseEvent,
    project: ProjectSpec,
    field: EditingCell['field']
  ) => {
    e.stopPropagation();
    setEditingCell({
      projectId: project.id,
      field,
      value: project[field],
    });
  };

  const commitEdit = (e?: React.SyntheticEvent) => {
    e?.stopPropagation();
    if (!editingCell) return;
    const trimmed = editingCell.value.trim();
    if (trimmed) {
      onQuickUpdateField(editingCell.projectId, editingCell.field, trimmed);
    }
    setEditingCell(null);
  };

  const cancelEdit = (e?: React.SyntheticEvent) => {
    e?.stopPropagation();
    setEditingCell(null);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-white/55 shrink-0" aria-hidden="true" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-white shrink-0" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-white shrink-0" aria-hidden="true" />
    );
  };

  if (projects.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg py-16 px-6 text-center">
        <h3 className="text-base font-semibold text-slate-900">
          {hasActiveFilters
            ? 'No project specifications match the current filters'
            : 'No project specifications yet'}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
          {hasActiveFilters
            ? 'Adjust your search query, domain selection, or stack filter to view matching rows.'
            : 'Create your first Python, Oracle SQL, and Power BI project specification to populate the matrix.'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear Filters
            </button>
          ) : null}
          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B4973] rounded-md hover:bg-[#153a5c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="matrix-scroll overflow-x-auto">
        <table className="w-full min-w-[1680px] border-collapse text-left align-top">
          <thead>
            <tr className="bg-[#1B4973] text-white select-none">
              <th
                scope="col"
                className="w-[56px] sticky left-0 z-20 bg-[#1B4973] border-r border-white/15 px-3 py-3 text-xs font-semibold tracking-wide"
              >
                <button
                  type="button"
                  onClick={() => onSort('index')}
                  className="inline-flex items-center gap-1 text-white hover:text-white/85 cursor-pointer whitespace-nowrap"
                >
                  <span>#</span>
                  {renderSortIcon('index')}
                </button>
              </th>
              <th
                scope="col"
                className="w-[240px] sticky left-[56px] z-20 bg-[#1B4973] border-r border-white/20 px-3.5 py-3 text-xs font-semibold tracking-wide shadow-[2px_0_4px_-2px_rgba(0,0,0,0.2)]"
              >
                <button
                  type="button"
                  onClick={() => onSort('title')}
                  className="inline-flex items-center gap-1.5 text-white hover:text-white/85 cursor-pointer whitespace-nowrap"
                >
                  <span>Professional Project Title</span>
                  {renderSortIcon('title')}
                </button>
              </th>
              <th
                scope="col"
                className="w-[155px] border-r border-white/15 px-3.5 py-3 text-xs font-semibold tracking-wide"
              >
                <button
                  type="button"
                  onClick={() => onSort('domain')}
                  className="inline-flex items-center gap-1.5 text-white hover:text-white/85 cursor-pointer whitespace-nowrap"
                >
                  <span>Domain</span>
                  {renderSortIcon('domain')}
                </button>
              </th>
              <th
                scope="col"
                className="w-[270px] border-r border-white/15 px-3.5 py-3 text-xs font-semibold tracking-wide whitespace-nowrap"
              >
                Core Python / Oracle SQL / Power BI Focus
              </th>
              <th
                scope="col"
                className="w-[260px] border-r border-white/15 px-3.5 py-3 text-xs font-semibold tracking-wide whitespace-nowrap"
              >
                Data Source and Verification Approach
              </th>
              <th
                scope="col"
                className="w-[260px] border-r border-white/15 px-3.5 py-3 text-xs font-semibold tracking-wide whitespace-nowrap"
              >
                Key Test Cases
              </th>
              <th
                scope="col"
                className="w-[230px] border-r border-white/15 px-3.5 py-3 text-xs font-semibold tracking-wide whitespace-nowrap"
              >
                Measurable Acceptance Criteria
              </th>
              <th
                scope="col"
                className="w-[230px] px-3.5 py-3 text-xs font-semibold tracking-wide whitespace-nowrap"
              >
                Industry-Grade Deliverables
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-[13px] text-slate-700">
            {projects.map((project) => {
              const isSelected = selectedProjectId === project.id;
              const verifiedCount = project.testCases.filter(
                (t) => t.status === 'Verified'
              ).length;
              const completedDeliverables = project.deliverables.filter(
                (d) => d.completed
              ).length;

              const rowBg = isSelected
                ? 'bg-[#1B4973]/[0.05]'
                : 'bg-white hover:bg-slate-50/90';

              const stickyBg = isSelected
                ? 'bg-[#f3f7fa]'
                : 'bg-white group-hover:bg-slate-50';

              const renderEditableTextCell = (
                field: EditingCell['field'],
                content: string,
                extraClass = ''
              ) => {
                const isEditing =
                  editingCell?.projectId === project.id && editingCell.field === field;

                if (isEditing) {
                  return (
                    <div
                      className="space-y-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <textarea
                        rows={field === 'domain' ? 2 : 4}
                        value={editingCell.value}
                        autoFocus
                        onChange={(e) =>
                          setEditingCell({ ...editingCell, value: e.target.value })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') cancelEdit();
                          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commitEdit();
                        }}
                        className="w-full rounded border border-[#1B4973] bg-white px-2 py-1.5 text-[13px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B4973]/25"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 bg-slate-100 rounded hover:bg-slate-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-[#1B4973] rounded hover:bg-[#153a5c] cursor-pointer"
                        >
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Save
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className={`group/cell relative pr-5 ${extraClass}`}>
                    <div className={textLeading}>{content}</div>
                    <button
                      type="button"
                      aria-label={`Edit ${field}`}
                      title="Quick edit"
                      onClick={(e) => startEditing(e, project, field)}
                      className="opacity-0 group-hover/cell:opacity-100 focus-visible:opacity-100 absolute top-0 right-0 p-1 rounded text-slate-400 hover:text-[#1B4973] hover:bg-slate-100 transition-opacity cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              };

              return (
                <tr
                  key={project.id}
                  onClick={() => onSelectProject(project)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      if ((e.target as HTMLElement).tagName !== 'TEXTAREA') {
                        e.preventDefault();
                        onSelectProject(project);
                      }
                    }
                  }}
                  className={`group transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1B4973] ${rowBg}`}
                >
                  <td
                    className={`sticky left-0 z-10 border-r border-slate-200 px-3 ${
                      density === 'compact' ? 'py-2.5' : 'py-4'
                    } font-mono text-xs font-medium text-slate-500 tabular-nums transition-colors ${stickyBg}`}
                  >
                    {String(project.index).padStart(2, '0')}
                  </td>

                  <td
                    className={`sticky left-[56px] z-10 border-r border-slate-200 ${cellPad} shadow-[2px_0_4px_-2px_rgba(15,23,42,0.06)] transition-colors ${stickyBg}`}
                  >
                    {renderEditableTextCell(
                      'title',
                      project.title,
                      'font-semibold text-slate-900'
                    )}
                    <div className="mt-1.5 text-[11px] text-slate-500 font-mono tabular-nums">
                      {verifiedCount}/{project.testCases.length} tests verified ·{' '}
                      {completedDeliverables}/{project.deliverables.length} deliverables
                    </div>
                  </td>

                  <td className={`border-r border-slate-200 ${cellPad} font-medium text-slate-800`}>
                    {renderEditableTextCell('domain', project.domain)}
                  </td>

                  <td className={`border-r border-slate-200 ${cellPad}`}>
                    {renderEditableTextCell('stackFocus', project.stackFocus)}
                  </td>

                  <td className={`border-r border-slate-200 ${cellPad}`}>
                    {renderEditableTextCell(
                      'dataSourceVerification',
                      project.dataSourceVerification
                    )}
                  </td>

                  <td className={`border-r border-slate-200 ${cellPad}`}>
                    <ul className={`space-y-1.5 ${textLeading}`}>
                      {project.testCases.map((tc) => (
                        <li key={tc.id} className="flex items-start gap-1.5">
                          <span
                            className={`font-mono text-[11px] shrink-0 mt-0.5 ${
                              tc.status === 'Verified'
                                ? 'text-emerald-700'
                                : tc.status === 'Needs Review'
                                ? 'text-amber-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {tc.status === 'Verified'
                              ? '[PASS]'
                              : tc.status === 'Needs Review'
                              ? '[REV]'
                              : '[PEND]'}
                          </span>
                          <span className="text-slate-700">{tc.label}</span>
                        </li>
                      ))}
                    </ul>
                  </td>

                  <td className={`border-r border-slate-200 ${cellPad}`}>
                    <ul className={`space-y-1.5 ${textLeading}`}>
                      {project.acceptanceCriteria.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-slate-400 select-none shrink-0">·</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </td>

                  <td className={cellPad}>
                    <ul className={`space-y-1.5 ${textLeading}`}>
                      {project.deliverables.map((del) => (
                        <li key={del.id} className="flex items-start gap-1.5">
                          <span
                            className={`font-mono text-[11px] shrink-0 mt-0.5 ${
                              del.completed ? 'text-emerald-700' : 'text-slate-400'
                            }`}
                          >
                            {del.completed ? '[x]' : '[ ]'}
                          </span>
                          <span
                            className={
                              del.completed ? 'text-slate-500 line-through' : 'text-slate-700'
                            }
                          >
                            {del.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

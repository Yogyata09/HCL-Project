import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  AlertTriangle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  DeliverableItem,
  ProjectSpec,
  TestCaseItem,
  TestCaseStatus,
} from '../types/project';

interface ProjectDrawerProps {
  project: ProjectSpec | null;
  isCreating: boolean;
  nextIndex: number;
  onClose: () => void;
  onSave: (project: ProjectSpec, isNew: boolean) => void;
  onDuplicate: (project: ProjectSpec) => void;
  onDelete: (projectId: string) => void;
}

function createBlankProject(nextIndex: number): ProjectSpec {
  const uid = `${Date.now()}`;
  return {
    id: `proj-${uid}`,
    index: nextIndex,
    title: '',
    domain: '',
    stackFocus: '',
    dataSourceVerification: '',
    testCases: [
      { id: `tc-${uid}-1`, label: '', status: 'Pending' },
    ],
    acceptanceCriteria: [''],
    deliverables: [
      { id: `del-${uid}-1`, label: '', completed: false },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export const ProjectDrawer: React.FC<ProjectDrawerProps> = ({
  project,
  isCreating,
  nextIndex,
  onClose,
  onSave,
  onDuplicate,
  onDelete,
}) => {
  const [draft, setDraft] = useState<ProjectSpec | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isCreating) {
      setDraft(createBlankProject(nextIndex));
      setConfirmDelete(false);
      setValidationError(null);
    } else if (project) {
      setDraft(JSON.parse(JSON.stringify(project)) as ProjectSpec);
      setConfirmDelete(false);
      setValidationError(null);
    } else {
      setDraft(null);
    }
  }, [project, isCreating, nextIndex]);

  if (!draft) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setValidationError('Professional Project Title is required.');
      return;
    }
    if (!draft.domain.trim()) {
      setValidationError('Domain is required.');
      return;
    }

    const cleanedTestCases: TestCaseItem[] = draft.testCases
      .map((tc) => ({ ...tc, label: tc.label.trim() }))
      .filter((tc) => tc.label.length > 0);

    const cleanedCriteria = draft.acceptanceCriteria
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const cleanedDeliverables: DeliverableItem[] = draft.deliverables
      .map((d) => ({ ...d, label: d.label.trim() }))
      .filter((d) => d.label.length > 0);

    onSave(
      {
        ...draft,
        title: draft.title.trim(),
        domain: draft.domain.trim(),
        stackFocus: draft.stackFocus.trim() || 'Python / Oracle SQL / Power BI',
        dataSourceVerification:
          draft.dataSourceVerification.trim() || 'Pending verification specification',
        testCases:
          cleanedTestCases.length > 0
            ? cleanedTestCases
            : [
                {
                  id: `tc-${Date.now()}`,
                  label: 'TC-01: Source-to-target reconciliation parity check',
                  status: 'Pending',
                },
              ],
        acceptanceCriteria:
          cleanedCriteria.length > 0
            ? cleanedCriteria
            : ['100% row count and aggregate balance reconciliation'],
        deliverables:
          cleanedDeliverables.length > 0
            ? cleanedDeliverables
            : [
                {
                  id: `del-${Date.now()}`,
                  label: 'Python ETL package, Oracle SQL DDL, and Power BI .pbix',
                  completed: false,
                },
              ],
        updatedAt: new Date().toISOString(),
      },
      isCreating
    );
  };

  const updateTestCase = (
    id: string,
    patch: Partial<TestCaseItem>
  ) => {
    setDraft({
      ...draft,
      testCases: draft.testCases.map((tc) =>
        tc.id === id ? { ...tc, ...patch } : tc
      ),
    });
  };

  const cycleTestStatus = (status: TestCaseStatus): TestCaseStatus => {
    if (status === 'Pending') return 'Verified';
    if (status === 'Verified') return 'Needs Review';
    return 'Pending';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-label={isCreating ? 'New Project Specification' : 'Edit Project Specification'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white h-full border-l border-slate-200 flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="min-w-0">
            <div className="text-xs font-mono text-slate-500 tabular-nums">
              {isCreating
                ? `New Entry · Row #${String(draft.index).padStart(2, '0')}`
                : `Specification #${String(draft.index).padStart(2, '0')}`}
            </div>
            <h2 className="text-base font-semibold text-slate-900 truncate">
              {isCreating
                ? 'Create Project Specification'
                : draft.title || 'Project Specification'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {validationError ? (
            <div className="px-3.5 py-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md">
              {validationError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="spec-title"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Professional Project Title
              </label>
              <input
                id="spec-title"
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g., Multi-Warehouse Inventory Reconciliation Pipeline"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
              />
            </div>

            <div>
              <label
                htmlFor="spec-domain"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Domain
              </label>
              <input
                id="spec-domain"
                type="text"
                value={draft.domain}
                onChange={(e) => setDraft({ ...draft, domain: e.target.value })}
                placeholder="e.g., Finance & Risk"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="spec-stack"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Core Python / Oracle SQL / Power BI Focus
            </label>
            <textarea
              id="spec-stack"
              rows={3}
              value={draft.stackFocus}
              onChange={(e) => setDraft({ ...draft, stackFocus: e.target.value })}
              placeholder="Python (Polars, oracledb, pytest); Oracle SQL (MERGE, partitioning, analytical windows); Power BI (Star schema, DAX, RLS)"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 leading-relaxed focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
            />
          </div>

          <div>
            <label
              htmlFor="spec-verification"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Data Source and Verification Approach
            </label>
            <textarea
              id="spec-verification"
              rows={3}
              value={draft.dataSourceVerification}
              onChange={(e) =>
                setDraft({ ...draft, dataSourceVerification: e.target.value })
              }
              placeholder="Describe source feeds, synthetic/benchmark datasets, row-parity checks, and schema validation strategy..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 leading-relaxed focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
            />
          </div>

          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-700">
                Key Test Cases ({draft.testCases.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    testCases: [
                      ...draft.testCases,
                      {
                        id: `tc-${Date.now()}-${draft.testCases.length}`,
                        label: '',
                        status: 'Pending',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4973] hover:text-[#153a5c] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Test Case
              </button>
            </div>
            <div className="space-y-2">
              {draft.testCases.map((tc, idx) => (
                <div key={tc.id} className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateTestCase(tc.id, { status: cycleTestStatus(tc.status) })
                    }
                    title="Click to cycle verification status"
                    className={`mt-1 inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded border shrink-0 cursor-pointer transition-colors ${
                      tc.status === 'Verified'
                        ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                        : tc.status === 'Needs Review'
                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                        : 'text-slate-600 bg-slate-50 border-slate-200'
                    }`}
                  >
                    {tc.status === 'Verified' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : tc.status === 'Needs Review' ? (
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{tc.status}</span>
                  </button>
                  <input
                    type="text"
                    value={tc.label}
                    onChange={(e) => updateTestCase(tc.id, { label: e.target.value })}
                    placeholder={`TC-0${idx + 1}: Describe verifiable test condition...`}
                    className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
                  />
                  {draft.testCases.length > 1 ? (
                    <button
                      type="button"
                      aria-label="Remove test case"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          testCases: draft.testCases.filter((item) => item.id !== tc.id),
                        })
                      }
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-700">
                Measurable Acceptance Criteria ({draft.acceptanceCriteria.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    acceptanceCriteria: [...draft.acceptanceCriteria, ''],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4973] hover:text-[#153a5c] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Criterion
              </button>
            </div>
            <div className="space-y-2">
              {draft.acceptanceCriteria.map((criterion, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={criterion}
                    onChange={(e) => {
                      const next = [...draft.acceptanceCriteria];
                      next[idx] = e.target.value;
                      setDraft({ ...draft, acceptanceCriteria: next });
                    }}
                    placeholder="e.g., Batch runtime < 8 minutes; 100% ledger parity"
                    className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
                  />
                  {draft.acceptanceCriteria.length > 1 ? (
                    <button
                      type="button"
                      aria-label="Remove criterion"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          acceptanceCriteria: draft.acceptanceCriteria.filter(
                            (_, cIdx) => cIdx !== idx
                          ),
                        })
                      }
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-700">
                Industry-Grade Deliverables ({draft.deliverables.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    deliverables: [
                      ...draft.deliverables,
                      {
                        id: `del-${Date.now()}-${draft.deliverables.length}`,
                        label: '',
                        completed: false,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4973] hover:text-[#153a5c] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Deliverable
              </button>
            </div>
            <div className="space-y-2">
              {draft.deliverables.map((del) => (
                <div key={del.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={del.completed}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        deliverables: draft.deliverables.map((item) =>
                          item.id === del.id
                            ? { ...item, completed: e.target.checked }
                            : item
                        ),
                      })
                    }
                    aria-label="Mark deliverable completed"
                    className="h-4 w-4 rounded border-slate-300 text-[#1B4973] focus:ring-[#1B4973] cursor-pointer"
                  />
                  <input
                    type="text"
                    value={del.label}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        deliverables: draft.deliverables.map((item) =>
                          item.id === del.id ? { ...item, label: e.target.value } : item
                        ),
                      })
                    }
                    placeholder="e.g., Oracle DDL scripts, pytest suite, Power BI .pbix"
                    className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
                  />
                  {draft.deliverables.length > 1 ? (
                    <button
                      type="button"
                      aria-label="Remove deliverable"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          deliverables: draft.deliverables.filter(
                            (item) => item.id !== del.id
                          ),
                        })
                      }
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </form>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          {!isCreating ? (
            <div className="flex items-center gap-2">
              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDelete(draft.id)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer whitespace-nowrap"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-slate-200 rounded-md hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicate(draft)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Duplicate
                  </button>
                </>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1B4973] rounded-md hover:bg-[#153a5c] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isCreating ? 'Add to Matrix' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

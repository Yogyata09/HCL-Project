import React, { useRef, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Upload, X } from 'lucide-react';
import { ProjectSpec } from '../types/project';
import {
  downloadCsvFile,
  importProjectsFromText,
  serializeProjectsToMarkdown,
  serializeProjectsToTsv,
} from '../utils/exportUtils';

interface ImportExportModalProps {
  isOpen: boolean;
  projects: ProjectSpec[];
  onClose: () => void;
  onImportProjects: (imported: ProjectSpec[], mode: 'append' | 'replace') => void;
  onResetToDefaults: () => void;
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  isOpen,
  projects,
  onClose,
  onImportProjects,
  onResetToDefaults,
}) => {
  const [pasteInput, setPasteInput] = useState('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'tsv' | 'md' | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleCopy = async (kind: 'tsv' | 'md') => {
    const content =
      kind === 'tsv'
        ? serializeProjectsToTsv(projects)
        : serializeProjectsToMarkdown(projects);
    try {
      await navigator.clipboard.writeText(content);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setImportError('Clipboard access was denied by the browser.');
    }
  };

  const handleImportText = () => {
    const nextStart = importMode === 'append' ? projects.length + 1 : 1;
    const result = importProjectsFromText(pasteInput, nextStart);
    if (result.error) {
      setImportError(result.error);
      return;
    }
    setImportError(null);
    onImportProjects(result.projects, importMode);
    setPasteInput('');
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setPasteInput(text);
      setImportError(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Import and Export Matrix"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Export & Import Specification Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Download Excel-ready CSV, copy TSV for spreadsheets, or import existing CSV/TSV rows.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-3">
              Export Current Matrix ({projects.length} projects)
            </h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => downloadCsvFile(projects)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B4973] rounded-md hover:bg-[#153a5c] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download CSV (.csv)
              </button>

              <button
                type="button"
                onClick={() => handleCopy('tsv')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedType === 'tsv' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copiedType === 'tsv' ? 'Copied TSV for Excel' : 'Copy for Excel / Sheets (TSV)'}
              </button>

              <button
                type="button"
                onClick={() => handleCopy('md')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedType === 'md' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copiedType === 'md' ? 'Copied Markdown' : 'Copy Markdown Table'}
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-700">
                Import CSV or Paste Spreadsheet Rows
              </h3>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Load CSV / TSV File
                </button>
              </div>
            </div>

            <textarea
              rows={5}
              value={pasteInput}
              onChange={(e) => setPasteInput(e.target.value)}
              placeholder="Paste CSV rows or cells copied directly from Excel/Google Sheets matching the 8 matrix columns..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
            />

            {importError ? (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                {importError}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'append'}
                    onChange={() => setImportMode('append')}
                    className="text-[#1B4973] focus:ring-[#1B4973]"
                  />
                  Append to existing rows
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="text-[#1B4973] focus:ring-[#1B4973]"
                  />
                  Replace current matrix
                </label>
              </div>

              <button
                type="button"
                onClick={handleImportText}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1B4973] rounded-md hover:bg-[#153a5c] transition-colors cursor-pointer whitespace-nowrap"
              >
                Import Rows
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Changes are saved automatically in your browser.
            </span>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetToDefaults();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer whitespace-nowrap"
                >
                  Confirm Reset to Sample Data
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 hover:text-slate-900 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Sample Dataset
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

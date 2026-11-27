import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CategoryBudget,
  CleanedExpenseRow,
  RawExpenseRow,
} from '../types/expense';
import {
  exportExpensesToCsv,
  formatCurrency,
  parseExpenseCsv,
  roundMoney,
} from '../utils/expenseEngine';

interface TransactionsLedgerProps {
  rawRows: RawExpenseRow[];
  cleanedRows: CleanedExpenseRow[];
  budgets: CategoryBudget[];
  initialCategoryFilter?: string;
  onUpdateManualCategory: (id: string, category: string) => void;
  onDeleteExpense: (id: string) => void;
  onImportCsvRows: (rows: RawExpenseRow[], mode: 'append' | 'replace') => void;
}

export const TransactionsLedger: React.FC<TransactionsLedgerProps> = ({
  rawRows,
  cleanedRows,
  budgets,
  initialCategoryFilter = 'All',
  onUpdateManualCategory,
  onDeleteExpense,
  onImportCsvRows,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategoryFilter);
  const [entryFilter, setEntryFilter] = useState<
    'All' | 'Refunds' | 'Uncategorised' | 'Boundary'
  >('All');
  const [showCsvPanel, setShowCsvPanel] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvMode, setCsvMode] = useState<'append' | 'replace'>('append');
  const [csvError, setCsvError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rawTotal = useMemo(
    () => roundMoney(rawRows.reduce((s, r) => s + r.amount, 0)),
    [rawRows]
  );
  const cleanedTotal = useMemo(
    () => roundMoney(cleanedRows.reduce((s, r) => s + r.amount, 0)),
    [cleanedRows]
  );
  const parityDelta = roundMoney(Math.abs(rawTotal - cleanedTotal));

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cleanedRows
      .filter((r) => {
        if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
        if (entryFilter === 'Refunds' && !r.isRefund) return false;
        if (entryFilter === 'Uncategorised' && r.category !== 'Uncategorised') {
          return false;
        }
        if (entryFilter === 'Boundary' && !r.isMonthEndBoundary) return false;
        if (!q) return true;
        return (
          r.merchant.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.billingMonth.includes(q)
        );
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [cleanedRows, search, categoryFilter, entryFilter]);

  const handleImportSubmit = () => {
    const res = parseExpenseCsv(csvText);
    if (res.error) {
      setCsvError(res.error);
      return;
    }
    onImportCsvRows(res.rows, csvMode);
    setCsvText('');
    setCsvError(null);
    setShowCsvPanel(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(typeof reader.result === 'string' ? reader.result : '');
      setCsvError(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Source Reconciliation Strip */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div className="flex items-center gap-2 font-medium text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>CSV-to-Ledger Reconciliation</span>
          </div>
          <div className="font-mono tabular-nums text-slate-600">
            Raw CSV Sum:{' '}
            <span className="font-semibold text-slate-900">
              {formatCurrency(rawTotal)}
            </span>
          </div>
          <div className="font-mono tabular-nums text-slate-600">
            Categorised Ledger Sum:{' '}
            <span className="font-semibold text-slate-900">
              {formatCurrency(cleanedTotal)}
            </span>
          </div>
          <div className="font-mono tabular-nums text-slate-600">
            Discrepancy:{' '}
            <span className="font-semibold text-emerald-700">
              {formatCurrency(parityDelta)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCsvPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => exportExpensesToCsv(filteredRows)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1B4973] rounded-md hover:bg-[#153a5c] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export Cleaned CSV
          </button>
        </div>
      </div>

      {/* Collapsible CSV Import Panel */}
      {showCsvPanel ? (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Ingest Expense CSV
              </h3>
              <p className="text-xs text-slate-500">
                Columns: timestamp, merchant, description, amount (negative for refunds), payment_method
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() =>
                  setCsvText(
                    `timestamp,merchant,description,amount,payment_method\n2026-11-30 23:55,FreshMart Supermarket,Month-end boundary restock,88.40,Debit Card\n2026-11-30 16:10,Tech Depot Electronics,Cable return refund,-22.00,Credit Card\n2026-11-29 14:20,LOCAL VENDOR #991,Uncategorised coffee kiosk,14.75,UPI / Instant`
                  )
                }
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 cursor-pointer whitespace-nowrap"
              >
                Load Edge-Case CSV Sample
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Choose File
              </button>
            </div>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="2026-11-30 23:55,FreshMart Supermarket,Groceries,88.40,Debit Card"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
          />

          {csvError ? (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
              {csvError}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-xs text-slate-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={csvMode === 'append'}
                  onChange={() => setCsvMode('append')}
                />
                Append to existing transactions
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={csvMode === 'replace'}
                  onChange={() => setCsvMode('replace')}
                />
                Replace dataset
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCsvPanel(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportSubmit}
                className="px-4 py-1.5 text-xs font-medium text-white bg-[#1B4973] rounded-md hover:bg-[#153a5c] cursor-pointer"
              >
                Run Python Categoriser & Ingest
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Search & Edge-Case Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchant, description, month..."
              className="w-full pl-9 pr-8 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-1.5 pl-3 pr-8 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 cursor-pointer"
          >
            <option value="All">All Categories</option>
            {budgets.map((b) => (
              <option key={b.category} value={b.category}>
                {b.category}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-md">
            {(
              [
                { id: 'All', label: 'All Entries' },
                { id: 'Uncategorised', label: 'Uncategorised' },
                { id: 'Refunds', label: 'Refunds' },
                { id: 'Boundary', label: 'Month-End Boundary' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEntryFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  entryFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs font-mono text-slate-500 tabular-nums">
          Showing {filteredRows.length} of {cleanedRows.length} entries
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead>
              <tr className="bg-[#1B4973] text-white text-xs font-semibold">
                <th className="px-4 py-3 border-r border-white/15">Timestamp</th>
                <th className="px-4 py-3 border-r border-white/15">Month</th>
                <th className="px-4 py-3 border-r border-white/15">Merchant & Memo</th>
                <th className="px-4 py-3 border-r border-white/15">
                  Python Category (Editable)
                </th>
                <th className="px-4 py-3 border-r border-white/15">Rule / Flag</th>
                <th className="px-4 py-3 border-r border-white/15">Method</th>
                <th className="px-4 py-3 border-r border-white/15 text-right">
                  Amount
                </th>
                <th className="px-3 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px] text-slate-700">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-slate-500">
                    No expense records match the active filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-2.5 border-r border-slate-200 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {row.timestamp}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {row.billingMonth}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200">
                      <div className="font-medium text-slate-900">{row.merchant}</div>
                      <div className="text-xs text-slate-500">{row.description}</div>
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200">
                      <select
                        aria-label={`Category for ${row.merchant}`}
                        value={row.category}
                        onChange={(e) =>
                          onUpdateManualCategory(row.id, e.target.value)
                        }
                        className={`py-1 pl-2 pr-6 text-xs font-medium rounded border cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20 ${
                          row.category === 'Uncategorised'
                            ? 'bg-red-50 border-red-300 text-red-800'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      >
                        {budgets.map((b) => (
                          <option key={b.category} value={b.category}>
                            {b.category}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 text-xs text-slate-500 font-mono">
                      {[
                        row.ruleMatched ? `kw:${row.ruleMatched}` : 'unmatched',
                        row.isRefund ? 'REFUND' : null,
                        row.isMonthEndBoundary ? 'BOUNDARY' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 text-xs text-slate-600 whitespace-nowrap">
                      {row.paymentMethod}
                    </td>
                    <td
                      className={`px-4 py-2.5 border-r border-slate-200 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        row.isRefund ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {formatCurrency(row.amount)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(row.id)}
                        aria-label={`Delete ${row.merchant}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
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

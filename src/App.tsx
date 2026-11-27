import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  CATEGORISATION_RULES,
  CATEGORY_BUDGETS,
  INITIAL_DELIVERABLES,
  INITIAL_EXPENSES,
} from './data/expenseData';
import {
  CategoryBudget,
  DeliverableArtifact,
  ExpenseView,
  RawExpenseRow,
} from './types/expense';
import { categoriseExpenses } from './utils/expenseEngine';
import { ExpenseDashboard } from './components/ExpenseDashboard';
import { TransactionsLedger } from './components/TransactionsLedger';
import { SqlSchemaStudio } from './components/SqlSchemaStudio';
import { QaDeliverablesView } from './components/QaDeliverablesView';
import { AddExpenseModal } from './components/AddExpenseModal';

const EXPENSE_STORAGE_KEY = 'spendledger_expenses_v1';
const BUDGET_STORAGE_KEY = 'spendledger_budgets_v1';
const DELIVERABLES_STORAGE_KEY = 'spendledger_deliverables_v1';

export default function App() {
  const [rawExpenses, setRawExpenses] = useState<RawExpenseRow[]>(() => {
    try {
      const saved = localStorage.getItem(EXPENSE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as RawExpenseRow[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to seed expenses
    }
    return INITIAL_EXPENSES;
  });

  const [budgets, setBudgets] = useState<CategoryBudget[]>(() => {
    try {
      const saved = localStorage.getItem(BUDGET_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CategoryBudget[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to default budgets
    }
    return CATEGORY_BUDGETS;
  });

  const [deliverables, setDeliverables] = useState<DeliverableArtifact[]>(() => {
    try {
      const saved = localStorage.getItem(DELIVERABLES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as DeliverableArtifact[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return INITIAL_DELIVERABLES;
  });

  const [activeView, setActiveView] = useState<ExpenseView>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-11');
  const [ledgerCategoryJump, setLedgerCategoryJump] = useState<string>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(EXPENSE_STORAGE_KEY, JSON.stringify(rawExpenses));
    } catch {
      // Ignore storage failures
    }
  }, [rawExpenses]);

  useEffect(() => {
    try {
      localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(budgets));
    } catch {
      // Ignore storage failures
    }
  }, [budgets]);

  useEffect(() => {
    try {
      localStorage.setItem(
        DELIVERABLES_STORAGE_KEY,
        JSON.stringify(deliverables)
      );
    } catch {
      // Ignore storage failures
    }
  }, [deliverables]);

  const cleanedExpenses = useMemo(
    () => categoriseExpenses(rawExpenses, CATEGORISATION_RULES),
    [rawExpenses]
  );

  const availableMonths = useMemo(() => {
    const months = Array.from(
      new Set(cleanedExpenses.map((r) => r.billingMonth))
    ).sort();
    return months.length > 0 ? months : ['2026-11'];
  }, [cleanedExpenses]);

  useEffect(() => {
    if (!availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths[availableMonths.length - 1]);
    }
  }, [availableMonths, selectedMonth]);

  const handleUpdateBudgetLimit = (category: string, newLimit: number) => {
    setBudgets((prev) =>
      prev.map((b) =>
        b.category === category ? { ...b, monthlyLimit: newLimit } : b
      )
    );
  };

  const handleUpdateManualCategory = (id: string, category: string) => {
    setRawExpenses((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, manualCategory: category } : row
      )
    );
  };

  const handleDeleteExpense = (id: string) => {
    setRawExpenses((prev) => prev.filter((row) => row.id !== id));
  };

  const handleImportCsvRows = (
    rows: RawExpenseRow[],
    mode: 'append' | 'replace'
  ) => {
    setRawExpenses((prev) => (mode === 'replace' ? rows : [...prev, ...rows]));
  };

  const handleToggleDeliverable = (id: string) => {
    setDeliverables((prev) =>
      prev.map((d) => (d.id === id ? { ...d, completed: !d.completed } : d))
    );
  };

  const handleJumpToTransactions = (category?: string) => {
    setLedgerCategoryJump(category || 'All');
    setActiveView('transactions');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('dashboard');
            }}
            className="text-lg font-bold tracking-tight text-[#1B4973] whitespace-nowrap shrink-0"
          >
            SpendLedger
          </a>

          <nav
            aria-label="Primary workspace navigation"
            className="flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className={`py-4 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeView === 'dashboard'
                  ? 'border-[#1B4973] text-[#1B4973]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => {
                setLedgerCategoryJump('All');
                setActiveView('transactions');
              }}
              className={`py-4 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeView === 'transactions'
                  ? 'border-[#1B4973] text-[#1B4973]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Transactions
            </button>
            <button
              type="button"
              onClick={() => setActiveView('sql-schema')}
              className={`py-4 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeView === 'sql-schema'
                  ? 'border-[#1B4973] text-[#1B4973]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              SQL & Schema
            </button>
            <button
              type="button"
              onClick={() => setActiveView('qa-deliverables')}
              className={`py-4 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeView === 'qa-deliverables'
                  ? 'border-[#1B4973] text-[#1B4973]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              QA & Deliverables
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B4973] rounded-md hover:bg-[#153a5c] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Expense
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Personal Expense Tracker and Budget Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Banking & Finance · Python expense categorisation, Oracle PL/SQL budget checks, and monthly spend reconciliation.
            </p>
          </div>
        </div>

        {activeView === 'dashboard' ? (
          <ExpenseDashboard
            cleanedRows={cleanedExpenses}
            budgets={budgets}
            availableMonths={availableMonths}
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            onUpdateBudgetLimit={handleUpdateBudgetLimit}
            onViewTransactions={handleJumpToTransactions}
          />
        ) : activeView === 'transactions' ? (
          <TransactionsLedger
            key={ledgerCategoryJump}
            rawRows={rawExpenses}
            cleanedRows={cleanedExpenses}
            budgets={budgets}
            initialCategoryFilter={ledgerCategoryJump}
            onUpdateManualCategory={handleUpdateManualCategory}
            onDeleteExpense={handleDeleteExpense}
            onImportCsvRows={handleImportCsvRows}
          />
        ) : activeView === 'sql-schema' ? (
          <SqlSchemaStudio />
        ) : (
          <QaDeliverablesView
            rawRows={rawExpenses}
            cleanedRows={cleanedExpenses}
            budgets={budgets}
            selectedMonth={selectedMonth}
            deliverables={deliverables}
            onToggleDeliverable={handleToggleDeliverable}
          />
        )}
      </main>

      <AddExpenseModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={(row) => setRawExpenses((prev) => [...prev, row])}
      />
    </div>
  );
}

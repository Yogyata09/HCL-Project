export type PaymentMethod = 'Debit Card' | 'Credit Card' | 'Bank Transfer' | 'UPI / Instant';

export type ExpenseView = 'dashboard' | 'transactions' | 'sql-schema' | 'qa-deliverables';

export interface RawExpenseRow {
  id: string;
  timestamp: string; // ISO or YYYY-MM-DD HH:mm
  merchant: string;
  description: string;
  amount: number; // Positive = expense, Negative = refund
  paymentMethod: PaymentMethod;
  manualCategory?: string;
}

export interface CleanedExpenseRow extends RawExpenseRow {
  billingMonth: string; // YYYY-MM
  category: string; // 'Uncategorised' if unmatched
  isRefund: boolean;
  isMonthEndBoundary: boolean;
  ruleMatched: string | null;
}

export interface CategoryBudget {
  category: string;
  monthlyLimit: number;
  color: string;
}

export interface CategorisationRule {
  category: string;
  keywords: string[];
}

export type BudgetStatus = 'Within Budget' | 'Near Limit' | 'Budget Breach';

export interface BudgetCheckRow {
  category: string;
  color: string;
  grossSpend: number;
  refunds: number;
  netSpend: number;
  monthlyLimit: number;
  variance: number; // positive = remaining, negative = over budget
  utilizationPct: number;
  status: BudgetStatus;
  transactionCount: number;
}

export interface QaTestResult {
  id: string;
  code: string;
  name: string;
  description: string;
  passed: boolean;
  metricSummary: string;
  details: string;
}

export interface DeliverableArtifact {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

import {
  CategorisationRule,
  CategoryBudget,
  DeliverableArtifact,
  RawExpenseRow,
} from '../types/expense';

export const CATEGORY_BUDGETS: CategoryBudget[] = [
  { category: 'Groceries', monthlyLimit: 520, color: '#1B4973' },
  { category: 'Dining & Coffee', monthlyLimit: 240, color: '#2563EB' },
  { category: 'Utilities & Bills', monthlyLimit: 360, color: '#0F766E' },
  { category: 'Transit & Fuel', monthlyLimit: 180, color: '#D97706' },
  { category: 'Software & Subscriptions', monthlyLimit: 110, color: '#475569' },
  { category: 'Healthcare', monthlyLimit: 150, color: '#059669' },
  { category: 'Shopping & Retail', monthlyLimit: 220, color: '#7C3AED' },
  { category: 'Uncategorised', monthlyLimit: 0, color: '#DC2626' },
];

export const CATEGORISATION_RULES: CategorisationRule[] = [
  {
    category: 'Groceries',
    keywords: ['freshmart', 'wholefoods', 'grocery', 'supermarket', 'produce', 'bakery'],
  },
  {
    category: 'Dining & Coffee',
    keywords: ['cafe', 'coffee', 'bistro', 'kitchen', 'roasters', 'pizza', 'sushi', 'diner'],
  },
  {
    category: 'Utilities & Bills',
    keywords: ['electric', 'water', 'fiber', 'internet', 'telecom', 'gas bill', 'utility'],
  },
  {
    category: 'Transit & Fuel',
    keywords: ['metro', 'rail', 'fuel', 'shell', 'uber', 'transit', 'parking'],
  },
  {
    category: 'Software & Subscriptions',
    keywords: ['cloud', 'saas', 'github', 'adobe', 'spotify', 'hosting', 'software'],
  },
  {
    category: 'Healthcare',
    keywords: ['pharmacy', 'clinic', 'dental', 'medplus', 'health', 'lab'],
  },
  {
    category: 'Shopping & Retail',
    keywords: ['retail', 'apparel', 'electronics', 'depot', 'bookshop', 'store'],
  },
];

export const INITIAL_EXPENSES: RawExpenseRow[] = [
  // August 2026
  { id: 'exp-01', timestamp: '2026-08-03 09:15', merchant: 'FreshMart Supermarket', description: 'Weekly groceries & pantry', amount: 134.80, paymentMethod: 'Debit Card' },
  { id: 'exp-02', timestamp: '2026-08-06 18:40', merchant: 'City Electric Utility', description: 'Monthly power bill', amount: 142.00, paymentMethod: 'Bank Transfer' },
  { id: 'exp-03', timestamp: '2026-08-09 08:25', merchant: 'Northside Coffee Roasters', description: 'Espresso & beans', amount: 24.50, paymentMethod: 'Credit Card' },
  { id: 'exp-04', timestamp: '2026-08-12 12:10', merchant: 'Metro Rail Pass', description: 'Commuter reload', amount: 68.00, paymentMethod: 'UPI / Instant' },
  { id: 'exp-05', timestamp: '2026-08-15 14:05', merchant: 'Cloud Hosting Pro', description: 'Monthly server subscription', amount: 42.00, paymentMethod: 'Credit Card' },
  { id: 'exp-06', timestamp: '2026-08-19 16:30', merchant: 'FreshMart Supermarket', description: 'Produce and dairy', amount: 118.40, paymentMethod: 'Debit Card' },
  { id: 'exp-07', timestamp: '2026-08-22 19:50', merchant: 'Harbor Bistro', description: 'Team dinner', amount: 94.00, paymentMethod: 'Credit Card' },
  { id: 'exp-08', timestamp: '2026-08-26 11:20', merchant: 'FiberNet Telecom', description: 'Gigabit home internet', amount: 79.00, paymentMethod: 'Bank Transfer' },
  { id: 'exp-09', timestamp: '2026-08-29 15:10', merchant: 'MedPlus Pharmacy', description: 'Prescription refill', amount: 46.20, paymentMethod: 'Debit Card' },
  { id: 'exp-10', timestamp: '2026-08-31 23:45', merchant: 'Shell Fuel Station', description: 'Month-end boundary fuel fill', amount: 54.00, paymentMethod: 'Credit Card' },

  // September 2026
  { id: 'exp-11', timestamp: '2026-09-01 00:18', merchant: 'Cornerstone Bakery', description: 'Boundary morning bakery purchase', amount: 18.60, paymentMethod: 'Debit Card' },
  { id: 'exp-12', timestamp: '2026-09-04 17:20', merchant: 'WholeFoods Market', description: 'Weekly groceries', amount: 158.90, paymentMethod: 'Debit Card' },
  { id: 'exp-13', timestamp: '2026-09-07 09:05', merchant: 'City Electric Utility', description: 'September power bill', amount: 138.50, paymentMethod: 'Bank Transfer' },
  { id: 'exp-14', timestamp: '2026-09-10 13:15', merchant: 'Oak Street Kitchen', description: 'Client lunch', amount: 64.00, paymentMethod: 'Credit Card' },
  { id: 'exp-15', timestamp: '2026-09-14 10:45', merchant: 'Apparel & Co Retail', description: 'Workwear jacket', amount: 148.00, paymentMethod: 'Credit Card' },
  { id: 'exp-16', timestamp: '2026-09-17 16:00', merchant: 'Apparel & Co Retail', description: 'Partial size return refund', amount: -48.00, paymentMethod: 'Credit Card' },
  { id: 'exp-17', timestamp: '2026-09-21 08:40', merchant: 'FiberNet Telecom', description: 'Internet billing cycle', amount: 79.00, paymentMethod: 'Bank Transfer' },
  { id: 'exp-18', timestamp: '2026-09-24 19:00', merchant: 'WholeFoods Market', description: 'Household & pantry restock', amount: 144.20, paymentMethod: 'Debit Card' },
  { id: 'exp-19', timestamp: '2026-09-27 11:30', merchant: 'Cloud Hosting Pro', description: 'Monthly cloud suite', amount: 42.00, paymentMethod: 'Credit Card' },
  { id: 'exp-20', timestamp: '2026-09-30 23:50', merchant: 'Metro Rail Pass', description: 'Month-end boundary transit top-up', amount: 65.00, paymentMethod: 'UPI / Instant' },

  // October 2026
  { id: 'exp-21', timestamp: '2026-10-02 10:15', merchant: 'FreshMart Supermarket', description: 'Weekly groceries', amount: 149.30, paymentMethod: 'Debit Card' },
  { id: 'exp-22', timestamp: '2026-10-05 14:20', merchant: 'City Electric Utility', description: 'October power bill', amount: 131.00, paymentMethod: 'Bank Transfer' },
  { id: 'exp-23', timestamp: '2026-10-08 08:50', merchant: 'Northside Coffee Roasters', description: 'Coffee & pastries', amount: 31.40, paymentMethod: 'UPI / Instant' },
  { id: 'exp-24', timestamp: '2026-10-11 17:45', merchant: 'Shell Fuel Station', description: 'Highway fuel', amount: 62.50, paymentMethod: 'Credit Card' },
  { id: 'exp-25', timestamp: '2026-10-14 12:35', merchant: 'Dental Care Clinic', description: 'Routine hygiene checkup', amount: 115.00, paymentMethod: 'Debit Card' },
  { id: 'exp-26', timestamp: '2026-10-18 19:20', merchant: 'FreshMart Supermarket', description: 'Groceries & staples', amount: 162.80, paymentMethod: 'Debit Card' },
  { id: 'exp-27', timestamp: '2026-10-21 15:10', merchant: 'Tech Depot Electronics', description: 'USB-C dock & cables', amount: 138.00, paymentMethod: 'Credit Card' },
  { id: 'exp-28', timestamp: '2026-10-24 09:00', merchant: 'FiberNet Telecom', description: 'Monthly fiber plan', amount: 79.00, paymentMethod: 'Bank Transfer' },
  { id: 'exp-29', timestamp: '2026-10-28 20:15', merchant: 'Harbor Bistro', description: 'Dinner out', amount: 88.50, paymentMethod: 'Credit Card' },
  { id: 'exp-30', timestamp: '2026-10-31 23:52', merchant: 'Cloud Hosting Pro', description: 'Month-end boundary SaaS charge', amount: 42.00, paymentMethod: 'Credit Card' },

  // November 2026 (Current active month — includes budget breach, refunds, boundary date & uncategorised rows)
  { id: 'exp-31', timestamp: '2026-11-01 00:08', merchant: 'WholeFoods Market', description: 'Boundary midnight grocery order', amount: 164.50, paymentMethod: 'Debit Card' },
  { id: 'exp-32', timestamp: '2026-11-03 09:30', merchant: 'City Electric Utility', description: 'November power bill', amount: 146.00, paymentMethod: 'Bank Transfer' },
  { id: 'exp-33', timestamp: '2026-11-05 13:10', merchant: 'Oak Street Kitchen', description: 'Working lunch', amount: 74.20, paymentMethod: 'Credit Card' },
  { id: 'exp-34', timestamp: '2026-11-07 18:05', merchant: 'FreshMart Supermarket', description: 'Weekly groceries', amount: 142.75, paymentMethod: 'Debit Card' },
  { id: 'exp-35', timestamp: '2026-11-09 11:40', merchant: 'FreshMart Supermarket', description: 'Damaged item refund credit', amount: -24.50, paymentMethod: 'Debit Card' },
  { id: 'exp-36', timestamp: '2026-11-11 08:20', merchant: 'Northside Coffee Roasters', description: 'Coffee subscription & cups', amount: 46.80, paymentMethod: 'UPI / Instant' },
  { id: 'exp-37', timestamp: '2026-11-13 16:50', merchant: 'FiberNet Telecom', description: 'Home internet & backup line', amount: 98.00, paymentMethod: 'Bank Transfer' },
  { id: 'exp-38', timestamp: '2026-11-14 14:15', merchant: 'Municipal Water Utility', description: 'Bi-monthly water assessment', amount: 112.00, paymentMethod: 'Bank Transfer' },
  { id: 'exp-39', timestamp: '2026-11-16 19:45', merchant: 'Harbor Bistro', description: 'Anniversary dinner (pushes Dining over limit)', amount: 168.00, paymentMethod: 'Credit Card' },
  { id: 'exp-40', timestamp: '2026-11-18 10:12', merchant: 'Tech Depot Electronics', description: 'Ergonomic keyboard & mouse', amount: 175.00, paymentMethod: 'Credit Card' },
  { id: 'exp-41', timestamp: '2026-11-19 15:30', merchant: 'Tech Depot Electronics', description: 'Returned mouse refund', amount: -39.00, paymentMethod: 'Credit Card' },
  { id: 'exp-42', timestamp: '2026-11-21 09:05', merchant: 'Cloud Hosting Pro', description: 'Compute & storage plan', amount: 64.00, paymentMethod: 'Credit Card' },
  { id: 'exp-43', timestamp: '2026-11-22 12:00', merchant: 'SaaS Analytics Suite', description: 'Annual-split monthly seat', amount: 62.00, paymentMethod: 'Credit Card' },
  { id: 'exp-44', timestamp: '2026-11-23 17:15', merchant: 'Metro Rail Pass', description: 'Transit pass reload', amount: 72.00, paymentMethod: 'UPI / Instant' },
  { id: 'exp-45', timestamp: '2026-11-24 08:55', merchant: 'Shell Fuel Station', description: 'Fuel top-up', amount: 58.40, paymentMethod: 'Credit Card' },
  { id: 'exp-46', timestamp: '2026-11-25 11:20', merchant: 'MedPlus Pharmacy', description: 'Vitamins & wellness', amount: 52.30, paymentMethod: 'Debit Card' },
  { id: 'exp-47', timestamp: '2026-11-26 16:42', merchant: 'POS TERMINAL #8842', description: 'Unmapped local kiosk charge', amount: 34.50, paymentMethod: 'Debit Card' },
  { id: 'exp-48', timestamp: '2026-11-27 08:15', merchant: 'VENDOR REF 4091', description: 'Unclassified direct debit', amount: 28.00, paymentMethod: 'Bank Transfer' },
];

export const INITIAL_DELIVERABLES: DeliverableArtifact[] = [
  {
    id: 'del-1',
    title: 'Problem statement and KPI definitions',
    description: 'Formal scope covering net monthly spend, refund netting, budget utilisation %, and categorisation coverage.',
    completed: true,
  },
  {
    id: 'del-2',
    title: 'ER or star-schema diagram',
    description: 'FACT_EXPENSES joined to DIM_CATEGORY, DIM_DATE, DIM_PAYMENT_METHOD, DIM_BUDGET, and LOG_BUDGET_BREACH.',
    completed: true,
  },
  {
    id: 'del-3',
    title: 'Python cleaning script / notebook',
    description: 'Deterministic Pandas merchant normalisation, keyword categorisation, refund flagging, and CSV parity export.',
    completed: true,
  },
  {
    id: 'del-4',
    title: 'Oracle SQL scripts (DDL, load, queries, views)',
    description: 'Oracle tables, external/staging load, PL/SQL budget breach check procedure, and monthly reconciliation views.',
    completed: true,
  },
  {
    id: 'del-5',
    title: 'Power BI dashboard (.pbix) with slicers and drill-down',
    description: 'Interactive monthly spend dashboard with category pie chart, trend line, slicers, and transaction drill-down.',
    completed: true,
  },
  {
    id: 'del-6',
    title: 'Data-quality report',
    description: 'Automated test assertions for uncategorised expenses, refund entries, month-end boundaries, and $0.00 source parity.',
    completed: true,
  },
  {
    id: 'del-7',
    title: 'Insights summary',
    description: 'Executive summary highlighting breached categories, month-over-month spend trajectory, and uncategorised leakage.',
    completed: false,
  },
  {
    id: 'del-8',
    title: 'README, GitHub repository & demo video',
    description: 'Reproducible setup instructions, architecture overview, and recorded walkthrough of the pipeline and dashboard.',
    completed: false,
  },
];

export const ORACLE_DDL_SQL = `-- 1. Dimension & Fact Tables (Oracle 19c / 21c+)
CREATE TABLE DIM_CATEGORY (
    CATEGORY_ID      NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    CATEGORY_NAME    VARCHAR2(80) NOT NULL UNIQUE,
    MONTHLY_LIMIT    NUMBER(12,2) DEFAULT 0 NOT NULL,
    CREATED_AT       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE DIM_DATE (
    DATE_KEY         NUMBER(8) PRIMARY KEY, -- YYYYMMDD
    FULL_DATE        DATE NOT NULL,
    BILLING_MONTH    CHAR(7) NOT NULL,      -- YYYY-MM
    IS_MONTH_END     CHAR(1) CHECK (IS_MONTH_END IN ('Y','N'))
);

CREATE TABLE FACT_EXPENSES (
    EXPENSE_ID       VARCHAR2(36) PRIMARY KEY,
    TXN_TIMESTAMP    TIMESTAMP NOT NULL,
    DATE_KEY         NUMBER(8) NOT NULL REFERENCES DIM_DATE(DATE_KEY),
    CATEGORY_ID      NUMBER NOT NULL REFERENCES DIM_CATEGORY(CATEGORY_ID),
    MERCHANT_RAW     VARCHAR2(150) NOT NULL,
    DESCRIPTION_TXT  VARCHAR2(255),
    PAYMENT_METHOD   VARCHAR2(40) NOT NULL,
    AMOUNT           NUMBER(12,2) NOT NULL, -- Negative indicates refund
    IS_REFUND        CHAR(1) GENERATED ALWAYS AS (CASE WHEN AMOUNT < 0 THEN 'Y' ELSE 'N' END) VIRTUAL,
    LOADED_AT        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE LOG_BUDGET_BREACH (
    BREACH_ID        NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    BILLING_MONTH    CHAR(7) NOT NULL,
    CATEGORY_NAME    VARCHAR2(80) NOT NULL,
    NET_SPEND        NUMBER(12,2) NOT NULL,
    MONTHLY_LIMIT    NUMBER(12,2) NOT NULL,
    VARIANCE_AMT     NUMBER(12,2) NOT NULL,
    FLAGGED_AT       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`;

export const ORACLE_PLSQL_CHECK = `-- 2. PL/SQL Procedure: Monthly Budget Breach Detection
CREATE OR REPLACE PROCEDURE PRC_CHECK_MONTHLY_BUDGET (
    p_billing_month IN CHAR
) AS
BEGIN
    DELETE FROM LOG_BUDGET_BREACH WHERE BILLING_MONTH = p_billing_month;

    INSERT INTO LOG_BUDGET_BREACH (
        BILLING_MONTH, CATEGORY_NAME, NET_SPEND, MONTHLY_LIMIT, VARIANCE_AMT
    )
    SELECT
        d.BILLING_MONTH,
        c.CATEGORY_NAME,
        SUM(f.AMOUNT) AS NET_SPEND,
        c.MONTHLY_LIMIT,
        c.MONTHLY_LIMIT - SUM(f.AMOUNT) AS VARIANCE_AMT
    FROM FACT_EXPENSES f
    JOIN DIM_DATE d     ON f.DATE_KEY = d.DATE_KEY
    JOIN DIM_CATEGORY c ON f.CATEGORY_ID = c.CATEGORY_ID
    WHERE d.BILLING_MONTH = p_billing_month
      AND c.MONTHLY_LIMIT > 0
    GROUP BY d.BILLING_MONTH, c.CATEGORY_NAME, c.MONTHLY_LIMIT
    HAVING SUM(f.AMOUNT) > c.MONTHLY_LIMIT;

    COMMIT;
END PRC_CHECK_MONTHLY_BUDGET;
/`;

export const ORACLE_VIEWS_SQL = `-- 3. Reconciliation & Power BI Reporting Views
CREATE OR REPLACE VIEW VW_MONTHLY_SPEND_RECON AS
SELECT
    d.BILLING_MONTH,
    c.CATEGORY_NAME,
    COUNT(f.EXPENSE_ID) AS TXN_COUNT,
    SUM(CASE WHEN f.AMOUNT > 0 THEN f.AMOUNT ELSE 0 END) AS GROSS_SPEND,
    ABS(SUM(CASE WHEN f.AMOUNT < 0 THEN f.AMOUNT ELSE 0 END)) AS TOTAL_REFUNDS,
    SUM(f.AMOUNT) AS NET_SPEND,
    c.MONTHLY_LIMIT,
    CASE
        WHEN c.MONTHLY_LIMIT = 0 THEN 'Unbudgeted'
        WHEN SUM(f.AMOUNT) > c.MONTHLY_LIMIT THEN 'Budget Breach'
        WHEN SUM(f.AMOUNT) >= c.MONTHLY_LIMIT * 0.85 THEN 'Near Limit'
        ELSE 'Within Budget'
    END AS BUDGET_STATUS
FROM FACT_EXPENSES f
JOIN DIM_DATE d     ON f.DATE_KEY = d.DATE_KEY
JOIN DIM_CATEGORY c ON f.CATEGORY_ID = c.CATEGORY_ID
GROUP BY d.BILLING_MONTH, c.CATEGORY_NAME, c.MONTHLY_LIMIT;`;

export const PYTHON_CLEANING_SCRIPT = `# clean_and_categorise.py
import pandas as pd

CATEGORY_RULES = {
    "Groceries": ["freshmart", "wholefoods", "grocery", "supermarket", "bakery"],
    "Dining & Coffee": ["cafe", "coffee", "bistro", "kitchen", "roasters"],
    "Utilities & Bills": ["electric", "water", "fiber", "internet", "telecom"],
    "Transit & Fuel": ["metro", "rail", "fuel", "shell", "uber", "transit"],
    "Software & Subscriptions": ["cloud", "saas", "github", "adobe", "hosting"],
    "Healthcare": ["pharmacy", "clinic", "dental", "medplus"],
    "Shopping & Retail": ["retail", "apparel", "electronics", "depot"],
}

def categorise_merchant(merchant: str, description: str = "") -> str:
    text = f"{merchant} {description}".lower()
    for category, keywords in CATEGORY_RULES.items():
        if any(kw in text for kw in keywords):
            return category
    return "Uncategorised"

def process_expense_csv(csv_path: str) -> pd.DataFrame:
    df = pd.read_csv(csv_path)
    df["txn_timestamp"] = pd.to_datetime(df["timestamp"], errors="raise")
    df["billing_month"] = df["txn_timestamp"].dt.strftime("%Y-%m")
    df["amount"] = pd.to_numeric(df["amount"], errors="raise").round(2)
    df["is_refund"] = df["amount"] < 0
    df["category"] = df.apply(
        lambda r: categorise_merchant(str(r["merchant"]), str(r.get("description", ""))),
        axis=1,
    )

    # Reconcile monthly totals against raw source
    raw_sum = round(float(pd.read_csv(csv_path)["amount"].sum()), 2)
    clean_sum = round(float(df["amount"].sum()), 2)
    assert raw_sum == clean_sum, f"Parity mismatch: {raw_sum} != {clean_sum}"
    return df`;

# Data Dictionary

Covers the three raw CSV tables in `data/raw/` (`raw_expenses.csv`, `raw_category_budgets.csv`, and `raw_monthly_allowance.csv`).

| table | column | type | description | example/rule |
| :--- | :--- | :--- | :--- | :--- |
| raw_expenses | expense_id | VARCHAR2(36) | Unique transaction identifier from source feed | Example: `EXP-0275`. Rule: Primary key; deduplicate exact clones before Oracle load. |
| raw_expenses | txn_timestamp | TIMESTAMP / VARCHAR2(30) | Date and time when the student transaction occurred | Example: `2026-11-19 16:18`. Rule: Parse ISO & `DD/MM/YYYY HH:MM`; quarantine invalid dates; preserve month-end boundary dates in local `YYYY-MM`. |
| raw_expenses | merchant | VARCHAR2(150) | Raw merchant or vendor name on receipt/statement | Example: `Cornerstone Bakery`. Rule: Trim spaces & normalize casing; blank values route to `Uncategorised`. |
| raw_expenses | description | VARCHAR2(255) | Optional memo or item note for the transaction | Example: `Bread and breakfast items`. Rule: Nullable; combined with `merchant` for Python keyword categorisation. |
| raw_expenses | payment_method | VARCHAR2(40) | Payment channel used for the transaction | Example: `UPI / Instant`. Rule: Standardize variants (`upi`, `CREDIT_CARD`, `bank xfer`) to `Debit Card`, `Credit Card`, `Bank Transfer`, or `UPI / Instant`. |
| raw_expenses | amount | NUMBER(12,2) | Transaction monetary value (positive = spend, negative = refund) | Example: `24.04` or `-48.00`. Rule: Strip `$` symbols; reject non-numeric/blank/`0.00` rows; negative values set `IS_REFUND = 'Y'`. |
| raw_expenses | raw_category_hint | VARCHAR2(80) | Optional noisy category label supplied by raw source | Example: `Utilities & Bills` or blank. Rule: Nullable; ignored/overridden by deterministic Python keyword rules (`Uncategorised` fallback). |
| raw_category_budgets | category_id | NUMBER | Surrogate numeric identifier for each expense category | Example: `1`. Rule: Non-null integer primary key (`1`–`8`). |
| raw_category_budgets | category_name | VARCHAR2(80) | Standardized expense category name | Example: `Groceries`. Rule: Unique non-null text; must include `Uncategorised`. |
| raw_category_budgets | monthly_limit | NUMBER(12,2) | Maximum monthly spend cap before PL/SQL flags a breach | Example: `520.00`. Rule: `>= 0.00`; `0.00` denotes unbudgeted (`Uncategorised`); triggers `LOG_BUDGET_BREACH` when net spend > limit. |
| raw_category_budgets | effective_from | DATE | Start date when the category budget limit takes effect | Example: `2026-06-01`. Rule: Valid `YYYY-MM-DD` date. |
| raw_monthly_allowance | billing_month | CHAR(7) | Calendar month key matching `DIM_DATE.BILLING_MONTH` | Example: `2026-06`. Rule: Strict `YYYY-MM` format; unique per row. |
| raw_monthly_allowance | allowance_amount | NUMBER(12,2) | Base monthly student allowance received | Example: `1500.00`. Rule: Numeric `>= 0.00`; used to compute overall monthly savings/headroom. |
| raw_monthly_allowance | bonus_stipend | NUMBER(12,2) | Extra monthly scholarship or lab assistant stipend | Example: `150.00`. Rule: Numeric `>= 0.00`; added to `allowance_amount` for total monthly inflow. |
| raw_monthly_allowance | notes | VARCHAR2(150) | Short explanation of monthly budget context | Example: `Lab assistant stipend`. Rule: Nullable free-text note. |

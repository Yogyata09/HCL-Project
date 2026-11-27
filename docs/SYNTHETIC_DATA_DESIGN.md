# Synthetic Dataset Design (`data/raw/`)

Generated deterministically via `python/generate_synthetic_data.py` using fixed seed `SEED = 42`.

## 1. Tables, Columns, Types, and Row Counts

### `data/raw/raw_expenses.csv` — **316 rows**
| Column | Type | Description |
| :--- | :--- | :--- |
| `expense_id` | `VARCHAR2(36)` | Unique transaction key (`EXP-0001` .. `EXP-0310`, plus 6 duplicates) |
| `txn_timestamp` | `VARCHAR2(30)` / `TIMESTAMP` | Transaction date/time (mixed formats, boundary dates, and invalid dates) |
| `merchant` | `VARCHAR2(150)` | Raw merchant label |
| `description` | `VARCHAR2(255)` | Optional transaction memo |
| `payment_method` | `VARCHAR2(40)` | Payment channel (`Debit Card`, `Credit Card`, `Bank Transfer`, `UPI / Instant`) |
| `amount` | `NUMBER(12,2)` / `STRING` | Expense (`> 0`), Refund (`< 0`), or dirty/non-numeric strings |
| `raw_category_hint` | `VARCHAR2(80)` | Optional noisy source hint (blank on unmapped/dirty rows) |

### `data/raw/raw_category_budgets.csv` — **8 rows**
| Column | Type | Description |
| :--- | :--- | :--- |
| `category_id` | `NUMBER` | Surrogate primary key (`1` .. `8`) |
| `category_name` | `VARCHAR2(80)` | Standardized expense category (including `Uncategorised`) |
| `monthly_limit` | `NUMBER(12,2)` | Monthly budget ceiling (`0.00` for `Uncategorised`) |
| `effective_from` | `DATE` | Budget start date (`2026-06-01`) |

### `data/raw/raw_monthly_allowance.csv` — **6 rows**
| Column | Type | Description |
| :--- | :--- | :--- |
| `billing_month` | `CHAR(7)` | Billing month (`2026-06` .. `2026-11`) |
| `allowance_amount` | `NUMBER(12,2)` | Base monthly student allowance |
| `bonus_stipend` | `NUMBER(12,2)` | Extra lab/project stipend for that month |
| `notes` | `VARCHAR2(150)` | Month context note |

---

## 2. Injected Data-Quality Problems

| Defect Category | Count | Specific Defects Injected | Expected Cleaning / QA Handling |
| :--- | :---: | :--- | :--- |
| **Duplicates** | 6 rows | Exact duplicate rows cloned across `expense_id`, `txn_timestamp`, `merchant`, and `amount`. | Deduplicate on `expense_id` in Python and enforce idempotent `MERGE` in Oracle. |
| **Missing Values** | 10 rows | Blank `merchant`, blank `description`, missing `payment_method`, and empty `amount` strings. | Quarantine rows missing `amount`; default missing `payment_method` to `Unknown`; route blank merchants to `Uncategorised`. |
| **Invalid Values** | 8 rows | Impossible calendar date (`2026-02-30`), `"not_a_date"`, `"25:61"` hour/min, `"TBD"` / `"ERROR_AMT"`, `"0.00"` zero ping, `"CryptoToken"`, and `"-9999.00"` outlier refund. | Flag and isolate into a data-quality reject log rather than silently dropping or crashing ETL. |
| **Inconsistent Text** | 18 rows | Uppercase/lowercase merchant strings with extra spaces (`"  FRESHMART SUPERMARKET  "`), `"$"` currency prefixes (`"$42.50"`), `DD/MM/YYYY` date formatting, and payment variants (`"upi"`, `"CREDIT_CARD"`, `"bank xfer"`). | Strip whitespace, normalize casing, parse currency symbols, unify date formats, and standardize payment methods. |
| **Domain Edge Cases** | 12 rows | Unmapped terminals (`POS TERMINAL #8842`, `VENDOR REF 4091`), valid refunds (`-48.00`, `-29.50`, `-24.50`, `-39.00`), and month-end boundary timestamps (`23:51–23:56` vs `00:06–00:14`). | Route unmapped merchants to `Uncategorised`; set `IS_REFUND = 'Y'`; preserve exact `YYYY-MM` billing month. |

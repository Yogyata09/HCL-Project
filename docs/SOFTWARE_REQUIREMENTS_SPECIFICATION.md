# Software Requirements Specification (SRS)
**Project:** Personal Expense Tracker and Budget Dashboard  
**Domain:** Banking and Finance (College Student Allowance & Monthly Expenses)  
**Tools:** Microsoft Excel, Python, Oracle SQL & PL/SQL, Microsoft Power BI

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional, non-functional, data, and acceptance requirements for the **Personal Expense Tracker and Budget Dashboard**. It serves as the blueprint for building, verifying, and evaluating the end-to-end analytics pipeline from raw CSV ingestion in Excel and Python to Oracle SQL/PL-SQL budget checking and Power BI visualization.

### 1.2 Project Scope (Synopsis Summary)
College students managing a fixed monthly allowance often struggle to track spending accurately because raw transaction CSV logs contain inconsistent merchant names, refund credits, and uncategorised entries. Without automated cleaning and database checks, month-end boundary totals become error-prone and budget overruns are noticed too late. This system automates CSV cleaning and rule-based categorisation in Python, stores reconciled data in an Oracle star schema with PL/SQL budget-breach flagging, and presents monthly spend insights in an interactive Power BI dashboard. Live bank/UPI API integrations, investment tracking, and multi-user cloud authentication are out of scope.

---

## 2. Overall Description

### 2.1 Users
* **Primary User (College Student / Allowance Holder):** Generates or exports monthly expense CSVs, reviews uncategorised items, adjusts monthly category budget caps, and monitors spending trends and budget breaches in Power BI.
* **Secondary User (Faculty / Technical Reviewer):** Evaluates data-quality checks, Oracle SQL/PL-SQL scripts, star-schema integrity, and dashboard interactivity against documented test cases.

### 2.2 Assumptions
1. Input data comes from self-generated or sample expense CSV files verified in Microsoft Excel.
2. Positive numeric values in the `amount` column represent purchases, while negative values represent refund credits.
3. Timestamps reflect local student transaction time so month-end boundary dates (e.g., `23:55` on the 30th/31st vs. `00:08` on the 1st) map directly to their `YYYY-MM` billing month.
4. Monthly category limits are predefined in `DIM_CATEGORY` before executing the PL/SQL budget check.

### 2.3 Constraints
1. **Batch Offline Architecture:** No real-time bank or UPI API connections; updates run via CSV batch ingestion.
2. **Technology Stack:** Cleaning must use Python (`pandas`), persistence and breach checks must use Oracle SQL and PL/SQL, and reporting must use Microsoft Power BI (and Excel for source checks).
3. **Zero-Drop Policy:** Unmatched merchant names must never be dropped during ETL; they must be preserved under `Uncategorised`.

---

## 3. Functional Requirements

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| **FR1** | The system shall ingest raw expense CSV files containing transaction ID, timestamp, merchant, description, amount, and payment method. | Must Have |
| **FR2** | The Python cleaning module shall parse timestamps and assign every record to an exact `YYYY-MM` billing month, accurately handling month-end boundary dates (30th/31st late night and 1st early morning). | Must Have |
| **FR3** | The Python categorisation module shall map merchants and descriptions to predefined student expense categories using keyword rules and route unmatched records to `Uncategorised`. | Must Have |
| **FR4** | The system shall detect negative transaction amounts as refund credits (`IS_REFUND = 'Y'`) and net them against gross category spending without distorting gross purchase totals. | Must Have |
| **FR5** | Cleaned transactions shall be stored in an Oracle star schema consisting of `FACT_EXPENSES`, `DIM_CATEGORY`, `DIM_DATE`, and `LOG_BUDGET_BREACH`. | Must Have |
| **FR6** | The system shall reconcile monthly gross, refund, and net totals between the raw CSV source and Oracle SQL reporting views (`VW_MONTHLY_SPEND_RECON`). | Must Have |
| **FR7** | An Oracle PL/SQL procedure (`PRC_CHECK_MONTHLY_BUDGET`) shall compare net monthly spend per category against `MONTHLY_LIMIT` and log every over-budget category into `LOG_BUDGET_BREACH`. | Must Have |
| **FR8** | The Power BI dashboard shall display a category spend breakdown pie/donut chart and a multi-month spend trend line compared against the monthly budget cap. | Must Have |
| **FR9** | The Power BI dashboard shall provide interactive slicers for Billing Month, Category, and Payment Method, plus row-level drill-down to individual transactions. | Must Have |
| **FR10** | Users shall be able to manually reclassify `Uncategorised` entries, adjust category monthly limits, and export cleaned CSV outputs. | Should Have |
| **FR11** | The system shall provide an automated QA verification summary checking `Uncategorised` rows, refund netting, boundary dates, and source parity. | Should Have |

---

## 4. Non-Functional Requirements

| ID | Category | Requirement | How Measured |
| :--- | :--- | :--- | :--- |
| **NFR1** | Accuracy & Parity | Cleaned database monthly totals must match raw CSV source totals exactly. | Automated parity check asserts `ABS(Raw CSV Sum - Oracle View Sum) == $0.00` for every billing month. |
| **NFR2** | Performance (ETL) | Python cleaning and Oracle staging load must process typical student monthly logs rapidly. | Execution time of `clean_and_categorise.py` measured at `< 5 seconds` for up to 10,000 CSV rows. |
| **NFR3** | Responsiveness (BI) | Power BI slicers, cross-filtering, and drill-down queries must update smoothly. | Visual cross-filter refresh latency measured at `<= 2.0 seconds` per slicer interaction on Power BI Desktop. |
| **NFR4** | Determinism & Integrity | Re-running the Python script and Oracle `MERGE` load on the same CSV must produce identical results without duplicate rows. | Row-count comparison after repeated `MERGE` runs shows `0` duplicate `EXPENSE_ID` records and identical `LOG_BUDGET_BREACH` output. |
| **NFR5** | Maintainability | Categorisation rules and budget thresholds must be easy to update without rewriting core pipeline logic. | Verified by adding a new keyword to `CATEGORY_RULES` or updating `MONTHLY_LIMIT` in `DIM_CATEGORY` in under 2 minutes with zero code refactor. |
| **NFR6** | Usability & Clarity | Budget breaches and uncategorised items must be immediately distinguishable without relying on color alone. | UI/dashboard inspection confirms explicit text labels (`Budget Breach`, `Near Limit`, `Within Budget`, `Uncategorised`) paired with icons and tabular currency alignment. |

---

## 5. Data Requirements

### 5.1 Source CSV Input Schema (`data/sample_expenses.csv`)
| Column Name | Type | Nullable | Validation / Rule |
| :--- | :--- | :--- | :--- |
| `expense_id` | String (`VARCHAR2(36)`) | No | Unique transaction identifier |
| `timestamp` | Datetime (`YYYY-MM-DD HH:mm`) | No | Valid calendar timestamp; determines `BILLING_MONTH` |
| `merchant` | String (`VARCHAR2(150)`) | No | Trimmed merchant label used in keyword matching |
| `description` | String (`VARCHAR2(255)`) | Yes | Optional memo; included in keyword matching |
| `amount` | Decimal (`NUMBER(12,2)`) | No | Positive = purchase; Negative = refund credit; `!= 0` |
| `payment_method` | String (`VARCHAR2(40)`) | No | One of `Debit Card`, `Credit Card`, `Bank Transfer`, `UPI / Instant` |

### 5.2 Target Oracle Star Schema
* **`DIM_CATEGORY`:** `CATEGORY_ID` (PK), `CATEGORY_NAME` (Unique), `MONTHLY_LIMIT` (`NUMBER(12,2)`).
* **`DIM_DATE`:** `DATE_KEY` (PK, `YYYYMMDD`), `FULL_DATE`, `BILLING_MONTH` (`YYYY-MM`), `IS_MONTH_END` (`Y`/`N`).
* **`FACT_EXPENSES`:** `EXPENSE_ID` (PK), `TXN_TIMESTAMP`, `DATE_KEY` (FK), `CATEGORY_ID` (FK), `MERCHANT_RAW`, `DESCRIPTION_TXT`, `PAYMENT_METHOD`, `AMOUNT`, `IS_REFUND` (Virtual `Y`/`N`).
* **`LOG_BUDGET_BREACH`:** `BREACH_ID` (PK), `BILLING_MONTH`, `CATEGORY_NAME`, `NET_SPEND`, `MONTHLY_LIMIT`, `VARIANCE_AMT`, `FLAGGED_AT`.

---

## 6. Acceptance Criteria

1. **Monthly Totals Match Source:** Every monthly gross, refund, and net total displayed in Oracle views and Power BI reconciles to the raw Excel/CSV source with `$0.00` variance.
2. **PL/SQL Budget Breach Flagging:** Executing `PRC_CHECK_MONTHLY_BUDGET` flags 100% of categories where `NET_SPEND > MONTHLY_LIMIT` into `LOG_BUDGET_BREACH` and surfaces them in the dashboard.
3. **Edge-Case Test Cases Pass:**
   * **Uncategorised Expense:** Unmapped merchants are preserved in `Uncategorised` and never dropped.
   * **Refund Entries:** Negative amounts flag `IS_REFUND = 'Y'` and accurately reduce net spend for their category.
   * **Month-End Boundary Dates:** Transactions at the end of a month (30th/31st `23:45–23:59`) and start of the next month (1st `00:00–00:30`) bucket into their exact `YYYY-MM` billing month.
4. **Dashboard Completeness:** The Power BI dashboard renders a working category pie chart, a multi-month spend trend line, Billing Month/Category/Payment Method slicers, and transaction-level drill-down.

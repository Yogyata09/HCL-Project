# Project Synopsis: Personal Expense Tracker and Budget Dashboard

## Problem
College students managing a fixed monthly allowance often struggle to track where their money goes because raw transaction logs in sample or exported CSV files contain messy merchant names, refund credits, and uncategorised items. Without an automated cleaning process and structured database checks, calculating accurate net monthly spending—especially on month-end dates—is prone to errors, and overspending is noticed too late. This project solves that problem by using Python to clean and categorise expenses, Oracle SQL and PL/SQL to check monthly budgets, and Excel and Power BI to visualize spending trends clearly.

## Objectives
1. **Automate Expense Cleaning in Python:** Clean 100% of raw CSV records, sort transactions into clear spending categories using keyword rules, preserve negative refund entries, and group unmatched items under `Uncategorised`.
2. **Match Monthly Totals Exactly:** Load cleaned records into Oracle tables with accurate month-end date mapping so database monthly totals match the source CSV file with zero difference.
3. **Flag Overspending with PL/SQL:** Run an Oracle PL/SQL check that compares each category's net monthly spend against its budget limit and records any breach automatically.
4. **Build an Interactive Budget Dashboard:** Create a Power BI dashboard with a category pie chart, a monthly spend trend line, and filters (month, category, payment method) to drill down into individual transactions.

## Scope (In / Out)
* **In Scope:**
  * Creating and inspecting sample monthly student expense CSV files in Excel.
  * Cleaning, formatting dates, handling refunds, and categorising expenses in Python.
  * Designing Oracle star-schema tables, views, and a PL/SQL budget-breach check.
  * Building an interactive Power BI dashboard with slicers, category pie chart, and trend line.
  * Testing edge cases: uncategorised expenses, refund entries, and month-end boundary dates.
* **Out of Scope:**
  * Live banking API connections or real-time bank/UPI account syncing.
  * Automated stock/investment tracking, loan calculators, or tax filing.
  * Mobile app deployment or multi-user cloud authentication.

## Data Source
* **Primary Data:** Self-generated and sample student expense CSV files reviewed in Excel, covering multiple months of allowance spending (groceries, food & coffee, utilities, transit, subscriptions, healthcare, and shopping), including deliberate edge cases such as uncategorised merchants, refund credits (negative amounts), and month-end timestamps.
* **Verification Approach:** Reconcile monthly category totals and grand totals from the raw CSV against Oracle SQL summary views to ensure 100% accuracy.

## Tools
* **Microsoft Excel:** Initial CSV data creation, quick manual inspection, and total cross-checking.
* **Python:** Data cleaning, date formatting, refund handling, and rule-based expense categorisation.
* **Oracle SQL & PL/SQL:** Database schema design (fact and dimension tables), reporting views, monthly reconciliation queries, and automated budget-breach checks.
* **Microsoft Power BI:** Interactive monthly spend dashboard with slicers, category pie chart, trend line, and transaction drill-down.

## Deliverables
1. Problem statement, business questions, and KPI definitions (`docs/PROBLEM_STATEMENT_AND_KPIS.md`).
2. Star-schema / ER diagram (`docs/STAR_SCHEMA_AND_ER.md`).
3. Python cleaning and categorisation script (`python/clean_and_categorise.py`).
4. Oracle SQL scripts: DDL, load/queries, PL/SQL budget check, and reporting views (`sql/`).
5. Power BI dashboard specification & interactive dashboard (`docs/POWERBI_DASHBOARD_SPEC.md`).
6. Data-quality report (`docs/DATA_QUALITY_REPORT.md`).
7. Insights summary (`docs/INSIGHTS_SUMMARY.md`), `README.md`, GitHub repository, and demo video.

## 6-Week Plan

| Week | Key Focus | Main Tasks |
| :--- | :--- | :--- |
| **Week 1** | Planning & Data Setup | Finalize problem statement, KPIs, and budget limits; generate multi-month sample CSV data in Excel including refunds, uncategorised items, and month-end dates. |
| **Week 2** | Python Cleaning Pipeline | Write Python script to parse dates, flag refunds, apply keyword rules for categories, route unmatched rows to `Uncategorised`, and verify totals against Excel. |
| **Week 3** | Oracle Schema & Load | Design the ER/star schema; write Oracle DDL scripts to create tables and load cleaned expense data; test month-end boundary date mapping. |
| **Week 4** | PL/SQL & Reconciliation | Build the PL/SQL procedure to detect and log budget breaches; create Oracle SQL views for monthly reconciliation and confirm $0.00 difference with CSV source. |
| **Week 5** | Power BI Dashboard | Connect Power BI to Oracle views/cleaned data; build KPI cards, category pie chart, monthly trend line, slicers, and transaction drill-down page. |
| **Week 6** | Testing & Final Submission | Run all QA test cases, write the data-quality report and insights summary, polish the `README.md`, upload everything to GitHub, and record the demo video. |

## Expected Outcome
By the end of the 6 weeks, the project will deliver a complete, end-to-end personal finance analytics pipeline tailored for student budgeting. Users will be able to load monthly expense CSVs, trust that refunds and month-end dates reconcile accurately, automatically spot over-budget categories through PL/SQL checks, and explore monthly spending patterns visually in Power BI.

# Problem Statement, Business Questions, and KPI Definitions

## Problem Statement
College students managing a fixed monthly allowance often struggle to track where their money goes because raw transaction logs in sample or exported CSV files contain inconsistent merchant names, refund credits, and uncategorised entries. Without an automated cleaning pipeline and structured database checks, calculating accurate net monthly spend—especially around month-end boundary dates—becomes error-prone, and category overspending is only noticed after the allowance runs out. This project solves that gap by using Python for rule-based expense categorisation, Oracle SQL and PL/SQL for monthly reconciliation and automated budget-breach flagging, and Power BI for an interactive dashboard that turns raw expense records into actionable monthly budget insights.

---

## 4 Measurable Objectives
1. **Automate CSV Cleaning & Categorisation in Python:** Process 100% of raw CSV records using keyword matching while isolating unmatched rows under `Uncategorised` and retaining negative refund entries.
2. **Achieve $0.00 Source-to-Ledger Reconciliation in Oracle SQL:** Reconcile monthly category and grand totals between raw CSV files and Oracle reporting views with zero variance.
3. **Flag Budget Breaches via PL/SQL:** Automatically identify and log 100% of categories where net monthly spend exceeds the assigned monthly budget cap.
4. **Deliver an Interactive Power BI Monthly Spend Dashboard:** Provide a category pie chart, monthly spend trend line, and slicers with drill-down to inspect individual transactions.

---

## 5 Business Questions
1. Which expense categories consume the largest share of the monthly student allowance?
2. Which categories exceeded their monthly budget limit, and by what dollar amount and percentage after refunds?
3. How is total net monthly spending trending across consecutive months relative to the allowance cap?
4. What share of transactions and spend remains `Uncategorised`, and which merchants need new rules?
5. How do payment methods and month-end boundary transactions influence category overspending?

---

## KPI Definitions

| KPI Name | Formula / Definition | Target / Threshold |
| :--- | :--- | :--- |
| **Gross Monthly Spend** | `SUM(AMOUNT) WHERE AMOUNT > 0` within `BILLING_MONTH` | Tracked per month |
| **Refunds Credited** | `ABS(SUM(AMOUNT)) WHERE AMOUNT < 0` within `BILLING_MONTH` | Netted accurately |
| **Net Monthly Spend** | `Gross Monthly Spend - Refunds Credited` (`SUM(AMOUNT)`) | `<= Monthly Allowance Cap` |
| **Budget Variance ($)** | `Monthly Limit - Net Monthly Spend` | `>= $0.00` (`< 0` = Breach) |
| **Budget Utilisation (%)** | `(Net Monthly Spend / Monthly Limit) * 100` | `< 85%` Nominal, `85–100%` Near Limit, `> 100%` Breach |
| **Categorisation Rate (%)** | `(Categorised Txns / Total Txns) * 100` | `>= 95%` |
| **Source Parity Delta ($)** | `ABS(Raw CSV Net - Oracle View Net)` | `$0.00` (Zero variance) |

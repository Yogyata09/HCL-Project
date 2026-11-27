-- sql/queries.sql
-- 7 Business Question Queries (SQLite syntax with Oracle SQL differences marked)

-- QUERY_NAME: q1_category_spend_share
-- Q1: Which expense categories consume the largest share of monthly spending?
-- [Oracle diff]: Replace ROUND(..., 2) with ROUND(..., 2); NULLIF works identically in Oracle.
SELECT
    d.billing_month,
    c.category_name,
    COUNT(f.expense_id) AS txn_count,
    ROUND(SUM(f.amount), 2) AS net_spend,
    ROUND(
        SUM(f.amount) * 100.0 / NULLIF(SUM(SUM(f.amount)) OVER (PARTITION BY d.billing_month), 0),
        2
    ) AS pct_of_month_spend
FROM fact_expenses f
JOIN dim_date d     ON f.date_key = d.date_key
JOIN dim_category c ON f.category_id = c.category_id
GROUP BY d.billing_month, c.category_name
ORDER BY d.billing_month DESC, net_spend DESC;

-- QUERY_NAME: q2_budget_breach_status
-- Q2: Which categories breached their monthly budget limit, and by how much?
-- [Oracle diff]: Replace SQLite CASE numeric math with NUMBER(12,2) columns; same CASE/HAVING logic runs inside PL/SQL PRC_CHECK_MONTHLY_BUDGET.
SELECT
    d.billing_month,
    c.category_name,
    ROUND(SUM(f.amount), 2) AS net_spend,
    ROUND(c.monthly_limit, 2) AS monthly_limit,
    ROUND(c.monthly_limit - SUM(f.amount), 2) AS variance_amt,
    CASE
        WHEN c.category_name = 'Uncategorised' AND SUM(f.amount) > 0 THEN 'Needs Classification'
        WHEN c.monthly_limit = 0 THEN 'Unbudgeted'
        WHEN SUM(f.amount) > c.monthly_limit THEN 'Budget Breach'
        WHEN SUM(f.amount) >= c.monthly_limit * 0.85 THEN 'Near Limit'
        ELSE 'Within Budget'
    END AS budget_status
FROM fact_expenses f
JOIN dim_date d     ON f.date_key = d.date_key
JOIN dim_category c ON f.category_id = c.category_id
GROUP BY d.billing_month, c.category_name, c.monthly_limit
ORDER BY d.billing_month DESC, variance_amt ASC;

-- QUERY_NAME: q3_monthly_spend_mom_trend
-- Q3: How is total net spending trending month-over-month (LAG) vs. monthly allowance?
-- [Oracle diff]: LAG(...) OVER (ORDER BY ...) syntax is identical in Oracle; SQLite uses ROUND(x, 2) whereas Oracle uses NVL() instead of COALESCE() optionally.
WITH monthly_totals AS (
    SELECT
        d.billing_month,
        a.total_inflow AS monthly_allowance,
        ROUND(SUM(f.amount), 2) AS net_spend
    FROM fact_expenses f
    JOIN dim_date d      ON f.date_key = d.date_key
    JOIN dim_allowance a ON d.billing_month = a.billing_month
    GROUP BY d.billing_month, a.total_inflow
)
SELECT
    billing_month,
    monthly_allowance,
    net_spend,
    LAG(net_spend) OVER (ORDER BY billing_month) AS prev_month_spend,
    ROUND(net_spend - COALESCE(LAG(net_spend) OVER (ORDER BY billing_month), net_spend), 2) AS mom_delta,
    ROUND(monthly_allowance - net_spend, 2) AS allowance_surplus,
    CASE
        WHEN net_spend > monthly_allowance THEN 'Over Allowance'
        ELSE 'Within Allowance'
    END AS allowance_status
FROM monthly_totals
ORDER BY billing_month;

-- QUERY_NAME: q4_refund_impact_by_category
-- Q4: How much did refund credits reduce gross spending per category and month?
-- [Oracle diff]: SQLite stores is_refund as 0/1 INTEGER; Oracle stores IS_REFUND as 'Y'/'N' CHAR(1) (CASE WHEN f.IS_REFUND = 'Y' ...).
SELECT
    d.billing_month,
    c.category_name,
    ROUND(SUM(CASE WHEN f.amount > 0 THEN f.amount ELSE 0 END), 2) AS gross_spend,
    ROUND(ABS(SUM(CASE WHEN f.is_refund = 1 THEN f.amount ELSE 0 END)), 2) AS refunds_credited,
    ROUND(SUM(f.amount), 2) AS net_spend,
    SUM(CASE WHEN f.is_refund = 1 THEN 1 ELSE 0 END) AS refund_count
FROM fact_expenses f
JOIN dim_date d     ON f.date_key = d.date_key
JOIN dim_category c ON f.category_id = c.category_id
GROUP BY d.billing_month, c.category_name
HAVING SUM(CASE WHEN f.is_refund = 1 THEN 1 ELSE 0 END) > 0
ORDER BY d.billing_month DESC, refunds_credited DESC;

-- QUERY_NAME: q5_uncategorised_leakage_audit
-- Q5: Which unmapped merchants remain Uncategorised and require new Python rules?
-- [Oracle diff]: Use FETCH FIRST 50 ROWS ONLY or standard WHERE filter; MAX(f.TXN_TIMESTAMP) works identically on TIMESTAMP in Oracle.
SELECT
    d.billing_month,
    f.merchant,
    COUNT(f.expense_id) AS occurrences,
    ROUND(SUM(f.amount), 2) AS uncategorised_spend,
    MAX(f.txn_timestamp) AS latest_txn,
    CASE
        WHEN SUM(f.amount) >= 25 THEN 'High Priority Rule'
        ELSE 'Low Value Unmapped'
    END AS rule_priority
FROM fact_expenses f
JOIN dim_date d     ON f.date_key = d.date_key
JOIN dim_category c ON f.category_id = c.category_id
WHERE c.category_name = 'Uncategorised'
GROUP BY d.billing_month, f.merchant
ORDER BY d.billing_month DESC, uncategorised_spend DESC;

-- QUERY_NAME: q6_payment_method_breakdown
-- Q6: How does spending distribute across payment methods (UPI, Cards, Bank Transfer)?
-- [Oracle diff]: Identical ANSI JOIN, GROUP BY, and CASE syntax in Oracle 19c+.
SELECT
    pm.method_name,
    CASE
        WHEN pm.method_name IN ('Debit Card', 'Credit Card') THEN 'Card Channel'
        WHEN pm.method_name = 'UPI / Instant' THEN 'Instant Digital'
        WHEN pm.method_name = 'Bank Transfer' THEN 'Direct Bank'
        ELSE 'Unverified Channel'
    END AS channel_group,
    COUNT(f.expense_id) AS txn_count,
    ROUND(SUM(f.amount), 2) AS net_spend,
    ROUND(AVG(f.amount), 2) AS avg_ticket_size
FROM fact_expenses f
JOIN dim_payment_method pm ON f.payment_method_id = pm.payment_method_id
GROUP BY pm.method_name
ORDER BY net_spend DESC;

-- QUERY_NAME: q7_month_end_boundary_audit
-- Q7: How much spending occurs on month-end boundary dates (1st or last day of month)?
-- [Oracle diff]: Oracle uses d.IS_MONTH_END = 'Y' OR EXTRACT(DAY FROM d.FULL_DATE) = 1 instead of integer 0/1 flag.
SELECT
    d.billing_month,
    CASE
        WHEN d.is_month_end_boundary = 1 THEN 'Boundary Date (1st / Month-End)'
        ELSE 'Mid-Month'
    END AS date_window,
    COUNT(f.expense_id) AS txn_count,
    ROUND(SUM(f.amount), 2) AS net_spend
FROM fact_expenses f
JOIN dim_date d ON f.date_key = d.date_key
GROUP BY d.billing_month, d.is_month_end_boundary
ORDER BY d.billing_month, d.is_month_end_boundary DESC;

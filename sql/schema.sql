-- sql/schema.sql
-- SQLite Star Schema DDL for Personal Expense Tracker and Budget Dashboard

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS log_budget_breach;
DROP TABLE IF EXISTS fact_expenses;
DROP TABLE IF EXISTS dim_payment_method;
DROP TABLE IF EXISTS dim_date;
DROP TABLE IF EXISTS dim_allowance;
DROP TABLE IF EXISTS dim_category;

CREATE TABLE dim_category (
    category_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    category_name    TEXT    NOT NULL UNIQUE,
    monthly_limit    REAL    NOT NULL DEFAULT 0.00 CHECK (monthly_limit >= 0),
    effective_from   TEXT    NOT NULL CHECK (length(effective_from) = 10)
);

CREATE TABLE dim_allowance (
    billing_month    TEXT    PRIMARY KEY CHECK (length(billing_month) = 7),
    allowance_amount REAL    NOT NULL CHECK (allowance_amount >= 0),
    bonus_stipend    REAL    NOT NULL DEFAULT 0.00 CHECK (bonus_stipend >= 0),
    total_inflow     REAL    GENERATED ALWAYS AS (round(allowance_amount + bonus_stipend, 2)) STORED,
    notes            TEXT
);

CREATE TABLE dim_date (
    date_key              INTEGER PRIMARY KEY CHECK (date_key BETWEEN 19000101 AND 29991231),
    full_date             TEXT    NOT NULL UNIQUE CHECK (length(full_date) = 10),
    billing_month         TEXT    NOT NULL REFERENCES dim_allowance(billing_month),
    day_of_month          INTEGER NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
    is_month_end_boundary INTEGER NOT NULL DEFAULT 0 CHECK (is_month_end_boundary IN (0, 1))
);

CREATE TABLE dim_payment_method (
    payment_method_id INTEGER PRIMARY KEY AUTOINCREMENT,
    method_name       TEXT    NOT NULL UNIQUE CHECK (
        method_name IN ('Debit Card', 'Credit Card', 'Bank Transfer', 'UPI / Instant', 'Unknown / Other')
    )
);

CREATE TABLE fact_expenses (
    expense_id        TEXT    PRIMARY KEY,
    txn_timestamp     TEXT    NOT NULL,
    date_key          INTEGER NOT NULL REFERENCES dim_date(date_key),
    category_id       INTEGER NOT NULL REFERENCES dim_category(category_id),
    payment_method_id INTEGER NOT NULL REFERENCES dim_payment_method(payment_method_id),
    merchant          TEXT    NOT NULL CHECK (length(trim(merchant)) > 0),
    description       TEXT    NOT NULL DEFAULT 'No description',
    amount            REAL    NOT NULL CHECK (amount <> 0),
    is_refund         INTEGER GENERATED ALWAYS AS (CASE WHEN amount < 0 THEN 1 ELSE 0 END) STORED
);

CREATE TABLE log_budget_breach (
    breach_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    billing_month     TEXT    NOT NULL REFERENCES dim_allowance(billing_month),
    category_id       INTEGER NOT NULL REFERENCES dim_category(category_id),
    net_spend         REAL    NOT NULL,
    monthly_limit     REAL    NOT NULL CHECK (monthly_limit >= 0),
    variance_amt      REAL    NOT NULL,
    flagged_at        TEXT    NOT NULL DEFAULT (datetime('now')),
    UNIQUE (billing_month, category_id)
);

CREATE INDEX idx_fact_expenses_date ON fact_expenses (date_key);
CREATE INDEX idx_fact_expenses_cat  ON fact_expenses (category_id);
CREATE INDEX idx_fact_expenses_pm   ON fact_expenses (payment_method_id);

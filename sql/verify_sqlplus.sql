-- SQL*Plus runner and spool log for the Oracle scripts present in this project.
-- Run from the repository root in a disposable/empty Oracle schema:
--   sqlplus username@service @sql/verify_sqlplus.sql
-- Smoke-check only: 02_load_and_queries.sql creates an empty STG_EXPENSES table
-- and merges its contents; these checked-in scripts do not bulk-load the CSV.
-- A fresh-schema run therefore reports zero fact rows. Never put credentials here.

SET ECHO ON
SET FEEDBACK ON
SET HEADING ON
SET PAGESIZE 100
SET LINESIZE 220
SET SERVEROUTPUT ON
SET VERIFY OFF
WHENEVER SQLERROR EXIT SQL.SQLCODE ROLLBACK

SPOOL reports\oracle_verification.log

PROMPT === 01: Oracle star-schema DDL and category seeds ===
@sql\01_star_schema_ddl.sql

PROMPT === 02: Staging load pattern and SQL reconciliation queries ===
@sql\02_load_and_queries.sql

PROMPT === 03: PL/SQL monthly budget check ===
@sql\03_plsql_budget_check.sql

PROMPT === 04: Power BI reporting views ===
@sql\04_reporting_views.sql

PROMPT === Verification: fact and breach row counts ===
SELECT COUNT(*) AS FACT_ROW_COUNT FROM FACT_EXPENSES;
SELECT COUNT(*) AS BREACH_ROW_COUNT FROM LOG_BUDGET_BREACH;

PROMPT === Verification: overall gross, refunds, and net ===
SELECT
    COUNT(*) AS TXN_COUNT,
    ROUND(SUM(CASE WHEN AMOUNT > 0 THEN AMOUNT ELSE 0 END), 2) AS GROSS_SPEND,
    ROUND(ABS(SUM(CASE WHEN AMOUNT < 0 THEN AMOUNT ELSE 0 END)), 2) AS REFUNDS_CREDITED,
    ROUND(SUM(AMOUNT), 2) AS NET_SPEND
FROM FACT_EXPENSES;

PROMPT === Verification: reporting views ===
SELECT COUNT(*) AS MONTHLY_RECON_ROWS FROM VW_MONTHLY_SPEND_RECON;
SELECT COUNT(*) AS EXPENSE_DETAIL_ROWS FROM VW_POWERBI_EXPENSE_DETAIL;

SPOOL OFF
EXIT SUCCESS

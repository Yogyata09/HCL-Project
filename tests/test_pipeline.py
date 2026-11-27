"""
tests/test_pipeline.py
Automated data-quality and pipeline reconciliation test suite for
Personal Expense Tracker and Budget Dashboard.

Checks:
  TC-01: No duplicate keys (CSV & SQLite)
  TC-02: No missing required fields
  TC-03: Valid value ranges & canonical formats
  TC-04: Python CSV totals equal SQLite fact totals ($0.00 delta)
  TC-05: Every fact row has a matching dimension row (referential integrity)
  TC-06: Zero silent drops (raw == clean + quarantined + duplicates)

Prints PASS/FAIL per test case and writes reports/test_results.csv.
"""

import argparse
import csv
import re
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

VALID_PAYMENT_METHODS = {
    "Debit Card",
    "Credit Card",
    "Bank Transfer",
    "UPI / Instant",
    "Unknown / Other",
}


def read_csv_rows(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def test_no_duplicate_keys(clean_dir: Path, db_path: Path) -> tuple[bool, str]:
    expenses = read_csv_rows(clean_dir / "clean_expenses.csv")
    budgets = read_csv_rows(clean_dir / "clean_category_budgets.csv")
    allowance = read_csv_rows(clean_dir / "clean_monthly_allowance.csv")

    exp_ids = [r["expense_id"] for r in expenses]
    cat_ids = [r["category_id"] for r in budgets]
    cat_names = [r["category_name"] for r in budgets]
    months = [r["billing_month"] for r in allowance]

    issues = []
    if len(exp_ids) != len(set(exp_ids)):
        issues.append(f"clean_expenses duplicate expense_id count={len(exp_ids) - len(set(exp_ids))}")
    if len(cat_ids) != len(set(cat_ids)) or len(cat_names) != len(set(cat_names)):
        issues.append("clean_category_budgets duplicate category_id or category_name")
    if len(months) != len(set(months)):
        issues.append("clean_monthly_allowance duplicate billing_month")

    conn = sqlite3.connect(db_path)
    try:
        dup_sql = conn.execute(
            "SELECT COUNT(*) FROM (SELECT expense_id FROM fact_expenses GROUP BY expense_id HAVING COUNT(*) > 1)"
        ).fetchone()[0]
        if dup_sql > 0:
            issues.append(f"fact_expenses duplicate keys in SQLite={dup_sql}")
    finally:
        conn.close()

    if issues:
        return False, "; ".join(issues)
    return True, f"0 duplicate keys across {len(expenses)} expenses, {len(budgets)} categories, {len(allowance)} months"


def test_no_missing_required_fields(clean_dir: Path, db_path: Path) -> tuple[bool, str]:
    required_cols = [
        "expense_id",
        "txn_timestamp",
        "date_key",
        "billing_month",
        "merchant",
        "category",
        "payment_method",
        "amount",
    ]
    expenses = read_csv_rows(clean_dir / "clean_expenses.csv")
    missing_hits = []
    for idx, row in enumerate(expenses, start=1):
        for col in required_cols:
            if row.get(col, "").strip() == "":
                missing_hits.append(f"row {idx} missing {col}")
                if len(missing_hits) >= 5:
                    break

    conn = sqlite3.connect(db_path)
    try:
        null_sql = conn.execute(
            """
            SELECT COUNT(*) FROM fact_expenses
            WHERE expense_id IS NULL OR trim(expense_id) = ''
               OR txn_timestamp IS NULL OR trim(txn_timestamp) = ''
               OR merchant IS NULL OR trim(merchant) = ''
               OR amount IS NULL
            """
        ).fetchone()[0]
        if null_sql > 0:
            missing_hits.append(f"SQLite fact_expenses rows with NULL/blank fields={null_sql}")
    finally:
        conn.close()

    if missing_hits:
        return False, "; ".join(missing_hits)
    return True, f"All {len(expenses)} clean rows & SQLite records contain all {len(required_cols)} required fields"


def test_valid_value_ranges(clean_dir: Path) -> tuple[bool, str]:
    expenses = read_csv_rows(clean_dir / "clean_expenses.csv")
    budgets = read_csv_rows(clean_dir / "clean_category_budgets.csv")
    allowance = read_csv_rows(clean_dir / "clean_monthly_allowance.csv")

    errors = []
    for row in expenses:
        eid = row["expense_id"]
        try:
            amt = float(row["amount"])
            if amt == 0 or amt < -5000 or amt > 50000:
                errors.append(f"{eid} amount out of range ({amt})")
        except ValueError:
            errors.append(f"{eid} non-numeric amount ({row['amount']})")

        if not re.match(r"^\d{4}-\d{2}$", row["billing_month"]):
            errors.append(f"{eid} invalid billing_month ({row['billing_month']})")

        try:
            datetime.strptime(row["txn_timestamp"][:19], "%Y-%m-%d %H:%M:%S")
        except ValueError:
            errors.append(f"{eid} invalid timestamp ({row['txn_timestamp']})")

        if row["payment_method"] not in VALID_PAYMENT_METHODS:
            errors.append(f"{eid} unexpected payment_method ({row['payment_method']})")

    for b in budgets:
        if float(b["monthly_limit"]) < 0:
            errors.append(f"negative budget limit for {b['category_name']}")

    for a in allowance:
        if float(a["allowance_amount"]) < 0 or float(a["bonus_stipend"]) < 0:
            errors.append(f"negative allowance/stipend for {a['billing_month']}")

    if errors:
        return False, "; ".join(errors[:5])
    return True, f"All {len(expenses)} amounts, dates, payment methods, and limits are within valid ranges"


def test_python_total_equals_sql_total(clean_dir: Path, db_path: Path) -> tuple[bool, str]:
    expenses = read_csv_rows(clean_dir / "clean_expenses.csv")

    py_count = len(expenses)
    py_net = round(sum(float(r["amount"]) for r in expenses), 2)
    py_gross = round(sum(float(r["amount"]) for r in expenses if float(r["amount"]) > 0), 2)
    py_refunds = round(abs(sum(float(r["amount"]) for r in expenses if float(r["amount"]) < 0)), 2)

    py_monthly: dict[str, float] = {}
    for r in expenses:
        m = r["billing_month"]
        py_monthly[m] = round(py_monthly.get(m, 0.0) + float(r["amount"]), 2)

    conn = sqlite3.connect(db_path)
    try:
        sql_count, sql_net, sql_gross, sql_refunds = conn.execute(
            """
            SELECT
                COUNT(*),
                ROUND(COALESCE(SUM(amount), 0), 2),
                ROUND(COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0), 2),
                ROUND(ABS(COALESCE(SUM(CASE WHEN amount < 0 THEN amount ELSE 0 END), 0)), 2)
            FROM fact_expenses
            """
        ).fetchone()

        sql_monthly_rows = conn.execute(
            """
            SELECT d.billing_month, ROUND(SUM(f.amount), 2)
            FROM fact_expenses f
            JOIN dim_date d ON f.date_key = d.date_key
            GROUP BY d.billing_month
            """
        ).fetchall()
        sql_monthly = {m: round(float(v), 2) for m, v in sql_monthly_rows}
    finally:
        conn.close()

    mismatches = []
    if py_count != sql_count:
        mismatches.append(f"row count Python={py_count} vs SQL={sql_count}")
    if round(abs(py_net - sql_net), 2) != 0:
        mismatches.append(f"net spend Python={py_net:.2f} vs SQL={sql_net:.2f}")
    if round(abs(py_gross - sql_gross), 2) != 0:
        mismatches.append(f"gross spend Python={py_gross:.2f} vs SQL={sql_gross:.2f}")
    if round(abs(py_refunds - sql_refunds), 2) != 0:
        mismatches.append(f"refunds Python={py_refunds:.2f} vs SQL={sql_refunds:.2f}")
    if py_monthly != sql_monthly:
        mismatches.append(f"monthly map mismatch Python={py_monthly} vs SQL={sql_monthly}")

    if mismatches:
        return False, "; ".join(mismatches)
    return True, f"Exact $0.00 parity across {py_count} rows (Net=${py_net:.2f}, Gross=${py_gross:.2f}, Refunds=${py_refunds:.2f})"


def test_fact_dimension_integrity(clean_dir: Path, db_path: Path) -> tuple[bool, str]:
    expenses = read_csv_rows(clean_dir / "clean_expenses.csv")
    budgets = read_csv_rows(clean_dir / "clean_category_budgets.csv")
    allowance = read_csv_rows(clean_dir / "clean_monthly_allowance.csv")

    valid_cats = {b["category_name"] for b in budgets}
    valid_months = {a["billing_month"] for a in allowance}

    orphan_csv = []
    for r in expenses:
        if r["category"] not in valid_cats:
            orphan_csv.append(f"{r['expense_id']} unknown category {r['category']}")
        if r["billing_month"] not in valid_months:
            orphan_csv.append(f"{r['expense_id']} unknown month {r['billing_month']}")

    conn = sqlite3.connect(db_path)
    try:
        orphan_date = conn.execute(
            "SELECT COUNT(*) FROM fact_expenses f LEFT JOIN dim_date d ON f.date_key = d.date_key WHERE d.date_key IS NULL"
        ).fetchone()[0]
        orphan_cat = conn.execute(
            "SELECT COUNT(*) FROM fact_expenses f LEFT JOIN dim_category c ON f.category_id = c.category_id WHERE c.category_id IS NULL"
        ).fetchone()[0]
        orphan_pm = conn.execute(
            "SELECT COUNT(*) FROM fact_expenses f LEFT JOIN dim_payment_method p ON f.payment_method_id = p.payment_method_id WHERE p.payment_method_id IS NULL"
        ).fetchone()[0]
        orphan_allow = conn.execute(
            "SELECT COUNT(*) FROM dim_date d LEFT JOIN dim_allowance a ON d.billing_month = a.billing_month WHERE a.billing_month IS NULL"
        ).fetchone()[0]
    finally:
        conn.close()

    total_sql_orphans = orphan_date + orphan_cat + orphan_pm + orphan_allow
    if orphan_csv or total_sql_orphans > 0:
        return False, f"CSV orphans={len(orphan_csv)}, SQL orphans(date={orphan_date}, cat={orphan_cat}, pm={orphan_pm}, allow={orphan_allow})"
    return True, f"0 orphan fact rows across dim_date, dim_category, dim_payment_method, and dim_allowance"


def test_zero_silent_drops(raw_dir: Path, clean_dir: Path) -> tuple[bool, str]:
    raw_rows = read_csv_rows(raw_dir / "raw_expenses.csv")
    clean_rows = read_csv_rows(clean_dir / "clean_expenses.csv")
    quarantine_rows = read_csv_rows(clean_dir / "quarantined_expenses.csv")
    dup_rows = read_csv_rows(clean_dir / "duplicates_removed.csv")

    raw_n = len(raw_rows)
    accounted_n = len(clean_rows) + len(quarantine_rows) + len(dup_rows)
    if raw_n != accounted_n:
        return False, f"raw={raw_n} != clean({len(clean_rows)}) + quarantine({len(quarantine_rows)}) + dups({len(dup_rows)})"
    return True, f"100% row accounting: {raw_n} raw = {len(clean_rows)} clean + {len(quarantine_rows)} quarantined + {len(dup_rows)} duplicates"


def run_all_tests(raw_dir: Path, clean_dir: Path, db_path: Path, report_path: Path) -> int:
    required_paths = [
        raw_dir / "raw_expenses.csv",
        clean_dir / "clean_expenses.csv",
        clean_dir / "clean_category_budgets.csv",
        clean_dir / "clean_monthly_allowance.csv",
        clean_dir / "quarantined_expenses.csv",
        clean_dir / "duplicates_removed.csv",
        db_path,
    ]
    missing_paths = [str(p) for p in required_paths if not p.exists()]
    checked_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    if missing_paths:
        results = [
            {
                "test_id": "TC-00",
                "test_name": "Pipeline artifacts exist",
                "status": "FAIL",
                "details": f"Missing required artifacts: {', '.join(missing_paths)}",
                "checked_at": checked_at,
            }
        ]
    else:
        suite = [
            ("TC-01", "No duplicate keys", lambda: test_no_duplicate_keys(clean_dir, db_path)),
            ("TC-02", "No missing required fields", lambda: test_no_missing_required_fields(clean_dir, db_path)),
            ("TC-03", "Valid value ranges and formats", lambda: test_valid_value_ranges(clean_dir)),
            ("TC-04", "Python total equals SQL total", lambda: test_python_total_equals_sql_total(clean_dir, db_path)),
            ("TC-05", "Every fact row has matching dimension row", lambda: test_fact_dimension_integrity(clean_dir, db_path)),
            ("TC-06", "Zero silent drops row accounting", lambda: test_zero_silent_drops(raw_dir, clean_dir)),
        ]
        results = []
        for test_id, test_name, fn in suite:
            try:
                passed, details = fn()
                status = "PASS" if passed else "FAIL"
            except Exception as exc:
                status = "FAIL"
                details = f"Exception: {exc}"
            results.append(
                {
                    "test_id": test_id,
                    "test_name": test_name,
                    "status": status,
                    "details": details,
                    "checked_at": checked_at,
                }
            )

    report_path.parent.mkdir(parents=True, exist_ok=True)
    with report_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f, fieldnames=["test_id", "test_name", "status", "details", "checked_at"]
        )
        writer.writeheader()
        writer.writerows(results)

    for r in results:
        print(f"[{r['status']}] {r['test_id']} - {r['test_name']}: {r['details']}")
    print(f"\nSaved test report to {report_path}")

    return 0 if all(r["status"] == "PASS" for r in results) else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Run pipeline QA and reconciliation tests.")
    parser.add_argument("--raw-dir", type=Path, default=Path("data/raw"))
    parser.add_argument("--clean-dir", type=Path, default=Path("data/clean"))
    parser.add_argument("--db-path", type=Path, default=Path("data/expense_tracker.db"))
    parser.add_argument("--report-path", type=Path, default=Path("reports/test_results.csv"))
    args = parser.parse_args()
    return run_all_tests(args.raw_dir, args.clean_dir, args.db_path, args.report_path)


if __name__ == "__main__":
    sys.exit(main())

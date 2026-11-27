"""
run_sqlite_pipeline.py
Creates a SQLite database from sql/schema.sql, loads cleaned CSVs from data/clean/,
executes every named query in sql/queries.sql, and saves each result as a CSV
in data/outputs/.
"""

import csv
import re
import sqlite3
from pathlib import Path

SCHEMA_PATH = Path("sql/schema.sql")
QUERIES_PATH = Path("sql/queries.sql")
CLEAN_DIR = Path("data/clean")
OUTPUT_DIR = Path("data/outputs")
DB_PATH = Path("data/expense_tracker.db")


def parse_named_queries(sql_text: str) -> list[tuple[str, str]]:
    """Split sql/queries.sql into (query_name, sql_statement) pairs via -- QUERY_NAME: tags."""
    pattern = re.compile(r"--\s*QUERY_NAME:\s*([A-Za-z0-9_]+)")
    matches = list(pattern.finditer(sql_text))
    queries: list[tuple[str, str]] = []

    for idx, match in enumerate(matches):
        name = match.group(1)
        start = match.end()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(sql_text)
        block = sql_text[start:end].strip()
        if block:
            queries.append((name, block))
    return queries


def load_cleaned_csvs(conn: sqlite3.Connection, clean_dir: Path) -> None:
    """Load clean_category_budgets, clean_monthly_allowance, and clean_expenses into SQLite."""
    # 1. Load dim_category
    with (clean_dir / "clean_category_budgets.csv").open("r", encoding="utf-8") as f:
        budget_rows = list(csv.DictReader(f))
    conn.executemany(
        "INSERT INTO dim_category (category_id, category_name, monthly_limit, effective_from) VALUES (?, ?, ?, ?)",
        [
            (
                int(r["category_id"]),
                r["category_name"],
                float(r["monthly_limit"]),
                r["effective_from"],
            )
            for r in budget_rows
        ],
    )

    # 2. Load dim_allowance
    with (clean_dir / "clean_monthly_allowance.csv").open("r", encoding="utf-8") as f:
        allowance_rows = list(csv.DictReader(f))
    conn.executemany(
        "INSERT INTO dim_allowance (billing_month, allowance_amount, bonus_stipend, notes) VALUES (?, ?, ?, ?)",
        [
            (
                r["billing_month"],
                float(r["allowance_amount"]),
                float(r["bonus_stipend"]),
                r["notes"],
            )
            for r in allowance_rows
        ],
    )

    # 3. Load clean_expenses and populate dim_payment_method, dim_date, fact_expenses
    with (clean_dir / "clean_expenses.csv").open("r", encoding="utf-8") as f:
        expense_rows = list(csv.DictReader(f))

    # Populate dim_payment_method
    unique_methods = sorted({r["payment_method"] for r in expense_rows})
    conn.executemany(
        "INSERT OR IGNORE INTO dim_payment_method (method_name) VALUES (?)",
        [(m,) for m in unique_methods],
    )
    pm_map = dict(
        conn.execute("SELECT method_name, payment_method_id FROM dim_payment_method").fetchall()
    )
    cat_map = dict(
        conn.execute("SELECT category_name, category_id FROM dim_category").fetchall()
    )

    # Populate dim_date
    seen_dates = {}
    for r in expense_rows:
        dk = int(r["date_key"])
        if dk not in seen_dates:
            full_date = r["txn_timestamp"][:10]
            day_num = int(full_date[8:10])
            is_boundary = 1 if str(r["is_month_end_boundary"]).lower() in ("true", "1", "yes") else 0
            seen_dates[dk] = (dk, full_date, r["billing_month"], day_num, is_boundary)

    conn.executemany(
        """
        INSERT INTO dim_date (date_key, full_date, billing_month, day_of_month, is_month_end_boundary)
        VALUES (?, ?, ?, ?, ?)
        """,
        list(seen_dates.values()),
    )

    # Populate fact_expenses
    conn.executemany(
        """
        INSERT INTO fact_expenses (
            expense_id, txn_timestamp, date_key, category_id,
            payment_method_id, merchant, description, amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        [
            (
                r["expense_id"],
                r["txn_timestamp"],
                int(r["date_key"]),
                cat_map[r["category"]],
                pm_map[r["payment_method"]],
                r["merchant"],
                r["description"],
                float(r["amount"]),
            )
            for r in expense_rows
        ],
    )

    # Populate log_budget_breach (SQLite equivalent of PL/SQL PRC_CHECK_MONTHLY_BUDGET)
    conn.execute(
        """
        INSERT INTO log_budget_breach (billing_month, category_id, net_spend, monthly_limit, variance_amt)
        SELECT
            d.billing_month,
            c.category_id,
            ROUND(SUM(f.amount), 2),
            c.monthly_limit,
            ROUND(c.monthly_limit - SUM(f.amount), 2)
        FROM fact_expenses f
        JOIN dim_date d     ON f.date_key = d.date_key
        JOIN dim_category c ON f.category_id = c.category_id
        WHERE c.monthly_limit > 0
        GROUP BY d.billing_month, c.category_id, c.monthly_limit
        HAVING SUM(f.amount) > c.monthly_limit
        """
    )
    conn.commit()
    print(f"Loaded {len(expense_rows)} transactions into {DB_PATH}")


def run_queries_and_export(conn: sqlite3.Connection, queries_path: Path, output_dir: Path) -> None:
    """Execute every query in sql/queries.sql and export each result set to CSV."""
    output_dir.mkdir(parents=True, exist_ok=True)
    sql_text = queries_path.read_text(encoding="utf-8")
    named_queries = parse_named_queries(sql_text)

    for name, sql in named_queries:
        cursor = conn.execute(sql)
        headers = [desc[0] for desc in cursor.description]
        rows = cursor.fetchall()

        out_file = output_dir / f"{name}.csv"
        with out_file.open("w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(headers)
            writer.writerows(rows)
        print(f"Exported {out_file} ({len(rows)} rows)")


def main() -> None:
    if DB_PATH.exists():
        DB_PATH.unlink()
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(DB_PATH)
    try:
        conn.execute("PRAGMA foreign_keys = ON;")
        schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
        conn.executescript(schema_sql)
        load_cleaned_csvs(conn, CLEAN_DIR)
        run_queries_and_export(conn, QUERIES_PATH, OUTPUT_DIR)
    finally:
        conn.close()


if __name__ == "__main__":
    main()

"""
generate_synthetic_data.py
Generates a reproducible synthetic student expense dataset (fixed seed = 42)
into data/raw/ with intentional data-quality defects for cleaning & QA testing.
"""

import csv
import random
from datetime import datetime, timedelta
from pathlib import Path

SEED = 42
OUTPUT_DIR = Path("data/raw")


def generate_category_budgets(output_dir: Path) -> int:
    rows = [
        {"category_id": 1, "category_name": "Groceries", "monthly_limit": "520.00", "effective_from": "2026-06-01"},
        {"category_id": 2, "category_name": "Dining & Coffee", "monthly_limit": "240.00", "effective_from": "2026-06-01"},
        {"category_id": 3, "category_name": "Utilities & Bills", "monthly_limit": "360.00", "effective_from": "2026-06-01"},
        {"category_id": 4, "category_name": "Transit & Fuel", "monthly_limit": "180.00", "effective_from": "2026-06-01"},
        {"category_id": 5, "category_name": "Software & Subscriptions", "monthly_limit": "110.00", "effective_from": "2026-06-01"},
        {"category_id": 6, "category_name": "Healthcare", "monthly_limit": "150.00", "effective_from": "2026-06-01"},
        {"category_id": 7, "category_name": "Shopping & Retail", "monthly_limit": "220.00", "effective_from": "2026-06-01"},
        {"category_id": 8, "category_name": "Uncategorised", "monthly_limit": "0.00", "effective_from": "2026-06-01"},
    ]
    path = output_dir / "raw_category_budgets.csv"
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["category_id", "category_name", "monthly_limit", "effective_from"])
        writer.writeheader()
        writer.writerows(rows)
    return len(rows)


def generate_monthly_allowance(output_dir: Path) -> int:
    rows = [
        {"billing_month": "2026-06", "allowance_amount": "1500.00", "bonus_stipend": "0.00", "notes": "Summer term baseline"},
        {"billing_month": "2026-07", "allowance_amount": "1500.00", "bonus_stipend": "150.00", "notes": "Lab assistant stipend"},
        {"billing_month": "2026-08", "allowance_amount": "1600.00", "bonus_stipend": "0.00", "notes": "Fall semester start"},
        {"billing_month": "2026-09", "allowance_amount": "1600.00", "bonus_stipend": "100.00", "notes": "Book allowance top-up"},
        {"billing_month": "2026-10", "allowance_amount": "1600.00", "bonus_stipend": "0.00", "notes": "Mid-semester budget"},
        {"billing_month": "2026-11", "allowance_amount": "1600.00", "bonus_stipend": "200.00", "notes": "Project & exam month"},
    ]
    path = output_dir / "raw_monthly_allowance.csv"
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["billing_month", "allowance_amount", "bonus_stipend", "notes"])
        writer.writeheader()
        writer.writerows(rows)
    return len(rows)


def generate_raw_expenses(output_dir: Path) -> int:
    rng = random.Random(SEED)

    merchant_catalog = [
        ("FreshMart Supermarket", "Weekly groceries and produce", (28.0, 145.0), "Groceries"),
        ("WholeFoods Market", "Pantry restock", (35.0, 160.0), "Groceries"),
        ("Cornerstone Bakery", "Bread and breakfast items", (8.0, 26.0), "Groceries"),
        ("Northside Coffee Roasters", "Coffee and snacks", (6.5, 32.0), "Dining & Coffee"),
        ("Harbor Bistro", "Dinner with friends", (24.0, 95.0), "Dining & Coffee"),
        ("Oak Street Kitchen", "Campus lunch", (14.0, 48.0), "Dining & Coffee"),
        ("City Electric Utility", "Monthly electricity share", (95.0, 150.0), "Utilities & Bills"),
        ("FiberNet Telecom", "High-speed internet", (65.0, 98.0), "Utilities & Bills"),
        ("Municipal Water Utility", "Water utility charge", (45.0, 90.0), "Utilities & Bills"),
        ("Metro Rail Pass", "Student transit pass", (35.0, 75.0), "Transit & Fuel"),
        ("Shell Fuel Station", "Scooter fuel fill", (18.0, 58.0), "Transit & Fuel"),
        ("Cloud Hosting Pro", "Student project server", (22.0, 64.0), "Software & Subscriptions"),
        ("SaaS Analytics Suite", "Data tool monthly seat", (19.0, 49.0), "Software & Subscriptions"),
        ("MedPlus Pharmacy", "Pharmacy & wellness", (15.0, 65.0), "Healthcare"),
        ("Dental Care Clinic", "Routine checkup", (45.0, 120.0), "Healthcare"),
        ("Tech Depot Electronics", "Cables and accessories", (25.0, 165.0), "Shopping & Retail"),
        ("Apparel & Co Retail", "Casual clothing", (30.0, 140.0), "Shopping & Retail"),
    ]
    payment_methods = ["Debit Card", "Credit Card", "Bank Transfer", "UPI / Instant"]
    months = [(2026, 6, 30), (2026, 7, 31), (2026, 8, 31), (2026, 9, 30), (2026, 10, 31), (2026, 11, 30)]

    records = []
    seq = 1

    # 1. Generate 280 clean baseline rows across 6 months
    for year, month, max_day in months:
        count = 46 if month in (6, 7, 8, 9) else 48
        for _ in range(count):
            merchant, desc, (lo, hi), cat_hint = rng.choice(merchant_catalog)
            day = rng.randint(2, max_day - 1)
            hour = rng.randint(8, 21)
            minute = rng.randint(0, 59)
            ts = f"{year:04d}-{month:02d}-{day:02d} {hour:02d}:{minute:02d}"
            amt = f"{rng.uniform(lo, hi):.2f}"
            records.append({
                "expense_id": f"EXP-{seq:04d}",
                "txn_timestamp": ts,
                "merchant": merchant,
                "description": desc,
                "payment_method": rng.choice(payment_methods),
                "amount": amt,
                "raw_category_hint": cat_hint if rng.random() > 0.25 else "",
            })
            seq += 1

    # 2. Inject Month-End Boundary Dates & Legitimate Refund Entries (12 rows)
    boundary_and_refund_rows = [
        ("2026-06-30 23:54", "Shell Fuel Station", "Month-end boundary fuel", "Credit Card", "44.10", "Transit & Fuel"),
        ("2026-07-01 00:09", "Cornerstone Bakery", "Start-of-month midnight order", "Debit Card", "16.40", "Groceries"),
        ("2026-08-31 23:51", "Cloud Hosting Pro", "Month-end billing boundary", "Credit Card", "42.00", "Software & Subscriptions"),
        ("2026-09-01 00:14", "WholeFoods Market", "Early morning grocery order", "Debit Card", "88.20", "Groceries"),
        ("2026-09-17 16:00", "Apparel & Co Retail", "Returned jacket refund credit", "Credit Card", "-48.00", "Shopping & Retail"),
        ("2026-10-12 13:20", "Tech Depot Electronics", "Defective cable refund", "Credit Card", "-29.50", "Shopping & Retail"),
        ("2026-10-31 23:56", "Metro Rail Pass", "Oct boundary pass reload", "UPI / Instant", "52.00", "Transit & Fuel"),
        ("2026-11-01 00:06", "FreshMart Supermarket", "Nov boundary grocery run", "Debit Card", "112.75", "Groceries"),
        ("2026-11-09 11:40", "FreshMart Supermarket", "Damaged produce refund", "Debit Card", "-24.50", "Groceries"),
        ("2026-11-19 15:30", "Tech Depot Electronics", "Returned mouse refund", "Credit Card", "-39.00", "Shopping & Retail"),
        ("2026-11-26 16:42", "POS TERMINAL #8842", "Unmapped campus vendor", "Debit Card", "34.50", ""),
        ("2026-11-27 08:15", "VENDOR REF 4091", "Unclassified direct debit", "Bank Transfer", "28.00", ""),
    ]
    for ts, merch, desc, pm, amt, hint in boundary_and_refund_rows:
        records.append({
            "expense_id": f"EXP-{seq:04d}",
            "txn_timestamp": ts,
            "merchant": merch,
            "description": desc,
            "payment_method": pm,
            "amount": amt,
            "raw_category_hint": hint,
        })
        seq += 1

    # 3. Inject Inconsistent Text (casing, extra whitespace, currency symbols, payment variants)
    dirty_text_indices = rng.sample(range(0, 200), 18)
    pm_variants = ["upi", "UPI", "debit card", "CREDIT_CARD", "bank xfer", "Debit"]
    for idx in dirty_text_indices:
        row = records[idx]
        mode = idx % 3
        if mode == 0:
            row["merchant"] = f"  {row['merchant'].upper()}  "
            row["payment_method"] = rng.choice(pm_variants)
        elif mode == 1:
            row["merchant"] = row["merchant"].lower().replace(" ", "   ")
            row["amount"] = f"${row['amount']}"
        else:
            dt = datetime.strptime(row["txn_timestamp"], "%Y-%m-%d %H:%M")
            row["txn_timestamp"] = dt.strftime("%d/%m/%Y %H:%M")
            row["payment_method"] = rng.choice(pm_variants)

    # 4. Inject Missing Values (10 rows)
    missing_rows = [
        ("2026-08-14 11:00", "", "Blank merchant entry", "Debit Card", "19.99", ""),
        ("2026-09-11 14:25", "Harbor Bistro", "", "", "55.00", "Dining & Coffee"),
        ("2026-10-03 09:40", "FreshMart Supermarket", "Missing payment method", "", "73.20", "Groceries"),
        ("2026-10-19 18:10", "POS TERMINAL #5510", "", "UPI / Instant", "", ""),
        ("2026-11-04 12:05", "", "Missing merchant and hint", "Credit Card", "41.50", ""),
        ("2026-11-15 17:30", "MedPlus Pharmacy", "", "", "27.80", ""),
        ("2026-07-22 10:15", "Metro Rail Pass", "Blank amount record", "UPI / Instant", "", "Transit & Fuel"),
        ("2026-06-18 15:45", "City Electric Utility", "", "", "121.00", ""),
        ("2026-11-20 19:00", "Oak Street Kitchen", "Missing payment channel", "", "32.40", "Dining & Coffee"),
        ("2026-09-28 08:30", "", "Cash desk receipt", "Debit Card", "12.00", ""),
    ]
    for ts, merch, desc, pm, amt, hint in missing_rows:
        records.append({
            "expense_id": f"EXP-{seq:04d}",
            "txn_timestamp": ts,
            "merchant": merch,
            "description": desc,
            "payment_method": pm,
            "amount": amt,
            "raw_category_hint": hint,
        })
        seq += 1

    # 5. Inject Invalid Values (8 rows)
    invalid_rows = [
        ("2026-02-30 10:00", "FreshMart Supermarket", "Impossible calendar date", "Debit Card", "62.00", "Groceries"),
        ("not_a_date", "Northside Coffee Roasters", "Corrupt timestamp string", "UPI / Instant", "14.50", "Dining & Coffee"),
        ("2026-11-12 16:00", "Tech Depot Electronics", "Non-numeric amount", "Credit Card", "TBD", "Shopping & Retail"),
        ("2026-10-22 14:10", "Cloud Hosting Pro", "Zero-dollar auth ping", "Credit Card", "0.00", "Software & Subscriptions"),
        ("2026-09-05 19:20", "Harbor Bistro", "Corrupt text in amount", "Credit Card", "ERROR_AMT", "Dining & Coffee"),
        ("2026-11-17 11:50", "VENDOR REF 9001", "Unsupported payment channel", "CryptoToken", "45.00", ""),
        ("2026-08-08 09:00", "Shell Fuel Station", "Negative unlinked anomaly", "Debit Card", "-9999.00", "Transit & Fuel"),
        ("2026-07-15 25:61", "FiberNet Telecom", "Invalid hour/minute", "Bank Transfer", "79.00", "Utilities & Bills"),
    ]
    for ts, merch, desc, pm, amt, hint in invalid_rows:
        records.append({
            "expense_id": f"EXP-{seq:04d}",
            "txn_timestamp": ts,
            "merchant": merch,
            "description": desc,
            "payment_method": pm,
            "amount": amt,
            "raw_category_hint": hint,
        })
        seq += 1

    # 6. Inject Exact Duplicates (6 rows)
    duplicate_samples = [dict(records[i]) for i in (5, 42, 99, 145, 210, 260)]
    records.extend(duplicate_samples)

    # Shuffle deterministically so dirty rows appear realistically throughout the raw feed
    rng.shuffle(records)

    path = output_dir / "raw_expenses.csv"
    fieldnames = [
        "expense_id",
        "txn_timestamp",
        "merchant",
        "description",
        "payment_method",
        "amount",
        "raw_category_hint",
    ]
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(records)
    return len(records)


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    budgets_n = generate_category_budgets(OUTPUT_DIR)
    allowance_n = generate_monthly_allowance(OUTPUT_DIR)
    expenses_n = generate_raw_expenses(OUTPUT_DIR)
    print(f"Generated synthetic dataset with SEED={SEED} into {OUTPUT_DIR}/:")
    print(f"  - raw_expenses.csv:          {expenses_n} rows")
    print(f"  - raw_category_budgets.csv:  {budgets_n} rows")
    print(f"  - raw_monthly_allowance.csv: {allowance_n} rows")


if __name__ == "__main__":
    main()

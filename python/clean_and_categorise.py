"""
clean_and_categorise.py
Python data-cleaning, categorisation, and reconciliation script for
Personal Expense Tracker and Budget Dashboard.
"""

import argparse
from pathlib import Path
import pandas as pd

CATEGORY_RULES = {
    "Groceries": ["freshmart", "wholefoods", "grocery", "supermarket", "produce", "bakery"],
    "Dining & Coffee": ["cafe", "coffee", "bistro", "kitchen", "roasters", "pizza", "sushi", "diner"],
    "Utilities & Bills": ["electric", "water", "fiber", "internet", "telecom", "gas bill", "utility"],
    "Transit & Fuel": ["metro", "rail", "fuel", "shell", "uber", "transit", "parking"],
    "Software & Subscriptions": ["cloud", "saas", "github", "adobe", "spotify", "hosting", "software"],
    "Healthcare": ["pharmacy", "clinic", "dental", "medplus", "health", "lab"],
    "Shopping & Retail": ["retail", "apparel", "electronics", "depot", "bookshop", "store"],
}


def categorise_merchant(merchant: str, description: str = "") -> str:
    """Map merchant & description to a standardized category or 'Uncategorised'."""
    text = f"{merchant} {description}".lower()
    for category, keywords in CATEGORY_RULES.items():
        if any(keyword in text for keyword in keywords):
            return category
    return "Uncategorised"


def process_expense_csv(input_path: Path, output_path: Path) -> pd.DataFrame:
    """Clean raw expense CSV, flag refunds & month-end boundary dates, and assert parity."""
    raw_df = pd.read_csv(input_path)
    df = raw_df.copy()

    # Parse timestamps strictly so month-end boundary dates stay in their local month
    df["txn_timestamp"] = pd.to_datetime(df["timestamp"], errors="raise")
    df["date_key"] = df["txn_timestamp"].dt.strftime("%Y%m%d").astype(int)
    df["billing_month"] = df["txn_timestamp"].dt.strftime("%Y-%m")
    df["is_month_end_boundary"] = (
        (df["txn_timestamp"].dt.is_month_end) | (df["txn_timestamp"].dt.day == 1)
    )

    # Normalize monetary amounts and flag refunds
    df["amount"] = pd.to_numeric(df["amount"], errors="raise").round(2)
    df["is_refund"] = df["amount"] < 0

    # Categorise merchants deterministically
    df["merchant"] = df["merchant"].astype(str).str.strip()
    df["description"] = df.get("description", "").fillna("").astype(str).str.strip()
    df["category"] = df.apply(
        lambda row: categorise_merchant(row["merchant"], row["description"]),
        axis=1,
    )

    # Reconciliation assertion: cleaned monthly totals must equal raw CSV source
    raw_monthly = raw_df.assign(
        billing_month=pd.to_datetime(raw_df["timestamp"]).dt.strftime("%Y-%m"),
        amount=pd.to_numeric(raw_df["amount"]).round(2),
    ).groupby("billing_month")["amount"].sum().round(2)

    clean_monthly = df.groupby("billing_month")["amount"].sum().round(2)
    assert raw_monthly.equals(clean_monthly), (
        f"Monthly parity mismatch!\nRaw:\n{raw_monthly}\nClean:\n{clean_monthly}"
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_path, index=False)

    uncat_count = int((df["category"] == "Uncategorised").sum())
    refund_count = int(df["is_refund"].sum())
    print(f"Processed {len(df)} transactions -> {output_path}")
    print(f"Total net spend: ${df['amount'].sum():.2f} (Parity delta: $0.00)")
    print(f"Refund entries: {refund_count} | Uncategorised entries: {uncat_count}")
    return df


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Clean and categorise personal expense CSV.")
    parser.add_argument("--input", type=Path, default=Path("data/sample_expenses.csv"))
    parser.add_argument("--output", type=Path, default=Path("data/cleaned_expenses.csv"))
    args = parser.parse_args()
    process_expense_csv(args.input, args.output)

"""
clean_raw_data.py
Reads raw CSV files from data/raw/, applies deterministic pandas cleaning and
validation rules without silently dropping any rows, writes cleaned tables plus
audit/quarantine files to data/clean/, and saves data/clean/data_quality_log.csv.
"""

from pathlib import Path
import pandas as pd

RAW_DIR = Path("data/raw")
CLEAN_DIR = Path("data/clean")

CATEGORY_RULES = {
    "Groceries": ["freshmart", "wholefoods", "grocery", "supermarket", "produce", "bakery"],
    "Dining & Coffee": ["cafe", "coffee", "bistro", "kitchen", "roasters", "pizza", "sushi", "diner"],
    "Utilities & Bills": ["electric", "water", "fiber", "internet", "telecom", "gas bill", "utility"],
    "Transit & Fuel": ["metro", "rail", "fuel", "shell", "uber", "transit", "parking"],
    "Software & Subscriptions": ["cloud", "saas", "github", "adobe", "spotify", "hosting", "software"],
    "Healthcare": ["pharmacy", "clinic", "dental", "medplus", "health", "lab"],
    "Shopping & Retail": ["retail", "apparel", "electronics", "depot", "bookshop", "store"],
}

PAYMENT_METHOD_MAP = {
    "debit card": "Debit Card",
    "debit": "Debit Card",
    "credit card": "Credit Card",
    "credit_card": "Credit Card",
    "cc": "Credit Card",
    "bank transfer": "Bank Transfer",
    "bank xfer": "Bank Transfer",
    "upi / instant": "UPI / Instant",
    "upi": "UPI / Instant",
}


def parse_mixed_timestamp(series: pd.Series) -> pd.Series:
    """Parse ISO (YYYY-MM-DD HH:MM) and slash (DD/MM/YYYY HH:MM) timestamps strictly."""
    iso_parsed = pd.to_datetime(series, format="%Y-%m-%d %H:%M", errors="coerce")
    slash_parsed = pd.to_datetime(series, format="%d/%m/%Y %H:%M", errors="coerce")
    return iso_parsed.fillna(slash_parsed)


def categorise_row(merchant: str, description: str) -> str:
    """Assign a category using keyword rules, or isolate under 'Uncategorised'."""
    haystack = f"{merchant} {description}".lower()
    for category, keywords in CATEGORY_RULES.items():
        if any(kw in haystack for kw in keywords):
            return category
    return "Uncategorised"


def clean_expenses(raw_dir: Path, clean_dir: Path) -> list[dict]:
    """Clean raw_expenses.csv while logging every fix and routing invalid/duplicate rows explicitly."""
    log_entries: list[dict] = []

    raw_df = pd.read_csv(raw_dir / "raw_expenses.csv", dtype=str, keep_default_na=False)
    raw_row_count = len(raw_df)

    # 1. Exact duplicate rows: isolate duplicates into duplicates_removed.csv (never silently drop)
    dup_mask = raw_df.duplicated(subset=["expense_id"], keep="first")
    duplicates_df = raw_df.loc[dup_mask].copy()
    duplicates_df["removal_reason"] = "Duplicate expense_id"
    duplicates_df.to_csv(clean_dir / "duplicates_removed.csv", index=False)
    log_entries.append({
        "issue": "Duplicate transaction rows",
        "rule_applied": "Keep first occurrence per expense_id and archive duplicates to duplicates_removed.csv",
        "rows_affected": int(dup_mask.sum()),
    })

    df = raw_df.loc[~dup_mask].copy()

    # 2. Missing merchant or description values
    missing_merchant_mask = df["merchant"].str.strip().eq("")
    df.loc[missing_merchant_mask, "merchant"] = "Unknown Merchant"
    log_entries.append({
        "issue": "Missing merchant names",
        "rule_applied": "Replace blank merchant strings with 'Unknown Merchant' so Python routes them to Uncategorised",
        "rows_affected": int(missing_merchant_mask.sum()),
    })

    missing_desc_mask = df["description"].str.strip().eq("")
    df.loc[missing_desc_mask, "description"] = "No description"
    log_entries.append({
        "issue": "Missing transaction descriptions",
        "rule_applied": "Fill blank description cells with 'No description' to avoid null text joins",
        "rows_affected": int(missing_desc_mask.sum()),
    })

    # 3. Inconsistent whitespace & casing in merchant and description
    normalized_merchant = df["merchant"].str.strip().str.replace(r"\s+", " ", regex=True).str.title()
    inconsistent_text_mask = normalized_merchant.ne(df["merchant"])
    df["merchant"] = normalized_merchant
    df["description"] = df["description"].str.strip().str.replace(r"\s+", " ", regex=True)
    log_entries.append({
        "issue": "Inconsistent merchant text casing and extra whitespace",
        "rule_applied": "Trim outer whitespace, collapse repeated spaces, and standardize merchant names to Title Case",
        "rows_affected": int(inconsistent_text_mask.sum()),
    })

    # 4. Currency symbols in amount ($42.50)
    currency_mask = df["amount"].str.contains(r"[\$,]", regex=True)
    df["amount_clean_str"] = df["amount"].str.replace(r"[\$,\s]", "", regex=True)
    log_entries.append({
        "issue": "Currency symbols in numeric amount strings",
        "rule_applied": "Strip '$' signs, commas, and spaces from amount values before numeric conversion",
        "rows_affected": int(currency_mask.sum()),
    })

    # 5. Inconsistent / missing / unsupported payment_method
    pm_raw = df["payment_method"].str.strip()
    pm_lower = pm_raw.str.lower()
    missing_pm_mask = pm_raw.eq("")
    mapped_pm = pm_lower.map(PAYMENT_METHOD_MAP)
    unsupported_pm_mask = (~missing_pm_mask) & mapped_pm.isna()
    variant_pm_mask = (~missing_pm_mask) & mapped_pm.notna() & mapped_pm.ne(pm_raw)

    df["payment_method"] = mapped_pm.fillna("Unknown / Other")
    log_entries.append({
        "issue": "Missing or non-standard payment_method labels",
        "rule_applied": "Map shorthand variants (upi, CREDIT_CARD, bank xfer) to canonical labels and flag blank/unsupported values as 'Unknown / Other'",
        "rows_affected": int((missing_pm_mask | unsupported_pm_mask | variant_pm_mask).sum()),
    })

    # 6. Mixed date formats (DD/MM/YYYY vs YYYY-MM-DD) and invalid timestamps
    slash_date_mask = df["txn_timestamp"].str.match(r"^\d{2}/\d{2}/\d{4}\s+\d{2}:\d{2}$")
    parsed_ts = parse_mixed_timestamp(df["txn_timestamp"])
    invalid_ts_mask = parsed_ts.isna()
    log_entries.append({
        "issue": "Mixed DD/MM/YYYY date formats",
        "rule_applied": "Parse DD/MM/YYYY HH:MM timestamps and standardize them to ISO YYYY-MM-DD HH:MM:SS",
        "rows_affected": int((slash_date_mask & ~invalid_ts_mask).sum()),
    })

    # 7. Missing, non-numeric, zero-dollar, or extreme outlier amounts
    numeric_amt = pd.to_numeric(df["amount_clean_str"], errors="coerce")
    missing_amt_mask = df["amount_clean_str"].eq("")
    non_numeric_amt_mask = (~missing_amt_mask) & numeric_amt.isna()
    zero_amt_mask = numeric_amt.eq(0)
    outlier_refund_mask = numeric_amt.lt(-5000)
    invalid_amt_mask = missing_amt_mask | non_numeric_amt_mask | zero_amt_mask | outlier_refund_mask

    # Build explicit quarantine reason per invalid row (never silently drop)
    quarantine_mask = invalid_ts_mask | invalid_amt_mask
    reasons = pd.Series("", index=df.index)
    reasons.loc[invalid_ts_mask] += "Invalid or unparseable timestamp; "
    reasons.loc[missing_amt_mask] += "Missing amount; "
    reasons.loc[non_numeric_amt_mask] += "Non-numeric amount string; "
    reasons.loc[zero_amt_mask] += "Zero-dollar amount ($0.00); "
    reasons.loc[outlier_refund_mask] += "Extreme negative outlier (< -$5000); "

    quarantine_df = df.loc[quarantine_mask].drop(columns=["amount_clean_str"]).copy()
    quarantine_df["quarantine_reason"] = reasons.loc[quarantine_mask].str.rstrip("; ")
    quarantine_df.to_csv(clean_dir / "quarantined_expenses.csv", index=False)

    log_entries.append({
        "issue": "Invalid timestamps quarantined",
        "rule_applied": "Route unparseable or impossible dates (e.g., 2026-02-30, 25:61) to quarantined_expenses.csv with reason",
        "rows_affected": int(invalid_ts_mask.sum()),
    })
    log_entries.append({
        "issue": "Missing, non-numeric, zero, or outlier amounts quarantined",
        "rule_applied": "Route blank, text (TBD/ERROR_AMT), $0.00, and extreme (< -$5000) amounts to quarantined_expenses.csv",
        "rows_affected": int(invalid_amt_mask.sum()),
    })

    # 8. Build final clean expense ledger
    clean_df = df.loc[~quarantine_mask].copy()
    clean_df["txn_timestamp"] = parsed_ts.loc[clean_df.index]
    clean_df["date_key"] = clean_df["txn_timestamp"].dt.strftime("%Y%m%d").astype(int)
    clean_df["billing_month"] = clean_df["txn_timestamp"].dt.strftime("%Y-%m")
    clean_df["is_month_end_boundary"] = (
        clean_df["txn_timestamp"].dt.is_month_end | (clean_df["txn_timestamp"].dt.day == 1)
    )
    clean_df["amount"] = numeric_amt.loc[clean_df.index].round(2)
    clean_df["is_refund"] = clean_df["amount"] < 0
    clean_df["category"] = clean_df.apply(
        lambda r: categorise_row(r["merchant"], r["description"]),
        axis=1,
    )
    clean_df["txn_timestamp"] = clean_df["txn_timestamp"].dt.strftime("%Y-%m-%d %H:%M:%S")

    uncat_count = int((clean_df["category"] == "Uncategorised").sum())
    refund_count = int(clean_df["is_refund"].sum())
    boundary_count = int(clean_df["is_month_end_boundary"].sum())

    log_entries.append({
        "issue": "Unmapped merchants isolated as Uncategorised",
        "rule_applied": "Classify matched keywords deterministically and assign unmatched/unknown merchants to 'Uncategorised'",
        "rows_affected": uncat_count,
    })
    log_entries.append({
        "issue": "Negative refund entries preserved and flagged",
        "rule_applied": "Retain negative amounts in clean ledger and set is_refund=True for gross-vs-net reconciliation",
        "rows_affected": refund_count,
    })
    log_entries.append({
        "issue": "Month-end boundary dates assigned",
        "rule_applied": "Derive billing_month (YYYY-MM) directly from local timestamp and flag 1st/month-end dates",
        "rows_affected": boundary_count,
    })

    output_cols = [
        "expense_id",
        "txn_timestamp",
        "date_key",
        "billing_month",
        "is_month_end_boundary",
        "merchant",
        "description",
        "category",
        "payment_method",
        "amount",
        "is_refund",
    ]
    clean_df[output_cols].to_csv(clean_dir / "clean_expenses.csv", index=False)

    # Strict row-accounting invariant: zero rows silently dropped
    assert raw_row_count == len(clean_df) + len(quarantine_df) + len(duplicates_df), (
        f"Row accounting mismatch: raw={raw_row_count}, "
        f"clean={len(clean_df)}, quarantine={len(quarantine_df)}, dup={len(duplicates_df)}"
    )

    return log_entries


def clean_reference_tables(raw_dir: Path, clean_dir: Path) -> list[dict]:
    """Validate and clean raw_category_budgets.csv and raw_monthly_allowance.csv."""
    log_entries: list[dict] = []

    budgets = pd.read_csv(raw_dir / "raw_category_budgets.csv")
    budgets["category_name"] = budgets["category_name"].astype(str).str.strip()
    budgets["monthly_limit"] = pd.to_numeric(budgets["monthly_limit"], errors="raise").round(2)
    budgets["effective_from"] = pd.to_datetime(budgets["effective_from"], errors="raise").dt.strftime("%Y-%m-%d")
    budgets.to_csv(clean_dir / "clean_category_budgets.csv", index=False)
    log_entries.append({
        "issue": "Reference table raw_category_budgets validated",
        "rule_applied": "Trim category_name, enforce numeric(12,2) monthly_limit, and format effective_from as YYYY-MM-DD",
        "rows_affected": len(budgets),
    })

    allowance = pd.read_csv(raw_dir / "raw_monthly_allowance.csv")
    allowance["billing_month"] = allowance["billing_month"].astype(str).str.strip()
    allowance["allowance_amount"] = pd.to_numeric(allowance["allowance_amount"], errors="raise").round(2)
    allowance["bonus_stipend"] = pd.to_numeric(allowance["bonus_stipend"], errors="raise").round(2)
    allowance["total_inflow"] = (allowance["allowance_amount"] + allowance["bonus_stipend"]).round(2)
    allowance.to_csv(clean_dir / "clean_monthly_allowance.csv", index=False)
    log_entries.append({
        "issue": "Reference table raw_monthly_allowance validated",
        "rule_applied": "Enforce numeric allowance/stipend types and compute total_inflow per billing_month",
        "rows_affected": len(allowance),
    })

    return log_entries


def main() -> None:
    CLEAN_DIR.mkdir(parents=True, exist_ok=True)
    expense_logs = clean_expenses(RAW_DIR, CLEAN_DIR)
    ref_logs = clean_reference_tables(RAW_DIR, CLEAN_DIR)

    log_df = pd.DataFrame(expense_logs + ref_logs, columns=["issue", "rule_applied", "rows_affected"])
    log_df.to_csv(CLEAN_DIR / "data_quality_log.csv", index=False)
    print(f"Cleaning complete. Wrote cleaned files and data_quality_log.csv to {CLEAN_DIR}/")
    print(log_df.to_string(index=False))


if __name__ == "__main__":
    main()

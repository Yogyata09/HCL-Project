"""
generate_kpis_and_charts.py
Computes KPIs from cleaned student expense CSVs in data/clean/,
saves them to reports/kpis.json, and generates 4 labeled PNG charts
in reports/ using matplotlib.
"""

# ASSUMPTION 1: Input files (clean_expenses.csv, clean_category_budgets.csv,
#               clean_monthly_allowance.csv) have already been produced by
#               python/clean_raw_data.py inside data/clean/.
# ASSUMPTION 2: Positive amounts represent purchases and negative amounts represent
#               refund credits; net spend = sum(all amounts) per billing_month.
# ASSUMPTION 3: 'Uncategorised' has monthly_limit = 0.00 and is treated as a
#               problem/unbudgeted leakage area rather than a budgeted cap.
# ASSUMPTION 4: Budget vs. Actual and Problem Area charts focus on the latest
#               available billing_month in clean_expenses.csv (e.g., 2026-11).
# ASSUMPTION 5: Category limits apply uniformly to each calendar month (YYYY-MM).

import json
from pathlib import Path
import matplotlib.pyplot as plt
import pandas as pd

CLEAN_DIR = Path("data/clean")
REPORTS_DIR = Path("reports")


def compute_kpis(
    expenses_df: pd.DataFrame,
    budgets_df: pd.DataFrame,
    allowance_df: pd.DataFrame,
) -> tuple[dict, pd.DataFrame, pd.DataFrame]:
    """Compute overall and monthly KPIs and return structured summary + chart tables."""
    latest_month = sorted(expenses_df["billing_month"].unique())[-1]
    total_budget_cap = round(float(budgets_df.loc[budgets_df["monthly_limit"] > 0, "monthly_limit"].sum()), 2)

    # Monthly summary table
    monthly_records = []
    for month, grp in expenses_df.groupby("billing_month"):
        gross = round(float(grp.loc[grp["amount"] > 0, "amount"].sum()), 2)
        refunds = round(float(abs(grp.loc[grp["amount"] < 0, "amount"].sum())), 2)
        net = round(float(grp["amount"].sum()), 2)

        allow_row = allowance_df.loc[allowance_df["billing_month"] == month]
        inflow = round(float(allow_row["total_inflow"].iloc[0]), 2) if not allow_row.empty else 0.0

        uncat_grp = grp.loc[grp["category"] == "Uncategorised"]
        uncat_spend = round(float(uncat_grp["amount"].sum()), 2)
        cat_rate = round(float((grp["category"] != "Uncategorised").mean() * 100), 2)

        monthly_records.append({
            "billing_month": month,
            "txn_count": int(len(grp)),
            "gross_spend": gross,
            "refunds_credited": refunds,
            "net_spend": net,
            "allowance_inflow": inflow,
            "allowance_surplus": round(inflow - net, 2),
            "budget_cap": total_budget_cap,
            "budget_variance": round(total_budget_cap - net, 2),
            "budget_utilisation_pct": round((net / total_budget_cap) * 100, 2) if total_budget_cap > 0 else 0.0,
            "categorisation_rate_pct": cat_rate,
            "uncategorised_spend": uncat_spend,
            "uncategorised_count": int(len(uncat_grp)),
        })

    monthly_df = pd.DataFrame(monthly_records).sort_values("billing_month")

    # Latest month category comparison (Budget vs Actual)
    latest_df = expenses_df.loc[expenses_df["billing_month"] == latest_month]
    cat_actual = (
        latest_df.groupby("category", as_index=False)
        .agg(
            txn_count=("expense_id", "count"),
            gross_spend=("amount", lambda s: round(float(s[s > 0].sum()), 2)),
            refunds_credited=("amount", lambda s: round(float(abs(s[s < 0].sum())), 2)),
            net_spend=("amount", lambda s: round(float(s.sum()), 2)),
        )
    )
    cat_merged = budgets_df[["category_name", "monthly_limit"]].merge(
        cat_actual,
        left_on="category_name",
        right_on="category",
        how="left",
    )
    cat_merged["txn_count"] = cat_merged["txn_count"].fillna(0).astype(int)
    cat_merged["gross_spend"] = cat_merged["gross_spend"].fillna(0.0)
    cat_merged["refunds_credited"] = cat_merged["refunds_credited"].fillna(0.0)
    cat_merged["net_spend"] = cat_merged["net_spend"].fillna(0.0)
    cat_merged["variance"] = (cat_merged["monthly_limit"] - cat_merged["net_spend"]).round(2)
    cat_merged["is_breach"] = (
        (cat_merged["monthly_limit"] > 0) & (cat_merged["net_spend"] > cat_merged["monthly_limit"])
    )

    breaches = cat_merged.loc[cat_merged["is_breach"], ["category_name", "net_spend", "monthly_limit", "variance"]]

    # Overall KPIs payload
    total_gross = round(float(expenses_df.loc[expenses_df["amount"] > 0, "amount"].sum()), 2)
    total_refunds = round(float(abs(expenses_df.loc[expenses_df["amount"] < 0, "amount"].sum())), 2)
    total_net = round(float(expenses_df["amount"].sum()), 2)
    overall_cat_rate = round(float((expenses_df["category"] != "Uncategorised").mean() * 100), 2)

    kpis = {
        "latest_billing_month": latest_month,
        "overall": {
            "total_transactions": int(len(expenses_df)),
            "gross_spend": total_gross,
            "refunds_credited": total_refunds,
            "net_spend": total_net,
            "categorisation_rate_pct": overall_cat_rate,
            "source_parity_delta": round(abs(total_net - float(monthly_df["net_spend"].sum())), 2),
        },
        "latest_month_summary": monthly_df.loc[monthly_df["billing_month"] == latest_month].iloc[0].to_dict(),
        "latest_month_breached_categories": breaches.to_dict(orient="records"),
        "monthly_breakdown": monthly_df.to_dict(orient="records"),
    }
    return kpis, monthly_df, cat_merged


def create_charts(monthly_df: pd.DataFrame, cat_df: pd.DataFrame, latest_month: str, reports_dir: Path) -> None:
    """Generate 4 PNG charts with titles and axis labels into reports/."""
    plt.style.use("seaborn-v0_8-whitegrid")

    # Chart 1: Monthly Spend Trend vs. Allowance & Budget Cap
    fig, ax = plt.subplots(figsize=(9, 5))
    ax.plot(monthly_df["billing_month"], monthly_df["net_spend"], marker="o", linewidth=2.5, color="#1B4973", label="Net Spend ($)")
    ax.plot(monthly_df["billing_month"], monthly_df["allowance_inflow"], linestyle="--", linewidth=1.8, color="#059669", label="Monthly Allowance ($)")
    ax.plot(monthly_df["billing_month"], monthly_df["budget_cap"], linestyle=":", linewidth=1.8, color="#DC2626", label="Category Budget Cap ($)")
    ax.set_title("Monthly Net Spend Trend vs. Student Allowance", fontsize=13, fontweight="bold", pad=12)
    ax.set_xlabel("Billing Month (YYYY-MM)", fontsize=10)
    ax.set_ylabel("Amount (USD $)", fontsize=10)
    ax.legend(frameon=True)
    fig.tight_layout()
    fig.savefig(reports_dir / "chart_1_monthly_trend.png", dpi=150)
    plt.close(fig)

    # Chart 2: Spend by Category (Latest Month)
    cat_sorted = cat_df.sort_values("net_spend", ascending=True)
    fig, ax = plt.subplots(figsize=(9, 5))
    colors = ["#DC2626" if (b or n == "Uncategorised") else "#1B4973" for b, n in zip(cat_sorted["is_breach"], cat_sorted["category_name"])]
    ax.barh(cat_sorted["category_name"], cat_sorted["net_spend"], color=colors)
    ax.set_title(f"Net Spend by Category ({latest_month})", fontsize=13, fontweight="bold", pad=12)
    ax.set_xlabel("Net Spend (USD $)", fontsize=10)
    ax.set_ylabel("Expense Category", fontsize=10)
    for idx, val in enumerate(cat_sorted["net_spend"]):
        ax.text(val + 6, idx, f"${val:.2f}", va="center", fontsize=8.5)
    fig.tight_layout()
    fig.savefig(reports_dir / "chart_2_by_category.png", dpi=150)
    plt.close(fig)

    # Chart 3: Budget vs. Actual Spend by Category (Latest Month)
    budgeted = cat_df.loc[cat_df["monthly_limit"] > 0].sort_values("net_spend", ascending=False)
    x = range(len(budgeted))
    width = 0.38
    fig, ax = plt.subplots(figsize=(10, 5))
    ax.bar([i - width / 2 for i in x], budgeted["monthly_limit"], width=width, color="#94A3B8", label="Monthly Budget Limit ($)")
    ax.bar([i + width / 2 for i in x], budgeted["net_spend"], width=width, color="#1B4973", label="Actual Net Spend ($)")
    ax.set_title(f"Budget Limit vs. Actual Net Spend ({latest_month})", fontsize=13, fontweight="bold", pad=12)
    ax.set_xlabel("Expense Category", fontsize=10)
    ax.set_ylabel("Amount (USD $)", fontsize=10)
    ax.set_xticks(list(x))
    ax.set_xticklabels(budgeted["category_name"], rotation=20, ha="right")
    ax.legend(frameon=True)
    fig.tight_layout()
    fig.savefig(reports_dir / "chart_3_budget_vs_actual.png", dpi=150)
    plt.close(fig)

    # Chart 4: Problem Area — Budget Overspend Variance & Uncategorised Leakage
    problem_df = cat_df.loc[(cat_df["variance"] < 0) | (cat_df["category_name"] == "Uncategorised")].copy()
    problem_df["overspend_or_leakage"] = problem_df.apply(
        lambda r: r["net_spend"] if r["category_name"] == "Uncategorised" else abs(r["variance"]),
        axis=1,
    )
    problem_df = problem_df.sort_values("overspend_or_leakage", ascending=True)
    fig, ax = plt.subplots(figsize=(9, 4.5))
    if problem_df.empty:
        ax.text(0.5, 0.5, "No budget breaches or uncategorised spend detected", ha="center", va="center", fontsize=11)
        ax.set_xlim(0, 1)
        ax.set_ylim(0, 1)
    else:
        bar_colors = ["#D97706" if n == "Uncategorised" else "#DC2626" for n in problem_df["category_name"]]
        ax.barh(problem_df["category_name"], problem_df["overspend_or_leakage"], color=bar_colors)
        for idx, val in enumerate(problem_df["overspend_or_leakage"]):
            ax.text(val + 1.5, idx, f"${val:.2f}", va="center", fontsize=8.5)
    ax.set_title(f"Problem Areas: Budget Breaches & Uncategorised Spend ({latest_month})", fontsize=13, fontweight="bold", pad=12)
    ax.set_xlabel("Overspend / Uncategorised Exposure (USD $)", fontsize=10)
    ax.set_ylabel("Flagged Category", fontsize=10)
    fig.tight_layout()
    fig.savefig(reports_dir / "chart_4_problem_area.png", dpi=150)
    plt.close(fig)


def main() -> None:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    expenses_df = pd.read_csv(CLEAN_DIR / "clean_expenses.csv")
    budgets_df = pd.read_csv(CLEAN_DIR / "clean_category_budgets.csv")
    allowance_df = pd.read_csv(CLEAN_DIR / "clean_monthly_allowance.csv")

    kpis, monthly_df, cat_df = compute_kpis(expenses_df, budgets_df, allowance_df)
    kpi_path = REPORTS_DIR / "kpis.json"
    with kpi_path.open("w", encoding="utf-8") as f:
        json.dump(kpis, f, indent=2)

    create_charts(monthly_df, cat_df, kpis["latest_billing_month"], REPORTS_DIR)
    print(f"Saved KPIs to {kpi_path} and 4 PNG charts to {REPORTS_DIR}/")


if __name__ == "__main__":
    main()

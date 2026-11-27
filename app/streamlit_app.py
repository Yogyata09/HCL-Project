"""
app/streamlit_app.py
Interactive Streamlit dashboard for the Personal Expense Tracker and Budget Dashboard.
Reads cleaned CSVs from data/clean/, provides sidebar filters, displays 4 KPI tiles
and 3 dynamic charts, and names the underlying data source in a caption.
"""

from pathlib import Path
import matplotlib.pyplot as plt
import pandas as pd
import streamlit as st

CLEAN_DIR = Path("data/clean")
FACT_FILE = CLEAN_DIR / "clean_expenses.csv"
BUDGET_FILE = CLEAN_DIR / "clean_category_budgets.csv"
ALLOWANCE_FILE = CLEAN_DIR / "clean_monthly_allowance.csv"

st.set_page_config(
    page_title="Personal Expense Tracker & Budget Dashboard",
    layout="wide",
)


@st.cache_data
def load_data() -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    expenses = pd.read_csv(FACT_FILE)
    expenses["amount"] = pd.to_numeric(expenses["amount"], errors="coerce").fillna(0.0)
    expenses["is_refund"] = expenses["is_refund"].astype(str).str.lower().isin(["true", "1", "yes"])
    expenses["is_month_end_boundary"] = (
        expenses["is_month_end_boundary"].astype(str).str.lower().isin(["true", "1", "yes"])
    )
    budgets = pd.read_csv(BUDGET_FILE)
    budgets["monthly_limit"] = pd.to_numeric(budgets["monthly_limit"], errors="coerce").fillna(0.0)
    allowance = pd.read_csv(ALLOWANCE_FILE)
    return expenses, budgets, allowance


def main() -> None:
    st.title("Personal Expense Tracker and Budget Dashboard")
    st.caption(
        "Data Source: data/clean/clean_expenses.csv, data/clean/clean_category_budgets.csv, "
        "and data/clean/clean_monthly_allowance.csv (cleaned from synthetic student expense logs "
        "in data/raw/ via python/clean_raw_data.py)."
    )

    if not FACT_FILE.exists() or not BUDGET_FILE.exists() or not ALLOWANCE_FILE.exists():
        st.error(
            "Cleaned CSV files were not found in data/clean/. "
            "Run `python3 python/clean_raw_data.py` first."
        )
        st.stop()

    expenses_df, budgets_df, allowance_df = load_data()

    # --- Sidebar Filters ---
    st.sidebar.header("Dashboard Filters")

    all_months = sorted(expenses_df["billing_month"].unique().tolist())
    selected_months = st.sidebar.multiselect(
        "Billing Month",
        options=all_months,
        default=all_months,
    )

    all_categories = sorted(expenses_df["category"].unique().tolist())
    selected_categories = st.sidebar.multiselect(
        "Category",
        options=all_categories,
        default=all_categories,
    )

    all_methods = sorted(expenses_df["payment_method"].unique().tolist())
    selected_methods = st.sidebar.multiselect(
        "Payment Method",
        options=all_methods,
        default=all_methods,
    )

    entry_scope = st.sidebar.radio(
        "Entry Scope",
        options=["All Entries", "Expenses Only", "Refunds Only", "Month-End Boundary Only"],
        index=0,
    )

    merchant_query = st.sidebar.text_input("Search Merchant / Description", value="").strip().lower()

    # Apply filters
    filtered = expenses_df[
        expenses_df["billing_month"].isin(selected_months)
        & expenses_df["category"].isin(selected_categories)
        & expenses_df["payment_method"].isin(selected_methods)
    ].copy()

    if entry_scope == "Expenses Only":
        filtered = filtered[filtered["amount"] > 0]
    elif entry_scope == "Refunds Only":
        filtered = filtered[filtered["is_refund"]]
    elif entry_scope == "Month-End Boundary Only":
        filtered = filtered[filtered["is_month_end_boundary"]]

    if merchant_query:
        mask = (
            filtered["merchant"].astype(str).str.lower().str.contains(merchant_query, na=False)
            | filtered["description"].astype(str).str.lower().str.contains(merchant_query, na=False)
        )
        filtered = filtered[mask]

    if filtered.empty:
        st.warning("No transactions match the selected sidebar filters.")
        st.stop()

    # --- 4 KPI Tiles ---
    net_spend = round(float(filtered["amount"].sum()), 2)
    gross_spend = round(float(filtered.loc[filtered["amount"] > 0, "amount"].sum()), 2)
    refunds_credited = round(float(abs(filtered.loc[filtered["amount"] < 0, "amount"].sum())), 2)
    txn_count = len(filtered)

    month_count = max(1, len(filtered["billing_month"].unique()))
    scoped_budget_df = budgets_df[
        budgets_df["category_name"].isin(selected_categories) & (budgets_df["monthly_limit"] > 0)
    ]
    scoped_budget_cap = round(float(scoped_budget_df["monthly_limit"].sum()) * month_count, 2)
    budget_variance = round(scoped_budget_cap - net_spend, 2)

    uncat_count = int((filtered["category"] == "Uncategorised").sum())
    cat_rate = round(((txn_count - uncat_count) / txn_count) * 100, 1) if txn_count > 0 else 100.0

    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Net Spend", f"${net_spend:,.2f}", delta=f"-${refunds_credited:,.2f} refunds", delta_color="normal")
    k2.metric("Gross Spend", f"${gross_spend:,.2f}", delta=f"{txn_count} transactions", delta_color="off")
    k3.metric(
        "Budget Variance",
        f"${budget_variance:,.2f}",
        delta=f"Cap ${scoped_budget_cap:,.2f}",
        delta_color="normal" if budget_variance >= 0 else "inverse",
    )
    k4.metric("Categorisation Rate", f"{cat_rate:.1f}%", delta=f"{uncat_count} uncategorised", delta_color="off")

    st.divider()

    # --- 3 Dynamic Charts ---
    plt.style.use("seaborn-v0_8-whitegrid")

    col_left, col_right = st.columns(2)

    # Chart 1: Monthly Net Spend Trend
    with col_left:
        monthly_grp = (
            filtered.groupby("billing_month", as_index=False)["amount"]
            .sum()
            .rename(columns={"amount": "net_spend"})
            .sort_values("billing_month")
        )
        monthly_merged = monthly_grp.merge(
            allowance_df[["billing_month", "total_inflow"]],
            on="billing_month",
            how="left",
        )

        fig1, ax1 = plt.subplots(figsize=(6.5, 4))
        ax1.plot(
            monthly_merged["billing_month"],
            monthly_merged["net_spend"],
            marker="o",
            linewidth=2.3,
            color="#1B4973",
            label="Filtered Net Spend ($)",
        )
        if monthly_merged["total_inflow"].notna().any():
            ax1.plot(
                monthly_merged["billing_month"],
                monthly_merged["total_inflow"],
                linestyle="--",
                linewidth=1.6,
                color="#059669",
                label="Monthly Allowance ($)",
            )
        ax1.set_title("Monthly Net Spend Trend", fontsize=12, fontweight="bold")
        ax1.set_xlabel("Billing Month (YYYY-MM)")
        ax1.set_ylabel("Amount (USD $)")
        ax1.legend()
        fig1.tight_layout()
        st.pyplot(fig1)
        plt.close(fig1)

    # Chart 2: Net Spend by Category
    with col_right:
        cat_grp = (
            filtered.groupby("category", as_index=False)["amount"]
            .sum()
            .rename(columns={"amount": "net_spend"})
            .sort_values("net_spend", ascending=True)
        )
        fig2, ax2 = plt.subplots(figsize=(6.5, 4))
        colors = ["#D97706" if c == "Uncategorised" else "#1B4973" for c in cat_grp["category"]]
        ax2.barh(cat_grp["category"], cat_grp["net_spend"], color=colors)
        ax2.set_title("Net Spend by Category", fontsize=12, fontweight="bold")
        ax2.set_xlabel("Net Spend (USD $)")
        ax2.set_ylabel("Category")
        fig2.tight_layout()
        st.pyplot(fig2)
        plt.close(fig2)

    # Chart 3: Budget Limit vs. Actual Net Spend (Scaled to Selected Months)
    actual_by_cat = (
        filtered.groupby("category", as_index=False)["amount"]
        .sum()
        .rename(columns={"amount": "actual_spend"})
    )
    bva = scoped_budget_df[["category_name", "monthly_limit"]].merge(
        actual_by_cat,
        left_on="category_name",
        right_on="category",
        how="left",
    ).fillna({"actual_spend": 0.0})
    bva["scaled_limit"] = (bva["monthly_limit"] * month_count).round(2)
    bva = bva.sort_values("actual_spend", ascending=False)

    if not bva.empty:
        fig3, ax3 = plt.subplots(figsize=(12, 4.2))
        x = range(len(bva))
        w = 0.36
        ax3.bar([i - w / 2 for i in x], bva["scaled_limit"], width=w, color="#94A3B8", label=f"Budget Limit ({month_count} mo)")
        ax3.bar([i + w / 2 for i in x], bva["actual_spend"], width=w, color="#1B4973", label="Actual Net Spend")
        ax3.set_title("Budget Limit vs. Actual Net Spend by Category", fontsize=12, fontweight="bold")
        ax3.set_xlabel("Category")
        ax3.set_ylabel("Amount (USD $)")
        ax3.set_xticks(list(x))
        ax3.set_xticklabels(bva["category_name"], rotation=15, ha="right")
        ax3.legend()
        fig3.tight_layout()
        st.pyplot(fig3)
        plt.close(fig3)

    # Filtered Ledger Table
    st.subheader(f"Filtered Transactions ({txn_count} rows)")
    display_cols = [
        "expense_id",
        "txn_timestamp",
        "billing_month",
        "merchant",
        "description",
        "category",
        "payment_method",
        "amount",
        "is_refund",
    ]
    st.dataframe(
        filtered[display_cols].sort_values("txn_timestamp", ascending=False),
        use_container_width=True,
        hide_index=True,
    )


if __name__ == "__main__":
    main()

# Power BI Dashboard Specification (`.pbix`)

> For the current CSV-based Power BI Desktop walkthrough, including the marked `DimDate`, exactly 10 measures, three pages, synced slicers, and transaction drill-through, see [powerbi_dashboard_guide.md](./powerbi_dashboard_guide.md). This older specification describes the Oracle-view variant.

## Data Model & Connections
* **Source Connection:** Oracle Database views (`VW_MONTHLY_SPEND_RECON`, `VW_CATEGORY_TREND`, `VW_POWERBI_EXPENSE_DETAIL`) or cleaned CSV output (`data/cleaned_expenses.csv`).
* **Relationships:**
  * `DIM_DATE[DATE_KEY]` (1) -> (*) `FACT_EXPENSES[DATE_KEY]`
  * `DIM_CATEGORY[CATEGORY_ID]` (1) -> (*) `FACT_EXPENSES[CATEGORY_ID]`

---

## Core DAX Measures

```dax
Gross Spend =
CALCULATE(
    SUM(FACT_EXPENSES[AMOUNT]),
    FACT_EXPENSES[AMOUNT] > 0
)

Refunds Credited =
ABS(
    CALCULATE(
        SUM(FACT_EXPENSES[AMOUNT]),
        FACT_EXPENSES[AMOUNT] < 0
    )
)

Net Monthly Spend = SUM(FACT_EXPENSES[AMOUNT])

Monthly Budget Limit = SUM(DIM_CATEGORY[MONTHLY_LIMIT])

Budget Variance = [Monthly Budget Limit] - [Net Monthly Spend]

Budget Breach Flag =
IF(
    [Monthly Budget Limit] > 0 && [Net Monthly Spend] > [Monthly Budget Limit],
    "Budget Breach",
    IF(
        [Monthly Budget Limit] > 0 && [Net Monthly Spend] >= [Monthly Budget Limit] * 0.85,
        "Near Limit",
        "Within Budget"
    )
)
```

---

## Visual Layout & Slicers
1. **Top Slicer Bar:** `BILLING_MONTH` dropdown, `CATEGORY_NAME` multi-select slicer, and `PAYMENT_METHOD` slicer.
2. **KPI Banner:** `Net Monthly Spend`, `Monthly Budget Limit`, `Budget Variance`, `Refunds Credited`, and `Categorisation %`.
3. **Category Spend Pie / Donut Chart:** Legend = `DIM_CATEGORY[CATEGORY_NAME]`, Values = `[Net Monthly Spend]`. Supports click-to-cross-filter.
4. **Monthly Spend Trend Line:** X-Axis = `DIM_DATE[BILLING_MONTH]`, Y-Axis = `[Net Monthly Spend]`, Constant Reference Line = `[Monthly Budget Limit]`.
5. **Drill-Down Page (`Transaction Audit`):** Detailed table showing `TXN_TIMESTAMP`, `MERCHANT_RAW`, `DESCRIPTION_TXT`, `CATEGORY_NAME`, `PAYMENT_METHOD`, `AMOUNT`, and `IS_REFUND` filtered by right-click drill-through from any category or month.

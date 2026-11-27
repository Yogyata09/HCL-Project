# Build and save `Personal_Expense_Tracker.pbix`

This guide uses the cleaned CSVs under `data/clean/`, not the inconsistent raw inputs. The current scripts label amounts in USD; the verified total is $17,897.03. Do not relabel or convert this amount to INR without an explicit source-currency conversion.

## 1. Load and shape the data

In Power BI Desktop, choose **Home → Get data → Text/CSV** and import:

| File | Query/table name |
|---|---|
| `data/clean/clean_expenses.csv` | `FactExpenses` |
| `data/clean/clean_category_budgets.csv` | `DimCategory` |
| `data/clean/clean_monthly_allowance.csv` | `DimAllowance` |

In Power Query set `txn_timestamp` to Date/Time, `amount`, `monthly_limit`, and allowance values to Fixed Decimal Number, and IDs to Text/Whole Number as appropriate. Apply the changes.

Create a calculated `txn_date` column in `FactExpenses`:

```dax
txn_date =
DATE(
    YEAR(FactExpenses[txn_timestamp]),
    MONTH(FactExpenses[txn_timestamp]),
    DAY(FactExpenses[txn_timestamp])
)
```

Create the date dimension:

```dax
DimDate =
VAR FirstDate =
    MINX(ALL(FactExpenses), FactExpenses[txn_date])
VAR LastDate =
    MAXX(ALL(FactExpenses), FactExpenses[txn_date])
RETURN
    ADDCOLUMNS(
        CALENDAR(FirstDate, LastDate),
        "DateKey", VALUE(FORMAT([Date], "yyyymmdd")),
        "BillingMonth", FORMAT([Date], "yyyy-MM"),
        "Year", YEAR([Date]),
        "MonthNumber", MONTH([Date]),
        "MonthName", FORMAT([Date], "MMM"),
        "MonthSort", YEAR([Date]) * 100 + MONTH([Date])
    )
```

Select `DimDate` in the Fields pane, choose **Table tools → Mark as date table → Date**, and select `DimDate[Date]`. Sort `DimDate[BillingMonth]` by `DimDate[MonthSort]`.

Create this calculated dimension for the payment slicer:

```dax
DimPaymentMethod =
DISTINCT(
    SELECTCOLUMNS(
        FactExpenses,
        "payment_method", FactExpenses[payment_method]
    )
)
```

## 2. Create and verify relationships

In **Model view**, create active, single-direction, one-to-many relationships:

- `DimDate[Date]` (1) → `FactExpenses[txn_date]` (*)
- `DimCategory[category_name]` (1) → `FactExpenses[category]` (*)
- `DimPaymentMethod[payment_method]` (1) → `FactExpenses[payment_method]` (*)

Leave `DimAllowance` disconnected; its measures below map selected calendar months with `TREATAS`. Avoid bidirectional relationships.

## 3. Add exactly 10 DAX measures

Create these measures in `FactExpenses` (or a dedicated measures table):

```dax
Net Spend =
SUM(FactExpenses[amount])

Gross Spend =
CALCULATE([Net Spend], FactExpenses[amount] > 0)

Refunds Credited =
ABS(CALCULATE([Net Spend], FactExpenses[amount] < 0))

Monthly Budget Limit =
SUMX(
    VALUES(DimDate[BillingMonth]),
    CALCULATE(SUM(DimCategory[monthly_limit]))
)

Budget Variance =
[Monthly Budget Limit] - [Net Spend]

Budget Utilization % =
DIVIDE([Net Spend], [Monthly Budget Limit])

Categorisation % =
DIVIDE(
    CALCULATE(
        DISTINCTCOUNT(FactExpenses[expense_id]),
        FactExpenses[category] <> "Uncategorised"
    ),
    DISTINCTCOUNT(FactExpenses[expense_id])
)

Allowance Inflow =
SUMX(
    VALUES(DimDate[BillingMonth]),
    VAR SelectedMonth = DimDate[BillingMonth]
    RETURN
        CALCULATE(
            SUM(DimAllowance[total_inflow]),
            TREATAS({SelectedMonth}, DimAllowance[billing_month])
        )
)

Allowance Surplus =
[Allowance Inflow] - [Net Spend]

Budget Breach Categories =
SUMX(
    VALUES(DimCategory[category_name]),
    IF(
        CALCULATE([Monthly Budget Limit]) > 0
            && CALCULATE([Net Spend]) > CALCULATE([Monthly Budget Limit]),
        1,
        0
    )
)
```

Format spend/allowance measures as currency, utilization and categorisation as percentages, and `Budget Breach Categories` as a whole number. Keep the report currency consistent with the raw source.

## 4. Build three report pages

### Page 1 — Overview

- Add a header and the current reporting period.
- Add KPI cards for Net Spend, Monthly Budget Limit, Budget Variance, Refunds Credited, and Categorisation %.
- Add a line chart: `DimDate[BillingMonth]` on the X-axis, `[Net Spend]` on Y; add `[Monthly Budget Limit]` as a second line.
- Add a category bar/donut visual using `DimCategory[category_name]` and `[Net Spend]`.
- Add a column chart for actual net spend vs monthly category limit.

### Page 2 — Budget Analysis

- Add a category matrix with category, `[Net Spend]`, `[Monthly Budget Limit]`, `[Budget Variance]`, and `[Budget Utilization %]`.
- Add a monthly trend chart and cards for `[Budget Breach Categories]` and `[Allowance Surplus]`.
- Apply conditional formatting to negative variance and utilization above 100%.

### Page 3 — Transaction Details (drill-through)

- Add `DimCategory[category_name]` to the **Drill-through** well; enable **Keep all filters**.
- Add a transaction table with `txn_timestamp`, `merchant`, `description`, `category`, `payment_method`, `amount`, and `is_refund`.
- Add a Back button (**Insert → Buttons → Back**). Confirm that right-clicking a category on pages 1 or 2 offers this page under **Drill through**.

## 5. Sync slicers and save

On pages 1 and 2, add slicers for `DimDate[BillingMonth]`, `DimCategory[category_name]`, and `DimPaymentMethod[payment_method]`. Select **View → Sync slicers** and sync each slicer across all three pages; show the slicers on overview and budget pages, and keep the detail page filtered through drill-through. Test month/category/payment selection and verify the details table responds.

Save the file as `Personal_Expense_Tracker.pbix`. The current validated checks are 301 clean rows, $17,897.03 net spend, 33 total category-month breaches, and six uncategorised transactions.

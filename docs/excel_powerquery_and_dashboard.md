# Build `Personal_Expense_Tracker.xlsx` with Power Query

The steps below use the files produced in `data/clean/`. The current pipeline labels amounts in USD. Do not format them as rupees unless the source values are deliberately converted and reconciled first.

## 1. Create the workbook and import the three CSVs

In Excel, create a blank workbook and choose **Data → Get Data → From File → From Text/CSV** for each file:

- `data/clean/clean_expenses.csv` → query `Expenses`
- `data/clean/clean_category_budgets.csv` → query `Budgets`
- `data/clean/clean_monthly_allowance.csv` → query `Allowances`

In Power Query, open **Home → Advanced Editor** for each query, replace the path placeholder with the absolute path to this project's `data\clean` folder, and use the exact query below.

### `Expenses`

```powerquery
let
    Source = Csv.Document(
        File.Contents("D:\YOUR_PROJECT\data\clean\clean_expenses.csv"),
        [Delimiter = ",", Columns = 11, Encoding = 65001, QuoteStyle = QuoteStyle.Csv]
    ),
    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),
    Typed = Table.TransformColumnTypes(
        Headers,
        {
            {"expense_id", type text},
            {"txn_timestamp", type datetime},
            {"date_key", Int64.Type},
            {"billing_month", type text},
            {"is_month_end_boundary", type logical},
            {"merchant", type text},
            {"description", type text},
            {"category", type text},
            {"payment_method", type text},
            {"amount", Currency.Type},
            {"is_refund", type logical}
        },
        "en-US"
    )
in
    Typed
```

### `Budgets`

```powerquery
let
    Source = Csv.Document(
        File.Contents("D:\YOUR_PROJECT\data\clean\clean_category_budgets.csv"),
        [Delimiter = ",", Columns = 4, Encoding = 65001, QuoteStyle = QuoteStyle.Csv]
    ),
    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),
    Typed = Table.TransformColumnTypes(
        Headers,
        {
            {"category_id", Int64.Type},
            {"category_name", type text},
            {"monthly_limit", Currency.Type},
            {"effective_from", type date}
        },
        "en-US"
    )
in
    Typed
```

### `Allowances`

```powerquery
let
    Source = Csv.Document(
        File.Contents("D:\YOUR_PROJECT\data\clean\clean_monthly_allowance.csv"),
        [Delimiter = ",", Columns = 5, Encoding = 65001, QuoteStyle = QuoteStyle.Csv]
    ),
    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),
    Typed = Table.TransformColumnTypes(
        Headers,
        {
            {"billing_month", type text},
            {"allowance_amount", Currency.Type},
            {"bonus_stipend", Currency.Type},
            {"notes", type text},
            {"total_inflow", Currency.Type}
        },
        "en-US"
    )
in
    Typed
```

Also import `data/raw/raw_expenses.csv`, `data/clean/quarantined_expenses.csv`, and `data/clean/duplicates_removed.csv` as `RawExpenses`, `Quarantine`, and `Duplicates`, respectively.

Choose **Close & Load To… → Table** on a `Data` sheet for the six queries, and tick **Add this data to the Data Model**. Hide the `Data` sheet after validation. Keeping the tables loaded ensures the Reconciliation formulas below can use structured references.

## 2. Data Model relationships

In **Power Pivot → Manage → Diagram View**, create:

- `Budgets[category_name]` (one) → `Expenses[category]` (many)
- `Allowances[billing_month]` (one) → `Expenses[billing_month]` (many)

Use one-way filtering from dimensions to `Expenses`. Do not relate category names to transaction IDs or use the raw files in place of the cleaned CSVs.

## 3. Worksheet layout

Create these visible sheets in this order:

1. **Pivots** — create PivotTables from the Data Model:
   - Monthly trend: `billing_month` in Rows; sum of `amount` in Values.
   - Category spend: `category_name` in Rows; sum of `amount` and count of `expense_id` in Values.
   - Budget reconciliation: `category_name` in Rows; sum of `amount` plus `monthly_limit` in Values.
   - Payment method: `payment_method` in Rows; sum of `amount` in Values.
2. **Dashboard** — title and reporting-period note at the top; KPI cells for clean transactions, net spend, gross spend, refunds, and categorisation rate; month/category/payment slicers; a monthly net-spend line chart and category-vs-budget bar chart. Add slicers through **PivotTable Analyze → Insert Slicer** and connect them to all relevant PivotTables through **Report Connections**.
3. **Reconciliation** — show row accounting and financial reconciliation. Use these formulas (assuming the loaded table names are `Expenses`, `RawExpenses`, `Quarantine`, and `Duplicates`):

```excel
=ROWS(Expenses[expense_id])
=ROWS(RawExpenses[expense_id])
=ROWS(Quarantine[expense_id])
=ROWS(Duplicates[expense_id])
=SUM(Expenses[amount])
=SUMIFS(Expenses[amount],Expenses[amount],">0")
=-SUMIFS(Expenses[amount],Expenses[amount],"<0")
```

The raw/quarantine/duplicate tables can be loaded as connection-only queries too; to use the formulas, load them as tables with the stated names. Display the invariant `Raw rows = Clean rows + Quarantined rows + Duplicate rows` and the Python/SQLite net-spend delta. Expected current-source checks are 316 = 301 + 9 + 6 and $17,897.03 net.

## 4. Save and refresh

Save as `Personal_Expense_Tracker.xlsx`. Use **Data → Refresh All** after rerunning the Python pipeline. Confirm the reconciliation sheet shows the row invariant and that the net total agrees with `reports/kpis.json` before sharing the workbook.

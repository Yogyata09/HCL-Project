# Insights Summary

## Verified reporting period: June–November 2026

All amounts below reflect the numeric values in the checked-in source files and are reported in USD, matching the existing pipeline labels. The raw source was not rewritten or converted.

- **Net spend:** $17,897.03 across 301 clean transactions (gross $18,038.03 less $141.00 in refunds).
- **Highest monthly spend:** November 2026 at $3,449.88, up $781.87 (29.3%) from October's $2,668.01.
- **November allowance comparison:** $1,800.00 allowance inflow ($1,600.00 base plus $200.00 stipend) leaves a $1,649.88 deficit against November net spend.
- **Budget breaches:** 33 category-month breaches across the six-month period; six occur in November.
- **Categorisation:** 295 of 301 clean rows are mapped (98.01%). Six uncategorised rows total $180.99 across the reporting period, including $149.00 in November.

## November category budget breaches

| Category | Net spend | Monthly limit | Over limit |
|---|---:|---:|---:|
| Healthcare | $612.21 | $150.00 | $462.21 |
| Utilities & Bills | $680.20 | $360.00 | $320.20 |
| Dining & Coffee | $560.07 | $240.00 | $320.07 |
| Shopping & Retail | $533.04 | $220.00 | $313.04 |
| Software & Subscriptions | $268.02 | $110.00 | $158.02 |
| Transit & Fuel | $273.32 | $180.00 | $93.32 |

Groceries remained within its $520.00 limit at $374.02 net. Uncategorised has a zero-dollar cap and is treated as an unbudgeted classification warning rather than a budget breach.

## Recommendations

1. Review the six uncategorised rows, including `POS TERMINAL #8842`, `VENDOR REF 4091`, and `Unknown Merchant`, and add merchant rules where evidence supports a category.
2. Revisit category limits against observed recurring costs; November alone exceeded six of the seven budgeted category limits.
3. Review dining and retail transactions mid-month and investigate refunds separately from gross purchases.
4. Run the budget check during the month, not only after month close, and compare the results with the clean ledger and the SQLite reconciliation.

## Metric discrepancy

The requested figures of 204 raw rows, 193 clean rows, 11 quarantined rows, ₹1,44,176.00 net spend, and 17 breaches do not match the current `data/raw/` inputs or their existing USD-based pipeline. The verified figures above are used rather than altering the source or presenting unsupported numbers.

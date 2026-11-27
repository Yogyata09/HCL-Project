# Personal Expense Tracker and Budget Dashboard

**Domain:** Personal expense tracking and monthly budgets  
**Stack:** Python, SQLite, Oracle SQL/PL/SQL, Excel Power Query, and Power BI

This project cleans transaction CSVs, preserves invalid and duplicate rows for audit, loads a SQLite star schema, calculates spending and budget KPIs, and produces dashboard-ready outputs.

## Repository layout

```text
data/raw/                  Source expenses, budgets, and allowances
data/clean/                Cleaned CSVs and quality/quarantine logs
data/outputs/              CSV exports for seven named SQL queries
python/                    Cleaning, SQLite, and KPI/chart pipelines
tests/test_pipeline.py     Six reconciliation and integrity checks
reports/                   KPI JSON, test results, and PNG charts
notebooks/                 Executable end-to-end analysis
sql/                       SQLite and Oracle DDL, queries, PL/SQL, views
docs/                      Data-quality and BI build guides
```

## Install Python dependencies

From the repository root in PowerShell:

```powershell
python -m pip install -r requirements.txt
```

## Run and validate the pipeline

```powershell
python python\clean_data_pipeline.py
python python\run_sqlite_pipeline.py
python python\generate_kpis_and_charts.py
python tests\test_pipeline.py
```

The cleaning entry point delegates to the existing `clean_raw_data.py` implementation. The cleaning stage writes `data/clean/data_quality_log.csv`, cleaned tables, and explicit quarantine/duplicate files. The SQLite stage writes `data/expense_tracker.db` and query CSVs. KPI generation writes `reports/kpis.json` and four PNG files under `reports/`; the chart images can also be copied into `reports/charts/`.

To execute the notebook and save cell outputs:

```powershell
python -m nbconvert --to notebook --execute --inplace --ExecutePreprocessor.timeout=300 notebooks\personal_expense_analysis.ipynb
```

## Current verified data

The checked-in raw transaction file contains 316 rows. The pipeline accounts for these as 301 clean rows, 9 quarantined rows, and 6 duplicate rows. Clean net spend is **$17,897.03**, with 33 category-month budget breaches and six uncategorised transactions. Amounts are reported in USD by the existing pipeline; the source was not converted to rupees. See [the data-quality report](docs/DATA_QUALITY_REPORT.md) and [the insights summary](docs/INSIGHTS_SUMMARY.md).

## Build the BI deliverables

- Follow [the Excel Power Query and dashboard guide](docs/excel_powerquery_and_dashboard.md) to create `Personal_Expense_Tracker.xlsx`.
- Follow [the Power BI Desktop guide](docs/powerbi_dashboard_guide.md) to build and save `Personal_Expense_Tracker.pbix`.
- Use `sql/verify_sqlplus.sql` for the Oracle SQL*Plus spool/verification run. The existing Oracle staging script creates a staging table but does not itself bulk-load the CSV.

## GitHub

This folder may not yet be a Git repository. Review `.gitignore`, initialize Git if needed, commit the project files, add the GitHub remote, then push the branch. Do not commit credentials, local database files, or `.env` secrets.

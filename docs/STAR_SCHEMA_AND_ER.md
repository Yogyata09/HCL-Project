# ER & Star-Schema Diagram

## Star-Schema Architecture

```mermaid
erDiagram
    DIM_DATE ||--o{ FACT_EXPENSES : "DATE_KEY"
    DIM_CATEGORY ||--o{ FACT_EXPENSES : "CATEGORY_ID"
    DIM_CATEGORY ||--o{ LOG_BUDGET_BREACH : "CATEGORY_NAME"

    FACT_EXPENSES {
        VARCHAR2 EXPENSE_ID PK
        TIMESTAMP TXN_TIMESTAMP
        NUMBER DATE_KEY FK
        NUMBER CATEGORY_ID FK
        VARCHAR2 MERCHANT_RAW
        VARCHAR2 DESCRIPTION_TXT
        VARCHAR2 PAYMENT_METHOD
        NUMBER AMOUNT
        CHAR IS_REFUND "VIRTUAL (Y/N)"
        TIMESTAMP LOADED_AT
    }

    DIM_CATEGORY {
        NUMBER CATEGORY_ID PK
        VARCHAR2 CATEGORY_NAME UK
        NUMBER MONTHLY_LIMIT
        TIMESTAMP CREATED_AT
    }

    DIM_DATE {
        NUMBER DATE_KEY PK "YYYYMMDD"
        DATE FULL_DATE
        CHAR BILLING_MONTH "YYYY-MM"
        CHAR IS_MONTH_END "Y/N"
    }

    LOG_BUDGET_BREACH {
        NUMBER BREACH_ID PK
        CHAR BILLING_MONTH
        VARCHAR2 CATEGORY_NAME
        NUMBER NET_SPEND
        NUMBER MONTHLY_LIMIT
        NUMBER VARIANCE_AMT
        TIMESTAMP FLAGGED_AT
    }
```

## Design Notes
* **Grain:** One row in `FACT_EXPENSES` represents one financial transaction (either a positive expense or a negative refund credit).
* **Month-End Boundary Integrity:** `BILLING_MONTH` (`YYYY-MM`) is derived deterministically from `TXN_TIMESTAMP` so `2026-10-31 23:52` stays in `2026-10` while `2026-11-01 00:08` maps to `2026-11`.
* **Refund Netting:** Refunds are stored as negative `AMOUNT` values with a virtual `IS_REFUND` indicator (`'Y'` when `AMOUNT < 0`), allowing `SUM(AMOUNT)` to compute net spend naturally while `CASE WHEN AMOUNT > 0` isolates gross purchases.

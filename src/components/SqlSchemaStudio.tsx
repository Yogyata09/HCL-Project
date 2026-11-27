import React, { useState } from 'react';
import { Check, Copy, Database } from 'lucide-react';
import {
  ORACLE_DDL_SQL,
  ORACLE_PLSQL_CHECK,
  ORACLE_VIEWS_SQL,
  PYTHON_CLEANING_SCRIPT,
} from '../data/expenseData';

type ScriptTab = 'ddl' | 'plsql' | 'views' | 'python';

export const SqlSchemaStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ScriptTab>('ddl');
  const [copied, setCopied] = useState(false);

  const scriptMap: Record<ScriptTab, { label: string; filename: string; code: string }> = {
    ddl: {
      label: 'Oracle DDL & Star Schema',
      filename: '01_star_schema_ddl.sql',
      code: ORACLE_DDL_SQL,
    },
    plsql: {
      label: 'PL/SQL Budget Check',
      filename: '02_prc_check_monthly_budget.sql',
      code: ORACLE_PLSQL_CHECK,
    },
    views: {
      label: 'Reconciliation Views',
      filename: '03_vw_monthly_spend_recon.sql',
      code: ORACLE_VIEWS_SQL,
    },
    python: {
      label: 'Python Cleaning Script',
      filename: 'clean_and_categorise.py',
      code: PYTHON_CLEANING_SCRIPT,
    },
  };

  const current = scriptMap[activeTab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const tables = [
    {
      name: 'FACT_EXPENSES',
      role: 'Central Fact Table',
      columns: [
        'PK EXPENSE_ID (VARCHAR2)',
        'FK DATE_KEY (NUMBER)',
        'FK CATEGORY_ID (NUMBER)',
        'TXN_TIMESTAMP (TIMESTAMP)',
        'MERCHANT_RAW (VARCHAR2)',
        'PAYMENT_METHOD (VARCHAR2)',
        'AMOUNT (NUMBER 12,2)',
        'IS_REFUND (VIRTUAL Y/N)',
      ],
    },
    {
      name: 'DIM_CATEGORY',
      role: 'Budget & Rule Dimension',
      columns: [
        'PK CATEGORY_ID (IDENTITY)',
        'CATEGORY_NAME (UNIQUE)',
        'MONTHLY_LIMIT (NUMBER 12,2)',
        'CREATED_AT (TIMESTAMP)',
      ],
    },
    {
      name: 'DIM_DATE',
      role: 'Calendar & Boundary Dim',
      columns: [
        'PK DATE_KEY (YYYYMMDD)',
        'FULL_DATE (DATE)',
        'BILLING_MONTH (YYYY-MM)',
        'IS_MONTH_END (Y/N)',
      ],
    },
    {
      name: 'LOG_BUDGET_BREACH',
      role: 'PL/SQL Audit Log',
      columns: [
        'PK BREACH_ID (IDENTITY)',
        'BILLING_MONTH (YYYY-MM)',
        'CATEGORY_NAME (VARCHAR2)',
        'NET_SPEND (NUMBER 12,2)',
        'MONTHLY_LIMIT (NUMBER 12,2)',
        'VARIANCE_AMT (NUMBER 12,2)',
      ],
    },
  ];

  return (
    <div className="space-y-5">
      {/* Star Schema Visual */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center gap-2 mb-4">
          <Database className="w-4 h-4 text-[#1B4973]" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Oracle Star-Schema & PL/SQL Audit Architecture
            </h2>
            <p className="text-xs text-slate-500">
              Relational warehouse model connecting cleaned Python CSV output to Power BI reporting views.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {tables.map((tbl) => (
            <div
              key={tbl.name}
              className="border border-slate-200 rounded-md overflow-hidden bg-slate-50/60"
            >
              <div className="bg-[#1B4973] text-white px-3.5 py-2 flex items-center justify-between">
                <span className="font-mono text-xs font-semibold">{tbl.name}</span>
              </div>
              <div className="px-3.5 py-1.5 border-b border-slate-200 bg-white text-[11px] font-medium text-slate-500">
                {tbl.role}
              </div>
              <ul className="px-3.5 py-2.5 space-y-1 text-xs font-mono text-slate-700">
                {tbl.columns.map((col) => (
                  <li key={col}>{col}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Script Tabs & Viewer */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-md">
            {(Object.keys(scriptMap) as ScriptTab[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {scriptMap[key].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-500">{current.filename}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy Script'}
            </button>
          </div>
        </div>

        <pre className="p-5 overflow-x-auto text-xs font-mono leading-relaxed text-slate-800 bg-white">
          <code>{current.code}</code>
        </pre>
      </section>
    </div>
  );
};

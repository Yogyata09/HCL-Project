import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FilterX,
  TrendingUp,
} from 'lucide-react';
import {
  BudgetCheckRow,
  CategoryBudget,
  CleanedExpenseRow,
  PaymentMethod,
} from '../types/expense';
import {
  formatCurrency,
  formatMonthLabel,
  roundMoney,
  runPlSqlBudgetCheck,
} from '../utils/expenseEngine';

interface ExpenseDashboardProps {
  cleanedRows: CleanedExpenseRow[];
  budgets: CategoryBudget[];
  availableMonths: string[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  onUpdateBudgetLimit: (category: string, newLimit: number) => void;
  onViewTransactions: (category?: string) => void;
}

export const ExpenseDashboard: React.FC<ExpenseDashboardProps> = ({
  cleanedRows,
  budgets,
  availableMonths,
  selectedMonth,
  onSelectMonth,
  onUpdateBudgetLimit,
  onViewTransactions,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedMethod, setSelectedMethod] = useState<'All' | PaymentMethod>('All');
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [editingLimitCat, setEditingLimitCat] = useState<string | null>(null);
  const [limitDraft, setLimitDraft] = useState<string>('');

  const monthAndMethodRows = useMemo(() => {
    return cleanedRows.filter((row) => {
      if (row.billingMonth !== selectedMonth) return false;
      if (selectedMethod !== 'All' && row.paymentMethod !== selectedMethod) {
        return false;
      }
      return true;
    });
  }, [cleanedRows, selectedMonth, selectedMethod]);

  const budgetCheckRows: BudgetCheckRow[] = useMemo(
    () => runPlSqlBudgetCheck(monthAndMethodRows, budgets, selectedMonth),
    [monthAndMethodRows, budgets, selectedMonth]
  );

  const drilldownRows = useMemo(() => {
    return monthAndMethodRows
      .filter((r) => selectedCategory === 'All' || r.category === selectedCategory)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [monthAndMethodRows, selectedCategory]);

  const kpis = useMemo(() => {
    const grossSpend = roundMoney(
      drilldownRows.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0)
    );
    const refundsCredited = roundMoney(
      Math.abs(drilldownRows.filter((r) => r.amount < 0).reduce((s, r) => s + r.amount, 0))
    );
    const netSpend = roundMoney(drilldownRows.reduce((s, r) => s + r.amount, 0));

    const totalBudget =
      selectedCategory === 'All'
        ? roundMoney(budgets.reduce((s, b) => s + b.monthlyLimit, 0))
        : roundMoney(
            budgets.find((b) => b.category === selectedCategory)?.monthlyLimit ?? 0
          );

    const variance = roundMoney(totalBudget - netSpend);
    const categorisedCount = drilldownRows.filter(
      (r) => r.category !== 'Uncategorised'
    ).length;
    const catRate =
      drilldownRows.length > 0
        ? Math.round((categorisedCount / drilldownRows.length) * 100)
        : 100;

    return {
      grossSpend,
      refundsCredited,
      netSpend,
      totalBudget,
      variance,
      catRate,
      txnCount: drilldownRows.length,
    };
  }, [drilldownRows, budgets, selectedCategory]);

  const breachedCategories = useMemo(
    () => budgetCheckRows.filter((b) => b.status === 'Budget Breach'),
    [budgetCheckRows]
  );

  // Pie chart geometry (positive net spend categories)
  const pieData = useMemo(() => {
    const positive = budgetCheckRows.filter((b) => b.netSpend > 0);
    const total = positive.reduce((s, b) => s + b.netSpend, 0);
    let cumulativeAngle = -Math.PI / 2;

    return positive.map((item) => {
      const share = total > 0 ? item.netSpend / total : 0;
      const angle = share * Math.PI * 2;
      const startAngle = cumulativeAngle;
      const endAngle = cumulativeAngle + angle;
      cumulativeAngle = endAngle;

      const rOuter = 86;
      const rInner = 46;
      const cx = 105;
      const cy = 105;

      const x1 = cx + rOuter * Math.cos(startAngle);
      const y1 = cy + rOuter * Math.sin(startAngle);
      const x2 = cx + rOuter * Math.cos(endAngle);
      const y2 = cy + rOuter * Math.sin(endAngle);
      const x3 = cx + rInner * Math.cos(endAngle);
      const y3 = cy + rInner * Math.sin(endAngle);
      const x4 = cx + rInner * Math.cos(startAngle);
      const y4 = cy + rInner * Math.sin(startAngle);

      const largeArc = angle > Math.PI ? 1 : 0;
      const path =
        positive.length === 1
          ? `M ${cx} ${cy - rOuter} A ${rOuter} ${rOuter} 0 1 1 ${cx - 0.01} ${cy - rOuter} L ${cx - 0.01} ${cy - rInner} A ${rInner} ${rInner} 0 1 0 ${cx} ${cy - rInner} Z`
          : `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4} ${y4} Z`;

      return {
        ...item,
        sharePct: Math.round(share * 1000) / 10,
        path,
      };
    });
  }, [budgetCheckRows]);

  // Monthly Trend Line data across all available months
  const trendData = useMemo(() => {
    const totalMonthlyCap = budgets.reduce((s, b) => s + b.monthlyLimit, 0);
    return availableMonths.map((month) => {
      const rows = cleanedRows.filter((r) => {
        if (r.billingMonth !== month) return false;
        if (selectedCategory !== 'All' && r.category !== selectedCategory) return false;
        if (selectedMethod !== 'All' && r.paymentMethod !== selectedMethod) return false;
        return true;
      });
      const net = roundMoney(rows.reduce((s, r) => s + r.amount, 0));
      const budgetCap =
        selectedCategory === 'All'
          ? totalMonthlyCap
          : budgets.find((b) => b.category === selectedCategory)?.monthlyLimit ?? 0;

      return {
        month,
        label: formatMonthLabel(month),
        net,
        budgetCap,
        count: rows.length,
      };
    });
  }, [availableMonths, cleanedRows, budgets, selectedCategory, selectedMethod]);

  const activeSliceInfo = useMemo(() => {
    const target = hoveredSlice || (selectedCategory !== 'All' ? selectedCategory : null);
    if (!target) return null;
    return pieData.find((d) => d.category === target) ?? null;
  }, [hoveredSlice, selectedCategory, pieData]);

  const hasActiveSlicers = selectedCategory !== 'All' || selectedMethod !== 'All';

  // Trend chart SVG math
  const chartW = 540;
  const chartH = 210;
  const padL = 52;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const maxTrendVal = Math.max(
    100,
    ...trendData.map((d) => Math.max(d.net, d.budgetCap))
  ) * 1.12;

  const trendPoints = trendData.map((d, i) => {
    const x =
      trendData.length === 1
        ? padL + plotW / 2
        : padL + (i / (trendData.length - 1)) * plotW;
    const y = padT + plotH - (d.net / maxTrendVal) * plotH;
    return { ...d, x, y };
  });

  const polylineStr = trendPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const activeCap = trendData[0]?.budgetCap ?? 0;
  const capY = padT + plotH - (activeCap / maxTrendVal) * plotH;

  return (
    <div className="space-y-5">
      {/* Power BI Slicer Bar */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="slicer-month"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap"
            >
              Billing Month
            </label>
            <select
              id="slicer-month"
              value={selectedMonth}
              onChange={(e) => onSelectMonth(e.target.value)}
              className="py-1.5 pl-3 pr-8 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20 cursor-pointer"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)} ({m})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="slicer-category"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap"
            >
              Category
            </label>
            <select
              id="slicer-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="py-1.5 pl-3 pr-8 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20 cursor-pointer"
            >
              <option value="All">All Categories</option>
              {budgets.map((b) => (
                <option key={b.category} value={b.category}>
                  {b.category}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="slicer-method"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap"
            >
              Payment Method
            </label>
            <select
              id="slicer-method"
              value={selectedMethod}
              onChange={(e) =>
                setSelectedMethod(e.target.value as 'All' | PaymentMethod)
              }
              className="py-1.5 pl-3 pr-8 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:border-[#1B4973] focus:outline-none focus:ring-2 focus:ring-[#1B4973]/20 cursor-pointer"
            >
              <option value="All">All Methods</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI / Instant">UPI / Instant</option>
            </select>
          </div>
        </div>

        {hasActiveSlicers ? (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSelectedMethod('All');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FilterX className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Slicers
          </button>
        ) : (
          <span className="text-xs text-slate-500">
            Click any pie slice or trend point to cross-filter
          </span>
        )}
      </div>

      {/* PL/SQL Budget Breach Alert */}
      {breachedCategories.length > 0 ? (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="w-4 h-4 text-red-700 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="text-xs text-red-900 leading-relaxed">
              <span className="font-semibold">
                PL/SQL Budget Check Flagged ({formatMonthLabel(selectedMonth)}):
              </span>{' '}
              {breachedCategories
                .map((b) =>
                  b.category === 'Uncategorised'
                    ? `Uncategorised spend (${formatCurrency(b.netSpend)}) requires classification`
                    : `${b.category} exceeded ${formatCurrency(b.monthlyLimit)} limit by ${formatCurrency(Math.abs(b.variance))}`
                )
                .join(' · ')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onViewTransactions('Uncategorised')}
            className="text-xs font-semibold text-red-800 hover:text-red-950 underline cursor-pointer whitespace-nowrap"
          >
            Inspect Flagged Entries
          </button>
        </div>
      ) : null}

      {/* KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-4">
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
          <div>
            <dt className="text-xs text-slate-500">Net Monthly Spend</dt>
            <dd className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {formatCurrency(kpis.netSpend)}
            </dd>
            <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
              Gross {formatCurrency(kpis.grossSpend)} · {kpis.txnCount} txns
            </div>
          </div>

          <div>
            <dt className="text-xs text-slate-500">Monthly Budget Cap</dt>
            <dd className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {formatCurrency(kpis.totalBudget)}
            </dd>
            <div className="mt-1 text-[11px] text-slate-500">
              {selectedCategory === 'All' ? 'Across 7 budgeted categories' : selectedCategory}
            </div>
          </div>

          <div>
            <dt className="text-xs text-slate-500">Budget Variance</dt>
            <dd
              className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
                kpis.variance < 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {kpis.variance >= 0
                ? `+${formatCurrency(kpis.variance)}`
                : formatCurrency(kpis.variance)}
            </dd>
            <div className="mt-1 text-[11px] text-slate-500">
              {kpis.variance >= 0 ? 'Remaining headroom' : 'Over monthly limit'}
            </div>
          </div>

          <div>
            <dt className="text-xs text-slate-500">Refunds Credited</dt>
            <dd className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {formatCurrency(kpis.refundsCredited)}
            </dd>
            <div className="mt-1 text-[11px] text-slate-500">
              Netted from gross spend
            </div>
          </div>

          <div>
            <dt className="text-xs text-slate-500">Categorisation Rate</dt>
            <dd className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {kpis.catRate}%
            </dd>
            <div className="mt-1 text-[11px] text-slate-500">
              Python rule + manual coverage
            </div>
          </div>
        </dl>
      </div>

      {/* Category Pie Chart + Monthly Spend Trend Line */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Category Pie */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Spend by Category ({formatMonthLabel(selectedMonth)})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Net spend share after refund credits; click a slice to drill down.
              </p>
            </div>
            {selectedCategory !== 'All' ? (
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="text-xs font-medium text-[#1B4973] hover:underline cursor-pointer whitespace-nowrap"
              >
                Show All
              </button>
            ) : null}
          </div>

          {pieData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-xs text-slate-500">
              No positive spend recorded for the selected slicers.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center flex-1">
              <div className="sm:col-span-5 flex flex-col items-center">
                <svg
                  viewBox="0 0 210 210"
                  className="w-48 h-48 overflow-visible"
                  role="img"
                  aria-label="Category spend pie chart"
                >
                  {pieData.map((slice) => {
                    const isActive =
                      selectedCategory === slice.category ||
                      hoveredSlice === slice.category;
                    const isDimmed =
                      (selectedCategory !== 'All' &&
                        selectedCategory !== slice.category) ||
                      (hoveredSlice !== null && hoveredSlice !== slice.category);

                    return (
                      <path
                        key={slice.category}
                        d={slice.path}
                        fill={slice.color}
                        opacity={isDimmed ? 0.35 : 1}
                        stroke="#ffffff"
                        strokeWidth={isActive ? 2.5 : 1.5}
                        className="transition-opacity duration-150 cursor-pointer"
                        onMouseEnter={() => setHoveredSlice(slice.category)}
                        onMouseLeave={() => setHoveredSlice(null)}
                        onClick={() =>
                          setSelectedCategory((prev) =>
                            prev === slice.category ? 'All' : slice.category
                          )
                        }
                      />
                    );
                  })}
                  <text
                    x="105"
                    y="98"
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-medium"
                  >
                    {activeSliceInfo ? activeSliceInfo.category.split(' ')[0] : 'Net Spend'}
                  </text>
                  <text
                    x="105"
                    y="116"
                    textAnchor="middle"
                    className="fill-slate-900 text-[13px] font-bold font-mono"
                  >
                    {activeSliceInfo
                      ? formatCurrency(activeSliceInfo.netSpend)
                      : formatCurrency(kpis.netSpend)}
                  </text>
                </svg>
              </div>

              <div className="sm:col-span-7 space-y-1.5">
                {pieData.map((slice) => {
                  const isSelected = selectedCategory === slice.category;
                  return (
                    <button
                      key={slice.category}
                      type="button"
                      onMouseEnter={() => setHoveredSlice(slice.category)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      onClick={() =>
                        setSelectedCategory((prev) =>
                          prev === slice.category ? 'All' : slice.category
                        )
                      }
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-100 font-semibold text-slate-900'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: slice.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{slice.category}</span>
                      </span>
                      <span className="font-mono tabular-nums shrink-0 text-slate-900">
                        {formatCurrency(slice.netSpend)}{' '}
                        <span className="text-slate-400">({slice.sharePct}%)</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Monthly Trend Line */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#1B4973]" aria-hidden="true" />
                Monthly Spend Trend vs. Budget Cap
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Net spend trajectory across billing months; click a node to switch active month.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap">
              Cap: {formatCurrency(activeCap)}
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-56"
              role="img"
              aria-label="Monthly spend trend line chart"
            >
              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = padT + plotH - ratio * plotH;
                const val = Math.round(maxTrendVal * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      ${val}
                    </text>
                  </g>
                );
              })}

              {/* Budget cap dashed line */}
              {activeCap > 0 ? (
                <g>
                  <line
                    x1={padL}
                    y1={capY}
                    x2={chartW - padR}
                    y2={capY}
                    stroke="#DC2626"
                    strokeWidth="1.25"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chartW - padR}
                    y={capY - 5}
                    textAnchor="end"
                    className="fill-red-600 text-[10px] font-mono font-medium"
                  >
                    Budget Limit
                  </text>
                </g>
              ) : null}

              {/* Trend polyline */}
              {trendPoints.length > 1 ? (
                <polyline
                  fill="none"
                  stroke="#1B4973"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={polylineStr}
                />
              ) : null}

              {/* Data points */}
              {trendPoints.map((pt) => {
                const isSelected = pt.month === selectedMonth;
                const isHovered = pt.month === hoveredMonth;
                return (
                  <g
                    key={pt.month}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMonth(pt.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    onClick={() => onSelectMonth(pt.month)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected || isHovered ? 6 : 4.5}
                      fill={isSelected ? '#1B4973' : '#ffffff'}
                      stroke="#1B4973"
                      strokeWidth="2.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 11}
                      textAnchor="middle"
                      className={`text-[10px] font-mono font-semibold ${
                        isSelected || isHovered ? 'fill-slate-900' : 'fill-slate-600'
                      }`}
                    >
                      {formatCurrency(pt.net)}
                    </text>
                    <text
                      x={pt.x}
                      y={chartH - 10}
                      textAnchor="middle"
                      className={`text-[11px] ${
                        isSelected
                          ? 'fill-[#1B4973] font-semibold'
                          : 'fill-slate-500 font-medium'
                      }`}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      </div>

      {/* PL/SQL Budget Check & Monthly Reconciliation Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Oracle PL/SQL Budget Check & Category Reconciliation ({formatMonthLabel(selectedMonth)})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mirrors VW_MONTHLY_SPEND_RECON and PRC_CHECK_MONTHLY_BUDGET. Click any monthly limit to adjust threshold.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="bg-[#1B4973] text-white text-xs font-semibold">
                <th className="px-4 py-2.5 border-r border-white/15">Category</th>
                <th className="px-4 py-2.5 border-r border-white/15 text-right">Txns</th>
                <th className="px-4 py-2.5 border-r border-white/15 text-right">
                  Gross Spend
                </th>
                <th className="px-4 py-2.5 border-r border-white/15 text-right">
                  Refunds
                </th>
                <th className="px-4 py-2.5 border-r border-white/15 text-right">
                  Net Spend
                </th>
                <th className="px-4 py-2.5 border-r border-white/15 text-right">
                  Monthly Limit
                </th>
                <th className="px-4 py-2.5 border-r border-white/15 text-right">
                  Variance
                </th>
                <th className="px-4 py-2.5 border-r border-white/15 text-right">
                  Utilisation
                </th>
                <th className="px-4 py-2.5">PL/SQL Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px] text-slate-700">
              {budgetCheckRows.map((row) => {
                const isEditing = editingLimitCat === row.category;
                return (
                  <tr
                    key={row.category}
                    className={`hover:bg-slate-50 transition-colors ${
                      selectedCategory === row.category ? 'bg-slate-50' : ''
                    }`}
                  >
                    <td className="px-4 py-2.5 border-r border-slate-200 font-medium text-slate-900">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCategory((prev) =>
                            prev === row.category ? 'All' : row.category
                          )
                        }
                        className="inline-flex items-center gap-2 hover:text-[#1B4973] cursor-pointer"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: row.color }}
                          aria-hidden="true"
                        />
                        <span>{row.category}</span>
                      </button>
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 text-right font-mono tabular-nums">
                      {row.transactionCount}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 text-right font-mono tabular-nums">
                      {formatCurrency(row.grossSpend)}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 text-right font-mono tabular-nums text-emerald-700">
                      {row.refunds > 0 ? `-${formatCurrency(row.refunds)}` : '$0.00'}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(row.netSpend)}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 text-right font-mono tabular-nums">
                      {row.category === 'Uncategorised' ? (
                        <span className="text-slate-400">N/A</span>
                      ) : isEditing ? (
                        <input
                          type="number"
                          min="0"
                          step="10"
                          autoFocus
                          value={limitDraft}
                          onChange={(e) => setLimitDraft(e.target.value)}
                          onBlur={() => {
                            const val = Number(limitDraft);
                            if (!Number.isNaN(val) && val >= 0) {
                              onUpdateBudgetLimit(row.category, val);
                            }
                            setEditingLimitCat(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const val = Number(limitDraft);
                              if (!Number.isNaN(val) && val >= 0) {
                                onUpdateBudgetLimit(row.category, val);
                              }
                              setEditingLimitCat(null);
                            } else if (e.key === 'Escape') {
                              setEditingLimitCat(null);
                            }
                          }}
                          className="w-24 text-right rounded border border-[#1B4973] px-1.5 py-0.5 text-xs font-mono"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLimitCat(row.category);
                            setLimitDraft(String(row.monthlyLimit));
                          }}
                          title="Click to edit monthly limit"
                          className="underline decoration-dotted underline-offset-4 hover:text-[#1B4973] cursor-pointer"
                        >
                          {formatCurrency(row.monthlyLimit)}
                        </button>
                      )}
                    </td>
                    <td
                      className={`px-4 py-2.5 border-r border-slate-200 text-right font-mono tabular-nums ${
                        row.variance < 0 && row.monthlyLimit > 0
                          ? 'text-red-700 font-semibold'
                          : 'text-slate-700'
                      }`}
                    >
                      {row.category === 'Uncategorised'
                        ? '—'
                        : formatCurrency(row.variance)}
                    </td>
                    <td className="px-4 py-2.5 border-r border-slate-200 text-right font-mono tabular-nums">
                      {row.monthlyLimit > 0 ? `${row.utilizationPct}%` : '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          row.status === 'Budget Breach'
                            ? 'text-red-700'
                            : row.status === 'Near Limit'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {row.status === 'Budget Breach' ? (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : row.status === 'Near Limit' ? (
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{row.status}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Drill-down Transactions Preview */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Drill-Down Transactions ({drilldownRows.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Filtered by {formatMonthLabel(selectedMonth)}
              {selectedCategory !== 'All' ? ` · ${selectedCategory}` : ''}
              {selectedMethod !== 'All' ? ` · ${selectedMethod}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onViewTransactions(selectedCategory !== 'All' ? selectedCategory : undefined)
            }
            className="text-xs font-medium text-[#1B4973] hover:underline cursor-pointer whitespace-nowrap"
          >
            Open Full Transactions Ledger
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Merchant & Description</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Payment Method</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px] text-slate-700">
              {drilldownRows.slice(0, 8).map((txn) => (
                <tr key={txn.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {txn.timestamp}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-900">{txn.merchant}</div>
                    <div className="text-xs text-slate-500">{txn.description}</div>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <span
                      className={
                        txn.category === 'Uncategorised'
                          ? 'text-red-700 font-semibold'
                          : 'text-slate-700'
                      }
                    >
                      {txn.category}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">
                    {txn.paymentMethod}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono tabular-nums font-medium ${
                      txn.isRefund ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {txn.isRefund
                      ? `${formatCurrency(txn.amount)} (Refund)`
                      : formatCurrency(txn.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

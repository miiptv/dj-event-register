import React, { useMemo, useState } from 'react';
import { BarChart3, Download, IndianRupee, TrendingDown, TrendingUp } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/format';
import { PageHeader, StatCard } from '../components/ui';

export const ReportsModule: React.FC = () => {
  const { data } = useAppStore();
  const currentYear = String(new Date().getFullYear());
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState('All');

  const prefix = month === 'All' ? year : `${year}-${month}`;

  const report = useMemo(() => {
    const payments = data.payments.filter((p) => p.date.startsWith(prefix));
    const expenses = data.expenses.filter((e) => e.date.startsWith(prefix));
    const staffPayouts = data.staffPayouts.filter((sp) => sp.date.startsWith(prefix));
    const bookings = data.bookings.filter((b) => b.eventDate.startsWith(prefix) && b.status !== 'Cancelled');

    const totalIncome = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const totalExpense = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalStaff = staffPayouts.reduce((s, sp) => s + Number(sp.amount || 0), 0);
    const netProfit = totalIncome - totalExpense - totalStaff;

    const byExpenseCat: Record<string, number> = {};
    expenses.forEach((e) => {
      byExpenseCat[e.category] = (byExpenseCat[e.category] || 0) + Number(e.amount || 0);
    });

    const byPayMode: Record<string, number> = {};
    payments.forEach((p) => {
      byPayMode[p.mode] = (byPayMode[p.mode] || 0) + Number(p.amount || 0);
    });

    return {
      bookingsCount: bookings.length,
      totalIncome,
      totalExpense: totalExpense + totalStaff,
      totalStaff,
      netProfit,
      byExpenseCat: Object.entries(byExpenseCat).sort((a, b) => b[1] - a[1]),
      byPayMode: Object.entries(byPayMode).sort((a, b) => b[1] - a[1]),
    };
  }, [data, prefix]);

  const exportCSV = () => {
    const rows = [
      ['Type', 'Date', 'Party/Category', 'Mode', 'Amount (INR)'],
      ...data.payments
        .filter((p) => p.date.startsWith(prefix))
        .map((p) => [
          'Income',
          p.date,
          data.parties.find((pt) => pt.id === p.partyId)?.name || '',
          p.mode,
          String(p.amount),
        ]),
      ...data.expenses
        .filter((e) => e.date.startsWith(prefix))
        .map((e) => ['Expense', e.date, e.category, e.mode, String(-e.amount)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DJ-Report-${prefix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Monthly & Yearly Reports (महीने और साल की रिपोर्ट)"
        subtitle="Analyze revenue, expenses, staff payouts & net profit"
        action={
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" /> Export CSV (Excel)
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-3">
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold outline-none"
        >
          {['2024', '2025', '2026', '2027'].map((y) => (
            <option key={y} value={y}>
              Year {y}
            </option>
          ))}
        </select>
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold outline-none"
        >
          <option value="All">Full Year</option>
          {[
            ['01', 'January'],
            ['02', 'February'],
            ['03', 'March'],
            ['04', 'April'],
            ['05', 'May'],
            ['06', 'June'],
            ['07', 'July'],
            ['08', 'August'],
            ['09', 'September'],
            ['10', 'October'],
            ['11', 'November'],
            ['12', 'December'],
          ].map(([val, lbl]) => (
            <option key={val} value={val}>
              {lbl}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Events Booked"
          value={String(report.bookingsCount)}
          icon={<BarChart3 className="h-5 w-5" />}
          accent="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label="Total Collection"
          value={formatINR(report.totalIncome)}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Expenses + Staff"
          value={formatINR(report.totalExpense)}
          sub={`Staff: ${formatINR(report.totalStaff)}`}
          icon={<TrendingDown className="h-5 w-5" />}
          accent="bg-rose-50 text-rose-600"
        />
        <StatCard
          label="Net Profit"
          value={formatINR(report.netProfit)}
          icon={<IndianRupee className="h-5 w-5" />}
          accent={report.netProfit >= 0 ? 'bg-sky-50 text-sky-600' : 'bg-rose-50 text-rose-600'}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-base font-bold text-slate-900">Collection by Payment Mode</h3>
          {report.byPayMode.length === 0 ? (
            <p className="text-sm text-slate-400">No payments in this period.</p>
          ) : (
            <div className="space-y-2.5">
              {report.byPayMode.map(([mode, amt]) => (
                <div key={mode} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
                  <span className="font-semibold text-slate-700">{mode}</span>
                  <span className="font-bold text-emerald-600">{formatINR(amt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-base font-bold text-slate-900">Expense Breakdown by Category</h3>
          {report.byExpenseCat.length === 0 ? (
            <p className="text-sm text-slate-400">No expenses in this period.</p>
          ) : (
            <div className="space-y-2.5">
              {report.byExpenseCat.map(([cat, amt]) => (
                <div key={cat} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
                  <span className="font-semibold text-slate-700">{cat}</span>
                  <span className="font-bold text-rose-600">{formatINR(amt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

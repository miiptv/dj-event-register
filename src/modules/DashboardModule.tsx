import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  IndianRupee,
  MessageCircle,
  Plus,
  Receipt,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { ModuleId } from '../types';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { Badge, PageHeader, StatCard } from '../components/ui';

export const DashboardModule: React.FC<{
  onNavigate: (mod: ModuleId, preselectId?: string) => void;
}> = ({ onNavigate }) => {
  const { data, activeUser, getBookingPaid, getBookingBalance } = useAppStore();
  const isAdmin = activeUser.role === 'Admin';
  const today = todayISO();

  const stats = useMemo(() => {
    const activeBookings = data.bookings.filter((b) => b.status !== 'Cancelled');
    const totalBilled = activeBookings.reduce((s, b) => s + Number(b.finalAmount || 0), 0);
    const totalReceived = data.payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const totalPending = activeBookings.reduce((s, b) => s + getBookingBalance(b), 0);
    const totalExpenses = data.expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalStaffPaid = data.staffPayouts.reduce((s, sp) => s + Number(sp.amount || 0), 0);
    const netProfit = totalReceived - totalExpenses - totalStaffPaid;

    const upcoming = activeBookings
      .filter((b) => b.eventDate >= today)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
      .slice(0, 5);

    const pendingBookings = activeBookings
      .filter((b) => getBookingBalance(b) > 0)
      .sort((a, b) => getBookingBalance(b) - getBookingBalance(a));

    return {
      totalBilled,
      totalReceived,
      totalPending,
      totalExpenses: totalExpenses + totalStaffPaid,
      netProfit,
      upcoming,
      pendingBookings,
      totalBookingsCount: activeBookings.length,
    };
  }, [data, getBookingBalance, today]);

  // Last 6 months revenue vs expense chart
  const monthlyChart = useMemo(() => {
    const months: { key: string; label: string; income: number; expense: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      const income = data.payments
        .filter((p) => p.date.startsWith(key))
        .reduce((s, p) => s + Number(p.amount || 0), 0);
      const expense =
        data.expenses.filter((e) => e.date.startsWith(key)).reduce((s, e) => s + Number(e.amount || 0), 0) +
        data.staffPayouts.filter((sp) => sp.date.startsWith(key)).reduce((s, sp) => s + Number(sp.amount || 0), 0);
      months.push({ key, label, income, expense });
    }
    const maxVal = Math.max(10000, ...months.flatMap((m) => [m.income, m.expense]));
    return { months, maxVal };
  }, [data.payments, data.expenses, data.staffPayouts]);

  const partyName = (partyId: string) =>
    data.parties.find((p) => p.id === partyId)?.name || 'Unknown Party';

  return (
    <div>
      <PageHeader
        title={`Namaste, ${activeUser.name} 👋`}
        subtitle={`${data.settings.businessName} — पूरे बिजनेस का हिसाब (INR)`}
        action={
          <>
            <button
              onClick={() => onNavigate('bookings')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> New Booking
            </button>
            <button
              onClick={() => onNavigate('payments')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
            >
              <IndianRupee className="h-4 w-4" /> Add Payment
            </button>
            <button
              onClick={() => onNavigate('reminders')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp Reminder
            </button>
          </>
        }
      />

      {/* Pending Payment Alert Banner */}
      {stats.pendingBookings.length > 0 && (
        <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-bold text-amber-900">
                {stats.pendingBookings.length} Parties ka {formatINR(stats.totalPending)} Payment Baaki Hai!
              </p>
              <p className="text-xs text-amber-700">
                WhatsApp Reminder center se 1-click me payment reminder bhejein.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('reminders')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
          >
            Send Reminders <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Billed (कुल बुकिंग)"
          value={formatINR(stats.totalBilled)}
          sub={`${stats.totalBookingsCount} active bookings`}
          icon={<CalendarDays className="h-5 w-5" />}
          accent="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label="Received (जमा राशि)"
          value={formatINR(stats.totalReceived)}
          sub={`${data.payments.length} payment entries`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Pending Baaki (बकाया)"
          value={formatINR(stats.totalPending)}
          sub={`${stats.pendingBookings.length} parties due`}
          icon={<Wallet className="h-5 w-5" />}
          accent="bg-rose-50 text-rose-600"
        />
        {isAdmin ? (
          <div onClick={() => onNavigate('expenses')} className="cursor-pointer" title="Click to view/edit/clear Expenses">
            <StatCard
              label="Net Cash Profit (शुद्ध लाभ)"
              value={formatINR(stats.netProfit)}
              sub={`Expenses + Staff: ${formatINR(stats.totalExpenses)} (Click to manage)`}
              icon={stats.netProfit >= 0 ? <CheckCircle2 className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
              accent={stats.netProfit >= 0 ? 'bg-sky-50 text-sky-600' : 'bg-rose-50 text-rose-600'}
            />
          </div>
        ) : (
          <StatCard
            label="Total Parties (ग्राहक)"
            value={String(data.parties.length)}
            sub={`${data.equipment.length} equipment items`}
            icon={<Users className="h-5 w-5" />}
            accent="bg-sky-50 text-sky-600"
          />
        )}
      </div>

      {/* Main Grid: Chart + Upcoming Events */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Monthly Income vs Expense */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">6-Month Cashflow (आवक vs खर्च)</h2>
              <p className="text-xs text-slate-500">Payments received vs Expenses + Staff payouts</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Income
              </span>
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Expense
              </span>
            </div>
          </div>

          <div className="flex h-52 items-end justify-between gap-3 pt-4">
            {monthlyChart.months.map((m) => {
              const incH = Math.round((m.income / monthlyChart.maxVal) * 100);
              const expH = Math.round((m.expense / monthlyChart.maxVal) * 100);
              return (
                <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-40 w-full items-end justify-center gap-1.5">
                    <div
                      title={`Income: ${formatINR(m.income)}`}
                      style={{ height: `${Math.max(4, incH)}%` }}
                      className="w-4 rounded-t-md bg-indigo-500 transition-all sm:w-6"
                    />
                    <div
                      title={`Expense: ${formatINR(m.expense)}`}
                      style={{ height: `${Math.max(4, expH)}%` }}
                      className="w-4 rounded-t-md bg-rose-400 transition-all sm:w-6"
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600">{m.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Upcoming Events</h2>
            <button
              onClick={() => onNavigate('calendar')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              View Calendar
            </button>
          </div>
          {stats.upcoming.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No upcoming bookings scheduled.</p>
          ) : (
            <div className="space-y-3">
              {stats.upcoming.map((b) => {
                const bal = getBookingBalance(b);
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-indigo-200"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{b.eventName}</p>
                        <p className="truncate text-xs text-slate-500">
                          {partyName(b.partyId)} • {b.venue}
                        </p>
                      </div>
                      <Badge variant={b.status === 'Confirmed' ? 'green' : 'amber'}>{b.status}</Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-indigo-600">
                        {formatDate(b.eventDate)} ({b.eventSlot})
                      </span>
                      <span className={bal > 0 ? 'font-bold text-rose-600' : 'font-semibold text-emerald-600'}>
                        {bal > 0 ? `Due: ${formatINR(bal)}` : 'Full Paid'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Pending Balances Table */}
      <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Pending Payment Register (बाकी पेमेंट लिस्ट)</h2>
            <p className="text-xs text-slate-500">Parties with remaining balance</p>
          </div>
          <button
            onClick={() => onNavigate('payments')}
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            All Payments →
          </button>
        </div>
        {stats.pendingBookings.length === 0 ? (
          <p className="py-6 text-center text-sm text-emerald-600 font-medium">
            Sabhi parties ka payment clear hai! 🎉
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2.5 pr-4">Booking</th>
                  <th className="py-2.5 pr-4">Party</th>
                  <th className="py-2.5 pr-4">Event Date</th>
                  <th className="py-2.5 pr-4 text-right">Total</th>
                  <th className="py-2.5 pr-4 text-right">Paid</th>
                  <th className="py-2.5 pr-4 text-right">Balance Due</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.pendingBookings.slice(0, 6).map((b) => {
                  const paid = getBookingPaid(b.id);
                  const bal = getBookingBalance(b);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-slate-900">{b.bookingNo}</div>
                        <div className="text-xs text-slate-500">{b.eventName}</div>
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-700">{partyName(b.partyId)}</td>
                      <td className="py-3 pr-4 text-slate-600">{formatDate(b.eventDate)}</td>
                      <td className="py-3 pr-4 text-right font-medium">{formatINR(b.finalAmount)}</td>
                      <td className="py-3 pr-4 text-right text-emerald-600 font-medium">{formatINR(paid)}</td>
                      <td className="py-3 pr-4 text-right font-bold text-rose-600">{formatINR(bal)}</td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => onNavigate('invoices', b.id)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            title="Invoice"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onNavigate('reminders')}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Remind
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

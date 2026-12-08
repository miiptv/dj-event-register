import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Receipt, Search, Trash2, TrendingDown } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Expense, ExpenseCategory, PaymentMode } from '../types';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { Badge, EmptyState, Modal, PageHeader, StatCard } from '../components/ui';

const CATEGORIES: ExpenseCategory[] = [
  'Diesel / Generator',
  'Transport / Tempo',
  'Staff Allowance',
  'Equipment Repair',
  'New Gear',
  'Rent / Electricity',
  'Marketing',
  'Other',
];
const MODES: PaymentMode[] = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'];

export const ExpensesModule: React.FC = () => {
  const { data, activeUser, addExpense, updateExpense, deleteExpense, clearExpenses } = useAppStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const [form, setForm] = useState({
    date: todayISO(),
    category: 'Diesel / Generator' as ExpenseCategory,
    description: '',
    amount: 1000,
    mode: 'Cash' as PaymentMode,
    bookingId: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.expenses
      .filter((e) => {
        const matchCat = catFilter === 'All' || e.category === catFilter;
        const matchQ = !q || e.description.toLowerCase().includes(q) || e.category.toLowerCase().includes(q);
        return matchCat && matchQ;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.expenses, search, catFilter]);

  const totalExpenses = useMemo(
    () => filtered.reduce((s, e) => s + Number(e.amount || 0), 0),
    [filtered]
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      date: todayISO(),
      category: 'Diesel / Generator',
      description: '',
      amount: 1000,
      mode: 'Cash',
      bookingId: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    setForm({
      date: e.date,
      category: e.category,
      description: e.description,
      amount: e.amount,
      mode: e.mode,
      bookingId: e.bookingId || '',
      notes: e.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.description.trim() || Number(form.amount) <= 0) return;
    if (editing) {
      updateExpense({ ...editing, ...form, amount: Number(form.amount) });
    } else {
      addExpense({ ...form, amount: Number(form.amount) });
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Expense Management (खर्चों का हिसाब)"
        subtitle="Track diesel, tempo transport, repairs, staff allowances & overhead"
        action={
          <div className="flex flex-wrap gap-2">
            {activeUser.role === 'Admin' && data.expenses.length > 0 && (
              <button
                onClick={() => {
                  if (confirm('Clear all expenses?')) clearExpenses();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" /> Clear All
              </button>
            )}
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-rose-700"
            >
              <Plus className="h-4 w-4" /> Add Expense
            </button>
          </div>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Total Filtered Expenses (कुल खर्च)"
          value={formatINR(totalExpenses)}
          sub={`${filtered.length} entries`}
          icon={<TrendingDown className="h-5 w-5" />}
          accent="bg-rose-50 text-rose-600"
        />
        <StatCard
          label="Diesel & Transport"
          value={formatINR(
            data.expenses
              .filter((e) => e.category === 'Diesel / Generator' || e.category === 'Transport / Tempo')
              .reduce((s, e) => s + Number(e.amount || 0), 0)
          )}
          sub="Major event running costs"
          icon={<Receipt className="h-5 w-5" />}
          accent="bg-amber-50 text-amber-600"
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expense description or category..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<TrendingDown className="h-8 w-8" />}
          title="No Expenses Recorded"
          description="Add business expenses like diesel, tempo rent, or gear repair."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-600">{formatDate(e.date)}</td>
                  <td className="px-4 py-3">
                    <Badge variant="amber">{e.category}</Badge>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{e.description}</td>
                  <td className="px-4 py-3 text-slate-600">{e.mode}</td>
                  <td className="px-4 py-3 text-right font-bold text-rose-600">{formatINR(e.amount)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        onClick={() => openEdit(e)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {activeUser.role === 'Admin' && (
                        <button
                          onClick={() => {
                            if (confirm('Delete this expense?')) deleteExpense(e.id);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Expense' : 'Add Expense'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Amount (₹) *</label>
              <input
                type="number"
                min={1}
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Paid Mode</label>
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value as PaymentMode })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description *</label>
            <input
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. Diesel 50L for Generator"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Link to Booking (Optional)</label>
            <select
              value={form.bookingId}
              onChange={(e) => setForm({ ...form, bookingId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="">— General Business Expense —</option>
              {data.bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bookingNo} — {b.eventName}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              {editing ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

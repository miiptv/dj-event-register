import React, { useMemo, useState } from 'react';
import { Edit2, IndianRupee, Plus, Search, Trash2, Wallet } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Payment, PaymentMode, PaymentType } from '../types';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { Badge, EmptyState, Modal, PageHeader, StatCard } from '../components/ui';

const MODES: PaymentMode[] = ['UPI', 'Cash', 'Bank Transfer', 'Cheque'];
const TYPES: PaymentType[] = ['Advance', 'Part Payment', 'Final Settlement'];

export const PaymentsModule: React.FC = () => {
  const { data, activeUser, addPayment, updatePayment, deletePayment, getBookingPaid, getBookingBalance } = useAppStore();
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Payment | null>(null);

  const activeBookings = useMemo(
    () => data.bookings.filter((b) => b.status !== 'Cancelled'),
    [data.bookings]
  );

  const [form, setForm] = useState({
    bookingId: activeBookings[0]?.id || '',
    date: todayISO(),
    amount: 5000,
    mode: 'UPI' as PaymentMode,
    type: 'Part Payment' as PaymentType,
    reference: '',
    notes: '',
  });

  const openForBooking = (bookingId?: string) => {
    setEditing(null);
    const targetId = bookingId || activeBookings[0]?.id || '';
    const bk = activeBookings.find((b) => b.id === targetId);
    const bal = bk ? getBookingBalance(bk) : 5000;
    setForm({
      bookingId: targetId,
      date: todayISO(),
      amount: bal > 0 ? bal : 5000,
      mode: 'UPI',
      type: bal > 0 ? 'Final Settlement' : 'Advance',
      reference: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Payment) => {
    setEditing(p);
    setForm({
      bookingId: p.bookingId,
      date: p.date,
      amount: p.amount,
      mode: p.mode,
      type: p.type,
      reference: p.reference || '',
      notes: p.notes || '',
    });
    setModalOpen(true);
  };

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.payments
      .filter((p) => {
        const party = data.parties.find((pt) => pt.id === p.partyId);
        const bk = data.bookings.find((b) => b.id === p.bookingId);
        const matchMode = modeFilter === 'All' || p.mode === modeFilter;
        const matchQ =
          !q ||
          p.receiptNo.toLowerCase().includes(q) ||
          (party?.name.toLowerCase().includes(q) ?? false) ||
          (bk?.bookingNo.toLowerCase().includes(q) ?? false) ||
          (p.reference?.toLowerCase().includes(q) ?? false);
        return matchMode && matchQ;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.payments, data.parties, data.bookings, search, modeFilter]);

  const totalCollected = useMemo(
    () => data.payments.reduce((s, p) => s + Number(p.amount || 0), 0),
    [data.payments]
  );

  const totalDue = useMemo(
    () => activeBookings.reduce((s, b) => s + getBookingBalance(b), 0),
    [activeBookings, getBookingBalance]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const bk = data.bookings.find((b) => b.id === form.bookingId);
    if (!bk || Number(form.amount) <= 0) return;
    if (editing) {
      updatePayment({
        ...editing,
        bookingId: bk.id,
        partyId: bk.partyId,
        date: form.date,
        amount: Number(form.amount),
        mode: form.mode,
        type: form.type,
        reference: form.reference,
        notes: form.notes,
      });
    } else {
      addPayment({
        bookingId: bk.id,
        partyId: bk.partyId,
        date: form.date,
        amount: Number(form.amount),
        mode: form.mode,
        type: form.type,
        reference: form.reference,
        notes: form.notes,
      });
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Payment Management (एडवांस और बाकी पेमेंट)"
        subtitle="Track all advances, part payments, and remaining party balances"
        action={
          <button
            onClick={() => openForBooking()}
            disabled={activeBookings.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> Record Payment
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Received (कुल जमा)"
          value={formatINR(totalCollected)}
          sub={`${data.payments.length} receipts`}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Total Balance Due (बाकी)"
          value={formatINR(totalDue)}
          sub="Across active bookings"
          icon={<Wallet className="h-5 w-5" />}
          accent="bg-rose-50 text-rose-600"
        />
        <StatCard
          label="UPI / Bank Share"
          value={formatINR(
            data.payments
              .filter((p) => p.mode !== 'Cash')
              .reduce((s, p) => s + Number(p.amount || 0), 0)
          )}
          sub={`Cash: ${formatINR(
            data.payments.filter((p) => p.mode === 'Cash').reduce((s, p) => s + Number(p.amount || 0), 0)
          )}`}
          icon={<IndianRupee className="h-5 w-5" />}
          accent="bg-indigo-50 text-indigo-600"
        />
      </div>

      {/* Pending Bookings Quick Pay */}
      {activeBookings.some((b) => getBookingBalance(b) > 0) && (
        <div className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Quick Collect — Pending Balances</h2>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {activeBookings
              .filter((b) => getBookingBalance(b) > 0)
              .map((b) => {
                const party = data.parties.find((p) => p.id === b.partyId);
                const bal = getBookingBalance(b);
                const paid = getBookingPaid(b.id);
                return (
                  <div
                    key={b.id}
                    className="min-w-[230px] shrink-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-indigo-600">{b.bookingNo}</span>
                      <span className="font-bold text-rose-600">Due: {formatINR(bal)}</span>
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-slate-900">{party?.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      Paid: {formatINR(paid)} / {formatINR(b.finalAmount)}
                    </p>
                    <button
                      onClick={() => openForBooking(b.id)}
                      className="mt-2.5 w-full rounded-lg bg-emerald-600 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      + Collect Payment
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt no, party, booking no, UTR..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="All">All Modes</option>
          {MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {filteredPayments.length === 0 ? (
        <EmptyState
          icon={<IndianRupee className="h-8 w-8" />}
          title="No Payments Recorded"
          description="Record your first advance or settlement payment."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Party & Booking</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Mode / Ref</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map((p) => {
                const party = data.parties.find((pt) => pt.id === p.partyId);
                const bk = data.bookings.find((b) => b.id === p.bookingId);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-indigo-600">{p.receiptNo}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(p.date)}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{party?.name || 'Unknown'}</div>
                      <div className="text-xs text-slate-500">
                        {bk?.bookingNo} • {bk?.eventName}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={p.type === 'Advance' ? 'blue' : p.type === 'Final Settlement' ? 'green' : 'amber'}>
                        {p.type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-700">{p.mode}</div>
                      {p.reference && <div className="text-xs text-slate-400">{p.reference}</div>}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-emerald-600">{formatINR(p.amount)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => openEdit(p)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="Edit Payment"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {activeUser.role === 'Admin' && (
                          <button
                            onClick={() => {
                              if (confirm(`Delete receipt ${p.receiptNo}?`)) deletePayment(p.id);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete Payment"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Payment (${editing.receiptNo})` : 'Record Payment (पेमेंट जमा करें)'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Select Booking *</label>
            <select
              required
              value={form.bookingId}
              onChange={(e) => setForm({ ...form, bookingId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              {activeBookings.map((b) => {
                const party = data.parties.find((p) => p.id === b.partyId);
                return (
                  <option key={b.id} value={b.id}>
                    {b.bookingNo} — {party?.name} (Due: {formatINR(getBookingBalance(b))})
                  </option>
                );
              })}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              <label className="mb-1 block text-xs font-semibold text-slate-700">Payment Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Payment Mode</label>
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
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Payment Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as PaymentType })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">UTR / Reference No.</label>
            <input
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              placeholder="Optional UPI / NEFT ref"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional remark"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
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
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {editing ? 'Update Payment' : 'Save Payment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

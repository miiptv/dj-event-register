import React, { useState } from 'react';
import { Edit2, IndianRupee, Phone, Plus, Trash2, UserCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { PaymentMode, StaffMember, StaffPayout, StaffRole } from '../types';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { Badge, EmptyState, Modal, PageHeader } from '../components/ui';

const ROLES: StaffRole[] = ['DJ Operator', 'Sound Technician', 'Lightman', 'Helper / Loader', 'Manager'];
const MODES: PaymentMode[] = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'];

export const StaffModule: React.FC = () => {
  const {
    data,
    activeUser,
    addStaff,
    updateStaff,
    deleteStaff,
    addStaffPayout,
    updateStaffPayout,
    deleteStaffPayout,
    clearStaffPayouts,
  } = useAppStore();
  const [staffModal, setStaffModal] = useState(false);
  const [payoutModal, setPayoutModal] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [editingPayout, setEditingPayout] = useState<StaffPayout | null>(null);

  const [form, setForm] = useState({
    name: '',
    role: 'DJ Operator' as StaffRole,
    phone: '',
    salaryType: 'Monthly' as 'Monthly' | 'Per Event',
    rate: 15000,
    joiningDate: todayISO(),
    status: 'Active' as 'Active' | 'Inactive',
  });

  const [payoutForm, setPayoutForm] = useState({
    staffId: data.staff[0]?.id || '',
    date: todayISO(),
    amount: 2000,
    mode: 'UPI' as PaymentMode,
    note: '',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      role: 'DJ Operator',
      phone: '',
      salaryType: 'Monthly',
      rate: 15000,
      joiningDate: todayISO(),
      status: 'Active',
    });
    setStaffModal(true);
  };

  const openEdit = (s: StaffMember) => {
    setEditing(s);
    setForm({
      name: s.name,
      role: s.role,
      phone: s.phone,
      salaryType: s.salaryType,
      rate: s.rate,
      joiningDate: s.joiningDate,
      status: s.status,
    });
    setStaffModal(true);
  };

  const openPayout = (staffId?: string) => {
    setEditingPayout(null);
    setPayoutForm({
      staffId: staffId || data.staff[0]?.id || '',
      date: todayISO(),
      amount: 2000,
      mode: 'UPI',
      note: 'Salary / Event payout',
    });
    setPayoutModal(true);
  };

  const openEditPayout = (sp: StaffPayout) => {
    setEditingPayout(sp);
    setPayoutForm({
      staffId: sp.staffId,
      date: sp.date,
      amount: sp.amount,
      mode: sp.mode,
      note: sp.note,
    });
    setPayoutModal(true);
  };

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateStaff({ ...editing, ...form, rate: Number(form.rate) });
    } else {
      addStaff({ ...form, rate: Number(form.rate) });
    }
    setStaffModal(false);
  };

  const handlePayoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutForm.staffId || Number(payoutForm.amount) <= 0) return;
    if (editingPayout) {
      updateStaffPayout({ ...editingPayout, ...payoutForm, amount: Number(payoutForm.amount) });
    } else {
      addStaffPayout({ ...payoutForm, amount: Number(payoutForm.amount) });
    }
    setPayoutModal(false);
  };

  return (
    <div>
      <PageHeader
        title="Staff Management (कर्मचारी और सैलरी)"
        subtitle="Manage DJ operators, sound/light crew, and salary payouts"
        action={
          <>
            <button
              onClick={() => openPayout()}
              disabled={data.staff.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <IndianRupee className="h-4 w-4" /> Pay Salary
            </button>
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add Staff
            </button>
          </>
        }
      />

      {data.staff.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="h-8 w-8" />}
          title="No Staff Added"
          description="Add your DJ operators, sound technicians, and helpers."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.staff.map((s) => {
            const totalPaid = data.staffPayouts
              .filter((sp) => sp.staffId === s.id)
              .reduce((sum, sp) => sum + Number(sp.amount || 0), 0);
            return (
              <div key={s.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{s.name}</h3>
                    <p className="text-xs font-medium text-indigo-600">{s.role}</p>
                  </div>
                  <Badge variant={s.status === 'Active' ? 'green' : 'slate'}>{s.status}</Badge>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> {s.phone}
                  </p>
                  <p>
                    Rate: <strong className="text-slate-900">{formatINR(s.rate)}</strong> ({s.salaryType})
                  </p>
                  <p>
                    Total Paid: <strong className="text-emerald-600">{formatINR(totalPaid)}</strong>
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    onClick={() => openPayout(s.id)}
                    className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    + Pay Salary
                  </button>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(s)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    {activeUser.role === 'Admin' && (
                      <button
                        onClick={() => {
                          if (confirm(`Remove staff ${s.name}?`)) deleteStaff(s.id);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Salary Payouts */}
      <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Recent Salary & Advance Payouts</h2>
          {activeUser.role === 'Admin' && data.staffPayouts.length > 0 && (
            <button
              onClick={() => {
                if (confirm('Clear all staff salary payouts?')) clearStaffPayouts();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear All
            </button>
          )}
        </div>
        {data.staffPayouts.length === 0 ? (
          <p className="py-4 text-sm text-slate-400">No payouts recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Staff Name</th>
                  <th className="py-2 pr-4">Mode</th>
                  <th className="py-2 pr-4">Note</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.staffPayouts.map((sp) => {
                  const st = data.staff.find((m) => m.id === sp.staffId);
                  return (
                    <tr key={sp.id}>
                      <td className="py-2.5 pr-4 text-slate-600">{formatDate(sp.date)}</td>
                      <td className="py-2.5 pr-4 font-semibold text-slate-900">{st?.name || 'Unknown'}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{sp.mode}</td>
                      <td className="py-2.5 pr-4 text-slate-500">{sp.note}</td>
                      <td className="py-2.5 pr-4 text-right font-bold text-emerald-600">{formatINR(sp.amount)}</td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => openEditPayout(sp)}
                            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="Edit Payout"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          {activeUser.role === 'Admin' && (
                            <button
                              onClick={() => {
                                if (confirm('Delete this payout?')) deleteStaffPayout(sp.id);
                              }}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete Payout"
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
      </div>

      <Modal open={staffModal} onClose={() => setStaffModal(false)} title={editing ? 'Edit Staff' : 'Add Staff Member'}>
        <form onSubmit={handleStaffSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Salary Type</label>
              <select
                value={form.salaryType}
                onChange={(e) => setForm({ ...form, salaryType: e.target.value as 'Monthly' | 'Per Event' })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Monthly">Monthly</option>
                <option value="Per Event">Per Event</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Rate / Salary (₹)</label>
              <input
                type="number"
                min={0}
                value={form.rate}
                onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as 'Active' | 'Inactive' })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStaffModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editing ? 'Update Staff' : 'Save Staff'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={payoutModal}
        onClose={() => setPayoutModal(false)}
        title={editingPayout ? 'Edit Staff Payout (सैलरी एडिट करें)' : 'Record Staff Payout (सैलरी भुगतान)'}
      >
        <form onSubmit={handlePayoutSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Staff Member *</label>
            <select
              value={payoutForm.staffId}
              onChange={(e) => setPayoutForm({ ...payoutForm, staffId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              {data.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Amount (₹) *</label>
              <input
                type="number"
                min={1}
                required
                value={payoutForm.amount}
                onChange={(e) => setPayoutForm({ ...payoutForm, amount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Date</label>
              <input
                type="date"
                value={payoutForm.date}
                onChange={(e) => setPayoutForm({ ...payoutForm, date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Mode</label>
            <select
              value={payoutForm.mode}
              onChange={(e) => setPayoutForm({ ...payoutForm, mode: e.target.value as PaymentMode })}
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
            <label className="mb-1 block text-xs font-semibold text-slate-700">Note</label>
            <input
              value={payoutForm.note}
              onChange={(e) => setPayoutForm({ ...payoutForm, note: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPayoutModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {editingPayout ? 'Update Payout' : 'Save Payout'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

import React, { useState } from 'react';
import { CheckCircle2, Edit2, Plus, Shield, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { AppUser, UserRole } from '../types';
import { Badge, Modal, PageHeader } from '../components/ui';

export const UsersModule: React.FC = () => {
  const { data, activeUser, setActiveUser, addUser, updateUser, deleteUser } = useAppStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [form, setForm] = useState({
    name: '',
    role: 'Staff' as UserRole,
    pin: '0000',
    phone: '',
    active: true,
  });

  const isAdmin = activeUser.role === 'Admin';

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', role: 'Staff', pin: '0000', phone: '', active: true });
    setModalOpen(true);
  };

  const openEdit = (u: AppUser) => {
    setEditing(u);
    setForm({ name: u.name, role: u.role, pin: u.pin, phone: u.phone, active: u.active });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateUser({ ...editing, ...form });
    } else {
      addUser(form);
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="User Management (Admin और Staff)"
        subtitle="Switch active user role or manage Admin & Staff permissions"
        action={
          isAdmin && (
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add User
            </button>
          )
        }
      />

      <div className="mb-5 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-900">
        <strong>Role Permissions:</strong> <strong>Admin</strong> has full access (Delete, Profit Reports, Settings,
        Backup, Users). <strong>Staff</strong> can view Calendar, Parties, Bookings, Equipment & record Payments,
        without deleting records or viewing Net Profit.
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.users.map((u) => {
          const isCurrent = u.id === activeUser.id;
          return (
            <div
              key={u.id}
              className={`rounded-2xl border bg-white p-5 shadow-xs ${
                isCurrent ? 'border-indigo-600 ring-1 ring-indigo-600' : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{u.name}</h3>
                    <p className="text-xs text-slate-500">{u.phone || 'No phone'}</p>
                  </div>
                </div>
                <Badge variant={u.role === 'Admin' ? 'indigo' : 'slate'}>{u.role}</Badge>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                {isCurrent ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> Active Session
                  </span>
                ) : (
                  <button
                    onClick={() => setActiveUser(u.id)}
                    className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    Switch to {u.role}
                  </button>
                )}

                {isAdmin && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(u)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    {data.users.length > 1 && !isCurrent && (
                      <button
                        onClick={() => {
                          if (confirm(`Delete user ${u.name}?`)) deleteUser(u.id);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit User' : 'Add User'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">User Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Admin">Admin</option>
                <option value="Staff">Staff</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Quick PIN</label>
              <input
                value={form.pin}
                onChange={(e) => setForm({ ...form, pin: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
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
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Save User
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

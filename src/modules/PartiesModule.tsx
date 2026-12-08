import React, { useMemo, useState } from 'react';
import { Edit2, MapPin, MessageCircle, Phone, Plus, Search, Trash2, Users } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Party, PartyType } from '../types';
import { buildWhatsAppUrl, formatINR } from '../utils/format';
import { Badge, EmptyState, Modal, PageHeader } from '../components/ui';

const PARTY_TYPES: PartyType[] = ['Wedding', 'Corporate', 'Birthday', 'Religious', 'College/School', 'Other'];

export const PartiesModule: React.FC = () => {
  const { data, activeUser, addParty, updateParty, deleteParty, getPartyStats } = useAppStore();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Party | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    altPhone: '',
    city: '',
    address: '',
    partyType: 'Wedding' as PartyType,
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.parties.filter((p) => {
      const matchType = typeFilter === 'All' || p.partyType === typeFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        p.city.toLowerCase().includes(q);
      return matchType && matchQ;
    });
  }, [data.parties, search, typeFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', phone: '', altPhone: '', city: '', address: '', partyType: 'Wedding', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (p: Party) => {
    setEditing(p);
    setForm({
      name: p.name,
      phone: p.phone,
      altPhone: p.altPhone || '',
      city: p.city,
      address: p.address,
      partyType: p.partyType,
      notes: p.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    if (editing) {
      updateParty({ ...editing, ...form });
    } else {
      addParty(form);
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Party Management (ग्राहक रजिस्टर)"
        subtitle="Manage customers, contact details, and party-wise payment ledger"
        action={
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add Party
          </button>
        }
      />

      {/* Search & Filter */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by party name, mobile number, or city..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="All">All Types</option>
          {PARTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-8 w-8" />}
          title="No Parties Found"
          description="Add your first customer / party to start managing bookings and payments."
          action={
            <button
              onClick={openAdd}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              + Add New Party
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const st = getPartyStats(p.id);
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-indigo-500" /> {p.phone}
                        </span>
                        {p.city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" /> {p.city}
                          </span>
                        )}
                      </div>
                    </div>
                    <Badge variant="indigo">{p.partyType}</Badge>
                  </div>

                  {p.address && <p className="mt-2.5 text-xs text-slate-600">{p.address}</p>}
                  {p.notes && (
                    <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500">
                      {p.notes}
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                    <div>
                      <p className="text-[11px] text-slate-500">Billed</p>
                      <p className="text-xs font-bold text-slate-900">{formatINR(st.totalBilled)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Paid</p>
                      <p className="text-xs font-bold text-emerald-600">{formatINR(st.totalPaid)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Baaki</p>
                      <p className={`text-xs font-bold ${st.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {formatINR(st.balance)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex gap-2">
                    <a
                      href={`tel:${p.phone}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Phone className="h-3.5 w-3.5" /> Call
                    </a>
                    <a
                      href={buildWhatsAppUrl(p.phone, `Namaste ${p.name} ji, ${data.settings.businessName} se sampark.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(p)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      title="Edit"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    {activeUser.role === 'Admin' && (
                      <button
                        onClick={() => {
                          if (confirm(`Delete party "${p.name}"?`)) deleteParty(p.id);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete"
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Party' : 'Add New Party'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Party / Customer Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Rajesh Sharma"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mobile Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="10-digit WhatsApp number"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Alternate Phone</label>
              <input
                value={form.altPhone}
                onChange={(e) => setForm({ ...form, altPhone: e.target.value })}
                placeholder="Optional"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Party Type</label>
              <select
                value={form.partyType}
                onChange={(e) => setForm({ ...form, partyType: e.target.value as PartyType })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {PARTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
            <input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Jaipur"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House / Street / Area"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Special preferences or notes..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editing ? 'Update Party' : 'Save Party'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

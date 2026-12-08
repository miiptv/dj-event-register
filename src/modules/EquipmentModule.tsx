import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Search, Speaker, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { EquipmentCategory, EquipmentCondition, EquipmentItem } from '../types';
import { formatINR } from '../utils/format';
import { Badge, EmptyState, Modal, PageHeader, StatCard } from '../components/ui';

const CATEGORIES: EquipmentCategory[] = ['Sound', 'DJ Console', 'Lighting', 'Truss & Stage', 'Power / DG', 'Cables & Misc'];
const CONDITIONS: EquipmentCondition[] = ['Good', 'Needs Repair', 'Under Maintenance'];

export const EquipmentModule: React.FC = () => {
  const { data, activeUser, addEquipment, updateEquipment, deleteEquipment } = useAppStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EquipmentItem | null>(null);

  const [form, setForm] = useState({
    name: '',
    category: 'Sound' as EquipmentCategory,
    quantity: 2,
    dailyRate: 3000,
    purchaseValue: 50000,
    condition: 'Good' as EquipmentCondition,
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.equipment.filter((eq) => {
      const matchCat = catFilter === 'All' || eq.category === catFilter;
      const matchQ = !q || eq.name.toLowerCase().includes(q) || eq.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [data.equipment, search, catFilter]);

  const totalAssetValue = useMemo(
    () => data.equipment.reduce((s, e) => s + Number(e.purchaseValue || 0), 0),
    [data.equipment]
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      category: 'Sound',
      quantity: 2,
      dailyRate: 3000,
      purchaseValue: 50000,
      condition: 'Good',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (eq: EquipmentItem) => {
    setEditing(eq);
    setForm({
      name: eq.name,
      category: eq.category,
      quantity: eq.quantity,
      dailyRate: eq.dailyRate,
      purchaseValue: eq.purchaseValue,
      condition: eq.condition,
      notes: eq.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      ...form,
      quantity: Number(form.quantity),
      dailyRate: Number(form.dailyRate),
      purchaseValue: Number(form.purchaseValue),
    };
    if (editing) {
      updateEquipment({ ...editing, ...payload });
    } else {
      addEquipment(payload);
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Equipment Management (DJ, Speaker, Light)"
        subtitle="Track speakers, consoles, lights, generators & maintenance status"
        action={
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add Equipment
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Equipment Items"
          value={String(data.equipment.reduce((s, e) => s + Number(e.quantity || 0), 0))}
          sub={`${data.equipment.length} categories/models`}
          icon={<Speaker className="h-5 w-5" />}
          accent="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label="Total Asset Value"
          value={formatINR(totalAssetValue)}
          sub="Purchase valuation"
          icon={<Speaker className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Needs Repair / Service"
          value={String(data.equipment.filter((e) => e.condition !== 'Good').length)}
          sub="Items needing attention"
          icon={<Speaker className="h-5 w-5" />}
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
            placeholder="Search speaker, mixer, sharpy, DG..."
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
          icon={<Speaker className="h-8 w-8" />}
          title="No Equipment Found"
          description="Add your DJ gear, speakers, lights, and generators."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((eq) => (
            <div key={eq.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge variant="indigo">{eq.category}</Badge>
                  <h3 className="mt-2 text-base font-bold text-slate-900">{eq.name}</h3>
                </div>
                <Badge variant={eq.condition === 'Good' ? 'green' : eq.condition === 'Needs Repair' ? 'amber' : 'red'}>
                  {eq.condition}
                </Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                <div>
                  <p className="text-slate-400">Qty</p>
                  <p className="font-bold text-slate-900">{eq.quantity}</p>
                </div>
                <div>
                  <p className="text-slate-400">Rent/Day</p>
                  <p className="font-bold text-indigo-600">{formatINR(eq.dailyRate)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Value</p>
                  <p className="font-bold text-slate-700">{formatINR(eq.purchaseValue)}</p>
                </div>
              </div>
              {eq.notes && <p className="mt-2 text-xs text-slate-500">{eq.notes}</p>}
              <div className="mt-3 flex justify-end gap-1 border-t border-slate-100 pt-2">
                <button
                  onClick={() => openEdit(eq)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                {activeUser.role === 'Admin' && (
                  <button
                    onClick={() => {
                      if (confirm(`Delete ${eq.name}?`)) deleteEquipment(eq.id);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Equipment' : 'Add Equipment'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Equipment Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. JBL Dual 15 Top"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as EquipmentCategory })}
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
              <label className="mb-1 block text-xs font-semibold text-slate-700">Condition</label>
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value as EquipmentCondition })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Quantity</label>
              <input
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Daily Rental Rate (₹)</label>
              <input
                type="number"
                min={0}
                value={form.dailyRate}
                onChange={(e) => setForm({ ...form, dailyRate: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Purchase Value (₹)</label>
            <input
              type="number"
              min={0}
              value={form.purchaseValue}
              onChange={(e) => setForm({ ...form, purchaseValue: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
              {editing ? 'Update' : 'Save Equipment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

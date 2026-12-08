import React, { useMemo, useState } from 'react';
import { Calendar, Edit2, IndianRupee, MapPin, Music, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Booking, BookingStatus, EventSlot, ModuleId, PartyType, PaymentMode } from '../types';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { Badge, EmptyState, Modal, PageHeader } from '../components/ui';

const STATUS_LIST: BookingStatus[] = ['Confirmed', 'Pending', 'Completed', 'Cancelled'];
const SLOTS: EventSlot[] = ['Day', 'Night', 'Full Day'];
const EVENT_TYPES: PartyType[] = ['Wedding', 'Corporate', 'Birthday', 'Religious', 'College/School', 'Other'];

export const BookingsModule: React.FC<{
  onNavigate: (mod: ModuleId, preselectId?: string) => void;
}> = ({ onNavigate }) => {
  const { data, activeUser, addParty, addBooking, updateBooking, deleteBooking, addPayment, getBookingPaid, getBookingBalance } =
    useAppStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Booking | null>(null);
  const [isNewParty, setIsNewParty] = useState(false);
  const [newParty, setNewParty] = useState({ name: '', phone: '', city: '', address: '' });

  const [form, setForm] = useState({
    partyId: data.parties[0]?.id || '',
    eventName: '',
    eventType: 'Wedding' as PartyType,
    eventDate: todayISO(),
    eventSlot: 'Night' as EventSlot,
    venue: '',
    packageDetails: '',
    equipmentIds: [] as string[],
    totalAmount: 25000,
    discount: 0,
    advanceNow: 0,
    advanceMode: 'UPI' as PaymentMode,
    status: 'Confirmed' as BookingStatus,
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.bookings
      .filter((b) => {
        const party = data.parties.find((p) => p.id === b.partyId);
        const matchStatus = statusFilter === 'All' || b.status === statusFilter;
        const matchQ =
          !q ||
          b.bookingNo.toLowerCase().includes(q) ||
          b.eventName.toLowerCase().includes(q) ||
          b.venue.toLowerCase().includes(q) ||
          (party?.name.toLowerCase().includes(q) ?? false);
        return matchStatus && matchQ;
      })
      .sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  }, [data.bookings, data.parties, search, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setIsNewParty(data.parties.length === 0);
    setNewParty({ name: '', phone: '', city: '', address: '' });
    setForm({
      partyId: data.parties[0]?.id || '',
      eventName: '',
      eventType: 'Wedding',
      eventDate: todayISO(),
      eventSlot: 'Night',
      venue: '',
      packageDetails: '',
      equipmentIds: [],
      totalAmount: 25000,
      discount: 0,
      advanceNow: 0,
      advanceMode: 'UPI',
      status: 'Confirmed',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (b: Booking) => {
    setEditing(b);
    setIsNewParty(false);
    setForm({
      partyId: b.partyId,
      eventName: b.eventName,
      eventType: b.eventType,
      eventDate: b.eventDate,
      eventSlot: b.eventSlot,
      venue: b.venue,
      packageDetails: b.packageDetails,
      equipmentIds: b.equipmentIds || [],
      totalAmount: b.totalAmount,
      discount: b.discount,
      advanceNow: 0,
      advanceMode: 'UPI',
      status: b.status,
      notes: b.notes || '',
    });
    setModalOpen(true);
  };

  const toggleEquipment = (id: string) => {
    setForm((prev) => ({
      ...prev,
      equipmentIds: prev.equipmentIds.includes(id)
        ? prev.equipmentIds.filter((e) => e !== id)
        : [...prev.equipmentIds, id],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.eventName.trim()) return;

    let targetPartyId = form.partyId;
    if (!editing && isNewParty) {
      if (!newParty.name.trim() || !newParty.phone.trim()) return;
      const createdParty = addParty({
        name: newParty.name.trim(),
        phone: newParty.phone.trim(),
        city: newParty.city.trim(),
        address: newParty.address.trim(),
        partyType: form.eventType,
      });
      targetPartyId = createdParty.id;
    }

    if (!targetPartyId) return;
    const finalAmount = Math.max(0, Number(form.totalAmount) - Number(form.discount));

    if (editing) {
      updateBooking({
        ...editing,
        partyId: targetPartyId,
        eventName: form.eventName,
        eventType: form.eventType,
        eventDate: form.eventDate,
        eventSlot: form.eventSlot,
        venue: form.venue,
        packageDetails: form.packageDetails,
        equipmentIds: form.equipmentIds,
        totalAmount: Number(form.totalAmount),
        discount: Number(form.discount),
        finalAmount,
        status: form.status,
        notes: form.notes,
      });
    } else {
      const created = addBooking({
        partyId: targetPartyId,
        eventName: form.eventName,
        eventType: form.eventType,
        eventDate: form.eventDate,
        eventSlot: form.eventSlot,
        venue: form.venue,
        packageDetails: form.packageDetails,
        equipmentIds: form.equipmentIds,
        totalAmount: Number(form.totalAmount),
        discount: Number(form.discount),
        finalAmount,
        status: form.status,
        notes: form.notes,
      });
      if (Number(form.advanceNow) > 0) {
        addPayment({
          bookingId: created.id,
          partyId: targetPartyId,
          date: todayISO(),
          amount: Number(form.advanceNow),
          mode: form.advanceMode,
          type: 'Advance',
          notes: 'Advance at booking time',
        });
      }
    }
    setModalOpen(false);
  };

  const statusBadge = (s: BookingStatus) => {
    if (s === 'Confirmed') return 'green';
    if (s === 'Pending') return 'amber';
    if (s === 'Completed') return 'blue';
    return 'red';
  };

  return (
    <div>
      <PageHeader
        title="Booking Management (DJ / Event बुकिंग)"
        subtitle="Create & manage event bookings, packages, equipment & advances"
        action={
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> New Booking
          </button>
        }
      />

      {data.parties.length === 0 && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
          Please add a Party first in Party Management before creating a booking.
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking no, event, party or venue..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="All">All Status</option>
          {STATUS_LIST.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Music className="h-8 w-8" />}
          title="No Bookings Found"
          description="Create your first DJ / Sound / Event booking."
          action={
            <button
              onClick={openAdd}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              + New Booking
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const party = data.parties.find((p) => p.id === b.partyId);
            const paid = getBookingPaid(b.id);
            const bal = getBookingBalance(b);
            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                        {b.bookingNo}
                      </span>
                      <Badge variant={statusBadge(b.status)}>{b.status}</Badge>
                      <Badge variant="slate">{b.eventType}</Badge>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{b.eventName}</h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Party: {party?.name || 'Unknown'}</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-indigo-500" /> {formatDate(b.eventDate)} ({b.eventSlot})
                      </span>
                      {b.venue && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" /> {b.venue}
                        </span>
                      )}
                    </div>
                    {b.packageDetails && <p className="text-xs text-slate-500">{b.packageDetails}</p>}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0">
                    <div className="flex gap-4 text-right">
                      <div>
                        <p className="text-[11px] text-slate-400">Final Bill</p>
                        <p className="text-sm font-bold text-slate-900">{formatINR(b.finalAmount)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400">Paid</p>
                        <p className="text-sm font-bold text-emerald-600">{formatINR(paid)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400">Baaki</p>
                        <p className={`text-sm font-extrabold ${bal > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {formatINR(bal)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onNavigate('payments')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <IndianRupee className="h-3.5 w-3.5" /> Pay
                      </button>
                      <button
                        onClick={() => onNavigate('invoices', b.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Receipt className="h-3.5 w-3.5" /> Bill
                      </button>
                      <button
                        onClick={() => openEdit(b)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {activeUser.role === 'Admin' && (
                        <button
                          onClick={() => {
                            if (confirm(`Delete booking ${b.bookingNo}?`)) deleteBooking(b.id);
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
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.bookingNo}` : 'New DJ / Event Booking'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Customer / Party Details *</label>
                {!editing && data.parties.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsNewParty(!isNewParty)}
                    className="text-xs font-bold text-indigo-600 hover:underline"
                  >
                    {isNewParty ? '← Select Existing Party' : '+ New Customer (नया ग्राहक)'}
                  </button>
                )}
              </div>

              {isNewParty && !editing ? (
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 sm:grid-cols-2">
                  <input
                    required
                    value={newParty.name}
                    onChange={(e) => setNewParty({ ...newParty, name: e.target.value })}
                    placeholder="Customer Name *"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                  <input
                    required
                    value={newParty.phone}
                    onChange={(e) => setNewParty({ ...newParty, phone: e.target.value })}
                    placeholder="Mobile / WhatsApp No. *"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                  <input
                    value={newParty.city}
                    onChange={(e) => setNewParty({ ...newParty, city: e.target.value })}
                    placeholder="City / Village"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                  <input
                    value={newParty.address}
                    onChange={(e) => setNewParty({ ...newParty, address: e.target.value })}
                    placeholder="Full Address"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              ) : (
                <select
                  required
                  value={form.partyId}
                  onChange={(e) => setForm({ ...form, partyId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                >
                  {data.parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.phone})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Event Name *</label>
              <input
                required
                value={form.eventName}
                onChange={(e) => setForm({ ...form, eventName: e.target.value })}
                placeholder="e.g. Sharma Wedding Sangeet"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Event Date *</label>
              <input
                type="date"
                required
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Time Slot</label>
              <select
                value={form.eventSlot}
                onChange={(e) => setForm({ ...form, eventSlot: e.target.value as EventSlot })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Event Type</label>
              <select
                value={form.eventType}
                onChange={(e) => setForm({ ...form, eventType: e.target.value as PartyType })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as BookingStatus })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {STATUS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Venue / Event Address</label>
            <input
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="Garden / Hotel / Lawn name"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Package & Setup Details</label>
            <input
              value={form.packageDetails}
              onChange={(e) => setForm({ ...form, packageDetails: e.target.value })}
              placeholder="e.g. 4 Top + 4 Bass + 8 Sharpy + Truss + DJ"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          {data.equipment.length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Assign Equipment</label>
              <div className="flex flex-wrap gap-2">
                {data.equipment.map((eq) => {
                  const selected = form.equipmentIds.includes(eq.id);
                  return (
                    <button
                      type="button"
                      key={eq.id}
                      onClick={() => toggleEquipment(eq.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {eq.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Total Amount (₹)</label>
              <input
                type="number"
                min={0}
                required
                value={form.totalAmount}
                onChange={(e) => setForm({ ...form, totalAmount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Discount (₹)</label>
              <input
                type="number"
                min={0}
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
              />
            </div>
            {!editing ? (
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-semibold text-emerald-700">Advance Received Now (₹)</label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={form.advanceNow}
                    onChange={(e) => setForm({ ...form, advanceNow: Number(e.target.value) })}
                    className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-bold text-emerald-700 outline-none focus:border-emerald-500"
                  />
                  <select
                    value={form.advanceMode}
                    onChange={(e) => setForm({ ...form, advanceMode: e.target.value as PaymentMode })}
                    className="rounded-xl border border-emerald-200 bg-white px-2 py-2 text-xs font-semibold text-slate-700 outline-none"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank</option>
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Final Bill (₹)</label>
                <div className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-extrabold text-slate-900">
                  {formatINR(Math.max(0, Number(form.totalAmount) - Number(form.discount)))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes / Special Instructions</label>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Setup 4 PM tak ready chahiye, Baraat 8 PM"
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
              {editing ? 'Update Booking' : 'Save Booking'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

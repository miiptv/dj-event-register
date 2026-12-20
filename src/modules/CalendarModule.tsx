import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Edit3,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Booking, BookingStatus, EventSlot } from '../types';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { Badge, Modal, PageHeader } from '../components/ui';

export const CalendarModule: React.FC = () => {
  const { data, getBookingBalance, getBookingPaid, updateBooking } = useAppStore();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayISO());
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    eventName: '',
    eventDate: '',
    eventSlot: 'Night' as EventSlot,
    venue: '',
    packageDetails: '',
    totalAmount: 0,
    discount: 0,
    status: 'Confirmed' as BookingStatus,
    notes: '',
  });

  const monthData = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const startDay = first.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const label = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const cells: { iso: string; day: number }[] = [];
    for (let i = 0; i < startDay; i++) cells.push({ iso: '', day: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return { label, cells };
  }, [cursor]);

  const bookingsByDate = useMemo(() => {
    const map: Record<string, typeof data.bookings> = {};
    for (const b of data.bookings) {
      if (b.status === 'Cancelled') continue;
      if (!map[b.eventDate]) map[b.eventDate] = [];
      map[b.eventDate].push(b);
    }
    return map;
  }, [data.bookings]);

  const prevMonth = () =>
    setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }));
  const nextMonth = () =>
    setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }));

  const selectedBookings = bookingsByDate[selectedDate] || [];

  const openBookingModal = (b: Booking, startEdit = false) => {
    setActiveBooking(b);
    setEditMode(startEdit);
    setEditForm({
      eventName: b.eventName,
      eventDate: b.eventDate,
      eventSlot: b.eventSlot,
      venue: b.venue,
      packageDetails: b.packageDetails || '',
      totalAmount: b.totalAmount,
      discount: b.discount,
      status: b.status,
      notes: b.notes || '',
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking || !editForm.eventName.trim()) return;
    const total = Number(editForm.totalAmount || 0);
    const disc = Number(editForm.discount || 0);
    const updated: Booking = {
      ...activeBooking,
      eventName: editForm.eventName.trim(),
      eventDate: editForm.eventDate,
      eventSlot: editForm.eventSlot,
      venue: editForm.venue,
      packageDetails: editForm.packageDetails,
      totalAmount: total,
      discount: disc,
      finalAmount: Math.max(0, total - disc),
      status: editForm.status,
      notes: editForm.notes,
    };
    updateBooking(updated);
    setActiveBooking(updated);
    setEditMode(false);
  };

  const activeParty = activeBooking
    ? data.parties.find((p) => p.id === activeBooking.partyId)
    : undefined;

  return (
    <div>
      <PageHeader
        title="Event Calendar (कार्यक्रमों की तारीख)"
        subtitle="Check booked dates, avoid double-booking & inspect daily schedule"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">{monthData.label}</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={prevMonth}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  const d = new Date();
                  setCursor({ year: d.getFullYear(), month: d.getMonth() });
                  setSelectedDate(todayISO());
                }}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Today
              </button>
              <button
                onClick={nextMonth}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthData.cells.map((cell, idx) => {
              if (!cell.iso) return <div key={`empty-${idx}`} className="h-20 rounded-xl bg-slate-50/40" />;
              const list = bookingsByDate[cell.iso] || [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayISO();
              return (
                <button
                  key={cell.iso}
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`flex h-20 flex-col items-start justify-between rounded-xl border p-1.5 text-left transition ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : isToday
                        ? 'border-indigo-200 bg-indigo-50/30'
                        : 'border-slate-100 bg-white hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`text-xs font-bold ${
                      isToday ? 'rounded-md bg-indigo-600 px-1.5 py-0.5 text-white' : 'text-slate-700'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {list.length > 0 && (
                    <div className="w-full space-y-0.5 overflow-hidden">
                      {list.slice(0, 2).map((b) => (
                        <div
                          key={b.id}
                          className={`truncate rounded px-1 py-0.5 text-[10px] font-semibold ${
                            b.status === 'Confirmed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : b.status === 'Completed'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {b.eventName}
                        </div>
                      ))}
                      {list.length > 2 && (
                        <div className="text-[10px] font-bold text-indigo-600">+{list.length - 2} more</div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Details */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">{formatDate(selectedDate)}</h3>
          </div>
          {selectedBookings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
              No events booked on this date.
            </div>
          ) : (
            <div className="space-y-3">
              {selectedBookings.map((b) => {
                const party = data.parties.find((p) => p.id === b.partyId);
                const bal = getBookingBalance(b);
                return (
                  <div
                    key={b.id}
                    onClick={() => openBookingModal(b, false)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') openBookingModal(b, false);
                    }}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-3.5 transition hover:border-indigo-400 hover:bg-indigo-50/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-600">{b.bookingNo}</span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={b.status === 'Confirmed' ? 'green' : 'amber'}>{b.status}</Badge>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openBookingModal(b, true);
                          }}
                          className="rounded-md bg-white p-1 text-slate-600 shadow-xs hover:text-indigo-600"
                          title="Edit Booking"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <h4 className="mt-1 text-sm font-bold text-slate-900">{b.eventName}</h4>
                    <p className="text-xs text-slate-600">Party: {party?.name}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" /> {b.venue || 'Venue not set'} ({b.eventSlot})
                    </p>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 text-xs">
                      <span>Bill: {formatINR(b.finalAmount)}</span>
                      <span className={bal > 0 ? 'font-bold text-rose-600' : 'font-bold text-emerald-600'}>
                        {bal > 0 ? `Due: ${formatINR(bal)}` : 'Paid'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[10px] font-semibold text-indigo-600">
                      Click for full details & edit →
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full Details & Edit Modal */}
      <Modal
        open={Boolean(activeBooking)}
        onClose={() => setActiveBooking(null)}
        title={
          editMode
            ? `Edit Booking (${activeBooking?.bookingNo})`
            : `Booking Details (${activeBooking?.bookingNo})`
        }
        maxWidth="max-w-lg"
      >
        {activeBooking && !editMode && (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between rounded-xl bg-slate-50 p-3">
              <div>
                <h4 className="text-base font-bold text-slate-900">{activeBooking.eventName}</h4>
                <p className="text-slate-500">
                  {activeBooking.eventType} • {activeBooking.eventSlot}
                </p>
              </div>
              <Badge variant={activeBooking.status === 'Confirmed' ? 'green' : 'amber'}>
                {activeBooking.status}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3">
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">Party</p>
                <p className="font-bold text-slate-900">{activeParty?.name || 'Unknown'}</p>
                <p className="text-slate-600">{activeParty?.phone}</p>
                {activeParty?.city && <p className="text-slate-500">{activeParty.city}</p>}
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">Date & Venue</p>
                <p className="font-bold text-slate-900">{formatDate(activeBooking.eventDate)}</p>
                <p className="text-slate-600">{activeBooking.venue || 'Not set'}</p>
              </div>
            </div>

            {activeParty?.phone && (
              <div className="flex gap-2">
                <a
                  href={`tel:${activeParty.phone}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2 font-bold text-slate-800 hover:bg-slate-200"
                >
                  <Phone className="h-3.5 w-3.5" /> Call Party
                </a>
                <a
                  href={`https://wa.me/91${activeParty.phone.replace(/\D/g, '').slice(-10)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </div>
            )}

            {activeBooking.packageDetails && (
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Package Details</p>
                <p className="mt-0.5 text-slate-700">{activeBooking.packageDetails}</p>
              </div>
            )}

            <div className="space-y-1.5 rounded-xl bg-slate-50 p-3">
              <div className="flex justify-between">
                <span>Total Amount</span>
                <span className="font-bold">{formatINR(activeBooking.totalAmount)}</span>
              </div>
              {activeBooking.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>- {formatINR(activeBooking.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold">
                <span>Final Bill</span>
                <span>{formatINR(activeBooking.finalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Paid</span>
                <span>{formatINR(getBookingPaid(activeBooking.id))}</span>
              </div>
              <div className="flex justify-between font-bold text-rose-600">
                <span>Balance Due (Baaki)</span>
                <span>{formatINR(getBookingBalance(activeBooking))}</span>
              </div>
            </div>

            {activeBooking.notes && (
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Notes</p>
                <p className="mt-0.5 text-slate-700">{activeBooking.notes}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveBooking(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Booking
              </button>
            </div>
          </div>
        )}

        {activeBooking && editMode && (
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Event Name *</label>
              <input
                type="text"
                required
                value={editForm.eventName}
                onChange={(e) => setEditForm({ ...editForm, eventName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Date *</label>
                <input
                  type="date"
                  required
                  value={editForm.eventDate}
                  onChange={(e) => setEditForm({ ...editForm, eventDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Slot</label>
                <select
                  value={editForm.eventSlot}
                  onChange={(e) =>
                    setEditForm({ ...editForm, eventSlot: e.target.value as EventSlot })
                  }
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs outline-none"
                >
                  <option value="Day">Day</option>
                  <option value="Night">Night</option>
                  <option value="Full Day">Full Day</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, status: e.target.value as BookingStatus })
                  }
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs outline-none"
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Venue</label>
              <input
                type="text"
                value={editForm.venue}
                onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Package Details</label>
              <input
                type="text"
                value={editForm.packageDetails}
                onChange={(e) => setEditForm({ ...editForm, packageDetails: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Total Amount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={editForm.totalAmount}
                  onChange={(e) =>
                    setEditForm({ ...editForm, totalAmount: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={editForm.discount}
                  onChange={(e) => setEditForm({ ...editForm, discount: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Notes</label>
              <textarea
                rows={2}
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Back
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

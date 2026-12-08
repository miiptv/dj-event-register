import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { Badge, PageHeader } from '../components/ui';

export const CalendarModule: React.FC = () => {
  const { data, getBookingBalance } = useAppStore();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayISO());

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
                  <div key={b.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-600">{b.bookingNo}</span>
                      <Badge variant={b.status === 'Confirmed' ? 'green' : 'amber'}>{b.status}</Badge>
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
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

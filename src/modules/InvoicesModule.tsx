import React, { useEffect, useState } from 'react';
import { MessageCircle, Printer, Receipt } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { buildWhatsAppUrl, formatDate, formatINR } from '../utils/format';
import { EmptyState, PageHeader } from '../components/ui';

export const InvoicesModule: React.FC<{ preselectBookingId?: string }> = ({ preselectBookingId }) => {
  const { data, getBookingPaid, getBookingBalance } = useAppStore();
  const [selectedId, setSelectedId] = useState<string>(preselectBookingId || data.bookings[0]?.id || '');

  useEffect(() => {
    if (preselectBookingId) setSelectedId(preselectBookingId);
  }, [preselectBookingId]);

  const booking = data.bookings.find((b) => b.id === selectedId) || data.bookings[0];
  const party = booking ? data.parties.find((p) => p.id === booking.partyId) : undefined;
  const bookingPayments = booking ? data.payments.filter((p) => p.bookingId === booking.id) : [];
  const paid = booking ? getBookingPaid(booking.id) : 0;
  const balance = booking ? getBookingBalance(booking) : 0;

  const handleSendBillWhatsApp = () => {
    if (!booking || !party?.phone) return;
    const receiptsText =
      bookingPayments.length > 0
        ? '\n\n*जमा रसीदें (Receipts):*\n' +
          bookingPayments
            .map((p) => `• ${p.receiptNo} (${formatDate(p.date)}): ${formatINR(p.amount)} [${p.mode}]`)
            .join('\n')
        : '';

    const msg =
      `*${data.settings.businessName}*\n` +
      `📄 *INVOICE & RECEIPT*\n` +
      `बिल नं.: ${data.settings.invoicePrefix}${booking.bookingNo}\n` +
      `ग्राहक: ${party.name}\n` +
      `कार्यक्रम: ${booking.eventName}\n` +
      `तारीख: ${formatDate(booking.eventDate)} (${booking.eventSlot})\n` +
      (booking.venue ? `स्थान: ${booking.venue}\n` : '') +
      (booking.packageDetails ? `सामान/पैकेज: ${booking.packageDetails}\n` : '') +
      `\n*बिल विवरण:*\n` +
      `• कुल राशि: ${formatINR(booking.totalAmount)}\n` +
      (booking.discount > 0 ? `• छूट (Discount): -${formatINR(booking.discount)}\n` : '') +
      `• फाइनल बिल: *${formatINR(booking.finalAmount)}*\n` +
      `• कुल जमा: *${formatINR(paid)}*\n` +
      `• बाकी राशि (Due): *${formatINR(balance)}*` +
      receiptsText +
      (data.settings.upiId ? `\n\n💳 UPI ID: ${data.settings.upiId}` : '') +
      `\n\nधन्यवाद! — ${data.settings.businessName}`;

    window.open(buildWhatsAppUrl(party.phone, msg), '_blank', 'noopener,noreferrer');
  };

  return (
    <div>
      <PageHeader
        title="Invoice & Receipt (बिल और रसीद)"
        subtitle="Generate printable PDF bills & payment receipts for your parties"
        action={
          booking && (
            <div className="flex flex-wrap gap-2">
              {party?.phone && (
                <button
                  onClick={handleSendBillWhatsApp}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" /> Send Bill on WhatsApp
                </button>
              )}
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
              >
                <Printer className="h-4 w-4" /> Print / Save PDF
              </button>
            </div>
          )
        }
      />

      {data.bookings.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-8 w-8" />}
          title="No Bookings Available"
          description="Create a booking first to generate an invoice or receipt."
        />
      ) : (
        <>
          <div className="no-print mb-5">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Select Booking for Invoice</label>
            <select
              value={booking?.id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full max-w-md rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-indigo-500"
            >
              {data.bookings.map((b) => {
                const pt = data.parties.find((p) => p.id === b.partyId);
                return (
                  <option key={b.id} value={b.id}>
                    {b.bookingNo} — {pt?.name} ({b.eventName})
                  </option>
                );
              })}
            </select>
          </div>

          {booking && (
            <div
              id="printable-invoice"
              className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            >
              {/* Business Header */}
              <div className="flex flex-col justify-between gap-4 border-b-2 border-indigo-600 pb-5 sm:flex-row sm:items-start">
                <div>
                  <h2 className="text-2xl font-extrabold text-indigo-700">{data.settings.businessName}</h2>
                  <p className="mt-1 text-xs text-slate-600">{data.settings.address}</p>
                  <p className="text-xs text-slate-600">
                    Phone: {data.settings.phone} • UPI: {data.settings.upiId}
                  </p>
                  {data.settings.gstin && <p className="text-xs font-semibold text-slate-700">GSTIN: {data.settings.gstin}</p>}
                </div>
                <div className="sm:text-right">
                  <span className="inline-block rounded-lg bg-indigo-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                    INVOICE & RECEIPT
                  </span>
                  <p className="mt-2 text-sm font-bold text-slate-900">
                    {data.settings.invoicePrefix}
                    {booking.bookingNo}
                  </p>
                  <p className="text-xs text-slate-500">Event Date: {formatDate(booking.eventDate)}</p>
                </div>
              </div>

              {/* Bill To & Event */}
              <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-400">Bill To (Party)</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{party?.name}</p>
                  <p className="text-xs text-slate-600">Phone: {party?.phone}</p>
                  <p className="text-xs text-slate-600">{party?.address}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-400">Event Details</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{booking.eventName}</p>
                  <p className="text-xs text-slate-600">
                    Type: {booking.eventType} • Slot: {booking.eventSlot}
                  </p>
                  <p className="text-xs text-slate-600">Venue: {booking.venue}</p>
                </div>
              </div>

              {/* Package Table */}
              <table className="mt-6 w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2">Description</th>
                    <th className="py-2 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3">
                      <p className="font-semibold text-slate-900">{booking.eventName} — DJ & Sound Package</p>
                      <p className="text-xs text-slate-500">{booking.packageDetails || 'Standard Event Setup'}</p>
                    </td>
                    <td className="py-3 text-right font-semibold">{formatINR(booking.totalAmount)}</td>
                  </tr>
                  {booking.discount > 0 && (
                    <tr>
                      <td className="py-2 text-slate-600">Discount</td>
                      <td className="py-2 text-right text-emerald-600">- {formatINR(booking.discount)}</td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Totals */}
              <div className="mt-4 flex justify-end border-t border-slate-200 pt-4">
                <div className="w-full max-w-xs space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Final Bill Amount</span>
                    <span className="font-bold text-slate-900">{formatINR(booking.finalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Paid</span>
                    <span className="font-bold text-emerald-600">{formatINR(paid)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base">
                    <span className="font-extrabold text-slate-900">Balance Due (बाकी)</span>
                    <span className={`font-extrabold ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {formatINR(balance)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment History */}
              {bookingPayments.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-4">
                  <p className="mb-2 text-xs font-bold uppercase text-slate-500">Payment Receipts History</p>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400">
                        <th className="py-1.5">Receipt</th>
                        <th className="py-1.5">Date</th>
                        <th className="py-1.5">Type</th>
                        <th className="py-1.5">Mode</th>
                        <th className="py-1.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookingPayments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-1.5 font-semibold">{p.receiptNo}</td>
                          <td className="py-1.5">{formatDate(p.date)}</td>
                          <td className="py-1.5">{p.type}</td>
                          <td className="py-1.5">{p.mode}</td>
                          <td className="py-1.5 text-right font-bold text-emerald-600">{formatINR(p.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Terms */}
              <div className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
                <p className="font-bold text-slate-700">Terms & Conditions:</p>
                <pre className="mt-1 whitespace-pre-wrap font-sans">{data.settings.terms}</pre>
                <p className="mt-4 text-right font-bold text-slate-700">
                  Authorized Signatory — {data.settings.businessName}
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

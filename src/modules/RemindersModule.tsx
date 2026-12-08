import React, { useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Send } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { buildWhatsAppUrl, formatDate, formatINR } from '../utils/format';
import { Badge, EmptyState, PageHeader } from '../components/ui';

export const RemindersModule: React.FC = () => {
  const { data, getBookingPaid, getBookingBalance, logReminder } = useAppStore();
  const [template, setTemplate] = useState(data.settings.whatsappTemplate);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const pendingList = useMemo(() => {
    return data.bookings
      .filter((b) => b.status !== 'Cancelled' && getBookingBalance(b) > 0)
      .map((b) => {
        const party = data.parties.find((p) => p.id === b.partyId);
        const paid = getBookingPaid(b.id);
        const balance = getBookingBalance(b);
        return { booking: b, party, paid, balance };
      })
      .sort((a, b) => b.balance - a.balance);
  }, [data.bookings, data.parties, getBookingPaid, getBookingBalance]);

  const fillMessage = (item: (typeof pendingList)[number]) => {
    return template
      .replace(/\{partyName\}/g, item.party?.name || 'Customer')
      .replace(/\{businessName\}/g, data.settings.businessName)
      .replace(/\{eventName\}/g, item.booking.eventName)
      .replace(/\{eventDate\}/g, formatDate(item.booking.eventDate))
      .replace(/\{totalAmount\}/g, formatINR(item.booking.finalAmount))
      .replace(/\{paidAmount\}/g, formatINR(item.paid))
      .replace(/\{balance\}/g, formatINR(item.balance))
      .replace(/\{upiId\}/g, data.settings.upiId || data.settings.phone);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendWhatsApp = (item: (typeof pendingList)[number], msg: string) => {
    if (!item.party?.phone) return;
    logReminder({
      bookingId: item.booking.id,
      partyId: item.party.id,
      channel: 'WhatsApp',
      message: `Reminder for ${formatINR(item.balance)} (${item.booking.bookingNo})`,
    });
    window.open(buildWhatsAppUrl(item.party.phone, msg), '_blank', 'noopener,noreferrer');
  };

  return (
    <div>
      <PageHeader
        title="WhatsApp Payment Reminders (पेमेंट रिमाइंडर)"
        subtitle="1-click Hindi/English WhatsApp reminders for all pending party balances"
      />

      {/* Template Editor */}
      <div className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <label className="mb-1.5 block text-sm font-bold text-slate-900">
          Reminder Message Template (कस्टम मैसेज)
        </label>
        <p className="mb-2 text-xs text-slate-500">
          Placeholders: <code>{'{partyName}'}</code>, <code>{'{eventName}'}</code>, <code>{'{eventDate}'}</code>,{' '}
          <code>{'{totalAmount}'}</code>, <code>{'{paidAmount}'}</code>, <code>{'{balance}'}</code>,{' '}
          <code>{'{upiId}'}</code>, <code>{'{businessName}'}</code>
        </p>
        <textarea
          rows={5}
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-indigo-500"
        />
      </div>

      {/* Pending Parties */}
      {pendingList.length === 0 ? (
        <EmptyState
          icon={<MessageCircle className="h-8 w-8 text-emerald-500" />}
          title="All Payments Cleared!"
          description="Kisi bhi party ka payment baaki nahi hai."
        />
      ) : (
        <div className="space-y-4">
          {pendingList.map((item) => {
            const msg = fillMessage(item);
            const lastLog = data.reminders.find((r) => r.bookingId === item.booking.id);
            return (
              <div
                key={item.booking.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                        {item.booking.bookingNo}
                      </span>
                      <Badge variant="red">Due: {formatINR(item.balance)}</Badge>
                      {lastLog && <Badge variant="green">Last sent: {formatDate(lastLog.sentAt)}</Badge>}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {item.party?.name} ({item.party?.phone})
                    </h3>
                    <p className="text-xs text-slate-500">
                      {item.booking.eventName} • {formatDate(item.booking.eventDate)} • Paid: {formatINR(item.paid)} /{' '}
                      {formatINR(item.booking.finalAmount)}
                    </p>
                    <pre className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 p-3 font-sans text-xs text-slate-700">
                      {msg}
                    </pre>
                  </div>

                  <div className="flex shrink-0 flex-row gap-2 lg:flex-col lg:justify-center">
                    <button
                      onClick={() => handleSendWhatsApp(item, msg)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-emerald-700"
                    >
                      <Send className="h-4 w-4" /> Send on WhatsApp
                    </button>
                    <button
                      onClick={() => handleCopy(item.booking.id, msg)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {copiedId === item.booking.id ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-600" /> Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" /> Copy Text
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

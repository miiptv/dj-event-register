import React, { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { AppData } from '../types';
import { todayISO } from '../utils/format';
import { PageHeader } from '../components/ui';

export const BackupModule: React.FC = () => {
  const { data, importBackup, resetDemoData, clearAllData, markBackupDone } = useAppStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleDownload = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DJ-Register-Backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    markBackupDone();
    setStatusMsg({ type: 'ok', text: 'Backup file downloaded successfully! Keep it safe in Google Drive / WhatsApp.' });
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (!parsed || !Array.isArray(parsed.parties) || !parsed.settings) {
          throw new Error('Invalid backup format');
        }
        importBackup(parsed);
        setStatusMsg({ type: 'ok', text: 'Data restored successfully from backup file!' });
      } catch {
        setStatusMsg({ type: 'err', text: 'Invalid backup JSON file. Please select a valid DJ Register backup.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div>
      <PageHeader
        title="Data Backup & Recovery (डेटा बैकअप और रिकवरी)"
        subtitle="Download your entire business register as a JSON backup or restore anytime"
      />

      {statusMsg && (
        <div
          className={`mb-5 flex items-center gap-2 rounded-2xl border p-4 text-sm font-semibold ${
            statusMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {statusMsg.type === 'ok' ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          {statusMsg.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Export */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <Download className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Download Full Backup</h3>
          <p className="mt-1 text-sm text-slate-500">
            Exports all Parties, Bookings, Payments, Expenses, Staff, Equipment & Settings into a single{' '}
            <code>.json</code> file.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Last Backup: <strong>{data.settings.lastBackupAt || 'Not backed up yet'}</strong>
          </p>
          <button
            onClick={handleDownload}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" /> Download Backup (.json)
          </button>
        </div>

        {/* Restore */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 inline-flex rounded-xl bg-emerald-50 p-3 text-emerald-600">
            <Upload className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Restore from Backup</h3>
          <p className="mt-1 text-sm text-slate-500">
            Moving to a new phone or browser? Select your saved <code>.json</code> backup file to restore all records.
          </p>
          <input ref={fileRef} type="file" accept=".json" onChange={handleRestore} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Upload className="h-4 w-4" /> Select Backup File
          </button>
        </div>
      </div>

      {/* Summary & Reset */}
      <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Database className="h-5 w-5 text-indigo-600" /> Current Stored Records
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3">Parties: <strong>{data.parties.length}</strong></div>
          <div className="rounded-xl bg-slate-50 p-3">Bookings: <strong>{data.bookings.length}</strong></div>
          <div className="rounded-xl bg-slate-50 p-3">Payments: <strong>{data.payments.length}</strong></div>
          <div className="rounded-xl bg-slate-50 p-3">Expenses: <strong>{data.expenses.length}</strong></div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
          <button
            onClick={() => {
              if (confirm('Reset app to sample demo data? Current changes will be replaced.')) {
                resetDemoData();
                setStatusMsg({ type: 'ok', text: 'Demo data restored.' });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" /> Load Sample Demo Data
          </button>
          <button
            onClick={() => {
              if (confirm('WARNING: This will erase all parties, bookings, payments & expenses! Are you sure?')) {
                clearAllData();
                setStatusMsg({ type: 'ok', text: 'All business records cleared for fresh start.' });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" /> Clear All Data (Fresh Start)
          </button>
        </div>
      </div>
    </div>
  );
};

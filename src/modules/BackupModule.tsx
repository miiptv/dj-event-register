import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { AppData } from '../types';
import { todayISO } from '../utils/format';
import { PageHeader } from '../components/ui';

export const BackupModule: React.FC = () => {
  const {
    data,
    importBackup,
    resetDemoData,
    clearAllData,
    markBackupDone,
    syncConfig,
    syncStatus,
    syncError,
    connectGitHubSync,
    syncNowPush,
    syncNowPull,
    disconnectGitHubSync,
    toggleAutoSync,
    firebaseConfig,
    connectFirebaseSync,
    disconnectFirebaseSync,
  } = useAppStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [ghToken, setGhToken] = useState(syncConfig.token || '');
  const [ghGistId, setGhGistId] = useState(syncConfig.gistId || '');
  const [connecting, setConnecting] = useState(false);
  const [fbApiKey, setFbApiKey] = useState(firebaseConfig?.apiKey || '');
  const [fbAuthDomain, setFbAuthDomain] = useState(firebaseConfig?.authDomain || '');
  const [fbProjectId, setFbProjectId] = useState(firebaseConfig?.projectId || '');
  const [fbAppId, setFbAppId] = useState(firebaseConfig?.appId || '');
  const [fbConnecting, setFbConnecting] = useState(false);

  const handleConnectFirebase = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbConnecting(true);
    const res = await connectFirebaseSync({
      apiKey: fbApiKey.trim(),
      authDomain: fbAuthDomain.trim() || `${fbProjectId.trim()}.firebaseapp.com`,
      projectId: fbProjectId.trim(),
      appId: fbAppId.trim(),
    });
    setFbConnecting(false);
    if (res.ok) {
      setStatusMsg({ type: 'ok', text: 'Firebase Real-Time Cloud Sync चालू हो गया! अब Mobile और PC लाइव जुड़ गए हैं।' });
    } else {
      setStatusMsg({ type: 'err', text: res.error || 'Firebase connection failed' });
    }
  };

  const handleConnectGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    const res = await connectGitHubSync(ghToken, ghGistId);
    setConnecting(false);
    if (res.ok) {
      if (res.gistId) setGhGistId(res.gistId);
      setStatusMsg({
        type: 'ok',
        text: ghGistId.trim()
          ? 'GitHub से डेटा सफलतापूर्वक डाउनलोड और Sync हो गया!'
          : `GitHub Cloud Sync चालू हो गया! आपका Gist ID: ${res.gistId}`,
      });
    } else {
      setStatusMsg({ type: 'err', text: res.error || 'GitHub connect failed' });
    }
  };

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

      {/* Firebase Real-Time Cloud Sync */}
      <div className="mb-6 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/70 to-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500 p-2.5 text-white">
              <Cloud className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Firebase Real-Time Cloud Sync (Live 1-Second Sync)</h3>
              <p className="text-xs text-slate-600">
                किसी भी नए PC या मोबाइल पर सिर्फ Username और Password से लॉगिन करके लाइव डेटा देखने के लिए।
              </p>
            </div>
          </div>
          {firebaseConfig && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" /> Live Connected
            </span>
          )}
        </div>

        {firebaseConfig ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs">
            <div>
              <p className="text-slate-400">Firebase Project ID</p>
              <p className="font-bold text-slate-900">{firebaseConfig.projectId}</p>
              <p className="mt-0.5 text-emerald-600 font-semibold">
                {syncStatus === 'syncing'
                  ? '🔄 Syncing...'
                  : syncStatus === 'error'
                    ? `⚠️ ${syncError}`
                    : '✅ Real-Time Sync Active'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (confirm('Disconnect Firebase Cloud Sync?')) disconnectFirebaseSync();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <CloudOff className="h-3.5 w-3.5" /> Disconnect
            </button>
          </div>
        ) : (
          <form onSubmit={handleConnectFirebase} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                value={fbApiKey}
                onChange={(e) => setFbApiKey(e.target.value)}
                placeholder="Firebase apiKey *"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
              <input
                required
                value={fbProjectId}
                onChange={(e) => setFbProjectId(e.target.value)}
                placeholder="Firebase projectId *"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
              <input
                required
                value={fbAppId}
                onChange={(e) => setFbAppId(e.target.value)}
                placeholder="Firebase appId *"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
              <input
                value={fbAuthDomain}
                onChange={(e) => setFbAuthDomain(e.target.value)}
                placeholder="authDomain (Optional)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="submit"
              disabled={fbConnecting}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <Cloud className="h-4 w-4" /> {fbConnecting ? 'Connecting...' : 'Connect Firebase Live Sync'}
            </button>
          </form>
        )}
      </div>

      {/* GitHub Live Cloud Auto-Sync */}
      <div className="mb-6 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-2.5 text-white">
              <Cloud className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">GitHub Cloud Auto-Sync (Mobile ↔ PC)</h3>
              <p className="text-xs text-slate-600">
                मोबाइल में की गई हर एंट्री अपने-आप आपके Private GitHub पर सेव होगी — किसी भी दूसरे PC/मोबाइल से लॉगिन करके देख सकते हैं।
              </p>
            </div>
          </div>
          {syncConfig.token && syncConfig.gistId && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" /> Connected
            </span>
          )}
        </div>

        {syncConfig.token && syncConfig.gistId ? (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-slate-400">Sync Gist ID (दूसरे डिवाइस में यही डालें)</p>
                <div className="mt-1 flex items-center gap-2">
                  <code className="truncate font-bold text-indigo-700">{syncConfig.gistId}</code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(syncConfig.gistId);
                      setStatusMsg({ type: 'ok', text: 'Gist ID copied!' });
                    }}
                    className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
                    title="Copy Gist ID"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div>
                <p className="text-slate-400">Sync Status</p>
                <p className="mt-1 font-bold text-slate-800">
                  {syncStatus === 'syncing'
                    ? '🔄 Syncing to GitHub...'
                    : syncStatus === 'error'
                      ? `⚠️ Error: ${syncError}`
                      : `✅ Last Synced: ${syncConfig.lastSyncedAt || 'Just now'}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={syncConfig.autoSync}
                  onChange={(e) => toggleAutoSync(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
                Auto-Sync ON (हर बदलाव पर अपने-आप GitHub में अपलोड हो)
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => syncNowPush()}
                  disabled={syncStatus === 'syncing'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload Now
                </button>
                <button
                  type="button"
                  onClick={() => syncNowPull()}
                  disabled={syncStatus === 'syncing'}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Download Latest
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Disconnect GitHub Sync from this browser?')) disconnectGitHubSync();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <CloudOff className="h-3.5 w-3.5" /> Disconnect
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConnectGitHub} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">GitHub Personal Access Token *</label>
                <input
                  type="password"
                  required
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxx"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Existing Gist ID (नए डिवाइस पर डालें, पहली बार खाली छोड़ें)
                </label>
                <input
                  type="text"
                  value={ghGistId}
                  onChange={(e) => setGhGistId(e.target.value)}
                  placeholder="Optional on 1st device"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Token कैसे बनाएं: GitHub.com → Settings → Developer settings → Personal access tokens → Tokens (classic) →
              Generate new token → सिर्फ <strong>gist</strong> पर टिक करें।
            </p>
            <button
              type="submit"
              disabled={connecting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Cloud className="h-4 w-4" /> {connecting ? 'Connecting...' : 'Connect & Sync to GitHub'}
            </button>
          </form>
        )}
      </div>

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

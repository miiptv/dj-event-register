import React, { useState } from 'react';
import { Disc3, Eye, EyeOff, Lock, LogIn, User } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export const LoginScreen: React.FC = () => {
  const { data, login } = useAppStore();
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !pin.trim()) {
      setError('कृपया Username और Password / PIN दोनों भरें।');
      return;
    }
    const res = login(username, pin);
    if (!res.ok) {
      setError(res.error || 'Login failed');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/95 p-7 shadow-2xl backdrop-blur-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg">
            <Disc3 className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">{data.settings.businessName}</h1>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Business Party & Payment Register • Login Required
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Username / Mobile Number *
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin"
                autoCapitalize="none"
                autoCorrect="off"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Password / PIN *</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPin ? 'text' : 'password'}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter Password or PIN"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm outline-none focus:border-indigo-500 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Toggle password"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md transition hover:bg-indigo-700"
          >
            <LogIn className="h-4 w-4" /> Login करें
          </button>
        </form>

        <div className="mt-5 rounded-xl bg-slate-100 p-3 text-center text-[11px] text-slate-500">
          <p className="font-semibold text-slate-600">Default Login (आप Users में जाकर बदल सकते हैं):</p>
          <p className="mt-0.5">
            Admin: <code>admin</code> / Password: <code>admin</code> • Staff: <code>staff</code> / PIN:{' '}
            <code>1234</code>
          </p>
        </div>
      </div>
    </div>
  );
};

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createEmptyData, createSeedData } from '../data/seedData';
import type { GitHubSyncConfig } from '../utils/githubSync';
import { createSyncGist, loadSyncConfig, pullFromGist, pushToGist, saveSyncConfig } from '../utils/githubSync';
import type { FirebaseConfigInput } from '../utils/firebaseSync';
import {
  loadFirebaseConfig,
  pullFromFirestore,
  pushToFirestore,
  saveFirebaseConfig,
  subscribeFirestore,
} from '../utils/firebaseSync';
import type {
  AppData,
  AppUser,
  AttendanceStatus,
  Booking,
  BusinessSettings,
  EquipmentItem,
  Expense,
  Party,
  Payment,
  ReminderLog,
  StaffAttendance,
  StaffMember,
  StaffPayout,
} from '../types';
import { uid } from '../utils/format';

const STORAGE_KEY = 'dj_event_register_v1';
const AUTH_SESSION_KEY = 'dj_event_auth_session_v1';

interface AppContextValue {
  data: AppData;
  activeUser: AppUser;
  isAuthenticated: boolean;
  login: (userIdOrName: string, pin: string) => { ok: boolean; error?: string };
  logout: () => void;
  setActiveUser: (userId: string) => void;

  // GitHub Cloud Sync
  syncConfig: GitHubSyncConfig;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncError: string;
  connectGitHubSync: (token: string, existingGistId?: string) => Promise<{ ok: boolean; gistId?: string; error?: string }>;
  syncNowPush: () => Promise<void>;
  syncNowPull: () => Promise<void>;
  disconnectGitHubSync: () => void;
  toggleAutoSync: (enabled: boolean) => void;

  // Firebase Real-Time Sync
  firebaseConfig: FirebaseConfigInput | null;
  connectFirebaseSync: (cfg: FirebaseConfigInput) => Promise<{ ok: boolean; error?: string }>;
  disconnectFirebaseSync: () => void;

  // Helpers
  getBookingPaid: (bookingId: string) => number;
  getBookingBalance: (booking: Booking) => number;
  getPartyStats: (partyId: string) => {
    totalBookings: number;
    totalBilled: number;
    totalPaid: number;
    balance: number;
  };

  // Party CRUD
  addParty: (party: Omit<Party, 'id' | 'createdAt'>) => Party;
  updateParty: (party: Party) => void;
  deleteParty: (id: string) => void;

  // Booking CRUD
  addBooking: (booking: Omit<Booking, 'id' | 'bookingNo' | 'createdAt'>) => Booking;
  updateBooking: (booking: Booking) => void;
  deleteBooking: (id: string) => void;

  // Payment CRUD
  addPayment: (payment: Omit<Payment, 'id' | 'receiptNo'>) => Payment;
  updatePayment: (payment: Payment) => void;
  deletePayment: (id: string) => void;

  // Expense CRUD
  addExpense: (expense: Omit<Expense, 'id'>) => void;
  updateExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
  clearExpenses: () => void;

  // Staff CRUD
  addStaff: (member: Omit<StaffMember, 'id'>) => void;
  updateStaff: (member: StaffMember) => void;
  deleteStaff: (id: string) => void;
  addStaffPayout: (payout: Omit<StaffPayout, 'id'>) => void;
  updateStaffPayout: (payout: StaffPayout) => void;
  deleteStaffPayout: (id: string) => void;
  clearStaffPayouts: () => void;
  markStaffAttendance: (staffId: string, date: string, status: AttendanceStatus, note?: string) => void;
  deleteStaffAttendance: (id: string) => void;

  // Equipment CRUD
  addEquipment: (item: Omit<EquipmentItem, 'id'>) => void;
  updateEquipment: (item: EquipmentItem) => void;
  deleteEquipment: (id: string) => void;

  // Reminders
  logReminder: (log: Omit<ReminderLog, 'id' | 'sentAt'>) => void;

  // Users
  addUser: (user: Omit<AppUser, 'id'>) => void;
  updateUser: (user: AppUser) => void;
  deleteUser: (id: string) => void;

  // Settings & Backup
  updateSettings: (settings: BusinessSettings) => void;
  importBackup: (imported: AppData) => void;
  resetDemoData: () => void;
  clearAllData: () => void;
  markBackupDone: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed && Array.isArray(parsed.parties) && parsed.settings) {
        if (Array.isArray(parsed.users)) {
          parsed.users = parsed.users.map((u) =>
            u.id === 'usr_admin' && u.name === 'Owner (Admin)' && u.pin === '1234'
              ? { ...u, name: 'admin', pin: 'admin' }
              : u
          );
        }
        if (parsed.settings.businessName === 'Shree Shyam DJ & Event Sound') {
          parsed.settings.businessName = 'Shree Shyam DJ & Event';
        }
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage and fall back to seed
  }
  return createEmptyData();
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(() => loadInitialData());
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    return sessionStorage.getItem(AUTH_SESSION_KEY) || '';
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return Boolean(sessionStorage.getItem(AUTH_SESSION_KEY));
  });
  const [syncConfig, setSyncConfig] = useState<GitHubSyncConfig>(() => loadSyncConfig());
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseConfigInput | null>(() => loadFirebaseConfig());
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string>('');
  const skipNextAutoPushRef = useRef(true);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  }, [data]);

  // Real-time Firebase Firestore subscription (Mobile <-> PC live sync)
  useEffect(() => {
    if (!firebaseConfig) return;
    setSyncStatus('syncing');
    let unsub: (() => void) | undefined;
    pullFromFirestore(firebaseConfig)
      .then((remote) => {
        if (remote) {
          skipNextAutoPushRef.current = true;
          setData(remote);
          setSyncStatus('synced');
        } else {
          return pushToFirestore(firebaseConfig, data).then(() => setSyncStatus('synced'));
        }
      })
      .catch((err) => {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Firebase sync error');
      });

    unsub = subscribeFirestore(
      firebaseConfig,
      (remote) => {
        skipNextAutoPushRef.current = true;
        setData(remote);
        setSyncStatus('synced');
        setSyncError('');
      },
      (err) => {
        setSyncStatus('error');
        setSyncError(err.message);
      }
    );

    return () => {
      if (unsub) unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseConfig]);

  // Auto-pull latest data from GitHub Gist when app loads (if Firebase not active)
  useEffect(() => {
    if (firebaseConfig || !syncConfig.token || !syncConfig.gistId) return;
    let cancelled = false;
    setSyncStatus('syncing');
    pullFromGist(syncConfig.token, syncConfig.gistId)
      .then((remoteData) => {
        if (cancelled) return;
        skipNextAutoPushRef.current = true;
        setData(remoteData);
        const updated = { ...syncConfig, lastSyncedAt: new Date().toLocaleString('en-IN') };
        setSyncConfig(updated);
        saveSyncConfig(updated);
        setSyncStatus('synced');
        setSyncError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Sync pull failed');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-push to Firebase Firestore or GitHub Gist whenever data changes
  useEffect(() => {
    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }
    if (firebaseConfig) {
      const timer = setTimeout(() => {
        setSyncStatus('syncing');
        pushToFirestore(firebaseConfig, data)
          .then(() => {
            setSyncStatus('synced');
            setSyncError('');
          })
          .catch((err) => {
            setSyncStatus('error');
            setSyncError(err instanceof Error ? err.message : 'Firebase push failed');
          });
      }, 600);
      return () => clearTimeout(timer);
    }
    if (!syncConfig.autoSync || !syncConfig.token || !syncConfig.gistId) return;
    const timer = setTimeout(() => {
      setSyncStatus('syncing');
      pushToGist(syncConfig.token, syncConfig.gistId, data)
        .then(() => {
          const updated = { ...syncConfig, lastSyncedAt: new Date().toLocaleString('en-IN') };
          setSyncConfig(updated);
          saveSyncConfig(updated);
          setSyncStatus('synced');
          setSyncError('');
        })
        .catch((err) => {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Auto-sync failed');
        });
    }, 1200);
    return () => clearTimeout(timer);
  }, [data, firebaseConfig, syncConfig.autoSync, syncConfig.token, syncConfig.gistId]);

  const activeUser = useMemo(() => {
    return (
      data.users.find((u) => u.id === activeUserId && u.active) ||
      data.users.find((u) => u.active) ||
      data.users[0] || {
        id: 'usr_admin',
        name: 'Admin',
        role: 'Admin' as const,
        pin: '1234',
        phone: '',
        active: true,
      }
    );
  }, [data.users, activeUserId]);

  const setActiveUser = (userId: string) => {
    setActiveUserId(userId);
    sessionStorage.setItem(AUTH_SESSION_KEY, userId);
  };

  const login = (userIdOrName: string, pin: string) => {
    const query = userIdOrName.trim().toLowerCase();
    const matched = data.users.find(
      (u) =>
        u.active &&
        (u.id === userIdOrName ||
          u.name.toLowerCase() === query ||
          (u.phone && u.phone.trim() === userIdOrName.trim()))
    );
    if (!matched) {
      return { ok: false, error: 'User नहीं मिला या Account बंद है।' };
    }
    if (matched.pin.trim().toLowerCase() !== pin.trim().toLowerCase()) {
      return { ok: false, error: 'गलत Password / PIN! कृपया सही पासवर्ड डालें।' };
    }
    setActiveUserId(matched.id);
    setIsAuthenticated(true);
    sessionStorage.setItem(AUTH_SESSION_KEY, matched.id);
    return { ok: true };
  };

  const logout = () => {
    setIsAuthenticated(false);
    setActiveUserId('');
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  };

  const getBookingPaid = (bookingId: string) => {
    return data.payments
      .filter((p) => p.bookingId === bookingId)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  };

  const getBookingBalance = (booking: Booking) => {
    if (booking.status === 'Cancelled') return 0;
    const paid = getBookingPaid(booking.id);
    return Math.max(0, Number(booking.finalAmount || 0) - paid);
  };

  const getPartyStats = (partyId: string) => {
    const pBookings = data.bookings.filter((b) => b.partyId === partyId && b.status !== 'Cancelled');
    const totalBilled = pBookings.reduce((s, b) => s + Number(b.finalAmount || 0), 0);
    const totalPaid = data.payments
      .filter((p) => p.partyId === partyId)
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    return {
      totalBookings: pBookings.length,
      totalBilled,
      totalPaid,
      balance: Math.max(0, totalBilled - totalPaid),
    };
  };

  const addParty = (party: Omit<Party, 'id' | 'createdAt'>) => {
    const newParty: Party = {
      ...party,
      id: uid('party'),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setData((prev) => ({ ...prev, parties: [newParty, ...prev.parties] }));
    return newParty;
  };

  const updateParty = (party: Party) => {
    setData((prev) => ({
      ...prev,
      parties: prev.parties.map((p) => (p.id === party.id ? party : p)),
    }));
  };

  const deleteParty = (id: string) => {
    setData((prev) => ({
      ...prev,
      parties: prev.parties.filter((p) => p.id !== id),
    }));
  };

  const addBooking = (booking: Omit<Booking, 'id' | 'bookingNo' | 'createdAt'>) => {
    const year = new Date().getFullYear();
    const nextNum = data.bookings.length + 1;
    const bookingNo = `BK-${year}-${String(nextNum).padStart(3, '0')}`;
    const newBooking: Booking = {
      ...booking,
      id: uid('bk'),
      bookingNo,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setData((prev) => ({ ...prev, bookings: [newBooking, ...prev.bookings] }));
    return newBooking;
  };

  const updateBooking = (booking: Booking) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === booking.id ? booking : b)),
    }));
  };

  const deleteBooking = (id: string) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.filter((b) => b.id !== id),
      payments: prev.payments.filter((p) => p.bookingId !== id),
    }));
  };

  const addPayment = (payment: Omit<Payment, 'id' | 'receiptNo'>) => {
    const receiptNo = `REC-${101 + data.payments.length}`;
    const newPayment: Payment = {
      ...payment,
      id: uid('pay'),
      receiptNo,
    };
    setData((prev) => ({ ...prev, payments: [newPayment, ...prev.payments] }));
    return newPayment;
  };

  const updatePayment = (payment: Payment) => {
    setData((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === payment.id ? payment : p)),
    }));
  };

  const deletePayment = (id: string) => {
    setData((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== id),
    }));
  };

  const addExpense = (expense: Omit<Expense, 'id'>) => {
    setData((prev) => ({
      ...prev,
      expenses: [{ ...expense, id: uid('exp') }, ...prev.expenses],
    }));
  };

  const updateExpense = (expense: Expense) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === expense.id ? expense : e)),
    }));
  };

  const deleteExpense = (id: string) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  const clearExpenses = () => {
    setData((prev) => ({ ...prev, expenses: [] }));
  };

  const addStaff = (member: Omit<StaffMember, 'id'>) => {
    setData((prev) => ({
      ...prev,
      staff: [{ ...member, id: uid('st') }, ...prev.staff],
    }));
  };

  const updateStaff = (member: StaffMember) => {
    setData((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === member.id ? member : s)),
    }));
  };

  const deleteStaff = (id: string) => {
    setData((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
      staffPayouts: prev.staffPayouts.filter((sp) => sp.staffId !== id),
    }));
  };

  const addStaffPayout = (payout: Omit<StaffPayout, 'id'>) => {
    setData((prev) => ({
      ...prev,
      staffPayouts: [{ ...payout, id: uid('sp') }, ...prev.staffPayouts],
    }));
  };

  const updateStaffPayout = (payout: StaffPayout) => {
    setData((prev) => ({
      ...prev,
      staffPayouts: prev.staffPayouts.map((sp) => (sp.id === payout.id ? payout : sp)),
    }));
  };

  const deleteStaffPayout = (id: string) => {
    setData((prev) => ({
      ...prev,
      staffPayouts: prev.staffPayouts.filter((sp) => sp.id !== id),
    }));
  };

  const clearStaffPayouts = () => {
    setData((prev) => ({ ...prev, staffPayouts: [] }));
  };

  const markStaffAttendance = (staffId: string, date: string, status: AttendanceStatus, note?: string) => {
    setData((prev) => {
      const list = prev.staffAttendance || [];
      const existing = list.find((a) => a.staffId === staffId && a.date === date);
      if (existing) {
        return {
          ...prev,
          staffAttendance: list.map((a) =>
            a.id === existing.id ? { ...a, status, note: note !== undefined ? note : a.note } : a
          ),
        };
      }
      const next: StaffAttendance = {
        id: uid('att'),
        staffId,
        date,
        status,
        note,
      };
      return {
        ...prev,
        staffAttendance: [next, ...list],
      };
    });
  };

  const deleteStaffAttendance = (id: string) => {
    setData((prev) => ({
      ...prev,
      staffAttendance: (prev.staffAttendance || []).filter((a) => a.id !== id),
    }));
  };

  const addEquipment = (item: Omit<EquipmentItem, 'id'>) => {
    setData((prev) => ({
      ...prev,
      equipment: [{ ...item, id: uid('eq') }, ...prev.equipment],
    }));
  };

  const updateEquipment = (item: EquipmentItem) => {
    setData((prev) => ({
      ...prev,
      equipment: prev.equipment.map((e) => (e.id === item.id ? item : e)),
    }));
  };

  const deleteEquipment = (id: string) => {
    setData((prev) => ({
      ...prev,
      equipment: prev.equipment.filter((e) => e.id !== id),
    }));
  };

  const logReminder = (log: Omit<ReminderLog, 'id' | 'sentAt'>) => {
    setData((prev) => ({
      ...prev,
      reminders: [
        { ...log, id: uid('rem'), sentAt: new Date().toISOString().slice(0, 10) },
        ...prev.reminders,
      ],
    }));
  };

  const addUser = (user: Omit<AppUser, 'id'>) => {
    setData((prev) => ({
      ...prev,
      users: [...prev.users, { ...user, id: uid('usr') }],
    }));
  };

  const updateUser = (user: AppUser) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? user : u)),
    }));
  };

  const deleteUser = (id: string) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== id),
    }));
  };

  const updateSettings = (settings: BusinessSettings) => {
    setData((prev) => ({ ...prev, settings }));
  };

  const importBackup = (imported: AppData) => {
    setData(imported);
  };

  const resetDemoData = () => {
    setData(createSeedData());
  };

  const clearAllData = () => {
    setData((prev) => ({
      ...prev,
      parties: [],
      bookings: [],
      payments: [],
      expenses: [],
      staff: [],
      staffPayouts: [],
      equipment: [],
      reminders: [],
    }));
  };

  const markBackupDone = () => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        lastBackupAt: new Date().toLocaleString('en-IN'),
      },
    }));
  };

  const connectGitHubSync = async (token: string, existingGistId?: string) => {
    const cleanToken = token.trim();
    const cleanGist = existingGistId?.trim() || '';
    if (!cleanToken) return { ok: false, error: 'GitHub Token डालना ज़रूरी है।' };
    setSyncStatus('syncing');
    setSyncError('');
    try {
      if (cleanGist) {
        const remote = await pullFromGist(cleanToken, cleanGist);
        skipNextAutoPushRef.current = true;
        setData(remote);
        const cfg: GitHubSyncConfig = {
          token: cleanToken,
          gistId: cleanGist,
          autoSync: true,
          lastSyncedAt: new Date().toLocaleString('en-IN'),
        };
        setSyncConfig(cfg);
        saveSyncConfig(cfg);
        setSyncStatus('synced');
        return { ok: true, gistId: cleanGist };
      } else {
        const newId = await createSyncGist(cleanToken, data);
        const cfg: GitHubSyncConfig = {
          token: cleanToken,
          gistId: newId,
          autoSync: true,
          lastSyncedAt: new Date().toLocaleString('en-IN'),
        };
        setSyncConfig(cfg);
        saveSyncConfig(cfg);
        setSyncStatus('synced');
        return { ok: true, gistId: newId };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'GitHub connect failed';
      setSyncStatus('error');
      setSyncError(msg);
      return { ok: false, error: msg };
    }
  };

  const syncNowPush = async () => {
    if (!syncConfig.token || !syncConfig.gistId) return;
    setSyncStatus('syncing');
    try {
      await pushToGist(syncConfig.token, syncConfig.gistId, data);
      const cfg = { ...syncConfig, lastSyncedAt: new Date().toLocaleString('en-IN') };
      setSyncConfig(cfg);
      saveSyncConfig(cfg);
      setSyncStatus('synced');
      setSyncError('');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const syncNowPull = async () => {
    if (!syncConfig.token || !syncConfig.gistId) return;
    setSyncStatus('syncing');
    try {
      const remote = await pullFromGist(syncConfig.token, syncConfig.gistId);
      skipNextAutoPushRef.current = true;
      setData(remote);
      const cfg = { ...syncConfig, lastSyncedAt: new Date().toLocaleString('en-IN') };
      setSyncConfig(cfg);
      saveSyncConfig(cfg);
      setSyncStatus('synced');
      setSyncError('');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Download failed');
    }
  };

  const disconnectGitHubSync = () => {
    const emptyCfg: GitHubSyncConfig = { token: '', gistId: '', autoSync: false };
    setSyncConfig(emptyCfg);
    saveSyncConfig(emptyCfg);
    setSyncStatus('idle');
    setSyncError('');
  };

  const toggleAutoSync = (enabled: boolean) => {
    const updated = { ...syncConfig, autoSync: enabled };
    setSyncConfig(updated);
    saveSyncConfig(updated);
  };

  const connectFirebaseSync = async (cfg: FirebaseConfigInput) => {
    setSyncStatus('syncing');
    setSyncError('');
    try {
      const existing = await pullFromFirestore(cfg);
      if (existing) {
        skipNextAutoPushRef.current = true;
        setData(existing);
      } else {
        await pushToFirestore(cfg, data);
      }
      saveFirebaseConfig(cfg);
      setFirebaseConfig(cfg);
      setSyncStatus('synced');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firebase connection failed';
      setSyncStatus('error');
      setSyncError(msg);
      return { ok: false, error: msg };
    }
  };

  const disconnectFirebaseSync = () => {
    saveFirebaseConfig(null);
    setFirebaseConfig(null);
    setSyncStatus('idle');
    setSyncError('');
  };

  return (
    <AppContext.Provider
      value={{
        data,
        activeUser,
        isAuthenticated,
        login,
        logout,
        setActiveUser,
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
        getBookingPaid,
        getBookingBalance,
        getPartyStats,
        addParty,
        updateParty,
        deleteParty,
        addBooking,
        updateBooking,
        deleteBooking,
        addPayment,
        updatePayment,
        deletePayment,
        addExpense,
        updateExpense,
        deleteExpense,
        clearExpenses,
        addStaff,
        updateStaff,
        deleteStaff,
        addStaffPayout,
        updateStaffPayout,
        deleteStaffPayout,
        clearStaffPayouts,
        markStaffAttendance,
        deleteStaffAttendance,
        addEquipment,
        updateEquipment,
        deleteEquipment,
        logReminder,
        addUser,
        updateUser,
        deleteUser,
        updateSettings,
        importBackup,
        resetDemoData,
        clearAllData,
        markBackupDone,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}

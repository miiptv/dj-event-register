import React, { useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Cloud,
  Database,
  Disc3,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Music,
  Receipt,
  Settings,
  Shield,
  Speaker,
  TrendingDown,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AppProvider, useAppStore } from './store/useAppStore';
import { LoginScreen } from './components/LoginScreen';
import type { ModuleId } from './types';
import { DashboardModule } from './modules/DashboardModule';
import { PartiesModule } from './modules/PartiesModule';
import { BookingsModule } from './modules/BookingsModule';
import { PaymentsModule } from './modules/PaymentsModule';
import { ExpensesModule } from './modules/ExpensesModule';
import { StaffModule } from './modules/StaffModule';
import { EquipmentModule } from './modules/EquipmentModule';
import { CalendarModule } from './modules/CalendarModule';
import { RemindersModule } from './modules/RemindersModule';
import { InvoicesModule } from './modules/InvoicesModule';
import { ReportsModule } from './modules/ReportsModule';
import { UsersModule } from './modules/UsersModule';
import { BackupModule } from './modules/BackupModule';
import { SettingsModule } from './modules/SettingsModule';

interface NavItem {
  id: ModuleId;
  label: string;
  hindi: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', hindi: 'पूरा हिसाब', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'parties', label: 'Parties', hindi: 'ग्राहक', icon: <Users className="h-4 w-4" /> },
  { id: 'bookings', label: 'Bookings', hindi: 'DJ बुकिंग', icon: <Music className="h-4 w-4" /> },
  { id: 'payments', label: 'Payments', hindi: 'एडवांस/बाकी', icon: <IndianRupee className="h-4 w-4" /> },
  { id: 'expenses', label: 'Expenses', hindi: 'खर्च', icon: <TrendingDown className="h-4 w-4" /> },
  { id: 'staff', label: 'Staff', hindi: 'कर्मचारी', icon: <UserCheck className="h-4 w-4" /> },
  { id: 'equipment', label: 'Equipment', hindi: 'DJ/लाइट', icon: <Speaker className="h-4 w-4" /> },
  { id: 'calendar', label: 'Calendar', hindi: 'तारीखें', icon: <CalendarDays className="h-4 w-4" /> },
  { id: 'reminders', label: 'WhatsApp', hindi: 'रिमाइंडर', icon: <MessageCircle className="h-4 w-4" /> },
  { id: 'invoices', label: 'Invoice', hindi: 'बिल/रसीद', icon: <Receipt className="h-4 w-4" /> },
  { id: 'reports', label: 'Reports', hindi: 'रिपोर्ट', icon: <BarChart3 className="h-4 w-4" />, adminOnly: true },
  { id: 'users', label: 'Users', hindi: 'Admin/Staff', icon: <Shield className="h-4 w-4" /> },
  { id: 'backup', label: 'Backup', hindi: 'बैकअप', icon: <Database className="h-4 w-4" />, adminOnly: true },
  { id: 'settings', label: 'Settings', hindi: 'सेटिंग', icon: <Settings className="h-4 w-4" />, adminOnly: true },
];

const AppShell: React.FC = () => {
  const { data, activeUser, isAuthenticated, logout, syncConfig, firebaseConfig, syncStatus } = useAppStore();
  const [activeMod, setActiveMod] = useState<ModuleId>('dashboard');
  const [preselectBookingId, setPreselectBookingId] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || activeUser.role === 'Admin');

  const navigate = (mod: ModuleId, bookingId?: string) => {
    setPreselectBookingId(bookingId);
    setActiveMod(mod);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderModule = () => {
    switch (activeMod) {
      case 'dashboard':
        return <DashboardModule onNavigate={navigate} />;
      case 'parties':
        return <PartiesModule />;
      case 'bookings':
        return <BookingsModule onNavigate={navigate} />;
      case 'payments':
        return <PaymentsModule />;
      case 'expenses':
        return <ExpensesModule />;
      case 'staff':
        return <StaffModule />;
      case 'equipment':
        return <EquipmentModule />;
      case 'calendar':
        return <CalendarModule />;
      case 'reminders':
        return <RemindersModule />;
      case 'invoices':
        return <InvoicesModule preselectBookingId={preselectBookingId} />;
      case 'reports':
        return <ReportsModule />;
      case 'users':
        return <UsersModule />;
      case 'backup':
        return <BackupModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <DashboardModule onNavigate={navigate} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-900 text-slate-100 lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md">
            <Disc3 className="h-6 w-6 animate-spin" style={{ animationDuration: '8s' }} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-white">{data.settings.businessName}</p>
            <p className="text-[11px] text-indigo-300">Party & Payment Register (₹)</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNav.map((item) => {
            const active = activeMod === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                <span className={`text-[10px] ${active ? 'text-indigo-200' : 'text-slate-500'}`}>
                  {item.hindi}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-800 p-4">
          {(firebaseConfig || (syncConfig.token && syncConfig.gistId)) && (
            <button
              onClick={() => navigate('backup')}
              className="flex w-full items-center justify-between rounded-xl bg-indigo-950/80 px-3 py-2 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-900/60"
            >
              <span className="flex items-center gap-1.5">
                <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                {syncStatus === 'syncing'
                  ? 'Syncing...'
                  : syncStatus === 'error'
                    ? 'Sync Error'
                    : firebaseConfig
                      ? 'Firebase Live'
                      : 'GitHub Synced'}
              </span>
              <span className="text-[10px] text-slate-400">Auto</span>
            </button>
          )}
          <button
            onClick={() => navigate('users')}
            className="flex w-full items-center justify-between rounded-xl bg-slate-800/80 px-3 py-2.5 text-left hover:bg-slate-800"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{activeUser.name}</p>
              <p className="text-[11px] text-emerald-400">{activeUser.role} Mode</p>
            </div>
            <Shield className="h-4 w-4 text-slate-400" />
          </button>
          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout (लॉक करें)
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 flex w-72 flex-col bg-slate-900 text-white">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
              <span className="truncate text-sm font-extrabold">{data.settings.businessName}</span>
              <button onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {visibleNav.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium ${
                    activeMod === item.id ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  <span className="text-[11px] opacity-70">{item.hindi}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile Header */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700"
              aria-label="Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-slate-900">{data.settings.businessName}</p>
              <p className="text-[11px] font-medium text-indigo-600">
                {activeUser.name} ({activeUser.role})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('reminders')}
              className="rounded-xl bg-emerald-50 p-2 text-emerald-700"
              title="WhatsApp Reminders"
            >
              <MessageCircle className="h-5 w-5" />
            </button>
            <button
              onClick={logout}
              className="rounded-xl bg-rose-50 p-2 text-rose-600"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 lg:pb-8">{renderModule()}</main>

        {/* Mobile Bottom Quick Nav */}
        <nav className="no-print fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white py-2 shadow-lg lg:hidden">
          {[
            { id: 'dashboard' as ModuleId, label: 'Home', icon: <LayoutDashboard className="h-5 w-5" /> },
            { id: 'bookings' as ModuleId, label: 'Bookings', icon: <Music className="h-5 w-5" /> },
            { id: 'payments' as ModuleId, label: 'Payments', icon: <IndianRupee className="h-5 w-5" /> },
            { id: 'calendar' as ModuleId, label: 'Calendar', icon: <CalendarDays className="h-5 w-5" /> },
            { id: 'reminders' as ModuleId, label: 'Remind', icon: <MessageCircle className="h-5 w-5" /> },
          ].map((b) => {
            const active = activeMod === b.id;
            return (
              <button
                key={b.id}
                onClick={() => navigate(b.id)}
                className={`flex flex-col items-center gap-0.5 px-2 text-[11px] font-semibold ${
                  active ? 'text-indigo-600' : 'text-slate-500'
                }`}
              >
                {b.icon}
                {b.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;

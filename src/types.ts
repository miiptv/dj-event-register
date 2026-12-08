export type ModuleId =
  | 'dashboard'
  | 'parties'
  | 'bookings'
  | 'payments'
  | 'expenses'
  | 'staff'
  | 'equipment'
  | 'calendar'
  | 'reminders'
  | 'invoices'
  | 'reports'
  | 'users'
  | 'backup'
  | 'settings';

export type PartyType = 'Wedding' | 'Corporate' | 'Birthday' | 'Religious' | 'College/School' | 'Other';

export interface Party {
  id: string;
  name: string;
  phone: string;
  altPhone?: string;
  city: string;
  address: string;
  partyType: PartyType;
  notes?: string;
  createdAt: string;
}

export type BookingStatus = 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
export type EventSlot = 'Day' | 'Night' | 'Full Day';

export interface Booking {
  id: string;
  bookingNo: string;
  partyId: string;
  eventName: string;
  eventType: PartyType;
  eventDate: string; // YYYY-MM-DD
  eventSlot: EventSlot;
  venue: string;
  packageDetails: string;
  equipmentIds: string[];
  totalAmount: number;
  discount: number;
  finalAmount: number;
  status: BookingStatus;
  notes?: string;
  createdAt: string;
}

export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
export type PaymentType = 'Advance' | 'Part Payment' | 'Final Settlement';

export interface Payment {
  id: string;
  receiptNo: string;
  bookingId: string;
  partyId: string;
  date: string; // YYYY-MM-DD
  amount: number;
  mode: PaymentMode;
  type: PaymentType;
  reference?: string;
  notes?: string;
}

export type ExpenseCategory =
  | 'Diesel / Generator'
  | 'Transport / Tempo'
  | 'Staff Allowance'
  | 'Equipment Repair'
  | 'New Gear'
  | 'Rent / Electricity'
  | 'Marketing'
  | 'Other';

export interface Expense {
  id: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  mode: PaymentMode;
  bookingId?: string;
  notes?: string;
}

export type StaffRole = 'DJ Operator' | 'Sound Technician' | 'Lightman' | 'Helper / Loader' | 'Manager';

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  salaryType: 'Monthly' | 'Per Event';
  rate: number;
  joiningDate: string;
  status: 'Active' | 'Inactive';
}

export interface StaffPayout {
  id: string;
  staffId: string;
  date: string;
  amount: number;
  mode: PaymentMode;
  note: string;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Half Day';

export interface StaffAttendance {
  id: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
}

export type EquipmentCategory = 'Sound' | 'DJ Console' | 'Lighting' | 'Truss & Stage' | 'Power / DG' | 'Cables & Misc';
export type EquipmentCondition = 'Good' | 'Needs Repair' | 'Under Maintenance';

export interface EquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  quantity: number;
  dailyRate: number;
  purchaseValue: number;
  condition: EquipmentCondition;
  notes?: string;
}

export interface ReminderLog {
  id: string;
  bookingId: string;
  partyId: string;
  sentAt: string;
  channel: 'WhatsApp' | 'Dashboard';
  message: string;
}

export type UserRole = 'Admin' | 'Staff';

export interface AppUser {
  id: string;
  name: string;
  role: UserRole;
  pin: string;
  phone: string;
  active: boolean;
}

export interface BusinessSettings {
  businessName: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  gstin: string;
  upiId: string;
  invoicePrefix: string;
  terms: string;
  language: 'hinglish' | 'english';
  whatsappTemplate: string;
  lastBackupAt?: string;
}

export interface AppData {
  parties: Party[];
  bookings: Booking[];
  payments: Payment[];
  expenses: Expense[];
  staff: StaffMember[];
  staffPayouts: StaffPayout[];
  staffAttendance?: StaffAttendance[];
  equipment: EquipmentItem[];
  reminders: ReminderLog[];
  users: AppUser[];
  settings: BusinessSettings;
}

export type CustomerCategory = 'Lead' | 'Prospect' | 'Client' | 'Investor' | 'Past Client';
export type FollowUpStatus = 'Needs Follow-up' | 'Awaiting Response' | 'Nurturing' | 'Closed';
export type Channel =
  | 'Website Enquiry'
  | 'WhatsApp'
  | 'Telephone'
  | 'Note'
  | 'Follow-up'
  | 'Reminder'
  | 'Appointment';

export interface Property {
  id: string;
  title: string;
  location: string;
  type: 'Land' | 'Detached Duplex' | 'Semi-Detached Duplex' | 'Terrace' | 'Bungalow' | 'Apartment';
  bedrooms: number | null;
  price: number; // Naira
  status: 'Available' | 'Reserved' | 'Sold';
  image?: string;
}

export interface Enquiry {
  id: string;
  propertyId?: string;
  channel: 'Website' | 'WhatsApp' | 'Telephone' | 'Walk-in';
  message: string;
  createdAt: string;
}

export interface WhatsAppMessage {
  id: string;
  direction: 'in' | 'out';
  body: string;
  timestamp: string;
}

export interface CallRecord {
  id: string;
  direction: 'inbound' | 'outbound';
  outcome: 'Connected' | 'Missed' | 'Voicemail' | 'Scheduled';
  summary: string;
  durationMins?: number;
  createdAt: string;
  scheduledFor?: string;
}

export interface Note {
  id: string;
  body: string;
  author: string;
  createdAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  dueAt: string;
  completed: boolean;
  reason: string;
  linkedCustomerId?: string;
}

export interface Appointment {
  id: string;
  title: string;
  customerId?: string;
  with: string;
  startAt: string;
  durationMins: number;
  agenda: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  channel: 'Call' | 'Office Visit' | 'Site Inspection';
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  category: CustomerCategory;
  interestedPropertyIds: string[];
  assignedStaff: string;
  lastInteractionAt: string;
  followUpStatus: FollowUpStatus;
  enquiries: Enquiry[];
  whatsapp: WhatsAppMessage[];
  calls: CallRecord[];
  notes: Note[];
  reminders: Reminder[];
  appointments: Appointment[];
  unreadWhatsApp: number;
  aiSummary?: string;
  aiNextAction?: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  customerId?: string;
  customerName?: string;
  channel: Channel;
  title: string;
  detail: string;
  createdAt: string;
}

export interface AppointmentBlock {
  start: string; // "2025-06-05T09:00" style local ISO without ms
  label: string;
}

export const CATEGORY_OPTIONS: CustomerCategory[] = ['Lead', 'Prospect', 'Client', 'Investor', 'Past Client'];
export const FOLLOW_UP_OPTIONS: FollowUpStatus[] = ['Needs Follow-up', 'Awaiting Response', 'Nurturing', 'Closed'];
export const STAFF = ['Amara Okafor', 'Tunde Bakare', 'Ngozi Eze', 'Emeka Nwosu', 'Fatima Bello'];

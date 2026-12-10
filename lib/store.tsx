'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActivityItem,
  Appointment,
  CallRecord,
  Customer,
  Enquiry,
  Note,
  Property,
  Reminder,
  WhatsAppMessage,
} from './types';
import { buildSeedActivity, buildSeedCustomers, seedProperties } from './seed-data';
import { matchCustomer } from './matching';
import {
  detectSmartReminders,
  generateCallAgenda,
  generateCustomerSummary,
  generateNextAction,
} from './ai-engine';

const STORAGE_KEY = 'gentrustfield-central-v1';

interface StoreState {
  customers: Customer[];
  properties: Property[];
  activity: ActivityItem[];
}

export interface DemoWorkflowStep {
  label: string;
  detail: string;
}

interface StoreContextValue {
  state: StoreState;
  loaded: boolean;
  aiEnabled: boolean;
  setAiEnabled: (v: boolean) => void;
  getCustomer: (id: string) => Customer | undefined;
  getProperty: (id: string) => Property | undefined;
  addCustomer: (input: { name: string; phone: string; email?: string; category: Customer['category']; interestedPropertyIds: string[]; assignedStaff: string; followUpStatus: Customer['followUpStatus'] }) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  addEnquiry: (input: { customerId?: string; name?: string; phone?: string; email?: string; message: string; channel: Enquiry['channel']; propertyId?: string; silent?: boolean }) => { customer: Customer; created: boolean };
  addWhatsAppMessage: (customerId: string, direction: 'in' | 'out', body: string, markRead?: boolean) => void;
  markWhatsAppRead: (customerId: string) => void;
  simulateIncomingWhatsApp: (customerId: string, body: string) => void;
  addCall: (input: { customerId: string; direction: 'inbound' | 'outbound'; outcome: CallRecord['outcome']; summary: string; durationMins?: number; scheduledFor?: string }) => void;
  addNote: (customerId: string, body: string, author: string) => void;
  addReminder: (input: { title: string; dueAt: string; reason: string; linkedCustomerId?: string }) => void;
  completeReminder: (customerId: string, reminderId: string) => void;
  completeStandaloneReminder: (activityId: string) => void;
  rescheduleReminder: (customerId: string, reminderId: string, dueAt: string) => void;
  addAppointment: (input: { title: string; customerId?: string; withName: string; startAt: string; durationMins: number; agenda: string; channel: Appointment['channel'] }) => void;
  updateAppointment: (customerId: string, appointmentId: string, patch: Partial<Appointment>) => void;
  updateStandaloneAppointment: (appointmentId: string, patch: Partial<Appointment>) => void;
  getAgenda: (customerId: string) => string;
  suggestSlots: (excludeCustomerId?: string) => Date[];
  detectReminders: () => { customerId: string; customerName: string; title: string; reason: string; dueAt: string }[];
  runDemoWorkflow: () => { customer: Customer; steps: DemoWorkflowStep[] };
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const uid = (p: string) => `${p}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

function buildInitialState(): StoreState {
  const customers = buildSeedCustomers();
  return {
    customers,
    properties: seedProperties,
    activity: buildSeedActivity(customers),
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StoreState>(buildInitialState);
  const [loaded, setLoaded] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoreState;
        if (parsed && Array.isArray(parsed.customers) && Array.isArray(parsed.properties)) {
          setState(parsed);
        }
      }
    } catch {
      // corrupt storage — keep seed state
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // storage full or unavailable — non-fatal in demo
      }
    }, 250);
  }, [state, loaded]);

  const pushActivity = useCallback((items: ActivityItem[], prev: StoreState): ActivityItem[] => {
    const merged = [...items, ...prev.activity];
    merged.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    return merged.slice(0, 300);
  }, []);

  const getCustomer = useCallback((id: string) => state.customers.find((c) => c.id === id), [state.customers]);
  const getProperty = useCallback((id: string) => state.properties.find((p) => p.id === id), [state.properties]);

  const addCustomer: StoreContextValue['addCustomer'] = useCallback((input) => {
    const now = new Date().toISOString();
    const customer: Customer = {
      id: uid('cust'),
      name: input.name,
      phone: input.phone,
      email: input.email,
      category: input.category,
      interestedPropertyIds: input.interestedPropertyIds,
      assignedStaff: input.assignedStaff,
      lastInteractionAt: now,
      followUpStatus: input.followUpStatus,
      enquiries: [],
      whatsapp: [],
      calls: [],
      notes: [],
      reminders: [],
      appointments: [],
      unreadWhatsApp: 0,
      createdAt: now,
    };
    setState((prev) => ({
      ...prev,
      customers: [customer, ...prev.customers],
      activity: pushActivity(
        [{ id: uid('act'), customerId: customer.id, customerName: customer.name, channel: 'Note', title: 'Customer created', detail: `${customer.name} added to the database by ${input.assignedStaff}`, createdAt: now }],
        prev
      ),
    }));
    return customer;
  }, [pushActivity]);

  const updateCustomer: StoreContextValue['updateCustomer'] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteCustomer: StoreContextValue['deleteCustomer'] = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
      activity: prev.activity.filter((a) => a.customerId !== id),
    }));
  }, []);

  const addEnquiry: StoreContextValue['addEnquiry'] = useCallback((input) => {
    const now = new Date().toISOString();
    const enquiry: Enquiry = { id: uid('enq'), channel: input.channel, message: input.message, createdAt: now, propertyId: input.propertyId };
    let result: { customer: Customer; created: boolean } | null = null;

    setState((prev) => {
      const existing = input.customerId
        ? prev.customers.find((c) => c.id === input.customerId)
        : matchCustomer(prev.customers, { phone: input.phone, email: input.email });
      const prop = input.propertyId ? prev.properties.find((p) => p.id === input.propertyId) : undefined;
      const enquiryWithProp = prop ? { ...enquiry, propertyId: prop.id } : enquiry;

      if (existing) {
        const updated: Customer = {
          ...existing,
          lastInteractionAt: now,
          followUpStatus: existing.followUpStatus === 'Closed' ? 'Needs Follow-up' : existing.followUpStatus,
          interestedPropertyIds: prop && !existing.interestedPropertyIds.includes(prop.id) ? [...existing.interestedPropertyIds, prop.id] : existing.interestedPropertyIds,
          enquiries: [enquiryWithProp, ...existing.enquiries],
        };
        result = { customer: updated, created: false };
        return {
          ...prev,
          customers: prev.customers.map((c) => (c.id === existing.id ? updated : c)),
          activity: pushActivity(
            [{ id: uid('act'), customerId: existing.id, customerName: existing.name, channel: 'Website Enquiry', title: `New ${input.channel} enquiry`, detail: input.message.slice(0, 100), createdAt: now }],
            prev
          ),
        };
      }

      const name = input.name?.trim() || 'New Enquiry';
      const phone = input.phone || '';
      const created: Customer = {
        id: uid('cust'),
        name,
        phone,
        email: input.email,
        category: 'Lead',
        interestedPropertyIds: input.propertyId ? [input.propertyId] : [],
        assignedStaff: 'Amara Okafor',
        lastInteractionAt: now,
        followUpStatus: 'Needs Follow-up',
        enquiries: [enquiryWithProp],
        whatsapp: [],
        calls: [],
        notes: [],
        reminders: [],
        appointments: [],
        unreadWhatsApp: 0,
        createdAt: now,
      };
      result = { customer: created, created: true };
      return {
        ...prev,
        customers: [created, ...prev.customers],
        activity: pushActivity(
          [{ id: uid('act'), customerId: created.id, customerName: created.name, channel: 'Website Enquiry', title: `New ${input.channel} enquiry`, detail: input.message.slice(0, 100), createdAt: now }],
          prev
        ),
      };
    });

    return result as unknown as { customer: Customer; created: boolean };
  }, [pushActivity]);

  const patchCustomer = useCallback((id: string, fn: (c: Customer) => Customer) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? fn(c) : c)),
    }));
  }, []);

  const addWhatsAppMessage: StoreContextValue['addWhatsAppMessage'] = useCallback((customerId, direction, body, markRead = false) => {
    const now = new Date().toISOString();
    const message: WhatsAppMessage = { id: uid('msg'), direction, body, timestamp: now };
    patchCustomer(customerId, (c) => ({
      ...c,
      lastInteractionAt: now,
      whatsapp: [...c.whatsapp, message],
      unreadWhatsApp: direction === 'in' && !markRead ? c.unreadWhatsApp + 1 : c.unreadWhatsApp,
    }));
    setState((prev) => ({
      ...prev,
      activity: pushActivity(
        [{ id: uid('act'), customerId, customerName: prev.customers.find((c) => c.id === customerId)?.name, channel: 'WhatsApp', title: direction === 'in' ? 'WhatsApp message received' : 'WhatsApp reply sent', detail: body.slice(0, 100), createdAt: now }],
        prev
      ),
    }));
  }, [patchCustomer, pushActivity]);

  const markWhatsAppRead: StoreContextValue['markWhatsAppRead'] = useCallback((customerId) => {
    patchCustomer(customerId, (c) => ({ ...c, unreadWhatsApp: 0 }));
  }, [patchCustomer]);

  const simulateIncomingWhatsApp: StoreContextValue['simulateIncomingWhatsApp'] = useCallback((customerId, body) => {
    addWhatsAppMessage(customerId, 'in', body);
  }, [addWhatsAppMessage]);

  const addCall: StoreContextValue['addCall'] = useCallback((input) => {
    const now = new Date().toISOString();
    const record: CallRecord = {
      id: uid('call'),
      direction: input.direction,
      outcome: input.outcome,
      summary: input.summary,
      durationMins: input.durationMins,
      createdAt: input.scheduledFor || now,
      scheduledFor: input.scheduledFor,
    };
    patchCustomer(input.customerId, (c) => ({
      ...c,
      lastInteractionAt: now,
      calls: [record, ...c.calls],
    }));
    setState((prev) => ({
      ...prev,
      activity: pushActivity(
        [{ id: uid('act'), customerId: input.customerId, customerName: prev.customers.find((c) => c.id === input.customerId)?.name, channel: 'Telephone', title: `${input.outcome} ${input.direction} call logged`, detail: input.summary.slice(0, 100), createdAt: now }],
        prev
      ),
    }));
  }, [patchCustomer, pushActivity]);

  const addNote: StoreContextValue['addNote'] = useCallback((customerId, body, author) => {
    const now = new Date().toISOString();
    const n: Note = { id: uid('note'), body, author, createdAt: now };
    patchCustomer(customerId, (c) => ({ ...c, notes: [n, ...c.notes] }));
    setState((prev) => ({
      ...prev,
      activity: pushActivity(
        [{ id: uid('act'), customerId, customerName: prev.customers.find((c) => c.id === customerId)?.name, channel: 'Note', title: `Note added by ${author}`, detail: body.slice(0, 100), createdAt: now }],
        prev
      ),
    }));
  }, [patchCustomer, pushActivity]);

  const addReminder: StoreContextValue['addReminder'] = useCallback((input) => {
    const reminder: Reminder = { id: uid('rem'), title: input.title, dueAt: input.dueAt, completed: false, reason: input.reason, linkedCustomerId: input.linkedCustomerId };
    if (input.linkedCustomerId) {
      patchCustomer(input.linkedCustomerId, (c) => ({ ...c, reminders: [reminder, ...c.reminders] }));
    }
    setState((prev) => ({
      ...prev,
      activity: pushActivity(
        [{ id: uid('act'), customerId: input.linkedCustomerId, customerName: prev.customers.find((c) => c.id === input.linkedCustomerId)?.name, channel: 'Reminder', title: `Reminder created: ${input.title}`, detail: input.reason, createdAt: new Date().toISOString() }],
        prev
      ),
    }));
  }, [patchCustomer, pushActivity]);

  const completeReminder: StoreContextValue['completeReminder'] = useCallback((customerId, reminderId) => {
    patchCustomer(customerId, (c) => ({
      ...c,
      reminders: c.reminders.map((r) => (r.id === reminderId ? { ...r, completed: true } : r)),
    }));
  }, [patchCustomer]);

  // Standalone reminders from the smart list that may not be attached to a customer yet
  const completeStandaloneReminder: StoreContextValue['completeStandaloneReminder'] = useCallback((activityId) => {
    setState((prev) => ({ ...prev, activity: prev.activity.filter((a) => a.id !== activityId) }));
  }, []);

  const rescheduleReminder: StoreContextValue['rescheduleReminder'] = useCallback((customerId, reminderId, dueAt) => {
    patchCustomer(customerId, (c) => ({
      ...c,
      reminders: c.reminders.map((r) => (r.id === reminderId ? { ...r, dueAt } : r)),
    }));
  }, [patchCustomer]);

  const addAppointment: StoreContextValue['addAppointment'] = useCallback((input) => {
    const appointment: Appointment = {
      id: uid('appt'),
      title: input.title,
      customerId: input.customerId,
      with: input.withName,
      startAt: input.startAt,
      durationMins: input.durationMins,
      agenda: input.agenda,
      status: 'Scheduled',
      channel: input.channel,
    };
    if (input.customerId) {
      patchCustomer(input.customerId, (c) => ({ ...c, appointments: [appointment, ...c.appointments] }));
    }
    setState((prev) => ({
      ...prev,
      activity: pushActivity(
        [{ id: uid('act'), customerId: input.customerId, customerName: prev.customers.find((c) => c.id === input.customerId)?.name, channel: 'Appointment', title: `Appointment scheduled: ${input.title}`, detail: `with ${input.withName}`, createdAt: new Date().toISOString() }],
        prev
      ),
    }));
  }, [patchCustomer, pushActivity]);

  const updateAppointment: StoreContextValue['updateAppointment'] = useCallback((customerId, appointmentId, patch) => {
    patchCustomer(customerId, (c) => ({
      ...c,
      appointments: c.appointments.map((a) => (a.id === appointmentId ? { ...a, ...patch } : a)),
    }));
  }, [patchCustomer]);

  const updateStandaloneAppointment: StoreContextValue['updateStandaloneAppointment'] = useCallback((appointmentId, patch) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => ({
        ...c,
        appointments: c.appointments.map((a) => (a.id === appointmentId ? { ...a, ...patch } : a)),
      })),
    }));
  }, []);

  const getAgenda: StoreContextValue['getAgenda'] = useCallback((customerId) => {
    const c = state.customers.find((x) => x.id === customerId);
    if (!c) return '';
    return generateCallAgenda(c, state.properties);
  }, [state.customers, state.properties]);

  const suggestSlots: StoreContextValue['suggestSlots'] = useCallback((excludeCustomerId) => {
    const busy = state.customers
      .filter((c) => c.id !== excludeCustomerId)
      .flatMap((c) => c.appointments.filter((a) => a.status === 'Scheduled').map((a) => new Date(a.startAt).getTime()));
    const slots: Date[] = [];
    const now = new Date();
    const cursor = new Date(now);
    cursor.setMinutes(0, 0, 0);
    cursor.setHours(cursor.getHours() + 1);
    let guard = 0;
    while (slots.length < 6 && guard < 24 * 14) {
      const hour = cursor.getHours();
      const day = cursor.getDay();
      const isWeekday = day >= 1 && day <= 5;
      const workHour = (hour >= 9 && hour < 12) || (hour >= 14 && hour < 17);
      if ((isWeekday || day === 6) && workHour) {
        const t = cursor.getTime();
        const clash = busy.some((b) => Math.abs(b - t) < 60 * 60000);
        if (!clash) slots.push(new Date(t));
      }
      cursor.setHours(cursor.getHours() + 1);
      guard++;
    }
    return slots;
  }, [state.customers]);

  const detectReminders: StoreContextValue['detectReminders'] = useCallback(() => {
    const existing = state.customers.flatMap((c) =>
      c.reminders.map((r) => ({ linkedCustomerId: c.id, title: r.title, completed: r.completed }))
    );
    return detectSmartReminders(state.customers, existing);
  }, [state.customers]);

  const runDemoWorkflow: StoreContextValue['runDemoWorkflow'] = useCallback(() => {
    const name = 'Adaeze Nwankwo';
    const phone = '+234 803 555 8842';
    const message = 'Hello, I saw your website advert for the 3-bedroom flat at Crestview Court, Gwarinpa. Please is it available and can I arrange inspection this weekend? I am relocating to Abuja next month.';

    const added = addEnquiry({
      name,
      phone,
      email: 'adaeze.nwankwo@gmail.com',
      message,
      channel: 'WhatsApp',
      propertyId: 'prop-3',
      silent: true,
    });

    const customerId = added.customer.id;
    const now = new Date().toISOString();
    const waMsg: WhatsAppMessage = { id: uid('msg'), direction: 'in', body: message, timestamp: now };
    const reminder: Reminder = {
      id: uid('rem'),
      title: 'Respond to Adaeze\u2019s Crestview Court enquiry',
      dueAt: now,
      completed: false,
      reason: 'New WhatsApp enquiry awaiting first response',
      linkedCustomerId: customerId,
    };

    setState((prev) => {
      const target = prev.customers.find((c) => c.id === customerId);
      if (!target) return prev;
      const summary = generateCustomerSummary(target, prev.properties);
      const nextAction = generateNextAction(target);
      const updated: Customer = {
        ...target,
        aiSummary: summary,
        aiNextAction: nextAction,
        followUpStatus: 'Needs Follow-up',
        lastInteractionAt: now,
        unreadWhatsApp: target.unreadWhatsApp + 1,
        reminders: [reminder, ...target.reminders.filter((r) => !r.title.startsWith('Respond to Adaeze'))],
        whatsapp: [...target.whatsapp, waMsg],
      };
      return {
        ...prev,
        customers: prev.customers.map((c) => (c.id === customerId ? updated : c)),
        activity: pushActivity(
          [{ id: uid('act'), customerId, customerName: updated.name, channel: 'Reminder', title: `Reminder created: ${reminder.title}`, detail: 'Smart reminder generated automatically', createdAt: now }],
          prev
        ),
      };
    });

    const steps: DemoWorkflowStep[] = [
      { label: 'Enquiry received', detail: 'WhatsApp enquiry about the 3-bedroom at Crestview Court, Gwarinpa.' },
      { label: 'Customer matched', detail: added.created ? 'No existing match found — a new customer record was created.' : 'Matched to an existing customer by phone number — enquiry linked to their timeline.' },
      { label: 'Property linked', detail: 'Enquiry linked to Crestview Court — Flat 3C (₦78m).' },
      { label: 'Timeline updated', detail: 'The interaction now appears on the customer profile and activity feed.' },
      { label: 'Summary generated', detail: 'AI conversation summary and recommended next action attached to the profile.' },
      { label: 'Follow-up reminder', detail: 'A smart reminder to respond was created automatically.' },
      { label: 'Draft ready', detail: 'A personalized WhatsApp reply draft is available in the profile.' },
      { label: 'Call slot suggested', detail: 'Open Schedule Call to see AI-recommended available times.' },
    ];
    return { customer: added.customer, steps };
  }, [addEnquiry, pushActivity]);

  const resetDemoData = useCallback(() => {
    const fresh = buildInitialState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      state,
      loaded,
      aiEnabled,
      setAiEnabled,
      getCustomer,
      getProperty,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      addEnquiry,
      addWhatsAppMessage,
      markWhatsAppRead,
      simulateIncomingWhatsApp,
      addCall,
      addNote,
      addReminder,
      completeReminder,
      completeStandaloneReminder,
      rescheduleReminder,
      addAppointment,
      updateAppointment,
      updateStandaloneAppointment,
      getAgenda,
      suggestSlots,
      detectReminders,
      runDemoWorkflow,
      resetDemoData,
    }),
    [state, loaded, aiEnabled, getCustomer, getProperty, addCustomer, updateCustomer, deleteCustomer, addEnquiry, addWhatsAppMessage, markWhatsAppRead, simulateIncomingWhatsApp, addCall, addNote, addReminder, completeReminder, completeStandaloneReminder, rescheduleReminder, addAppointment, updateAppointment, updateStandaloneAppointment, getAgenda, suggestSlots, detectReminders, runDemoWorkflow, resetDemoData]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Users,
  Inbox,
  BellRing,
  PhoneCall,
  MessageCircleQuestion,
  Sparkles,
  RefreshCw,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Globe,
  MessageCircle,
  Phone,
  StickyNote,
  CalendarDays,
  Zap,
  UserPlus,
  ClipboardList,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  CustomerModal,
  CallModal,
  EnquiryModal,
  ReminderModal,
  AppointmentModal,
  DraftModal,
} from '@/components/modals';
import { useStore } from '@/lib/store';
import type { Customer, Customer as CustomerType } from '@/lib/types';
import { timeAgo, formatDateTime, phonesMatch } from '@/lib/matching';
import { fallbackBriefing, runAi } from '@/lib/ai-service';

const CHANNEL_ICON: Record<string, typeof Globe> = {
  'Website Enquiry': Globe,
  WhatsApp: MessageCircle,
  Telephone: Phone,
  Note: StickyNote,
  'Follow-up': BellRing,
  Reminder: BellRing,
  Appointment: CalendarDays,
};

export default function CommandCentrePage() {
  const store = useStore();
  const { state, loaded, aiEnabled, addEnquiry, completeReminder, rescheduleReminder, updateStandaloneAppointment, detectReminders } = store;
  const { customers, properties, activity } = state;

  const [briefing, setBriefing] = useState('');
  const [briefingMode, setBriefingMode] = useState<'provider' | 'mock'>('mock');
  const [briefingBusy, setBriefingBusy] = useState(false);
  const [draftFor, setDraftFor] = useState<CustomerType | null>(null);
  const [modal, setModal] = useState<null | 'customer' | 'call' | 'enquiry' | 'reminder' | 'appointment'>(null);

  const [staffName] = useState('Amara Okafor');

  const metrics = useMemo(() => {
    const now = Date.now();
    return {
      totalCustomers: customers.length,
      newEnquiries: customers.reduce((n, c) => n + c.enquiries.filter((e) => now - new Date(e.createdAt).getTime() < 7 * 86400000).length, 0),
      pendingFollowUps: customers.filter((c) => c.followUpStatus === 'Needs Follow-up' || c.followUpStatus === 'Awaiting Response').length,
      callsScheduled: customers.reduce((n, c) => n + c.appointments.filter((a) => a.status === 'Scheduled').length, 0),
      unanswered: customers.reduce((n, c) => n + c.unreadWhatsApp, 0),
    };
  }, [customers]);

  const smartReminders = useMemo(() => (loaded ? detectReminders() : []), [detectReminders, loaded]);

  const upcoming = useMemo(() => {
    const items: { id: string; customerId?: string; title: string; withWhom: string; startAt: string; kind: 'Appointment' | 'Reminder'; reason?: string; reminderId?: string }[] = [];
    customers.forEach((c) => {
      c.appointments.filter((a) => a.status === 'Scheduled').forEach((a) =>
        items.push({ id: a.id, customerId: c.id, title: a.title, withWhom: a.with, startAt: a.startAt, kind: 'Appointment' })
      );
      c.reminders.filter((r) => !r.completed).forEach((r) =>
        items.push({ id: r.id, customerId: c.id, title: r.title, withWhom: c.name, startAt: r.dueAt, kind: 'Reminder', reason: r.reason, reminderId: r.id })
      );
    });
    items.sort((a, b) => +new Date(a.startAt) - +new Date(b.startAt));
    return items.slice(0, 8);
  }, [customers]);

  const generateBriefing = async () => {
    setBriefingBusy(true);
    const prompt = `Daily briefing for ${staffName}. ${customers.length} customers, ${metrics.pendingFollowUps} pending follow-ups, ${metrics.unanswered} unanswered WhatsApp messages, ${smartReminders.length} smart reminders detected.`;
    const result = await runAi('briefing', prompt, () => fallbackBriefing(customers, properties, staffName));
    setBriefing(result.text);
    setBriefingMode(result.mode);
    setBriefingBusy(false);
  };

  useEffect(() => {
    if (loaded && !briefing) generateBriefing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // Listen for the demo workflow event to refresh AI content
  useEffect(() => {
    const handler = () => {
      generateBriefing();
      toast.success('Demo workflow complete — a new enquiry was processed end-to-end.', {
        description: 'Open the Customer & Comms Hub and search “Adaeze Nwankwo” to inspect the resulting activity.',
      });
    };
    window.addEventListener('gtf:demo-workflow', handler);
    return () => window.removeEventListener('gtf:demo-workflow', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const suggestions = useMemo(() => {
    // Suggested next actions from top customers needing attention
    const top = [...customers]
      .filter((c) => c.unreadWhatsApp > 0 || c.followUpStatus === 'Needs Follow-up')
      .sort((a, b) => +new Date(b.lastInteractionAt) - +new Date(a.lastInteractionAt))
      .slice(0, 3);
    return top;
  }, [customers]);

  const importantEnquiries = useMemo(() => {
    const items = customers.flatMap((c) =>
      c.enquiries.map((e) => ({ c, e }))
    );
    items.sort((a, b) => +new Date(b.e.createdAt) - +new Date(a.e.createdAt));
    return items.slice(0, 3);
  }, [customers]);

  const metricCards = [
    { label: 'Total customers', value: metrics.totalCustomers, icon: Users, href: '/hub' },
    { label: 'New enquiries (7d)', value: metrics.newEnquiries, icon: Inbox, href: '/hub' },
    { label: 'Pending follow-ups', value: metrics.pendingFollowUps, icon: BellRing, href: '/hub' },
    { label: 'Calls scheduled', value: metrics.callsScheduled, icon: PhoneCall, href: '/hub' },
    { label: 'Unanswered chats', value: metrics.unanswered, icon: MessageCircleQuestion, href: '/hub' },
  ];

  const overdue = (iso: string) => new Date(iso).getTime() < Date.now();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">AI Command Centre</h1>
            <Badge variant="secondary" className="bg-primary/10 text-primary">Demo Mode</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Live operational picture for Gentrustfield Properties — fictional demonstration data, not real customer records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setModal('enquiry')}><Globe className="mr-1.5 h-3.5 w-3.5" /> Add enquiry</Button>
          <Button variant="outline" size="sm" onClick={() => setModal('call')}><Phone className="mr-1.5 h-3.5 w-3.5" /> Log call</Button>
          <Button variant="outline" size="sm" onClick={() => setModal('reminder')}><ClipboardList className="mr-1.5 h-3.5 w-3.5" /> Create reminder</Button>
          <Button size="sm" onClick={() => setModal('customer')}><UserPlus className="mr-1.5 h-3.5 w-3.5" /> Add customer</Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {metricCards.map((m) => (
          <Link key={m.label} href={m.href}>
            <Card className="transition-shadow hover:shadow-md">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                  <m.icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0">
                  {loaded ? (
                    <p className="text-xl font-semibold leading-none tracking-tight">{m.value}</p>
                  ) : (
                    <Skeleton className="h-6 w-10" />
                  )}
                  <p className="mt-1 truncate text-xs text-muted-foreground">{m.label}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* AI Assistant */}
        <Card className="border-primary/25 lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Sparkles className="h-4 w-4" />
              </span>
              Your AI Assistant
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-[10px]">{briefingMode === 'provider' && aiEnabled ? 'AI provider' : 'Mock AI engine'}</Badge>
              <Button variant="ghost" size="sm" onClick={generateBriefing} disabled={briefingBusy}>
                <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${briefingBusy ? 'animate-spin' : ''}`} /> Regenerate
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {briefingBusy && !briefing ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-4/6" />
              </div>
            ) : (
              <div className="rounded-lg border bg-muted/40 p-4 text-sm leading-relaxed whitespace-pre-line">{briefing}</div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Important customer enquiries</p>
                <div className="space-y-2">
                  {importantEnquiries.map(({ c, e }) => (
                    <div key={e.id} className="rounded-lg border p-3">
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{e.message}</p>
                      <div className="mt-2 flex gap-1.5">
                        <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={() => setDraftFor(c)}>Draft follow-up</Button>
                        <Link href={`/hub?customer=${c.id}`}><Button size="xs" variant="ghost" className="h-6 px-2 text-xs">View customer <ChevronRight className="ml-0.5 inline h-3 w-3" /></Button></Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Suggested next actions</p>
                <div className="space-y-2">
                  {suggestions.length === 0 && <p className="text-sm text-muted-foreground">Nothing urgent — all conversations are up to date.</p>}
                  {suggestions.map((c) => (
                    <div key={c.id} className="rounded-lg border p-3">
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {c.unreadWhatsApp > 0
                          ? `${c.unreadWhatsApp} unanswered WhatsApp message${c.unreadWhatsApp > 1 ? 's' : ''} — reply today while the enquiry is warm.`
                          : `Status "${c.followUpStatus}" — schedule a follow-up call.`}
                      </p>
                      <div className="mt-2 flex gap-1.5">
                        <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={() => setDraftFor(c)}>Draft follow-up</Button>
                        <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={() => setModal('appointment')}><CalendarClock className="mr-1 h-3 w-3" /> Schedule call</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming schedule */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><CalendarDays className="h-4 w-4 text-primary" /> Upcoming schedule</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setModal('appointment')}><CalendarClock className="mr-1.5 h-3.5 w-3.5" /> New</Button>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[420px] pr-2">
              {upcoming.length === 0 && <p className="text-sm text-muted-foreground">No appointments or reminders scheduled.</p>}
              <div className="space-y-2">
                {upcoming.map((item) => {
                  const isOverdue = item.kind === 'Reminder' && overdue(item.startAt);
                  return (
                    <div key={`${item.kind}-${item.id}`} className={`rounded-lg border p-3 ${isOverdue ? 'border-destructive/40 bg-destructive/5' : ''}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{item.title}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(item.startAt)}</p>
                          {item.reason && <p className="mt-1 text-xs italic text-muted-foreground">{item.reason}</p>}
                        </div>
                        <Badge variant="secondary" className="shrink-0 text-[10px]">{item.kind === 'Reminder' && isOverdue ? 'Overdue' : item.kind}</Badge>
                      </div>
                      <div className="mt-2 flex gap-1.5">
                        {item.kind === 'Reminder' && item.customerId && item.reminderId && (
                          <>
                            <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={() => { completeReminder(item.customerId!, item.reminderId!); toast.success('Reminder completed.'); }}>
                              <CheckCircle2 className="mr-1 h-3 w-3" /> Complete
                            </Button>
                            <Button size="xs" variant="ghost" className="h-6 px-2 text-xs" onClick={() => {
                              const next = new Date(Date.now() + 24 * 3600000).toISOString();
                              rescheduleReminder(item.customerId!, item.reminderId!, next);
                              toast.success('Reminder moved to tomorrow.');
                            }}>
                              Snooze 24h
                            </Button>
                          </>
                        )}
                        {item.kind === 'Appointment' && item.customerId && (
                          <>
                            <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={() => { updateStandaloneAppointment(item.id, { status: 'Completed' }); toast.success('Appointment marked completed.'); }}>
                              <CheckCircle2 className="mr-1 h-3 w-3" /> Complete
                            </Button>
                            <Button size="xs" variant="ghost" className="h-6 px-2 text-xs" onClick={() => { updateStandaloneAppointment(item.id, { status: 'Cancelled' }); toast.success('Appointment cancelled.'); }}>
                              Cancel
                            </Button>
                          </>
                        )}
                        <Link href={`/hub?customer=${item.customerId}`} className="ml-auto">
                          <Button size="xs" variant="ghost" className="h-6 px-2 text-xs">Customer</Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Smart reminders + Recent activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Zap className="h-4 w-4 text-primary" /> Smart reminders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {smartReminders.length === 0 && <p className="text-sm text-muted-foreground">No attention needed right now — smart detection is watching enquiries, follow-ups and chats.</p>}
            {smartReminders.slice(0, 5).map((r) => (
              <div key={r.customerId + r.title} className="rounded-lg border p-3">
                <p className="text-sm font-medium">{r.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{r.reason}</p>
                <div className="mt-2 flex gap-1.5">
                  <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={() => {
                    store.addReminder({ title: r.title, dueAt: r.dueAt, reason: r.reason, linkedCustomerId: r.customerId });
                    toast.success('Reminder saved to the customer record.');
                  }}>
                    Accept
                  </Button>
                  <Link href={`/hub?customer=${r.customerId}`}><Button size="xs" variant="ghost" className="h-6 px-2 text-xs">View</Button></Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[360px] pr-2">
              <div className="space-y-1">
                {activity.slice(0, 40).map((a) => {
                  const Icon = CHANNEL_ICON[a.channel] || StickyNote;
                  return (
                    <Link key={a.id} href={a.customerId ? `/hub?customer=${a.customerId}` : '/hub'} className="flex items-start gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted/60">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-medium">{a.customerName ? `${a.customerName} — ` : ''}{a.title}</p>
                          <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(a.createdAt)}</span>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">{a.detail}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      <CustomerModal open={modal === 'customer'} onOpenChange={(o) => !o && setModal(null)} />
      <CallModal open={modal === 'call'} onOpenChange={(o) => !o && setModal(null)} />
      <EnquiryModal open={modal === 'enquiry'} onOpenChange={(o) => !o && setModal(null)} />
      <ReminderModal open={modal === 'reminder'} onOpenChange={(o) => !o && setModal(null)} />
      <AppointmentModal open={modal === 'appointment'} onOpenChange={(o) => !o && setModal(null)} />
      <DraftModal open={Boolean(draftFor)} onOpenChange={(o) => !o && setDraftFor(null)} customer={draftFor} />
    </div>
  );
}

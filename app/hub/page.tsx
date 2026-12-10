'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  Search,
  ArrowUpDown,
  UserPlus,
  Pencil,
  Trash2,
  MessageCircle,
  Phone,
  Globe,
  StickyNote,
  BellRing,
  CalendarDays,
  Sparkles,
  Send,
  PanelRightClose,
  Plus,
  Copy,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  CustomerModal,
  CallModal,
  EnquiryModal,
  ReminderModal,
  AppointmentModal,
  DraftModal,
} from '@/components/modals';
import { useStore } from '@/lib/store';
import { CATEGORY_OPTIONS, FOLLOW_UP_OPTIONS, STAFF, type Customer, type CustomerCategory, type FollowUpStatus } from '@/lib/types';
import { formatNaira, formatPhoneDisplay, timeAgo, formatDateTime } from '@/lib/matching';
import { formatWhatsAppTime } from '@/lib/format';
import { fallbackNextAction, fallbackSummary, runAi } from '@/lib/ai-service';

const CHANNEL_STYLE: Record<string, { icon: typeof Globe; classes: string }> = {
  'Website Enquiry': { icon: Globe, classes: 'bg-blue-50 text-blue-700' },
  WhatsApp: { icon: MessageCircle, classes: 'bg-emerald-50 text-emerald-700' },
  Telephone: { icon: Phone, classes: 'bg-amber-50 text-amber-700' },
  Note: { icon: StickyNote, classes: 'bg-stone-100 text-stone-600' },
  'Follow-up': { icon: BellRing, classes: 'bg-rose-50 text-rose-700' },
  Reminder: { icon: BellRing, classes: 'bg-rose-50 text-rose-700' },
  Appointment: { icon: CalendarDays, classes: 'bg-violet-50 text-violet-700' },
};

const STATUS_TONE: Record<FollowUpStatus, string> = {
  'Needs Follow-up': 'bg-rose-50 text-rose-700 border-rose-200',
  'Awaiting Response': 'bg-amber-50 text-amber-700 border-amber-200',
  Nurturing: 'bg-sky-50 text-sky-700 border-sky-200',
  Closed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function HubInner() {
  const store = useStore();
  const { state, loaded } = store;
  const { customers, properties } = state;
  const searchParams = useSearchParams();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [status, setStatus] = useState<string>('all');
  const [staff, setStaff] = useState<string>('all');
  const [sortKey, setSortKey] = useState<'lastInteractionAt' | 'name'>('lastInteractionAt');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showProfile, setShowProfile] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [waDraft, setWaDraft] = useState('');

  const [aiSummary, setAiSummary] = useState('');
  const [aiNext, setAiNext] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const selected = customers.find((c) => c.id === selectedId) || null;

  useEffect(() => {
    const cid = searchParams.get('customer');
    if (cid) {
      setSelectedId(cid);
      setShowProfile(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (selected) store.markWhatsAppRead(selected.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    if (!selected) return;
    setAiSummary(selected.aiSummary || '');
    setAiNext(selected.aiNextAction || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, selected?.aiSummary, selected?.aiNextAction]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = customers.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (status !== 'all' && c.followUpStatus !== status) return false;
      if (staff !== 'all' && c.assignedStaff !== staff) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        c.interestedPropertyIds.some((pid) => (properties.find((p) => p.id === pid)?.title || '').toLowerCase().includes(q))
      );
    });
    list = [...list].sort((a, b) =>
      sortKey === 'name' ? a.name.localeCompare(b.name) : +new Date(b.lastInteractionAt) - +new Date(a.lastInteractionAt)
    );
    return list;
  }, [customers, properties, query, category, status, staff, sortKey]);

  const timeline = useMemo(() => {
    if (!selected) return [];
    type Entry = { id: string; channel: keyof typeof CHANNEL_STYLE; title: string; detail: string; at: string };
    const entries: Entry[] = [];
    selected.enquiries.forEach((e) =>
      entries.push({ id: e.id, channel: 'Website Enquiry', title: `${e.channel} enquiry received`, detail: e.message, at: e.createdAt })
    );
    selected.whatsapp.forEach((m) =>
      entries.push({ id: m.id, channel: 'WhatsApp', title: m.direction === 'in' ? 'WhatsApp — received' : 'WhatsApp — sent', detail: m.body, at: m.timestamp })
    );
    selected.calls.forEach((c) =>
      entries.push({ id: c.id, channel: 'Telephone', title: `${c.outcome} ${c.direction} call${c.durationMins ? ` · ${c.durationMins} min` : ''}`, detail: c.summary, at: c.createdAt })
    );
    selected.notes.forEach((n) =>
      entries.push({ id: n.id, channel: 'Note', title: `Internal note — ${n.author}`, detail: n.body, at: n.createdAt })
    );
    selected.reminders.forEach((r) =>
      entries.push({ id: r.id, channel: 'Reminder', title: `Reminder: ${r.title}${r.completed ? ' (completed)' : ''}`, detail: r.reason, at: r.dueAt })
    );
    selected.appointments.forEach((a) =>
      entries.push({ id: a.id, channel: 'Appointment', title: `${a.title} — ${a.status}`, detail: a.agenda, at: a.startAt })
    );
    entries.sort((a, b) => +new Date(b.at) - +new Date(a.at));
    return entries;
  }, [selected]);

  const generateSummary = async () => {
    if (!selected) return;
    setAiBusy(true);
    const prompt = `Summarize customer ${selected.name} for a property agent. Enquiries: ${selected.enquiries.map((e) => e.message).join(' | ') || 'none'}. Recent chats: ${selected.whatsapp.slice(-3).map((m) => m.body).join(' | ') || 'none'}.`;
    const result = await runAi('summary', prompt, () => fallbackSummary(selected, properties));
    setAiSummary(result.text);
    const next = await runAi('next-action', prompt, () => fallbackNextAction(selected));
    setAiNext(next.text);
    store.updateCustomer(selected.id, { aiSummary: result.text, aiNextAction: next.text });
    setAiBusy(false);
    toast.success('AI summary refreshed for this customer.');
  };

  const regenerateSummary = generateSummary;

  const sendWhatsApp = () => {
    if (!selected) return;
    if (waDraft.trim().length < 2) return toast.error('Type a message first.');
    store.addWhatsAppMessage(selected.id, 'out', waDraft.trim(), true);
    setWaDraft('');
    toast.success('Reply recorded on the conversation (Demo Mode — nothing was transmitted live).');
  };

  const addNote = () => {
    if (!selected) return;
    if (noteDraft.trim().length < 3) return toast.error('Write the note first.');
    store.addNote(selected.id, noteDraft.trim(), STAFF[0]);
    setNoteDraft('');
    toast.success('Internal note added.');
  };

  const simulateIncoming = () => {
    if (!selected) return;
    const samples = [
      'Hello, I have been reviewing the documents you sent. Can we talk tomorrow?',
      'Please what is the current service charge on the property?',
      'Good day. Is inspection still possible this Saturday?',
      'I would like to know the deposit amount to secure the unit.',
    ];
    const body = samples[Math.floor(Math.random() * samples.length)];
    store.simulateIncomingWhatsApp(selected.id, body);
    toast.info('Simulated incoming WhatsApp message received (Demo Mode).');
  };

  const confirmDelete = () => {
    if (!selected) return;
    store.deleteCustomer(selected.id);
    setSelectedId(null);
    setDeleteOpen(false);
    toast.success('Customer deleted.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Customer & Communications Hub</h1>
            <Badge variant="secondary" className="bg-primary/10 text-primary">Demo Data</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Fictional demonstration records for Gentrustfield Properties — not real customer data.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setResetOpen(true)}><RefreshCw className="mr-1.5 h-4 w-4" /> Reset Demo Data</Button>
          <Button size="sm" onClick={() => setEditOpen(true)}><UserPlus className="mr-1.5 h-4 w-4" /> Add customer</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* List */}
        <Card className={showProfile && selected ? 'lg:col-span-3' : 'lg:col-span-5'}>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-2 pb-4">
              <div className="relative min-w-[180px] flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pl-8" placeholder="Search name, phone, email, property…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {CATEGORY_OPTIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {FOLLOW_UP_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={staff} onValueChange={setStaff}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All staff</SelectItem>
                  {STAFF.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => setSortKey(sortKey === 'lastInteractionAt' ? 'name' : 'lastInteractionAt')}>
                <ArrowUpDown className="mr-1.5 h-3.5 w-3.5" /> {sortKey === 'name' ? 'Name' : 'Recent'}
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-2 pr-3 font-medium">Customer</th>
                    <th className="hidden pb-2 pr-3 font-medium md:table-cell">Category</th>
                    <th className="hidden pb-2 pr-3 font-medium lg:table-cell">Interested in</th>
                    <th className="hidden pb-2 pr-3 font-medium sm:table-cell">Staff</th>
                    <th className="pb-2 pr-3 font-medium">Last interaction</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {!loaded && (
                    <tr><td colSpan={6} className="py-4"><Skeleton className="h-8 w-full" /></td></tr>
                  )}
                  {loaded && filtered.length === 0 && (
                    <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">No customers match your filters.</td></tr>
                  )}
                  {loaded && filtered.map((c) => {
                    const prop = properties.find((p) => p.id === c.interestedPropertyIds[0]);
                    return (
                      <tr
                        key={c.id}
                        onClick={() => { setSelectedId(c.id); setShowProfile(true); }}
                        className={`cursor-pointer border-b transition-colors hover:bg-muted/50 ${selectedId === c.id ? 'bg-accent' : ''}`}
                      >
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                {c.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 truncate font-medium">
                                {c.name}
                                {c.unreadWhatsApp > 0 && (
                                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                                    {c.unreadWhatsApp}
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">{formatPhoneDisplay(c.phone)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden py-2.5 pr-3 md:table-cell"><Badge variant="secondary" className="text-[11px]">{c.category}</Badge></td>
                        <td className="hidden max-w-[200px] truncate py-2.5 pr-3 text-muted-foreground lg:table-cell">{prop ? prop.title : '—'}</td>
                        <td className="hidden py-2.5 pr-3 text-muted-foreground sm:table-cell">{c.assignedStaff}</td>
                        <td className="py-2.5 pr-3 text-muted-foreground">{timeAgo(c.lastInteractionAt)}</td>
                        <td className="py-2.5"><span className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_TONE[c.followUpStatus]}`}>{c.followUpStatus}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Profile panel */}
        {selected && showProfile && (
          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary text-sm font-semibold text-primary-foreground">
                    {selected.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-base leading-tight">{selected.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{selected.category} · {selected.assignedStaff}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowProfile(false)} aria-label="Close profile">
                <PanelRightClose className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="overview" className="space-y-4">
                <TabsList className="w-full flex-wrap h-auto">
                  <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
                  <TabsTrigger value="timeline" className="text-xs">Timeline</TabsTrigger>
                  <TabsTrigger value="whatsapp" className="text-xs gap-1">WhatsApp {selected.unreadWhatsApp > 0 && <span className="h-1.5 w-1.5 rounded-full bg-destructive" />}</TabsTrigger>
                  <TabsTrigger value="ai" className="text-xs">AI</TabsTrigger>
                </TabsList>

                {/* Overview */}
                <TabsContent value="overview" className="space-y-4">
                  <div className="rounded-lg border p-3 text-sm">
                    <div className="grid gap-1.5">
                      <p><span className="text-muted-foreground">Phone:</span> {formatPhoneDisplay(selected.phone)}</p>
                      {selected.email && <p className="break-all"><span className="text-muted-foreground">Email:</span> {selected.email}</p>}
                      <p><span className="text-muted-foreground">Follow-up status:</span> {selected.followUpStatus}</p>
                      <p><span className="text-muted-foreground">Interested in:</span> {
                        selected.interestedPropertyIds.length
                          ? selected.interestedPropertyIds.map((pid) => properties.find((p) => p.id === pid)).filter(Boolean).map((p) => `${p!.title} (${formatNaira(p!.price)})`).join(', ')
                          : '—'
                      }</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setDraftOpen(true)}><Sparkles className="mr-1.5 h-3.5 w-3.5" /> Draft follow-up</Button>
                    <Button size="sm" variant="outline" onClick={() => setAppointmentOpen(true)}><CalendarDays className="mr-1.5 h-3.5 w-3.5" /> Schedule call</Button>
                    <Button size="sm" variant="outline" onClick={() => setCallOpen(true)}><Phone className="mr-1.5 h-3.5 w-3.5" /> Log call</Button>
                    <Button size="sm" variant="outline" onClick={() => setReminderOpen(true)}><BellRing className="mr-1.5 h-3.5 w-3.5" /> Reminder</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditOpen(true)}><Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit</Button>
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}><Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete</Button>
                  </div>

                  {/* Enquiries */}
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Enquiry history</p>
                    {selected.enquiries.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No enquiries recorded.</p>
                    ) : (
                      <div className="space-y-2">
                        {selected.enquiries.map((e) => (
                          <div key={e.id} className="rounded-lg border bg-muted/30 p-3">
                            <p className="text-xs font-medium text-primary">{e.channel} · {timeAgo(e.createdAt)}</p>
                            <p className="mt-1 text-sm">{e.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Calls */}
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Telephone records</p>
                    {selected.calls.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No calls logged.</p>
                    ) : (
                      <div className="space-y-2">
                        {selected.calls.map((c) => (
                          <div key={c.id} className="flex items-start gap-2.5 rounded-lg border p-3">
                            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium">{c.outcome} · {c.direction}{c.durationMins ? ` · ${c.durationMins} min` : ''}</p>
                              <p className="text-xs text-muted-foreground">{c.summary}</p>
                              <p className="mt-0.5 text-[11px] text-muted-foreground">{timeAgo(c.createdAt)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Follow-up schedule */}
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Follow-up schedule</p>
                    {selected.reminders.filter((r) => !r.completed).length === 0 && selected.appointments.filter((a) => a.status === 'Scheduled').length === 0 ? (
                      <p className="text-sm text-muted-foreground">Nothing pending.</p>
                    ) : (
                      <div className="space-y-2">
                        {selected.appointments.filter((a) => a.status === 'Scheduled').map((a) => (
                          <div key={a.id} className="rounded-lg border border-violet-200 bg-violet-50/50 p-3">
                            <p className="text-sm font-medium">{a.title}</p>
                            <p className="text-xs text-muted-foreground">{formatDateTime(a.startAt)} · {a.channel}</p>
                          </div>
                        ))}
                        {selected.reminders.filter((r) => !r.completed).map((r) => (
                          <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg border p-3">
                            <div>
                              <p className="text-sm font-medium">{r.title}</p>
                              <p className="text-xs text-muted-foreground">Due {formatDateTime(r.dueAt)}</p>
                            </div>
                            <div className="flex gap-1.5">
                              <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={() => { store.completeReminder(selected.id, r.id); toast.success('Reminder completed.'); }}>
                                <CheckCircle2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Internal notes</p>
                    <div className="flex gap-2">
                      <Textarea rows={2} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Add an internal note…" className="min-h-0" />
                      <Button size="sm" className="self-end" onClick={addNote}><Plus className="h-4 w-4" /></Button>
                    </div>
                    <div className="mt-2 space-y-2">
                      {selected.notes.map((n) => (
                        <div key={n.id} className="rounded-lg border bg-muted/30 p-3">
                          <p className="text-sm">{n.body}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">{n.author} · {timeAgo(n.createdAt)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                {/* Timeline */}
                <TabsContent value="timeline">
                  <ScrollArea className="h-[560px] pr-2">
                    <div className="space-y-2">
                      {timeline.map((t) => {
                        const style = CHANNEL_STYLE[t.channel] || CHANNEL_STYLE.Note;
                        const Icon = style.icon;
                        return (
                          <div key={t.channel + t.id} className="flex items-start gap-3 rounded-lg border p-3">
                            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${style.classes}`}>
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <p className="text-sm font-medium">{t.title}</p>
                                <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(t.at)}</span>
                              </div>
                              <p className="mt-0.5 whitespace-pre-line text-xs text-muted-foreground">{t.detail}</p>
                            </div>
                          </div>
                        );
                      })}
                      {timeline.length === 0 && <p className="text-sm text-muted-foreground">No interactions yet.</p>}
                    </div>
                  </ScrollArea>
                </TabsContent>

                {/* WhatsApp */}
                <TabsContent value="whatsapp" className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-[10px]">Demo Mode — no live WhatsApp account</Badge>
                    <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={simulateIncoming}>
                      <RefreshCw className="mr-1 h-3 w-3" /> Simulate incoming
                    </Button>
                  </div>
                  <ScrollArea className="h-[440px] rounded-lg border bg-muted/20 p-3">
                    <div className="space-y-2">
                      {selected.whatsapp.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No WhatsApp history.</p>}
                      {selected.whatsapp.map((m) => (
                        <div key={m.id} className={`flex ${m.direction === 'in' ? 'justify-start' : 'justify-end'}`}>
                          <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.direction === 'in' ? 'bg-card border' : 'bg-primary text-primary-foreground'}`}>
                            <p className="whitespace-pre-line">{m.body}</p>
                            <p className={`mt-1 text-right text-[10px] ${m.direction === 'in' ? 'text-muted-foreground' : 'text-primary-foreground/70'}`}>
                              {formatWhatsAppTime(m.timestamp)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                  <div className="flex gap-2">
                    <Input value={waDraft} onChange={(e) => setWaDraft(e.target.value)} placeholder="Type a reply (recorded in demo data)…" onKeyDown={(e) => e.key === 'Enter' && sendWhatsApp()} />
                    <Button size="icon" onClick={sendWhatsApp} aria-label="Send"><Send className="h-4 w-4" /></Button>
                  </div>
                </TabsContent>

                {/* AI */}
                <TabsContent value="ai" className="space-y-3">
                  <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> AI customer summary</p>
                      <Button size="xs" variant="ghost" className="h-6 px-2 text-xs" onClick={regenerateSummary} disabled={aiBusy}>
                        <RefreshCw className={`mr-1 h-3 w-3 ${aiBusy ? 'animate-spin' : ''}`} /> Regenerate
                      </Button>
                    </div>
                    {aiBusy ? (
                      <Skeleton className="h-16 w-full" />
                    ) : aiSummary ? (
                      <p className="text-sm leading-relaxed">{aiSummary}</p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">No summary generated yet.</p>
                        <Button size="xs" variant="outline" className="h-6 px-2 text-xs" onClick={generateSummary}>Generate summary</Button>
                      </div>
                    )}
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> Recommended next action</p>
                    {aiBusy ? <Skeleton className="h-10 w-full" /> : <p className="text-sm leading-relaxed">{aiNext || 'Run the summary generator to get a recommendation.'}</p>}
                  </div>
                  <Button size="sm" variant="outline" className="w-full" onClick={() => setDraftOpen(true)}>
                    <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Draft a personalized follow-up
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>

      {!showProfile && selected && (
        <Button variant="outline" size="sm" onClick={() => setShowProfile(true)}>Reopen {selected.name}&apos;s profile</Button>
      )}

      {/* Modals */}
      {selected ? (
        <CustomerModal open={editOpen} onOpenChange={setEditOpen} customer={selected} />
      ) : (
        <CustomerModal open={editOpen} onOpenChange={setEditOpen} />
      )}
      <CallModal open={callOpen} onOpenChange={setCallOpen} presetCustomerId={selected?.id} />
      <AppointmentModal open={appointmentOpen} onOpenChange={setAppointmentOpen} presetCustomerId={selected?.id} />
      <ReminderModal open={reminderOpen} onOpenChange={setReminderOpen} presetCustomerId={selected?.id} />
      <DraftModal open={draftOpen} onOpenChange={setDraftOpen} customer={selected} />

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demonstration data?</AlertDialogTitle>
            <AlertDialogDescription>
              This discards every change you have made and restores the original fictional demonstration records. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my changes</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { store.resetDemoData(); setSelectedId(null); setResetOpen(false); toast.success('Demonstration data restored to its original state.'); }}>
              Reset data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selected?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the customer and all their conversations, calls, notes and reminders from the demonstration data. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep customer</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function HubPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-muted-foreground">Loading hub…</div>}>
      <HubInner />
    </Suspense>
  );
}

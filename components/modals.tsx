'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Copy, RefreshCw, CalendarClock, Globe, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/lib/store';
import {
  CATEGORY_OPTIONS,
  FOLLOW_UP_OPTIONS,
  STAFF,
  type Customer,
  type CustomerCategory,
  type FollowUpStatus,
} from '@/lib/types';
import { formatNaira } from '@/lib/matching';
import { runAi, fallbackDraft } from '@/lib/ai-service';

interface BaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/* ------------------------------ Customer modal ----------------------------- */

export function CustomerModal({
  open,
  onOpenChange,
  customer,
}: BaseProps & { customer?: Customer }) {
  const { state, addCustomer, updateCustomer } = useStore();
  const editing = Boolean(customer);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    category: 'Lead' as CustomerCategory,
    propertyId: 'none',
    assignedStaff: STAFF[0],
    followUpStatus: 'Needs Follow-up' as FollowUpStatus,
  });

  useEffect(() => {
    if (open) {
      setForm({
        name: customer?.name || '',
        phone: customer?.phone || '',
        email: customer?.email || '',
        category: customer?.category || 'Lead',
        propertyId: customer?.interestedPropertyIds[0] || 'none',
        assignedStaff: customer?.assignedStaff || STAFF[0],
        followUpStatus: customer?.followUpStatus || 'Needs Follow-up',
      });
    }
  }, [open, customer]);

  const submit = () => {
    if (form.name.trim().length < 2) return toast.error('Please enter the customer name.');
    if (form.phone.replace(/\D/g, '').length < 10) return toast.error('Please enter a valid phone number.');
    if (editing && customer) {
      updateCustomer(customer.id, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        category: form.category,
        interestedPropertyIds: form.propertyId !== 'none' ? [form.propertyId] : [],
        assignedStaff: form.assignedStaff,
        followUpStatus: form.followUpStatus,
      });
      toast.success('Customer updated.');
    } else {
      addCustomer({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        category: form.category,
        interestedPropertyIds: form.propertyId !== 'none' ? [form.propertyId] : [],
        assignedStaff: form.assignedStaff,
        followUpStatus: form.followUpStatus,
      });
      toast.success('Customer added to the database.');
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit customer' : 'Add customer'}</DialogTitle>
          <DialogDescription>
            {editing ? 'Update the customer record.' : 'New customers are matched against existing phone numbers and emails to avoid duplicates.'}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label>Full name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Adaeze Nwankwo" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0803 123 4567" />
            </div>
            <div className="grid gap-1.5">
              <Label>Email (optional)</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as CustomerCategory })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORY_OPTIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Follow-up status</Label>
              <Select value={form.followUpStatus} onValueChange={(v) => setForm({ ...form, followUpStatus: v as FollowUpStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{FOLLOW_UP_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Interested property</Label>
              <Select value={form.propertyId} onValueChange={(v) => setForm({ ...form, propertyId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific property</SelectItem>
                  {state.properties.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.title} — {formatNaira(p.price)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Assigned staff</Label>
              <Select value={form.assignedStaff} onValueChange={(v) => setForm({ ...form, assignedStaff: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STAFF.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>{editing ? 'Save changes' : 'Add customer'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------- Call modal ------------------------------- */

export function CallModal({
  open,
  onOpenChange,
  customerId,
  presetCustomerId,
}: BaseProps & { customerId?: string; presetCustomerId?: string }) {
  const { state, addCall } = useStore();
  const [cid, setCid] = useState(presetCustomerId || customerId || '');
  const [form, setForm] = useState({ direction: 'outbound' as 'inbound' | 'outbound', outcome: 'Connected' as 'Connected' | 'Missed' | 'Voicemail', summary: '', durationMins: '5' });

  useEffect(() => {
    if (open) {
      setCid(presetCustomerId || customerId || state.customers[0]?.id || '');
      setForm({ direction: 'outbound', outcome: 'Connected', summary: '', durationMins: '5' });
    }
  }, [open, presetCustomerId, customerId, state.customers]);

  const submit = () => {
    if (!cid) return toast.error('Select a customer.');
    if (form.summary.trim().length < 5) return toast.error('Add a short summary of the call.');
    addCall({
      customerId: cid,
      direction: form.direction,
      outcome: form.outcome,
      summary: form.summary.trim(),
      durationMins: form.outcome === 'Connected' ? Number(form.durationMins) || undefined : undefined,
    });
    toast.success('Call logged on the customer timeline.');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Log telephone call</DialogTitle>
          <DialogDescription>Record the outcome of a call so the whole team sees the history.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label>Customer</Label>
            <Select value={cid} onValueChange={setCid} disabled={Boolean(presetCustomerId || customerId)}>
              <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
              <SelectContent className="max-h-64">
                {state.customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} — {c.phone}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-1.5">
              <Label>Direction</Label>
              <Select value={form.direction} onValueChange={(v) => setForm({ ...form, direction: v as 'inbound' | 'outbound' })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="outbound">Outbound</SelectItem>
                  <SelectItem value="inbound">Inbound</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Outcome</Label>
              <Select value={form.outcome} onValueChange={(v) => setForm({ ...form, outcome: v as typeof form.outcome })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Connected">Connected</SelectItem>
                  <SelectItem value="Missed">Missed</SelectItem>
                  <SelectItem value="Voicemail">Voicemail</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {form.outcome === 'Connected' && (
            <div className="grid gap-1.5">
              <Label>Duration (minutes)</Label>
              <Input type="number" min="1" value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: e.target.value })} />
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>Call summary</Label>
            <Textarea rows={3} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="What was discussed and what happens next?" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>Log call</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------- Enquiry / webhook simulator ---------------------- */

export function EnquiryModal({ open, onOpenChange }: BaseProps) {
  const { state, addEnquiry } = useStore();
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '', propertyId: 'none', viaWebhook: true });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open) setForm({ name: '', phone: '', email: '', message: '', propertyId: 'none', viaWebhook: true });
  }, [open]);

  const submit = async () => {
    if (form.name.trim().length < 2) return toast.error('Enter the enquirer name.');
    if (form.phone.replace(/\D/g, '').length < 10) return toast.error('Enter a valid phone number.');
    if (form.message.trim().length < 5) return toast.error('Enter the enquiry message.');

    setSending(true);
    try {
      if (form.viaWebhook) {
        const res = await fetch('/api/webhooks/website-enquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            phone: form.phone,
            email: form.email || undefined,
            message: form.message,
            propertyId: form.propertyId !== 'none' ? form.propertyId : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          toast.error(data.message || 'Webhook rejected the enquiry payload.');
          return;
        }
      }
      const result = addEnquiry({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        message: form.message.trim(),
        channel: form.viaWebhook ? 'Website' : 'WhatsApp',
        propertyId: form.propertyId !== 'none' ? form.propertyId : undefined,
      });
      toast.success(
        result.created
          ? `New customer created from the enquiry: ${result.customer.name}`
          : `Enquiry linked to existing customer: ${result.customer.name}`
      );
      onOpenChange(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" /> Add enquiry
          </DialogTitle>
          <DialogDescription>
            Simulates a website enquiry. When “Send via test webhook” is on, the payload is first validated by
            <code className="mx-1 rounded bg-muted px-1 py-0.5 text-xs">POST /api/webhooks/website-enquiry</code>, then run through the same customer-matching workflow.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Enquirer name" />
            </div>
            <div className="grid gap-1.5">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0803 000 0000" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Email (optional)</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>Interested property</Label>
              <Select value={form.propertyId} onValueChange={(v) => setForm({ ...form, propertyId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">General enquiry</SelectItem>
                  {state.properties.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Enquiry message</Label>
            <Textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="e.g. I want to inspect the 3-bedroom flat this weekend…" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.viaWebhook}
              onChange={(e) => setForm({ ...form, viaWebhook: e.target.checked })}
              className="h-4 w-4 rounded border-input accent-[hsl(var(--primary))]"
            />
            Send via test webhook (validates the payload server-side first)
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={sending}>{sending ? 'Sending…' : 'Submit enquiry'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ Reminder modal ------------------------------ */

export function ReminderModal({ open, onOpenChange, presetCustomerId }: BaseProps & { presetCustomerId?: string }) {
  const { state, addReminder } = useStore();
  const [cid, setCid] = useState(presetCustomerId || '');
  const [form, setForm] = useState({ title: '', dueAt: '', reason: '' });

  useEffect(() => {
    if (open) {
      setCid(presetCustomerId || '');
      setForm({ title: '', dueAt: '', reason: '' });
    }
  }, [open, presetCustomerId]);

  const submit = () => {
    if (form.title.trim().length < 4) return toast.error('Give the reminder a clear title.');
    if (!form.dueAt) return toast.error('Pick a due date and time.');
    addReminder({
      title: form.title.trim(),
      dueAt: new Date(form.dueAt).toISOString(),
      reason: form.reason.trim() || 'Manually created reminder',
      linkedCustomerId: cid || undefined,
    });
    toast.success('Reminder created.');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create reminder</DialogTitle>
          <DialogDescription>Reminders appear on the Command Centre agenda until completed.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label>Link to customer (optional)</Label>
            <Select value={cid || 'none'} onValueChange={(v) => setCid(v === 'none' ? '' : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-64">
                <SelectItem value="none">No customer</SelectItem>
                {state.customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Send payment plan documents" />
          </div>
          <div className="grid gap-1.5">
            <Label>Due</Label>
            <Input type="datetime-local" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label>Reason (optional)</Label>
            <Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Why is this reminder needed?" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>Create reminder</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------- Appointment modal ----------------------------- */

export function AppointmentModal({
  open,
  onOpenChange,
  presetCustomerId,
}: BaseProps & { presetCustomerId?: string }) {
  const { state, addAppointment, suggestSlots, getAgenda } = useStore();
  const [cid, setCid] = useState(presetCustomerId || '');
  const [slot, setSlot] = useState('');
  const [channel, setChannel] = useState<'Call' | 'Office Visit' | 'Site Inspection'>('Call');
  const [title, setTitle] = useState('');

  const customer = state.customers.find((c) => c.id === cid);
  const slots = useMemo(() => (open ? suggestSlots(cid || undefined) : []), [open, cid, suggestSlots]);
  const agenda = useMemo(() => (cid ? getAgenda(cid) : ''), [cid, getAgenda]);

  useEffect(() => {
    if (open) {
      setCid(presetCustomerId || '');
      setSlot('');
      setChannel('Call');
      setTitle('');
    }
  }, [open, presetCustomerId]);

  const submit = () => {
    if (!cid) return toast.error('Select a customer.');
    if (!slot) return toast.error('Pick one of the available call slots.');
    const chosen = slots.find((s) => s.toISOString() === slot);
    if (!chosen) return;
    addAppointment({
      title: title.trim() || `Call with ${customer?.name}`,
      customerId: cid,
      withName: customer?.name || '',
      startAt: chosen.toISOString(),
      durationMins: 30,
      agenda,
      channel,
    });
    toast.success(`Appointment scheduled for ${chosen.toLocaleString('en-NG', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" /> Schedule call
          </DialogTitle>
          <DialogDescription>
            Smart scheduling checks the team&apos;s existing appointments and recommends free slots. A call agenda is generated from the enquiry.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label>Customer</Label>
            <Select value={cid} onValueChange={setCid} disabled={Boolean(presetCustomerId)}>
              <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
              <SelectContent className="max-h-64">
                {state.customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} — {c.phone}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Type</Label>
              <Select value={channel} onValueChange={(v) => setChannel(v as typeof channel)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Call">Telephone call</SelectItem>
                  <SelectItem value="Office Visit">Office visit</SelectItem>
                  <SelectItem value="Site Inspection">Site inspection</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Title (optional)</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Call with ${customer?.name?.split(' ')[0] || 'customer'}`} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Recommended slots (mock availability calendar)</Label>
            {slots.length === 0 ? (
              <p className="text-sm text-muted-foreground">No free slots in the next two weeks.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {slots.map((s) => {
                  const iso = s.toISOString();
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSlot(iso)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        slot === iso ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'
                      }`}
                    >
                      {s.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })} · {s.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          {agenda && (
            <div className="rounded-lg border bg-muted/40 p-3">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Generated call agenda
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted-foreground">{agenda}</pre>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>Confirm appointment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- Draft modal -------------------------------- */

export function DraftModal({
  open,
  onOpenChange,
  customer,
}: BaseProps & { customer: Customer | null }) {
  const { state, aiEnabled } = useStore();
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'provider' | 'mock'>('mock');
  const [busy, setBusy] = useState(false);
  const [variant, setVariant] = useState(0);

  const generate = async (v: number) => {
    if (!customer) return;
    setBusy(true);
    setVariant(v);
    const prompt = [
      `Customer: ${customer.name} (${customer.category}), phone ${customer.phone}, assigned to ${customer.assignedStaff}.`,
      customer.email ? `Email: ${customer.email}` : '',
      customer.enquiries[0] ? `Latest enquiry: "${customer.enquiries[0].message}"` : '',
      customer.whatsapp.length ? `Recent WhatsApp excerpt: "${customer.whatsapp[customer.whatsapp.length - 1].body}"` : '',
      `Follow-up status: ${customer.followUpStatus}.`,
      'Write a short personalized follow-up message (WhatsApp style) referencing their enquiry and property interest. Output only the message.',
    ].filter(Boolean).join('\n');
    const result = await runAi('follow-up-draft', prompt, () =>
      fallbackDraft(customer, state.properties, customer.assignedStaff, v)
    );
    setText(result.text);
    setMode(result.mode);
    setBusy(false);
  };

  useEffect(() => {
    if (open && customer) {
      setText('');
      generate(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customer?.id]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Draft copied to clipboard.');
    } catch {
      toast.error('Could not copy — please select the text manually.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> AI follow-up draft
          </DialogTitle>
          <DialogDescription>
            {customer ? `Personalized for ${customer.name} using their enquiry history and property interest.` : ''}{' '}
            <Badge variant="secondary" className="text-[10px]">
              {mode === 'provider' ? 'AI provider' : 'Mock AI engine'}
            </Badge>
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          {busy ? (
            <div className="flex items-center justify-center gap-2 rounded-lg border bg-muted/40 py-10 text-sm text-muted-foreground">
              <RefreshCw className="h-4 w-4 animate-spin" /> Drafting…
            </div>
          ) : (
            <Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} />
          )}
          <p className="text-xs text-muted-foreground">
            Demo Mode — drafts are generated in-app and are not sent through any live WhatsApp or email account.
            {aiEnabled ? ' AI provider toggle is ON; server keys are used when configured.' : ''}
          </p>
        </div>
        <DialogFooter className="flex flex-wrap gap-2 sm:justify-between">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => generate(variant + 1)} disabled={busy}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Regenerate
            </Button>
            <Button variant="outline" size="sm" onClick={copy} disabled={busy || !text}>
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
            </Button>
          </div>
          <Button onClick={() => onOpenChange(false)} disabled={busy}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

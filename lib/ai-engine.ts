import type { Customer, Property } from './types';
import { formatNaira } from './matching';

const pick = <T,>(arr: T[], seed: number): T => arr[Math.abs(seed) % arr.length];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

function lastInbound(customer: Customer) {
  return [...customer.whatsapp].reverse().find((m) => m.direction === 'in');
}

function primaryProperty(customer: Customer, properties: Property[]): Property | undefined {
  return properties.find((p) => customer.interestedPropertyIds.includes(p.id));
}

function topEnquiry(customer: Customer): string {
  return customer.enquiries[0]?.message || lastInbound(customer)?.body || 'their recent enquiry';
}

function hoursSince(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 3600000;
}

/* ---------------------------------- drafts --------------------------------- */

export function generateFollowUpDraft(
  customer: Customer,
  properties: Property[],
  staffName: string,
  variant = 0
): string {
  const prop = primaryProperty(customer, properties);
  const propLine = prop
    ? `${prop.title} in ${prop.location}${prop.bedrooms ? ` (${prop.bedrooms} bedroom)` : ''} priced at ${formatNaira(prop.price)}`
    : 'the properties you are considering';
  const enquiry = topEnquiry(customer);
  const h = hash(customer.id + variant);
  const openers = [
    `Good day ${customer.name.split(' ')[0]},`,
    `Hello ${customer.name.split(' ')[0]}, I hope your day is going well.`,
    `Dear ${customer.name.split(' ')[0]}, thank you again for reaching out to Gentrustfield Properties.`,
  ];
  const bridges = [
    `I am following up on your enquiry about ${enquiry.slice(0, 80)}`,
    `I wanted to come back to you regarding the question you raised — ${enquiry.slice(0, 80)}`,
    `You recently asked us about ${enquiry.slice(0, 80)}`,
  ];
  const closers = [
    `Would you be available for a brief call ${variant % 2 === 0 ? 'tomorrow afternoon' : 'this week'} so I can walk you through the next steps?`,
    `Shall I schedule a site inspection at your convenience? We still have viewing slots this week.`,
    `Kindly let me know a convenient time and I will call you to discuss the details.`,
  ];
  const statusLine =
    customer.followUpStatus === 'Awaiting Response'
      ? 'I understand you may still be reviewing your options — no pressure at all.'
      : 'Whenever you are ready, we can take things at your own pace.';

  return [
    pick(openers, h),
    '',
    `${pick(bridges, h)}. The property in focus is ${propLine}.`,
    statusLine,
    '',
    pick(closers, h + 1),
    '',
    `Warm regards,`,
    `${staffName}`,
    `Gentrustfield Properties`,
  ].join('\n');
}

/* --------------------------------- summaries -------------------------------- */

export function generateCustomerSummary(customer: Customer, properties: Property[]): string {
  const prop = primaryProperty(customer, properties);
  const parts: string[] = [];
  parts.push(`${customer.name} is a ${customer.category.toLowerCase()} handled by ${customer.assignedStaff}, last contacted ${timePhrase(hoursSince(customer.lastInteractionAt))} ago.`);
  parts.push(
    prop
      ? `Current interest: ${prop.title} (${prop.type}${prop.bedrooms ? `, ${prop.bedrooms} bedroom` : ''}) in ${prop.location} at ${formatNaira(prop.price)}.`
      : 'No specific property has been pinned to this customer yet.'
  );
  const channels: string[] = [];
  if (customer.enquiries.length) channels.push(`${customer.enquiries.length} enquiries`);
  if (customer.whatsapp.length) channels.push(`${customer.whatsapp.length} WhatsApp messages`);
  if (customer.calls.length) channels.push(`${customer.calls.length} call records`);
  if (channels.length) parts.push(`Conversation history: ${channels.join(', ')}.`);
  const outstanding = lastInbound(customer);
  if (outstanding && customer.unreadWhatsApp > 0)
    parts.push(`Outstanding question awaiting reply: "${outstanding.body.slice(0, 90)}".`);
  parts.push(`Follow-up status: ${customer.followUpStatus}.`);
  return parts.join(' ');
}

export function generateNextAction(customer: Customer): string {
  const first = customer.name.split(' ')[0];
  if (customer.unreadWhatsApp > 0)
    return `Reply to ${first}'s ${customer.unreadWhatsApp} unanswered WhatsApp message${customer.unreadWhatsApp > 1 ? 's' : ''} today — the enquiry is less than ${Math.max(1, Math.round(hoursSince(customer.lastInteractionAt)))}h old and going cold.`;
  if (customer.reminders.some((r) => !r.completed && new Date(r.dueAt) < new Date()))
    return `Complete the overdue follow-up for ${first} — a promised action has passed its due date.`;
  if (customer.appointments.some((a) => a.status === 'Scheduled'))
    return `Confirm ${first}'s upcoming appointment and send a reminder message the day before.`;
  if (customer.followUpStatus === 'Awaiting Response')
    return `Send ${first} a gentle check-in message; they have been quiet for ${Math.round(hoursSince(customer.lastInteractionAt))} hours.`;
  return `Schedule a discovery call with ${first} to qualify budget and timeline.`;
}

/* --------------------------------- briefing --------------------------------- */

export function generateDailyBriefing(
  customers: Customer[],
  properties: Property[],
  staffName: string
): string {
  const needsFollowUp = customers.filter((c) => c.followUpStatus === 'Needs Follow-up');
  const unread = customers.filter((c) => c.unreadWhatsApp > 0);
  const overdueReminders = customers.flatMap((c) =>
    c.reminders.filter((r) => !r.completed && new Date(r.dueAt) < new Date()).map((r) => ({ c, r }))
  );
  const newLeads = customers.filter((c) => hoursSince(c.createdAt) < 72);
  const lines: string[] = [];
  lines.push(`Good day ${staffName.split(' ')[0]}. Here is your operational picture for today.`);
  lines.push(
    `You are managing ${customers.length} customers. ${needsFollowUp.length} need follow-up and ${unread.length} have unanswered WhatsApp messages.`
  );
  if (newLeads.length)
    lines.push(
      `${newLeads.length} new lead${newLeads.length > 1 ? 's' : ''} arrived in the last 72 hours — ${newLeads
        .slice(0, 3)
        .map((c) => c.name)
        .join(', ')}. Fast response wins these.`
    );
  if (overdueReminders.length)
    lines.push(
      `${overdueReminders.length} reminder${overdueReminders.length > 1 ? 's are' : ' is'} overdue: ${overdueReminders
        .slice(0, 3)
        .map(({ c, r }) => `${r.title} (${c.name})`)
        .join('; ')}.`
    );
  const hottest = unread[0] || needsFollowUp[0];
  if (hottest)
    lines.push(`Priority action: ${hottest.unreadWhatsApp > 0 ? `reply to ${hottest.name} on WhatsApp` : `follow up with ${hottest.name}`} before end of day.`);
  lines.push('Suggested focus: clear overdue reminders first, then respond to fresh enquiries while they are still warm.');
  return lines.join('\n\n');
}

/* -------------------------------- call agenda -------------------------------- */

export function generateCallAgenda(customer: Customer, properties: Property[]): string {
  const prop = primaryProperty(customer, properties);
  return [
    `Call agenda — ${customer.name}`,
    `1. Welcome and confirm availability for a short conversation (2 mins).`,
    prop
      ? `2. Discuss ${prop.title} — confirm budget fit around ${formatNaira(prop.price)}.`
      : `2. Clarify the type of property and budget range they want.`,
    `3. Answer outstanding questions${customer.unreadWhatsApp > 0 ? ' including their recent WhatsApp message' : ''}.`,
    `4. Agree next step: site inspection, documents, or payment plan review.`,
    `5. Confirm preferred follow-up channel and time.`,
  ].join('\n');
}

function timePhrase(hours: number): string {
  if (hours < 1) return 'minutes';
  if (hours < 24) return `${Math.round(hours)} hours`;
  return `${Math.round(hours / 24)} days`;
}

/* ------------------------------ smart reminders ------------------------------ */

export function detectSmartReminders(
  customers: Customer[],
  existing: { linkedCustomerId?: string; title: string; completed: boolean }[]
): { customerId: string; customerName: string; title: string; reason: string; dueAt: string }[] {
  const existingKeys = new Set(existing.map((e) => `${e.linkedCustomerId}|${e.title}`));
  const out: { customerId: string; customerName: string; title: string; reason: string; dueAt: string }[] = [];
  const now = Date.now();

  customers.forEach((c) => {
    // Enquiries without any outbound response activity
    c.enquiries.forEach((e) => {
      const hasReply = c.whatsapp.some((m) => m.direction === 'out' && new Date(m.timestamp) > new Date(e.createdAt)) ||
        c.calls.some((k) => new Date(k.createdAt) > new Date(e.createdAt));
      if (!hasReply && now - new Date(e.createdAt).getTime() > 12 * 3600000) {
        const title = `Respond to ${c.name.split(' ')[0]}'s ${e.channel.toLowerCase()} enquiry`;
        if (!existingKeys.has(`${c.id}|${title}`))
          out.push({ customerId: c.id, customerName: c.name, title, reason: `Enquiry received ${timePhrase(hoursSince(e.createdAt))} ago with no recorded response`, dueAt: new Date().toISOString() });
      }
    });
    // Overdue follow-ups
    if (c.followUpStatus === 'Needs Follow-up' && hoursSince(c.lastInteractionAt) > 24 * 3) {
      const title = `Follow up with ${c.name.split(' ')[0]} — quiet for ${Math.round(hoursSince(c.lastInteractionAt) / 24)} days`;
      if (!existingKeys.has(`${c.id}|${title}`))
        out.push({ customerId: c.id, customerName: c.name, title, reason: `No interaction in ${Math.round(hoursSince(c.lastInteractionAt) / 24)} days and status is "Needs Follow-up"`, dueAt: new Date().toISOString() });
    }
    // Awaiting callbacks (missed/voicemail recently)
    c.calls.forEach((k) => {
      if ((k.outcome === 'Missed' || k.outcome === 'Voicemail') && now - new Date(k.createdAt).getTime() < 7 * 86400000) {
        const title = `Return ${c.name.split(' ')[0]}'s ${k.outcome === 'Missed' ? 'missed call' : 'voicemail'}`;
        if (!existingKeys.has(`${c.id}|${title}`))
          out.push({ customerId: c.id, customerName: c.name, title, reason: `${k.outcome} ${k.direction} call ${timePhrase(hoursSince(k.createdAt))} ago not yet returned`, dueAt: new Date().toISOString() });
      }
    });
    // Conversations requiring attention
    if (c.unreadWhatsApp > 0) {
      const title = `Reply to ${c.name.split(' ')[0]}'s WhatsApp messages`;
      if (!existingKeys.has(`${c.id}|${title}`))
        out.push({ customerId: c.id, customerName: c.name, title, reason: `${c.unreadWhatsApp} unread message${c.unreadWhatsApp > 1 ? 's' : ''} awaiting a response`, dueAt: new Date().toISOString() });
    }
  });

  return out;
}

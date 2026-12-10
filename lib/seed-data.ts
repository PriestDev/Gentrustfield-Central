import type {
  Appointment,
  CallRecord,
  Customer,
  Enquiry,
  Note,
  Property,
  Reminder,
  WhatsAppMessage,
  ActivityItem,
} from './types';

const minsAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();
const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
const inHours = (h: number) => new Date(Date.now() + h * 3600000).toISOString();
const inDays = (d: number) => new Date(Date.now() + d * 86400000).toISOString();

export const seedProperties: Property[] = [
  { id: 'prop-1', title: 'Unity Garden Estate — Plot 14', location: 'Ibeju-Lekki, Lagos', type: 'Land', bedrooms: null, price: 12500000, status: 'Available' },
  { id: 'prop-2', title: 'Royal Palm Terrace — Unit 7B', location: 'Lekki Phase 1, Lagos', type: 'Terrace', bedrooms: 4, price: 145000000, status: 'Available' },
  { id: 'prop-3', title: 'Crestview Court — Flat 3C', location: 'Gwarinpa, Abuja', type: 'Apartment', bedrooms: 3, price: 78000000, status: 'Available' },
  { id: 'prop-4', title: 'Peace Valley Estate — Plot 22', location: 'Mowe, Ogun State', type: 'Land', bedrooms: null, price: 4500000, status: 'Available' },
  { id: 'prop-5', title: 'Admiralty Court — House 5', location: 'Ajah, Lagos', type: 'Detached Duplex', bedrooms: 5, price: 210000000, status: 'Reserved' },
  { id: 'prop-6', title: 'Silver Spring Homes — Unit B2', location: 'Kubwa, Abuja', type: 'Semi-Detached Duplex', bedrooms: 4, price: 96000000, status: 'Available' },
  { id: 'prop-7', title: 'Harmony Close — House 12', location: 'Trans-Ekulu, Enugu', type: 'Bungalow', bedrooms: 3, price: 42000000, status: 'Available' },
  { id: 'prop-8', title: 'Prime Heights — Penthouse 1', location: 'Ikoyi, Lagos', type: 'Apartment', bedrooms: 3, price: 320000000, status: 'Available' },
];

function makeCustomer(partial: Partial<Customer> & { id: string; name: string; phone: string; lastInteractionAt: string; createdAt: string }): Customer {
  return {
    email: undefined,
    category: 'Lead',
    interestedPropertyIds: [],
    assignedStaff: 'Amara Okafor',
    followUpStatus: 'Needs Follow-up',
    enquiries: [],
    whatsapp: [],
    calls: [],
    notes: [],
    reminders: [],
    appointments: [],
    unreadWhatsApp: 0,
    ...partial,
  } as Customer;
}

let msgId = 0;
const msg = (direction: 'in' | 'out', body: string, at: string): WhatsAppMessage => ({
  id: `msg-${++msgId}`,
  direction,
  body,
  timestamp: at,
});

let callId = 0;
const call = (direction: 'inbound' | 'outbound', outcome: CallRecord['outcome'], summary: string, at: string, extra?: Partial<CallRecord>): CallRecord => ({
  id: `call-${++callId}`,
  direction,
  outcome,
  summary,
  createdAt: at,
  ...extra,
});

let enqId = 0;
const enquiry = (channel: Enquiry['channel'], message: string, at: string, propertyId?: string): Enquiry => ({
  id: `enq-${++enqId}`,
  channel,
  message,
  createdAt: at,
  propertyId,
});

let noteId = 0;
const note = (body: string, author: string, at: string): Note => ({ id: `note-${++noteId}`, body, author, createdAt: at });

let remId = 0;
const reminder = (title: string, dueAt: string, reason: string, completed = false, linkedCustomerId?: string): Reminder => ({
  id: `rem-${++remId}`,
  title,
  dueAt,
  completed,
  reason,
  linkedCustomerId,
});

let apptId = 0;
const appointment = (p: Partial<Appointment> & { title: string; with: string; startAt: string; agenda: string }): Appointment => ({
  id: `appt-${++apptId}`,
  customerId: undefined,
  durationMins: 30,
  status: 'Scheduled',
  channel: 'Call',
  ...p,
});

export function buildSeedCustomers(): Customer[] {
  const c: Customer[] = [
    makeCustomer({
      id: 'cust-1',
      name: 'Chidinma Okafor',
      phone: '+234 803 123 4567',
      email: 'chidinma.okafor@gmail.com',
      category: 'Prospect',
      interestedPropertyIds: ['prop-2'],
      assignedStaff: 'Amara Okafor',
      lastInteractionAt: hoursAgo(3),
      followUpStatus: 'Awaiting Response',
      createdAt: daysAgo(21),
      enquiries: [enquiry('Website', 'I am interested in the Royal Palm Terrace 4-bedroom. Please share the payment plan and when inspection can be arranged.', daysAgo(14), 'prop-2')],
      whatsapp: [
        msg('in', 'Good day, I saw the Royal Palm Terrace listing online. Is it still available?', daysAgo(6)),
        msg('out', 'Good day ma\u2019am. Yes, Unit 7B is available. Would you like to schedule a site inspection this week?', daysAgo(6)),
        msg('in', 'Yes please. Maybe Saturday morning. What documents do I need?', daysAgo(5)),
        msg('out', 'Saturday 10am works. Just come with a valid ID. I will send the gate pass.', daysAgo(5)),
      ],
      calls: [call('outbound', 'Connected', 'Confirmed Saturday 10am inspection at Royal Palm Terrace. She asked about the 6-month payment plan.', daysAgo(4), { durationMins: 6 })],
      notes: [note('Serious buyer. Prefers mortgage-style instalments over 6 months. Husband will join the inspection.', 'Amara Okafor', daysAgo(4))],
      appointments: [appointment({ title: 'Site inspection — Royal Palm Terrace', with: 'Chidinma Okafor', startAt: inDays(2), agenda: 'Walk through Unit 7B, discuss 6-month payment plan, introduce mortgage partner.', customerId: 'cust-1', channel: 'Site Inspection' })],
      reminders: [reminder('Send inspection gate pass to Chidinma', inHours(2), 'Appointment in 2 days — documents not yet sent', false, 'cust-1')],
      unreadWhatsApp: 0,
    }),
    makeCustomer({
      id: 'cust-2',
      name: 'Babatunde Adeyemi',
      phone: '0805 987 6543',
      email: 'b.adeyemi@yahoo.com',
      category: 'Investor',
      interestedPropertyIds: ['prop-1', 'prop-4'],
      assignedStaff: 'Tunde Bakare',
      lastInteractionAt: daysAgo(2),
      followUpStatus: 'Nurturing',
      createdAt: daysAgo(60),
      enquiries: [enquiry('WhatsApp', 'What are the current plot prices in Unity Garden Estate? Looking to buy 2 plots for resale.', daysAgo(30), 'prop-1')],
      whatsapp: [
        msg('in', 'Good morning. What is the current price for a plot at Unity Garden?', daysAgo(12)),
        msg('out', 'Good morning sir. Plots start at ₦12.5m and there is a 5% discount for 2 plots.', daysAgo(12)),
        msg('in', 'Noted. Let me discuss with my partner and get back to you.', daysAgo(11)),
      ],
      calls: [call('outbound', 'Connected', 'Discussed investment angle. He wants survey and C-of-O copies before committing.', daysAgo(2), { durationMins: 9 })],
      notes: [note('Repeat investor. Previously bought at Peace Valley. Always verifies documents first — send C-of-O copy.', 'Tunde Bakare', daysAgo(2))],
      reminders: [reminder('Email C-of-O and survey plan to Mr Adeyemi', inDays(1), 'Promise made during call 2 days ago', false, 'cust-2')],
      aiSummary: 'Experienced property investor comparing Unity Garden and Peace Valley plots for resale. Requires document verification before purchase. Prefers WhatsApp and brief calls.',
    }),
    makeCustomer({
      id: 'cust-3',
      name: 'Aisha Mohammed',
      phone: '+234 902 555 0142',
      email: 'aisha.mohammed@outlook.com',
      category: 'Lead',
      interestedPropertyIds: ['prop-3'],
      assignedStaff: 'Ngozi Eze',
      lastInteractionAt: hoursAgo(26),
      followUpStatus: 'Needs Follow-up',
      createdAt: daysAgo(3),
      enquiries: [enquiry('Website', 'Please I need a 3-bedroom apartment in Abuja around Gwarinpa for my family. Budget around ₦70-80 million.', hoursAgo(26), 'prop-3')],
      notes: [note('New enquiry from website form. Budget fits Crestview Court Flat 3C.', 'Ngozi Eze', hoursAgo(25))],
      unreadWhatsApp: 0,
    }),
    makeCustomer({
      id: 'cust-4',
      name: 'Emeka Obi',
      phone: '0813 445 7788',
      category: 'Prospect',
      interestedPropertyIds: ['prop-5'],
      assignedStaff: 'Amara Okafor',
      lastInteractionAt: daysAgo(5),
      followUpStatus: 'Awaiting Response',
      createdAt: daysAgo(45),
      enquiries: [enquiry('Telephone', 'Called asking whether Admiralty Court House 5 is still on offer and if the price is negotiable.', daysAgo(20), 'prop-5')],
      calls: [
        call('inbound', 'Missed', 'Missed call — no voicemail left.', daysAgo(5)),
        call('inbound', 'Connected', 'Asked if the ₦210m asking price is negotiable. Told him owner may accept ₦200m.', daysAgo(7), { durationMins: 4 }),
      ],
      notes: [note('Waiting on his bank loan approval. Follow up next week.', 'Amara Okafor', daysAgo(7))],
      reminders: [reminder('Call Emeka Obi about bank loan status', daysAgo(1), 'Follow-up overdue — promised update last week', false, 'cust-4')],
      unreadWhatsApp: 2,
      whatsapp: [
        msg('in', 'Please is the Admiralty house still available?', daysAgo(3)),
        msg('in', 'Hello? I called twice last week without answer.', hoursAgo(20)),
      ],
      aiSummary: 'High-value prospect on Admiralty Court House 5 awaiting bank loan approval. Two unanswered WhatsApp messages and a missed call — at risk of going cold.',
    }),
    makeCustomer({
      id: 'cust-5',
      name: 'Funmilayo Adebayo',
      phone: '+234 706 234 8899',
      email: 'funmi.adebayo@gmail.com',
      category: 'Client',
      interestedPropertyIds: ['prop-4'],
      assignedStaff: 'Emeka Nwosu',
      lastInteractionAt: daysAgo(1),
      followUpStatus: 'Nurturing',
      createdAt: daysAgo(120),
      enquiries: [enquiry('Walk-in', 'Walked into the Lagos office asking about affordable land in Ogun State.', daysAgo(90), 'prop-4')],
      calls: [call('outbound', 'Connected', 'Congratulated her on completing payment for Peace Valley Plot 22. Discussed documentation timeline.', daysAgo(1), { durationMins: 5 })],
      notes: [note('Full payment completed. Deed of assignment in process. Candidate for referral programme.', 'Emeka Nwosu', daysAgo(1))],
    }),
    makeCustomer({
      id: 'cust-6',
      name: 'Ibrahim Suleiman',
      phone: '0909 111 2233',
      email: 'ibrahim.suleiman@gmail.com',
      category: 'Prospect',
      interestedPropertyIds: ['prop-6'],
      assignedStaff: 'Fatima Bello',
      lastInteractionAt: daysAgo(8),
      followUpStatus: 'Needs Follow-up',
      createdAt: daysAgo(15),
      enquiries: [enquiry('Website', 'Interested in Silver Spring Homes B2. Do you accept instalment payment over 12 months?', daysAgo(15), 'prop-6')],
      calls: [call('outbound', 'Voicemail', 'Called to discuss 12-month instalment option. No answer.', daysAgo(8))],
      reminders: [reminder('Retry call to Ibrahim Suleiman', daysAgo(4), 'First call went to voicemail, no contact in 8 days', false, 'cust-6')],
    }),
    makeCustomer({
      id: 'cust-7',
      name: 'Ngozi Umeh',
      phone: '+234 815 776 3311',
      email: 'ngozi.umeh@gmail.com',
      category: 'Lead',
      interestedPropertyIds: ['prop-7'],
      assignedStaff: 'Ngozi Eze',
      lastInteractionAt: hoursAgo(9),
      followUpStatus: 'Needs Follow-up',
      createdAt: daysAgo(1),
      enquiries: [enquiry('WhatsApp', 'Good evening. Please how much is the 3-bedroom bungalow at Trans-Ekulu? I am based in Enugu.', hoursAgo(9), 'prop-7')],
      whatsapp: [msg('in', 'Good evening. Please how much is the bungalow at Trans-Ekulu and is the title clean?', hoursAgo(9))],
      unreadWhatsApp: 1,
    }),
    makeCustomer({
      id: 'cust-8',
      name: 'Olumide Fasoro',
      phone: '0705 300 1122',
      email: 'olumide.fasoro@company.com.ng',
      category: 'Investor',
      interestedPropertyIds: ['prop-8'],
      assignedStaff: 'Amara Okafor',
      lastInteractionAt: daysAgo(3),
      followUpStatus: 'Awaiting Response',
      createdAt: daysAgo(75),
      enquiries: [enquiry('Telephone', 'Called about the Prime Heights penthouse for corporate use. Requested a private viewing.', daysAgo(10), 'prop-8')],
      calls: [call('inbound', 'Connected', 'Wants a private viewing of Prime Heights Penthouse 1 for corporate guest house use. Asked for FSI plan.', daysAgo(3), { durationMins: 7 })],
      notes: [note('Corporate buyer via Fasoro Consult. Send floor plan and service charge breakdown.', 'Amara Okafor', daysAgo(3))],
      reminders: [reminder('Send Prime Heights floor plan to Mr Fasoro', inHours(5), 'Documents promised during Wednesday call', false, 'cust-8')],
    }),
    makeCustomer({
      id: 'cust-9',
      name: 'Halima Bala',
      phone: '+234 806 909 4455',
      category: 'Lead',
      interestedPropertyIds: ['prop-3'],
      assignedStaff: 'Ngozi Eze',
      lastInteractionAt: daysAgo(6),
      followUpStatus: 'Needs Follow-up',
      createdAt: daysAgo(6),
      enquiries: [enquiry('Website', 'Is Crestview Court still selling? I want to inspect this weekend.', daysAgo(6), 'prop-3')],
      unreadWhatsApp: 0,
    }),
    makeCustomer({
      id: 'cust-10',
      name: 'Segun Araromi',
      phone: '0817 654 0921',
      email: 'segun.araromi@gmail.com',
      category: 'Past Client',
      interestedPropertyIds: ['prop-1'],
      assignedStaff: 'Tunde Bakare',
      lastInteractionAt: daysAgo(30),
      followUpStatus: 'Nurturing',
      createdAt: daysAgo(300),
      calls: [call('outbound', 'Connected', 'Check-in call. He is happy with his Unity Garden plot and asked about buying a second one.', daysAgo(30), { durationMins: 8 })],
      notes: [note('Past client, fully paid. Interested in a second plot — warm referral source.', 'Tunde Bakare', daysAgo(30))],
    }),
    makeCustomer({
      id: 'cust-11',
      name: 'Chioma Eze',
      phone: '+234 908 222 6677',
      email: 'chioma.eze@gmail.com',
      category: 'Prospect',
      interestedPropertyIds: ['prop-2', 'prop-8'],
      assignedStaff: 'Amara Okafor',
      lastInteractionAt: hoursAgo(40),
      followUpStatus: 'Awaiting Response',
      createdAt: daysAgo(25),
      enquiries: [enquiry('WhatsApp', 'Between Royal Palm Terrace and Prime Heights, which one has better rental yield?', hoursAgo(40), 'prop-8')],
      whatsapp: [
        msg('in', 'Which one has better rental yield between Royal Palm and Prime Heights?', hoursAgo(40)),
        msg('out', 'Prime Heights averages 6.5% annual yield, Royal Palm around 5%. Happy to share a comparison sheet.', hoursAgo(39)),
        msg('in', 'Yes please send it.', hoursAgo(38)),
      ],
      unreadWhatsApp: 0,
      reminders: [reminder('Send rental yield comparison to Chioma', hoursAgo(10), 'She is waiting for the comparison sheet sent via WhatsApp', true, 'cust-11')],
      aiSummary: 'Comparing Royal Palm Terrace and Prime Heights as rental investments. Yield-focused, data-driven buyer. Comparison sheet has been sent; awaiting her reaction.',
    }),
    makeCustomer({
      id: 'cust-12',
      name: 'Musa Danjuma',
      phone: '0802 447 0099',
      category: 'Lead',
      interestedPropertyIds: ['prop-4'],
      assignedStaff: 'Fatima Bello',
      lastInteractionAt: daysAgo(12),
      followUpStatus: 'Needs Follow-up',
      createdAt: daysAgo(12),
      enquiries: [enquiry('Telephone', 'Called asking for the cheapest estate you have with payment spread over 24 months.', daysAgo(12), 'prop-4')],
      reminders: [reminder('Call Musa Danjuma with Peace Valley 24-month plan', daysAgo(6), 'Enquiry unanswered for 6 days', false, 'cust-12')],
    }),
  ];
  return c;
}

export function buildSeedActivity(customers: Customer[]): ActivityItem[] {
  const items: ActivityItem[] = [];
  customers.forEach((c) => {
    c.enquiries.forEach((e) =>
      items.push({ id: `${c.id}-enq-${e.id}`, customerId: c.id, customerName: c.name, channel: 'Website Enquiry', title: `New ${e.channel} enquiry`, detail: e.message.slice(0, 90) + (e.message.length > 90 ? '…' : ''), createdAt: e.createdAt })
    );
    const lastWa = c.whatsapp[c.whatsapp.length - 1];
    if (lastWa)
      items.push({ id: `${c.id}-wa-${lastWa.id}`, customerId: c.id, customerName: c.name, channel: 'WhatsApp', title: lastWa.direction === 'in' ? 'WhatsApp message received' : 'WhatsApp reply sent', detail: lastWa.body.slice(0, 90) + (lastWa.body.length > 90 ? '…' : ''), createdAt: lastWa.timestamp });
    c.calls.forEach((callRec) =>
      items.push({ id: `${c.id}-call-${callRec.id}`, customerId: c.id, customerName: c.name, channel: 'Telephone', title: `${callRec.outcome} ${callRec.direction} call`, detail: callRec.summary, createdAt: callRec.createdAt })
    );
    c.notes.forEach((n) =>
      items.push({ id: `${c.id}-note-${n.id}`, customerId: c.id, customerName: c.name, channel: 'Note', title: `Note added by ${n.author}`, detail: n.body, createdAt: n.createdAt })
    );
    c.appointments.forEach((a) =>
      items.push({ id: `${c.id}-appt-${a.id}`, customerId: c.id, customerName: c.name, channel: 'Appointment', title: `Appointment: ${a.title}`, detail: `with ${a.with}`, createdAt: a.startAt })
    );
  });
  items.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  return items;
}

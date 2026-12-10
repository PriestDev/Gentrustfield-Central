import { NextRequest, NextResponse } from 'next/server';

/**
 * Test webhook for website enquiries.
 *
 * The webhook performs server-side responsibilities: input validation and a
 * structured response. Customer matching / duplicate prevention / enquiry
 * creation run through the same shared logic in lib/matching.ts, which the
 * browser demo applies to its local demonstration data. A real deployment
 * would persist this to a database instead of returning the normalized
 * payload to the caller.
 */

interface WebhookPayload {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  message?: unknown;
  propertyId?: unknown;
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: NextRequest) {
  let payload: WebhookPayload;
  try {
    payload = (await req.json()) as WebhookPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'INVALID_JSON', message: 'Request body must be valid JSON.' },
      { status: 400 }
    );
  }

  const name = asString(payload.name);
  const phone = asString(payload.phone);
  const email = asString(payload.email);
  const message = asString(payload.message);
  const propertyId = asString(payload.propertyId);

  const errors: { field: string; message: string }[] = [];
  if (!name || name.length < 2) errors.push({ field: 'name', message: 'Customer name is required (min 2 characters).' });
  if (!isValidPhone(phone)) errors.push({ field: 'phone', message: 'A valid phone number is required.' });
  if (email && !isValidEmail(email)) errors.push({ field: 'email', message: 'Email address is not valid.' });
  if (!message || message.length < 5) errors.push({ field: 'message', message: 'Enquiry message is required (min 5 characters).' });

  if (errors.length) {
    return NextResponse.json(
      { ok: false, error: 'VALIDATION_ERROR', errors, message: 'One or more fields failed validation.' },
      { status: 422 }
    );
  }

  // Normalize the contact details exactly as the app does when matching
  const normalized = {
    name,
    phone,
    email: email || undefined,
    message,
    propertyId: propertyId || undefined,
    receivedAt: new Date().toISOString(),
    source: 'website-contact-form',
  };

  return NextResponse.json(
    {
      ok: true,
      message: 'Enquiry accepted. The demo workspace will match or create the customer when you import it.',
      data: normalized,
    },
    { status: 201 }
  );
}

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      webhook: 'website-enquiry',
      method: 'POST',
      accepts: { name: 'string (required)', phone: 'string (required)', email: 'string (optional)', message: 'string (required)', propertyId: 'string (optional)' },
    },
    { status: 200 }
  );
}

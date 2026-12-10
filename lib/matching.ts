import type { Customer } from './types';

/**
 * Normalizes Nigerian and international phone numbers to a canonical
 * +234... format for matching. Returns a digits-only canonical form.
 */
export function normalizePhone(raw: string): string {
  if (!raw) return '';
  let digits = raw.replace(/[^\d+]/g, '');
  const plus = digits.startsWith('+');
  digits = digits.replace(/\+/g, '');

  if (plus && digits.startsWith('234')) {
    return '+234' + digits.slice(3);
  }
  if (digits.startsWith('234') && digits.length >= 12) {
    return '+234' + digits.slice(3);
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return '+234' + digits.slice(1);
  }
  // Local trunk numbers without leading 0 (e.g. 8031234567)
  if (digits.length === 10 && /^[789]/.test(digits)) {
    return '+234' + digits;
  }
  return plus ? '+' + digits : digits;
}

export function phonesMatch(a: string, b: string): boolean {
  const na = normalizePhone(a);
  const nb = normalizePhone(b);
  return na.length > 0 && na === nb;
}

export function normalizeEmail(raw?: string): string {
  return (raw || '').trim().toLowerCase();
}

export function emailsMatch(a?: string, b?: string): boolean {
  const na = normalizeEmail(a);
  const nb = normalizeEmail(b);
  return na.length > 0 && na === nb;
}

export function formatPhoneDisplay(raw: string): string {
  const n = normalizePhone(raw);
  if (n.startsWith('+234') && n.length === 14) {
    return `+234 ${n.slice(4, 7)} ${n.slice(7, 10)} ${n.slice(10)}`;
  }
  return raw;
}

/**
 * Finds an existing customer matching by phone or email, avoiding duplicates.
 */
export function matchCustomer(
  customers: Customer[],
  opts: { phone?: string; email?: string; excludeId?: string }
): Customer | undefined {
  return customers.find((c) => {
    if (c.id === opts.excludeId) return false;
    if (opts.phone && phonesMatch(c.phone, opts.phone)) return true;
    if (opts.email && emailsMatch(c.email, opts.email)) return true;
    return false;
  });
}

export function formatNaira(amount: number): string {
  if (amount >= 1_000_000_000) return `₦${(amount / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}bn`;
  if (amount >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(0)}m`;
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

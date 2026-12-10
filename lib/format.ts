export function formatWhatsAppTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) {
    return `Yesterday ${d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }) +
    ' ' + d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
}

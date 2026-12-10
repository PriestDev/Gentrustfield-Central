'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Building2,
  LayoutDashboard,
  Users,
  Zap,
  MessageCircle,
  Phone,
  Globe,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/lib/store';

const NAV = [
  { href: '/', label: 'AI Command Centre', icon: LayoutDashboard },
  { href: '/hub', label: 'Customer & Comms Hub', icon: Users },
];

const INTEGRATIONS = [
  { icon: MessageCircle, label: 'WhatsApp Business', status: 'Demo Mode' },
  { icon: Phone, label: 'Telephone Integration', status: 'Demo Mode' },
  { icon: Globe, label: 'Website Enquiries', status: 'Test Webhook' },
  { icon: Sparkles, label: 'AI Assistant', status: 'Active' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { runDemoWorkflow, state, loaded, aiEnabled, setAiEnabled } = useStore();
  const [busy, setBusy] = useState(false);
  const unread = state.customers.reduce((n, c) => n + c.unreadWhatsApp, 0);

  const onDemo = () => {
    setBusy(true);
    try {
      runDemoWorkflow();
      window.dispatchEvent(new CustomEvent('gtf:demo-workflow'));
    } finally {
      setTimeout(() => setBusy(false), 600);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-card lg:w-64 max-lg:hidden">
        <div className="flex items-center gap-2.5 border-b px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight">Gentrustfield</p>
            <p className="text-xs text-muted-foreground">Central · CRM Ops</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <item.icon className={cn('h-4 w-4', active && 'text-primary')} />
                {item.label}
                {item.href === '/hub' && unread > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-destructive-foreground">
                    {unread}
                  </span>
                )}
              </Link>
            );
          })}

          <div className="pt-6">
            <Button className="w-full gap-2" onClick={onDemo} disabled={!loaded || busy}>
              <Zap className="h-4 w-4" />
              {busy ? 'Running demo…' : 'Try Demo Workflow'}
            </Button>
            <p className="mt-2 px-1 text-[11px] leading-snug text-muted-foreground">
              Simulates a WhatsApp enquiry end-to-end: matching, timeline, AI summary, reminder and draft.
            </p>
          </div>
        </nav>

        <div className="border-t px-3 py-4">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Integration status
          </p>
          <ul className="space-y-1.5">
            {INTEGRATIONS.map((i) => (
              <li key={i.label} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs">
                <i.icon className="h-3.5 w-3.5 text-primary" />
                <span className="truncate text-foreground/90">{i.label}</span>
                <Badge
                  variant="secondary"
                  className={cn(
                    'ml-auto shrink-0 text-[10px] px-1.5 py-0',
                    i.status === 'Active' && 'bg-primary/10 text-primary'
                  )}
                >
                  {i.status}
                </Badge>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className={cn('h-4 w-4', aiEnabled ? 'text-primary' : 'text-muted-foreground')} />
              <span className="text-xs font-medium">AI Provider</span>
            </div>
            <button
              onClick={() => setAiEnabled(!aiEnabled)}
              className={cn(
                'text-[11px] font-semibold rounded-full px-2 py-0.5 transition-colors',
                aiEnabled ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
              )}
            >
              {aiEnabled ? 'Configured' : 'Mock AI'}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold">Gentrustfield Central</span>
        </div>
        <Button size="sm" className="gap-1.5" onClick={onDemo} disabled={!loaded || busy}>
          <Zap className="h-3.5 w-3.5" />
          Demo
        </Button>
      </div>

      {/* Main */}
      <main className="flex-1 pt-14 lg:pt-0 lg:pl-64">
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t bg-card lg:hidden">
        {NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium',
                active ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.href === '/hub' ? 'Customers' : 'Command Centre'}
            </Link>
          );
        })}
      </nav>
      <div className="h-14 lg:hidden" />
    </div>
  );
}

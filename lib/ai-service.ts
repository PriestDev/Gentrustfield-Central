'use client';

import { generateCustomerSummary, generateDailyBriefing, generateFollowUpDraft, generateNextAction } from './ai-engine';
import type { Customer, Property } from './types';

export type AiTask = 'follow-up-draft' | 'summary' | 'briefing' | 'next-action' | 'call-agenda';

/**
 * Client-side AI service. Calls the server proxy at /api/ai (which keeps
 * provider API keys server-side). If no provider is configured or the call
 * fails, it falls back to the local contextual mock AI engine, producing
 * output derived from the customer's actual data.
 */
export async function runAi(
  task: AiTask,
  prompt: string,
  fallback: () => string
): Promise<{ text: string; mode: 'provider' | 'mock' }> {
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, prompt }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.ok && typeof data.text === 'string' && data.text.trim()) {
        return { text: data.text.trim(), mode: 'provider' };
      }
    }
  } catch {
    // network unavailable — use mock engine
  }
  return { text: fallback(), mode: 'mock' };
}

export function fallbackDraft(customer: Customer, properties: Property[], staff: string, variant = 0): string {
  return generateFollowUpDraft(customer, properties, staff, variant);
}

export function fallbackSummary(customer: Customer, properties: Property[]): string {
  return generateCustomerSummary(customer, properties);
}

export function fallbackNextAction(customer: Customer): string {
  return generateNextAction(customer);
}

export function fallbackBriefing(customers: Customer[], properties: Property[], staff: string): string {
  return generateDailyBriefing(customers, properties, staff);
}

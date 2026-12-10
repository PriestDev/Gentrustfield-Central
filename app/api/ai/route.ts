import { NextRequest, NextResponse } from 'next/server';

/**
 * Server-side AI proxy. Keeps any configured provider API key on the server.
 * Supported providers via env vars:
 *   OPENAI_API_KEY  — https://api.openai.com/v1/chat/completions
 *   ANTHROPIC_API_KEY — https://api.anthropic.com/v1/messages
 * If none is configured, requests are answered with { ok: false, mode: 'mock' }
 * and the client falls back to the local contextual mock AI engine in
 * lib/ai-engine.ts, so all AI features stay usable without paid API access.
 */

export async function POST(req: NextRequest) {
  let body: { task?: string; prompt?: string };
  try {
    body = (await req.json()) as { task?: string; prompt?: string };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const { task, prompt } = body;
  if (!task || !prompt) {
    return NextResponse.json({ ok: false, error: 'task and prompt are required' }, { status: 400 });
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  try {
    if (openaiKey) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: `You are the AI assistant for Gentrustfield Properties, a Nigerian real estate company. Task: ${task}. Reply in natural, professional, conversational English suitable for WhatsApp or email.` },
            { role: 'user', content: prompt },
          ],
          max_tokens: 600,
          temperature: 0.7,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text === 'string' && text.trim()) {
          return NextResponse.json({ ok: true, mode: 'openai', text: text.trim() });
        }
      }
    }

    if (anthropicKey) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-20241022',
          max_tokens: 600,
          messages: [
            { role: 'user', content: `You are the AI assistant for Gentrustfield Properties, a Nigerian real estate company. Task: ${task}. Reply in natural, professional, conversational English suitable for WhatsApp or email.\n\n${prompt}` },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.content?.[0]?.text;
        if (typeof text === 'string' && text.trim()) {
          return NextResponse.json({ ok: true, mode: 'anthropic', text: text.trim() });
        }
      }
    }
  } catch {
    // fall through to mock mode
  }

  return NextResponse.json({
    ok: false,
    mode: 'mock',
    message: 'No AI provider configured or the provider failed. The client will use the built-in mock AI engine.',
  });
}

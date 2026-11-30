import { NextResponse } from 'next/server';
import { z } from 'zod';
import { parseVoiceListingAsync } from '@/lib/ai';

const voiceSchema = z.object({
  text: z.string().max(1000),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = voiceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Text content is required' }, { status: 400 });
    }

    const result = await parseVoiceListingAsync(parsed.data.text);
    return NextResponse.json(result);
  } catch (err) {
    console.error('API voice-parse error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { analyzeCropImage } from '@/lib/ai';

const analyzeSchema = z.object({
  fileName: z.string().max(260).optional().default(''),
  imageBase64: z.string().max(8_000_000).optional().default(''),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = analyzeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid analyze payload' }, { status: 400 });
    }

    const { fileName, imageBase64 } = parsed.data;
    if (!fileName && !imageBase64) {
      return NextResponse.json({ error: 'File name or imageBase64 is required' }, { status: 400 });
    }

    const result = await analyzeCropImage({ fileName, imageBase64 });
    return NextResponse.json(result);
  } catch (err) {
    console.error('API analyze error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

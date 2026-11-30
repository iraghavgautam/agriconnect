import { NextResponse } from 'next/server';
import { z } from 'zod';
import { predictFairPrice } from '@/lib/ai';

const predictQuerySchema = z.object({
  crop: z.string().trim().min(1).max(60),
  district: z.string().trim().min(1).max(60),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = predictQuerySchema.safeParse({
      crop: searchParams.get('crop') ?? '',
      district: searchParams.get('district') ?? '',
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Crop name and district parameters are required' },
        { status: 400 }
      );
    }

    const prediction = await predictFairPrice(parsed.data.crop, parsed.data.district);
    return NextResponse.json(prediction);
  } catch (err) {
    console.error('API predict error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

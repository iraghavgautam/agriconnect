import { NextResponse } from 'next/server';
import { z } from 'zod';

const otpSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/),
  otp: z.string().length(6),
});

export async function POST(request: Request) {
  const isDemoOtpAllowed =
    process.env.DEMO_OTP_ENABLED === 'true' || process.env.NODE_ENV !== 'production';

  if (!isDemoOtpAllowed) {
    return NextResponse.json(
      { error: 'Demo OTP is disabled in production. Configure an SMS provider.' },
      { status: 503 }
    );
  }

  const raw = await request.json().catch(() => null);
  const parsed = otpSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid 10-digit phone and 6-digit OTP required.' }, { status: 400 });
  }

  const expectedOtp = process.env.DEMO_OTP_CODE || '123456';
  if (parsed.data.otp !== expectedOtp) {
    return NextResponse.json({ error: 'Invalid OTP code.' }, { status: 401 });
  }

  return NextResponse.json({ verified: true });
}

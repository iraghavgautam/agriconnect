import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { setSessionCookie } from '@/lib/auth';

const loginSchema = z.object({
  phone: z.union([z.string(), z.number()]).transform((v) => String(v).replace(/\D/g, '')),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    if (!raw || raw.phone === undefined || raw.phone === null || String(raw.phone).trim() === '') {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    const cleanPhone = parsed.data.phone;
    if (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { phone: cleanPhone },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Phone number not registered. Please sign up first!' },
        { status: 404 }
      );
    }

    await setSessionCookie(user.id, user.role as 'FARMER' | 'BUYER');

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        district: user.district,
        state: user.state,
        verified: user.verified,
      },
    });
  } catch (err) {
    console.error('Login API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

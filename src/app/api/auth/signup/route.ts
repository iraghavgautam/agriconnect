import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { setSessionCookie } from '@/lib/auth';

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Please enter a valid name (2-80 characters).').max(80, 'Please enter a valid name (2-80 characters).'),
  phone: z.union([z.string(), z.number()]).transform((v) => String(v).replace(/\D/g, '')),
  role: z.enum(['FARMER', 'BUYER']),
  district: z.string().trim().min(1, 'Please enter valid district and state names.').max(50),
  state: z.string().trim().min(1, 'Please enter valid district and state names.').max(50),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    if (!raw || !raw.name || !raw.phone || !raw.role || !raw.district || !raw.state) {
      return NextResponse.json(
        { error: 'All registration fields are required.' },
        { status: 400 }
      );
    }

    if (raw.role !== 'FARMER' && raw.role !== 'BUYER') {
      return NextResponse.json({ error: 'Invalid user role selected.' }, { status: 400 });
    }

    const parsed = signupSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration fields.' },
        { status: 400 }
      );
    }

    const { name: cleanName, phone: cleanPhone, role, district: cleanDistrict, state: cleanState } = parsed.data;

    if (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }

    // Check if the phone number already exists
    const existingUser = await prisma.user.findUnique({
      where: { phone: cleanPhone },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'This phone number is already registered. Please log in.' },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name: cleanName,
        phone: cleanPhone,
        role,
        district: cleanDistrict,
        state: cleanState,
        verified: true,
      },
    });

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
    console.error('Signup API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

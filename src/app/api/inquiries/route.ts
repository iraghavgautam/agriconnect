import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';

const createInquirySchema = z.object({
  listingId: z.string().min(1),
  message: z.string().trim().min(1, 'Message cannot be empty').max(1000),
});

const patchInquirySchema = z.object({
  inquiryId: z.string().min(1),
  status: z.enum(['PENDING', 'CONTACTED', 'COMPLETED']),
});

// GET: Fetch inquiries scoped to the authenticated user's role
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const where =
      session.role === 'FARMER'
        ? { listing: { farmerId: session.userId } }
        : { buyerId: session.userId };

    const inquiries = await prisma.inquiry.findMany({
      where,
      include: {
        buyer: {
          select: {
            name: true,
            phone: true,
            district: true,
            state: true,
          },
        },
        listing: {
          select: {
            id: true,
            cropName: true,
            quantity: true,
            unit: true,
            askingPricePerUnit: true,
            status: true,
            farmer: {
              select: {
                name: true,
                phone: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ inquiries });
  } catch (err) {
    console.error('Fetch inquiries API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST: Create a new inquiry (Authenticated BUYER only)
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (session.role !== 'BUYER') {
      return NextResponse.json(
        { error: 'Valid registered buyer account required to send inquiries.' },
        { status: 403 }
      );
    }

    const raw = await request.json().catch(() => null);
    const parsed = createInquirySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Missing required inquiry fields' }, { status: 400 });
    }

    const { listingId, message } = parsed.data;

    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        listingId,
        buyerId: session.userId,
        message,
        status: 'PENDING',
      },
    });

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (err) {
    console.error('Create inquiry API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PATCH: Update inquiry status (Authenticated Owner FARMER only)
export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (session.role !== 'FARMER') {
      return NextResponse.json({ error: 'Only listing farmers can update inquiry status' }, { status: 403 });
    }

    const raw = await request.json().catch(() => null);
    const parsed = patchInquirySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'inquiryId and valid status (PENDING, CONTACTED, COMPLETED) are required' }, { status: 400 });
    }

    const { inquiryId, status } = parsed.data;
    const existing = await prisma.inquiry.findUnique({
      where: { id: inquiryId },
      include: { listing: { select: { farmerId: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    if (existing.listing.farmerId !== session.userId) {
      return NextResponse.json({ error: 'Unauthorized to update this inquiry' }, { status: 403 });
    }

    const updated = await prisma.inquiry.update({
      where: { id: inquiryId },
      data: { status },
    });

    return NextResponse.json({ inquiry: updated });
  } catch (err) {
    console.error('Update inquiry API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

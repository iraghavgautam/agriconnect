import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';

const patchListingSchema = z.object({
  status: z.enum(['ACTIVE', 'PENDING', 'SOLD']).optional(),
  askingPricePerUnit: z.coerce.number().positive().optional(),
  quantity: z.coerce.number().positive().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        farmer: {
          select: {
            id: true,
            name: true,
            phone: true,
            district: true,
            state: true,
            verified: true,
          },
        },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    return NextResponse.json({ listing });
  } catch (err) {
    console.error('Fetch single listing API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PATCH: Update listing status or parameters (Authenticated Owner Farmer only)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await prisma.listing.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    if (session.role !== 'FARMER' || existing.farmerId !== session.userId) {
      return NextResponse.json({ error: 'Unauthorized to modify this listing' }, { status: 403 });
    }

    const raw = await request.json().catch(() => null);
    if (!raw) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const parsed = patchListingSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update parameters' },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
    if (parsed.data.askingPricePerUnit !== undefined) updateData.askingPricePerUnit = parsed.data.askingPricePerUnit;
    if (parsed.data.quantity !== undefined) updateData.quantity = parsed.data.quantity;

    const updated = await prisma.listing.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ listing: updated });
  } catch (err) {
    console.error('Update listing API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE: Remove a listing (Authenticated Owner Farmer only)
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await prisma.listing.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    if (session.role !== 'FARMER' || existing.farmerId !== session.userId) {
      return NextResponse.json({ error: 'Unauthorized to delete this listing' }, { status: 403 });
    }

    await prisma.listing.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'Listing removed successfully' });
  } catch (err) {
    console.error('Delete listing API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

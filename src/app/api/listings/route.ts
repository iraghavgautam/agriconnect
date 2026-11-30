import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';

const createListingSchema = z.object({
  cropName: z.string().trim().min(1).max(60),
  quantity: z.coerce.number().positive(),
  unit: z.enum(['kg', 'quintals', 'tons', 'bags']),
  askingPricePerUnit: z.coerce.number().positive(),
  qualityGrade: z.enum(['A', 'B', 'C']).optional().default('A'),
  qualityConfidence: z.coerce.number().min(0).max(100).optional().default(95.0),
  marketPriceLow: z.coerce.number().min(0).optional().default(0),
  marketPriceHigh: z.coerce.number().min(0).optional().default(0),
  imageUrls: z.string().max(1000).optional(),
});

// GET: Fetch all active listings, supporting filters & optional pagination
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const farmerId = searchParams.get('farmerId');
    const cropName = searchParams.get('cropName');
    const district = searchParams.get('district');
    const grade = searchParams.get('grade');
    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');

    const where: Record<string, unknown> = {
      status: 'ACTIVE',
    };

    if (farmerId) {
      where.farmerId = farmerId;
      delete where.status;
    }
    if (cropName && cropName !== 'All') {
      where.cropName = cropName;
    }
    if (district && district !== 'All') {
      where.farmer = { district };
    }
    if (grade && grade !== 'All') {
      where.qualityGrade = grade;
    }

    const page = pageParam ? Math.max(1, parseInt(pageParam, 10) || 1) : null;
    const limit = limitParam ? Math.min(50, Math.max(1, parseInt(limitParam, 10) || 20)) : 50;

    const listings = await prisma.listing.findMany({
      where,
      include: {
        farmer: {
          select: {
            name: true,
            phone: true,
            district: true,
            state: true,
            verified: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      ...(page ? { skip: (page - 1) * limit, take: limit } : { take: limit }),
    });

    return NextResponse.json({ listings });
  } catch (err) {
    console.error('Fetch listings API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST: Create a new listing (Authenticated FARMER only)
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (session.role !== 'FARMER') {
      return NextResponse.json({ error: 'Valid registered farmer account required to create listings.' }, { status: 403 });
    }

    const raw = await request.json().catch(() => null);
    if (!raw) {
      return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
    }

    const parsed = createListingSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Missing or invalid required listing fields (positive quantity and price required).' },
        { status: 400 }
      );
    }

    const farmer = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!farmer || farmer.role !== 'FARMER') {
      return NextResponse.json({ error: 'Valid registered farmer account required to create listings.' }, { status: 403 });
    }

    const data = parsed.data;
    const listing = await prisma.listing.create({
      data: {
        farmerId: session.userId,
        cropName: data.cropName,
        quantity: data.quantity,
        unit: data.unit,
        askingPricePerUnit: data.askingPricePerUnit,
        qualityGrade: data.qualityGrade,
        qualityConfidence: data.qualityConfidence,
        marketPriceLow: data.marketPriceLow,
        marketPriceHigh: data.marketPriceHigh,
        status: 'ACTIVE',
        imageUrls: data.imageUrls || '/images/mock-placeholder.jpg',
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    console.error('Create listing API error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

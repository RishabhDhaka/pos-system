import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { sessionId, sku } = await req.json();
    
    if (!sessionId || !sku) {
      return NextResponse.json({ error: 'Missing sessionId or sku' }, { status: 400 });
    }

    const scan = await prisma.remoteScan.create({
      data: { sessionId, sku },
    });

    return NextResponse.json({ success: true, scan });
  } catch (error) {
    console.error('Error logging remote scan:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });
    }

    const scans = await prisma.remoteScan.findMany({
      where: { sessionId, processed: false },
      orderBy: { createdAt: 'asc' }
    });

    if (scans.length > 0) {
      await prisma.remoteScan.updateMany({
        where: { id: { in: scans.map(s => s.id) } },
        data: { processed: true }
      });
    }

    return NextResponse.json({ scans });
  } catch (error) {
    console.error('Error fetching remote scans:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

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

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const wholesalers = await prisma.wholesaler.findMany({
      orderBy: { name: 'asc' }
    });
    return NextResponse.json(wholesalers);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch wholesalers' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, contact } = body;
    const wholesaler = await prisma.wholesaler.create({
      data: { name, contact }
    });
    return NextResponse.json(wholesaler, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create wholesaler' }, { status: 500 });
  }
}

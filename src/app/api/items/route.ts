import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const items = await prisma.item.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(items);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, sku, stock, costPrice, sellingPrice, expiryDate } = body;
    
    // Convert to float/int to be safe
    const item = await prisma.item.create({
      data: { 
        name, 
        sku: sku || undefined, 
        stock: parseInt(stock) || 0, 
        costPrice: parseFloat(costPrice) || 0.0, 
        sellingPrice: parseFloat(sellingPrice) || 0.0,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined
      }
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Create item error:', error);
    return NextResponse.json({ error: 'Failed to create item' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const clearOnly = searchParams.get('clear') === 'true';

    await prisma.$transaction([
      prisma.saleItem.deleteMany(),
      prisma.sale.deleteMany(),
      prisma.purchaseItem.deleteMany(),
      prisma.purchase.deleteMany(),
      prisma.wholesaler.deleteMany(),
      prisma.item.deleteMany(),
    ]);

    if (!clearOnly) {
      // Restore to default - seeded items
      await prisma.item.createMany({
        data: [
          { name: 'Premium Espresso Beans', sku: 'COF-101', stock: 50, costPrice: 8.0, sellingPrice: 15.0 },
          { name: 'Oat Milk 1L', sku: 'MILK-202', stock: 100, costPrice: 2.0, sellingPrice: 4.5 },
          { name: 'Ceramic Mug', sku: 'MUG-303', stock: 20, costPrice: 5.0, sellingPrice: 12.0 },
          { name: 'Matcha Powder', sku: 'MAT-404', stock: 30, costPrice: 10.0, sellingPrice: 20.0 },
        ]
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Reset DB error:', error);
    return NextResponse.json({ error: 'Failed to reset database' }, { status: 500 });
  }
}

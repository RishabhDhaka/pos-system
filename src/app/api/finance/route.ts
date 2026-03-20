import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const salesAggregation = await prisma.sale.aggregate({
      _sum: { totalAmount: true }
    });
    const purchasesAggregation = await prisma.purchase.aggregate({
      _sum: { totalAmount: true }
    });

    const totalRevenue = salesAggregation._sum.totalAmount || 0;
    const totalPurchases = purchasesAggregation._sum.totalAmount || 0;

    return NextResponse.json({
      totalRevenue,
      totalPurchases,
      grossProfit: totalRevenue - totalPurchases
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to compute finance stats' }, { status: 500 });
  }
}

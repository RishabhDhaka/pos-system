import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const sales = await prisma.sale.findMany({
      include: { items: { include: { item: true } } },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(sales);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch sales' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { items, totalAmount, customerId, pointsRedeemed = 0 } = body; 

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No items in sale' }, { status: 400 });
    }

    const sale = await prisma.$transaction(async (tx: any) => {
      const parsedTotal = parseFloat(totalAmount) || 0;
      let finalTotal = parsedTotal;

      // Handle Point Redemption First
      let validRedemption = 0;
      if (customerId && pointsRedeemed > 0) {
        const cust = await tx.customer.findUnique({ where: { id: customerId } });
        if (cust && cust.points >= pointsRedeemed) {
           validRedemption = pointsRedeemed;
           finalTotal = Math.max(0, parsedTotal - validRedemption);
           await tx.customer.update({
             where: { id: customerId },
             data: { points: { decrement: validRedemption } }
           });
        }
      }
      
      const newSale = await tx.sale.create({
        data: {
          totalAmount: finalTotal,
          customerId: customerId || null,
          items: {
            create: items.map((i: any) => ({
              itemId: i.itemId,
              quantity: parseInt(i.quantity),
              priceAtSale: parseFloat(i.priceAtSale)
            }))
          }
        }
      });

      for (const i of items) {
        await tx.item.update({
          where: { id: i.itemId },
          data: { stock: { decrement: parseInt(i.quantity) } }
        });
      }

      if (customerId) {
        const earnedPoints = finalTotal / 10000; 
        if (earnedPoints > 0) {
          await tx.customer.update({
            where: { id: customerId },
            data: { points: { increment: earnedPoints } }
          });
        }
      }

      return newSale;
    });

    return NextResponse.json(sale, { status: 201 });
  } catch (error) {
    console.error('Create sale error:', error);
    return NextResponse.json({ error: 'Failed to log sale' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const wholesalerId = searchParams.get('wholesalerId');
    
    const purchases = await prisma.purchase.findMany({
      where: wholesalerId ? { wholesalerId } : undefined,
      include: { wholesaler: true, items: { include: { item: true } } },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(purchases);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch purchases' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { wholesalerId, totalAmount, items } = body; 

    const purchase = await prisma.$transaction(async (tx: any) => {
      const resolvedItems: any[] = [];
      
      // Auto-resolve or create products on the fly
      for (const i of items) {
        let actualItemId = i.itemId;
        
        if (!actualItemId && i.productName) {
          const existing = await tx.item.findFirst({ where: { name: i.productName } });
          if (existing) {
            actualItemId = existing.id;
          } else {
            const baseSku = i.productName.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X') || 'ITM';
            const uniqueNum = Math.floor(10000 + Math.random() * 90000);
            const generatedSku = `${baseSku}-${uniqueNum}`;

            const newItem = await tx.item.create({
              data: {
                name: i.productName,
                sku: generatedSku,
                costPrice: parseFloat(i.costAtPurchase) || 0,
                sellingPrice: 0,
                stock: 0,
                expiryDate: i.expiryDate ? new Date(i.expiryDate) : null
              }
            });
            actualItemId = newItem.id;
          }
        }

        if (!actualItemId) throw new Error('Product resolution failed');

        resolvedItems.push({
          itemId: actualItemId,
          quantity: parseInt(i.quantity) || 1,
          costAtPurchase: parseFloat(i.costAtPurchase) || 0,
          batchNumber: i.batchNumber || null,
          returnPolicy: i.returnPolicy || null,
          expiryDate: i.expiryDate ? new Date(i.expiryDate) : null
        });
      }

      const newPurchase = await tx.purchase.create({
        data: {
          wholesalerId,
          totalAmount: parseFloat(totalAmount) || 0,
          items: {
            create: resolvedItems
          }
        }
      });

      for (const resItem of resolvedItems) {
        await tx.item.update({
          where: { id: resItem.itemId },
          data: { stock: { increment: resItem.quantity } }
        });
      }

      return newPurchase;
    });

    return NextResponse.json(purchase, { status: 201 });
  } catch (error: any) {
    console.error('Purchase logging error:', error);
    return NextResponse.json({ error: error.message || 'Failed to log purchase', stack: error.stack }, { status: 500 });
  }
}

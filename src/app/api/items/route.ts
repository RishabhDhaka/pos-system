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
    let { name, sku, stock, costPrice, sellingPrice, expiryDate } = body;
    
    // Auto-resolve product name from barcode APIs if name === sku
    if (sku && name === sku) {
      try {
        const upcRes = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${sku}`, {
          headers: { 'Accept': 'application/json' },
          cache: 'no-store'
        });
        const upcData = await upcRes.json();
        
        if (upcData && upcData.code === "OK" && upcData.items && upcData.items.length > 0) {
          name = upcData.items[0].title;
        } else {
          // Fallback to OpenFoodFacts
          const offRes = await fetch(`https://world.openfoodfacts.net/api/v2/product/${sku}?fields=product_name`, {
            cache: 'no-store'
          });
          const offData = await offRes.json();
          if (offData && offData.status === 1 && offData.product && offData.product.product_name) {
            name = offData.product.product_name;
          }
        }
      } catch (err) {
        console.warn("Backend API lookup failed:", err);
      }
      
      // STRICT ENFORCEMENT: If both APIs failed to resolve a real name, DO NOT pollute the inventory.
      if (name === sku) {
        return NextResponse.json(
          { error: `Unrecognized Barcode: ${sku}. The global database could not find a product name for this item. Please add it manually to your inventory.` }, 
          { status: 404 }
        );
      }
    }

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

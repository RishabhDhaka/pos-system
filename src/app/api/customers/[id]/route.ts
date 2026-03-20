import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const body = await req.json();
    const { name, phone, email, points } = body;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = {};
    if (name !== undefined) data.name = name;
    if (phone !== undefined) data.phone = phone;
    if (email !== undefined) data.email = email || null;
    if (points !== undefined) data.points = parseFloat(points) || 0;

    const updated = await prisma.customer.update({
       where: { id: params.id },
       data
    });
    
    return NextResponse.json({ success: true, customer: updated });
  } catch (error) {
    console.error('Update customer error:', error);
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 });
  }
}

export async function DELETE(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    
    // Check if customer has sales. If so, disconnect them or delete. 
    // Usually, we shouldn't delete sales when deleting a customer, just mark customerId null.
    await prisma.sale.updateMany({
      where: { customerId: params.id },
      data: { customerId: null }
    });

    await prisma.customer.delete({ where: { id: params.id } });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete customer error:', error);
    return NextResponse.json({ error: 'Failed to delete customer' }, { status: 500 });
  }
}

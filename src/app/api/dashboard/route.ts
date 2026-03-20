import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const items = await prisma.item.findMany();
    
    let topItem = null;
    let maxSold = 0;
    let expiredCount = 0;
    let unsoldCount = 0;

    const now = new Date();
    const oneHundredDaysAgo = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000);

    const allSaleItems = await prisma.saleItem.findMany({ include: { sale: true } });
    const latestSalePerItem: Record<string, Date> = {};
    const totalSoldPerItem: Record<string, number> = {};
    const revenuePerItem: Record<string, number> = {};

    for (const si of allSaleItems) {
      const saleDate = new Date(si.sale.createdAt);
      
      if (!latestSalePerItem[si.itemId] || saleDate > latestSalePerItem[si.itemId]) {
        latestSalePerItem[si.itemId] = saleDate;
      }

      totalSoldPerItem[si.itemId] = (totalSoldPerItem[si.itemId] || 0) + si.quantity;
      revenuePerItem[si.itemId] = (revenuePerItem[si.itemId] || 0) + (si.quantity * si.priceAtSale);
    }

    // Build product sales data for bar chart
    const productSalesData: { name: string; unitsSold: number; revenue: number }[] = [];

    for (const item of items) {
      const sold = totalSoldPerItem[item.id] || 0;
      if (sold > maxSold) {
        maxSold = sold;
        topItem = { name: item.name, quantity: maxSold };
      }

      if (item.expiryDate && new Date(item.expiryDate) < now) {
        expiredCount++;
      }

      const latestSale = latestSalePerItem[item.id];
      if (latestSale) {
        if (latestSale < oneHundredDaysAgo) {
          unsoldCount++;
        }
      } else {
        if (new Date(item.createdAt) < oneHundredDaysAgo) {
          unsoldCount++;
        }
      }

      // Only include items that have been sold
      if (sold > 0) {
        productSalesData.push({
          name: item.name.length > 18 ? item.name.substring(0, 16) + '…' : item.name,
          unitsSold: sold,
          revenue: revenuePerItem[item.id] || 0
        });
      }
    }

    // Sort by revenue descending, top 10
    productSalesData.sort((a, b) => b.revenue - a.revenue);
    const topProducts = productSalesData.slice(0, 10);

    // ── Customer Onboarding & Purchase Power ──
    const customers = await prisma.customer.findMany({ include: { sales: true } });
    const allSales = await prisma.sale.findMany({ include: { customer: true } });

    // Helper: get week start (Monday) for a date
    const getWeekStart = (d: Date) => {
      const dt = new Date(d);
      const day = dt.getDay();
      const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
      dt.setDate(diff);
      dt.setHours(0, 0, 0, 0);
      return dt;
    };

    // Weekly (last 4 weeks)
    const weeklyData: { period: string; count: number; revenue: number }[] = [];
    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(weekStart.getDate() - (i * 7));
      const ws = getWeekStart(weekStart);
      const we = new Date(ws);
      we.setDate(we.getDate() + 7);

      const custCount = customers.filter(c => {
        const cd = new Date(c.createdAt);
        return cd >= ws && cd < we;
      }).length;

      const weekRevenue = allSales
        .filter(s => {
          const sd = new Date(s.createdAt);
          return sd >= ws && sd < we && s.customerId;
        })
        .reduce((sum, s) => sum + s.totalAmount, 0);

      const label = `${ws.getDate()}/${ws.getMonth() + 1}`;
      weeklyData.push({ period: `Wk ${label}`, count: custCount, revenue: weekRevenue });
    }

    // Monthly (last 6 months)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData: { period: string; count: number; revenue: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);

      const custCount = customers.filter(c => {
        const cd = new Date(c.createdAt);
        return cd.getMonth() === d.getMonth() && cd.getFullYear() === d.getFullYear();
      }).length;

      const monthRevenue = allSales
        .filter(s => {
          const sd = new Date(s.createdAt);
          return sd >= d && sd <= monthEnd && s.customerId;
        })
        .reduce((sum, s) => sum + s.totalAmount, 0);

      monthlyData.push({ period: `${monthNames[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`, count: custCount, revenue: monthRevenue });
    }

    // Quarterly (last 4 quarters)
    const quarterlyData: { period: string; count: number; revenue: number }[] = [];
    const currentQuarter = Math.floor(now.getMonth() / 3);
    for (let i = 3; i >= 0; i--) {
      const qIdx = currentQuarter - i;
      let year = now.getFullYear();
      let q = qIdx;
      if (q < 0) { q += 4; year--; }
      const qStart = new Date(year, q * 3, 1);
      const qEnd = new Date(year, q * 3 + 3, 0, 23, 59, 59, 999);

      const custCount = customers.filter(c => {
        const cd = new Date(c.createdAt);
        return cd >= qStart && cd <= qEnd;
      }).length;

      const qRevenue = allSales
        .filter(s => {
          const sd = new Date(s.createdAt);
          return sd >= qStart && sd <= qEnd && s.customerId;
        })
        .reduce((sum, s) => sum + s.totalAmount, 0);

      quarterlyData.push({ period: `Q${q + 1} '${String(year).slice(2)}`, count: custCount, revenue: qRevenue });
    }

    // Customer Purchase Power
    const customerPurchasePower = customers
      .map(c => {
        const custSales = allSales.filter(s => s.customerId === c.id);
        const totalSpent = custSales.reduce((sum, s) => sum + s.totalAmount, 0);
        const totalOrders = custSales.length;
        return {
          name: c.name,
          phone: c.phone,
          totalSpent,
          totalOrders,
          avgOrderValue: totalOrders > 0 ? totalSpent / totalOrders : 0
        };
      })
      .filter(c => c.totalOrders > 0)
      .sort((a, b) => b.totalSpent - a.totalSpent);

    return NextResponse.json({
      topItem: topItem || { name: 'None Yet', quantity: 0 },
      unsoldCount,
      expiredCount,
      productSalesData: topProducts,
      customerOnboarding: {
        weekly: weeklyData,
        monthly: monthlyData,
        quarterly: quarterlyData
      },
      customerPurchasePower
    });
  } catch (error) {
    console.error('Dashboard Error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard metrics' }, { status: 500 });
  }
}

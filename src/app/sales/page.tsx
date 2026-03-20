'use client';

import { useState, useEffect } from 'react';
import { FileText, Package } from 'lucide-react';

export default function SalesHistoryView() {
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSales();
  }, []);

  const fetchSales = async () => {
    try {
      const res = await fetch('/api/sales');
      const data = await res.json();
      setSales(data);
    } catch (error) {
      console.error('Failed to fetch sales', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate aggregated product sales from the fetched transactions
  const productAggregates: Record<string, { name: string, sold: number, stock: number }> = {};
  sales.forEach(sale => {
    if (sale.items) {
      sale.items.forEach((si: any) => {
        if (!productAggregates[si.itemId]) {
          productAggregates[si.itemId] = {
            name: si.item?.name || 'Deleted Product',
            sold: 0,
            stock: si.item?.stock || 0
          };
        }
        productAggregates[si.itemId].sold += si.quantity;
      });
    }
  });

  return (
    <div className="fade-in" style={{ paddingBottom: '2rem' }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ margin: 0, fontSize: '2.25rem', letterSpacing: '-0.025em', color: 'var(--text-primary)' }}>Sales History</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Review past POS transactions and track individual product sales volume.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 2fr) minmax(300px, 1fr)', gap: '2rem' }}>
        {/* Transaction History Section */}
        <div className="card glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
            <FileText size={20} color="var(--accent-primary)" strokeWidth={3} />
            Recent Transactions
          </h2>
          {loading ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>Loading transactions...</div>
          ) : sales.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem', border: '2px dashed var(--border-light)', borderRadius: 'var(--radius-lg)' }}>
              No sales have been recorded yet. Complete a checkout in the Point of Sale to see records here.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', maxHeight: '600px', paddingRight: '0.5rem' }}>
              {sales.map((sale: any) => (
                <div key={sale.id} style={{ border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: '1rem', backgroundColor: 'var(--bg-primary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.75rem', marginBottom: '0.75rem' }}>
                    <div>
                      <span style={{ fontWeight: 'bold' }}>Transaction #{sale.id.slice(0,8)}</span>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginLeft: '1rem' }}>{new Date(sale.createdAt).toLocaleString()}</span>
                    </div>
                    <div style={{ fontWeight: 'bold', color: 'var(--success)' }}>
                      ₹{sale.totalAmount.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    {sale.items && sale.items.map((si: any) => (
                      <div key={si.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                        <span>{si.quantity}x {si.item?.name || 'Deleted Product'}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>₹{(si.quantity * si.priceAtSale).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Aggregate Products Sold Section */}
        <div className="card glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
            <Package size={20} color="var(--accent-primary)" strokeWidth={3} />
            Units Sold vs Remaining
          </h2>
          
          {loading ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>Gathering product data...</div>
          ) : Object.keys(productAggregates).length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--radius-lg)' }}>
              No product sales data available.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', maxHeight: '600px', paddingRight: '0.5rem' }}>
              {Object.values(productAggregates).sort((a,b)=>b.sold - a.sold).map((agg, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', borderLeft: '4px solid var(--accent-primary)' }}>
                  <h4 style={{ margin: 0, fontWeight: 600, color: 'var(--text-primary)' }}>{agg.name}</h4>
                  <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.875rem', textAlign: 'right' }}>
                    <div>
                      <div style={{ color: 'var(--text-secondary)' }}>Total Sold</div>
                      <div style={{ fontWeight: 'bold', color: 'var(--accent-primary)', fontSize: '1rem' }}>{agg.sold}</div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-secondary)' }}>Stock Left</div>
                      <div style={{ fontWeight: 'bold', color: agg.stock < 10 ? 'var(--danger)' : 'var(--success)', fontSize: '1rem' }}>{agg.stock}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

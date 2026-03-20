'use client';

import { useState, useEffect } from 'react';

export default function FinanceView() {
  const [stats, setStats] = useState({ revenue: 0, cost: 0, profit: 0 });
  const [sales, setSales] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/finance').then(r => r.json()).then(data => {
      setStats({
        revenue: data.totalRevenue || 0,
        cost: data.totalPurchases || 0,
        profit: data.grossProfit || 0
      });
    });

    fetch('/api/sales').then(r => r.json()).then(data => setSales(data.slice(0, 10)));
    fetch('/api/purchases').then(r => r.json()).then(data => setPurchases(data.slice(0, 10)));
  }, []);

  return (
    <div className="fade-in">
      <h1 style={{ marginBottom: '2rem' }}>Financial Overview</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        <div className="card glass-panel" style={{ borderLeft: '4px solid var(--accent-primary)' }}>
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>Total Revenue (Sales)</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>₹{stats.revenue.toFixed(2)}</p>
        </div>
        <div className="card glass-panel" style={{ borderLeft: '4px solid var(--warning)' }}>
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>Total COGS (Wholesale)</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>₹{stats.cost.toFixed(2)}</p>
        </div>
        <div className="card glass-panel" style={{ borderLeft: '4px solid var(--success)' }}>
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>Gross Profit</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)' }}>₹{stats.profit.toFixed(2)}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) minmax(300px, 1fr)', gap: '2rem' }}>
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Recent Sales</h2>
          {sales.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No recent sales.</p>
          ) : (
            <ul style={{ listStyle: 'none' }}>
              {sales.map(s => (
                <li key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid var(--border-light)' }}>
                  <div>
                    <div style={{ fontWeight: '500' }}>Sale #{s.id.slice(0,8)}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{new Date(s.createdAt).toLocaleString()}</div>
                  </div>
                  <div style={{ fontWeight: 'bold', color: 'var(--success)' }}>+₹{s.totalAmount.toFixed(2)}</div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Recent Purchases</h2>
          {purchases.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No recent purchases.</p>
          ) : (
             <ul style={{ listStyle: 'none' }}>
              {purchases.map(p => (
                <li key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid var(--border-light)' }}>
                  <div>
                    <div style={{ fontWeight: '500' }}>Purchase #{p.id.slice(0,8)}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{new Date(p.createdAt).toLocaleString()}</div>
                  </div>
                  <div style={{ fontWeight: 'bold', color: 'var(--danger)' }}>-₹{p.totalAmount.toFixed(2)}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

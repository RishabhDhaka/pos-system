'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { DollarSign, PackageOpen, AlertTriangle, RefreshCw, Trash2, TrendingUp, Archive, Users, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmModal from '@/components/ConfirmModal';

type OnboardingPeriod = 'weekly' | 'monthly' | 'quarterly';

const ChartLoading = ({ message }: { message: string }) => (
  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', border: '2px dashed var(--border-light)', borderRadius: 'var(--radius-lg)' }}>
    {message}
  </div>
);

const RevenueTimeline = dynamic(
  () => import('@/components/DashboardCharts').then(mod => mod.RevenueTimeline),
  { ssr: false, loading: () => <ChartLoading message="Loading revenue chart..." /> }
);

const ProductSalesPerformance = dynamic(
  () => import('@/components/DashboardCharts').then(mod => mod.ProductSalesPerformance),
  { ssr: false, loading: () => <ChartLoading message="Loading product chart..." /> }
);

const CustomerOnboardingChart = dynamic(
  () => import('@/components/DashboardCharts').then(mod => mod.CustomerOnboardingChart),
  { ssr: false, loading: () => <ChartLoading message="Loading customer chart..." /> }
);

export default function Dashboard() {
  const [metrics, setMetrics] = useState({ topItemName: 'Loading...', topItemQty: 0, unsoldCount: 0, expiredCount: 0 });
  const [items, setItems] = useState([]);
  const [sales, setSales] = useState([]);
  const [isResetting, setIsResetting] = useState(false);
  const [confirmState, setConfirmState] = useState<{isOpen: boolean, actionType: 'WIPE' | 'RESTORE' | 'DELETE_ITEM', config: any}>({ isOpen: false, actionType: 'WIPE', config: null });

  // New chart states
  const [productSalesData, setProductSalesData] = useState<any[]>([]);
  const [customerOnboarding, setCustomerOnboarding] = useState<{weekly: any[], monthly: any[], quarterly: any[]}>({ weekly: [], monthly: [], quarterly: [] });
  const [customerPurchasePower, setCustomerPurchasePower] = useState<any[]>([]);
  const [onboardingTab, setOnboardingTab] = useState<OnboardingPeriod>('monthly');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = () => {
    fetch('/api/dashboard').then(r => r.json()).then(data => {
      setMetrics({
        topItemName: data.topItem?.name || 'None',
        topItemQty: data.topItem?.quantity || 0,
        unsoldCount: data.unsoldCount || 0,
        expiredCount: data.expiredCount || 0
      });
      setProductSalesData(data.productSalesData || []);
      setCustomerOnboarding(data.customerOnboarding || { weekly: [], monthly: [], quarterly: [] });
      setCustomerPurchasePower(data.customerPurchasePower || []);
    }).catch(err => console.error(err));

    fetch('/api/items').then(r => r.json()).then(data => {
      setItems(data);
    }).catch(err => console.error(err));

    fetch('/api/sales').then(r => r.json()).then(data => {
      const chartData: any[] = [];
      const grouped = data.reduce((acc: any, sale: any) => {
        const date = new Date(sale.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' });
        acc[date] = (acc[date] || 0) + sale.totalAmount;
        return acc;
      }, {});
      for (const [date, amount] of Object.entries(grouped)) {
        chartData.push({ date, amount });
      }
      setSales(chartData.reverse() as never[]);
    }).catch(err => console.error(err));
  };

  const handleResetTrigger = (clearOnly: boolean) => {
    setConfirmState({
      isOpen: true,
      actionType: clearOnly ? 'WIPE' : 'RESTORE',
      config: null
    });
  };

  const executeReset = async () => {
    const clearOnly = confirmState.actionType === 'WIPE';
    setConfirmState({ isOpen: false, actionType: 'WIPE', config: null });
    setIsResetting(true);

    try {
      const res = await fetch(`/api/reset${clearOnly ? '?clear=true' : ''}`, { method: 'POST' });
      if (res.ok) {
        toast.success(clearOnly ? 'All data cleared successfully.' : 'Database restored to default items.');
        fetchData();
      } else {
        toast.error('Failed to reset database.');
      }
    } catch {
       toast.error('Network error during reset.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleDeleteItemTrigger = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      actionType: 'DELETE_ITEM',
      config: { id, name }
    });
  };

  const executeDeleteItem = async () => {
    const { id, name } = confirmState.config;
    setConfirmState({ isOpen: false, actionType: 'WIPE', config: null });
    
    try {
      const res = await fetch(`/api/items/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(`${name} was formally deleted.`);
        fetchData();
      } else {
        toast.error(`Failed to delete ${name}.`);
      }
    } catch {
       toast.error('Network error during deletion.');
    }
  };

  const lowStockItems = items.filter((i: any) => i.stock < 10).slice(0, 5);
  const onboardingData = customerOnboarding[onboardingTab] || [];

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: '0.5rem 1.25rem',
    borderRadius: '2rem',
    border: 'none',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '0.825rem',
    transition: 'all 0.2s ease',
    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-primary)',
    color: active ? 'white' : 'var(--text-secondary)',
    boxShadow: active ? '0 2px 8px rgba(59, 130, 246, 0.3)' : 'none',
  });

  return (
    <div className="fade-in" style={{ paddingBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2.25rem', letterSpacing: '-0.025em', color: 'var(--text-primary)' }}>Overview</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Track your business performance and inventory health.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            onClick={() => handleResetTrigger(true)} 
            disabled={isResetting}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '0.5rem', 
              backgroundColor: 'var(--bg-secondary)', color: 'var(--danger)', border: '1px solid var(--danger)',
              padding: '0.75rem 1.25rem', borderRadius: 'var(--radius-lg)',
              cursor: isResetting ? 'not-allowed' : 'pointer', fontWeight: 500,
              boxShadow: 'var(--shadow-sm)', transition: 'transform 0.2s'
            }}
            onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <Trash2 size={18} />
            Clear All Data
          </button>
          
          <button 
            onClick={() => handleResetTrigger(false)} 
            disabled={isResetting}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '0.5rem', 
              backgroundColor: 'var(--danger)', color: 'white', border: 'none',
              padding: '0.75rem 1.25rem', borderRadius: 'var(--radius-lg)',
              cursor: isResetting ? 'not-allowed' : 'pointer', fontWeight: 500,
              boxShadow: 'var(--shadow-sm)', transition: 'transform 0.2s'
            }}
            onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <RefreshCw size={18} />
            {isResetting ? 'Resetting...' : 'Restore Defaults'}
          </button>
        </div>
      </div>
      
      {/* Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        
        {/* Most Product Sold */}
        <div className="card glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ backgroundColor: 'var(--accent-light)', padding: '1rem', borderRadius: 'var(--radius-lg)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Top Selling Product</h3>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold', lineHeight: 1.2, marginTop: '0.25rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }}>{metrics.topItemName}</p>
            <p style={{ color: 'var(--accent-primary)', fontSize: '0.875rem', fontWeight: 500, marginTop: '0.25rem' }}>{metrics.topItemQty} units sold</p>
          </div>
        </div>
        
        {/* Unsold > 100 Days */}
        <div className="card glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ backgroundColor: '#fef3c7', padding: '1rem', borderRadius: 'var(--radius-lg)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Archive size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Unsold &gt; 100 Days</h3>
            <p style={{ fontSize: '2.25rem', fontWeight: 'bold', lineHeight: 1, marginTop: '0.25rem', color: 'var(--text-primary)' }}>{metrics.unsoldCount}</p>
            <p style={{ color: 'var(--warning)', fontSize: '0.875rem', fontWeight: 500, marginTop: '0.25rem' }}>Sluggish products</p>
          </div>
        </div>

        {/* Expired Products */}
        <div className="card glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ backgroundColor: '#fee2e2', padding: '1rem', borderRadius: 'var(--radius-lg)', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Expired Products</h3>
            <p style={{ fontSize: '2.25rem', fontWeight: 'bold', color: 'var(--danger)', lineHeight: 1, marginTop: '0.25rem' }}>{metrics.expiredCount}</p>
            <p style={{ color: 'var(--danger)', fontSize: '0.875rem', fontWeight: 500, marginTop: '0.25rem' }}>Requires immediate disposal</p>
          </div>
        </div>

      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 2fr) minmax(300px, 1fr)', gap: '2rem', marginBottom: '2.5rem' }}>
        {/* Chart Section */}
        <div className="card glass-panel" style={{ padding: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
            <DollarSign size={20} color="var(--accent-primary)" strokeWidth={3} />
            Revenue Timeline
          </h2>
          <div style={{ height: '320px', width: '100%' }}>
            <RevenueTimeline sales={sales} />
          </div>
        </div>

        {/* Low Stock Section */}
        <div className="card glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--danger)' }}>
            <AlertTriangle size={20} />
            Low Stock Alerts
          </h2>
          {lowStockItems.length === 0 ? (
            <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--radius-md)', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <PackageOpen size={48} style={{ margin: '0 auto 1rem', opacity: 0.2 }} />
              <p>Everything is looking good.<br/>All items are sufficiently stocked.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {lowStockItems.map((item: any) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--radius-lg)', borderLeft: '4px solid var(--danger)', boxShadow: 'var(--shadow-sm)' }}>
                  <div>
                    <h4 style={{ margin: 0, fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</h4>
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{item.sku || 'No SKU'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ backgroundColor: '#fee2e2', color: 'var(--danger)', padding: '0.35rem 0.75rem', borderRadius: '2rem', fontWeight: 'bold', fontSize: '0.875rem' }}>
                      {item.stock} left
                    </div>
                    <button onClick={() => handleDeleteItemTrigger(item.id, item.name)} style={{ color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '0.25rem' }} title="Delete SKU">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* NEW SECTION: Product Sales Performance */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="card glass-panel" style={{ padding: '2rem', marginBottom: '2.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
          <ShoppingBag size={20} color="var(--accent-primary)" strokeWidth={3} />
          Product Sales Performance
        </h2>
        <div style={{ height: '380px', width: '100%' }}>
          <ProductSalesPerformance productSalesData={productSalesData} />
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* NEW SECTION: Customer Onboarding & Revenue + Purchase Power */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1.2fr) minmax(300px, 1fr)', gap: '2rem' }}>
        
        {/* Customer Onboarding Trends */}
        <div className="card glass-panel" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
              <Users size={20} color="var(--accent-primary)" strokeWidth={3} />
              Customer Onboarding & Revenue
            </h2>
            <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-secondary)', padding: '0.25rem', borderRadius: '2rem', border: '1px solid var(--border-light)' }}>
              {(['weekly', 'monthly', 'quarterly'] as OnboardingPeriod[]).map(tab => (
                <button 
                  key={tab} 
                  onClick={() => setOnboardingTab(tab)} 
                  style={tabStyle(onboardingTab === tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div style={{ height: '320px', width: '100%' }}>
            <CustomerOnboardingChart period={onboardingTab} onboardingData={onboardingData} />
          </div>
        </div>

        {/* Customer Purchase Power Table */}
        <div className="card glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
            <TrendingUp size={20} color="#f59e0b" strokeWidth={3} />
            Customer Purchase Power
          </h2>
          {customerPurchasePower.length === 0 ? (
            <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--radius-md)', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={48} style={{ opacity: 0.15, marginBottom: '1rem' }} />
              <p>No customer purchase data yet.<br/>Link customers during checkout to see insights.</p>
            </div>
          ) : (
            <div style={{ overflowY: 'auto', maxHeight: '360px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-light)', position: 'sticky', top: 0, backgroundColor: 'var(--bg-secondary)' }}>
                    <th style={{ padding: '0.6rem 0.5rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>#</th>
                    <th style={{ padding: '0.6rem 0.5rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Customer</th>
                    <th style={{ padding: '0.6rem 0.5rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center' }}>Orders</th>
                    <th style={{ padding: '0.6rem 0.5rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Total Spent</th>
                    <th style={{ padding: '0.6rem 0.5rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Avg Order</th>
                  </tr>
                </thead>
                <tbody>
                  {customerPurchasePower.slice(0, 10).map((c: any, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)', transition: 'background 0.15s' }}>
                      <td style={{ padding: '0.65rem 0.5rem' }}>
                        <span style={{ 
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          width: '1.5rem', height: '1.5rem', borderRadius: '50%', fontSize: '0.7rem', fontWeight: 700,
                          backgroundColor: idx === 0 ? '#fbbf24' : idx === 1 ? '#94a3b8' : idx === 2 ? '#cd7f32' : 'var(--bg-primary)',
                          color: idx < 3 ? 'white' : 'var(--text-secondary)'
                        }}>
                          {idx + 1}
                        </span>
                      </td>
                      <td style={{ padding: '0.65rem 0.5rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{c.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{c.phone}</div>
                      </td>
                      <td style={{ padding: '0.65rem 0.5rem', textAlign: 'center', fontWeight: 600, color: 'var(--accent-primary)' }}>{c.totalOrders}</td>
                      <td style={{ padding: '0.65rem 0.5rem', textAlign: 'right', fontWeight: 700, color: 'var(--success)' }}>₹{c.totalSpent.toFixed(2)}</td>
                      <td style={{ padding: '0.65rem 0.5rem', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>₹{c.avgOrderValue.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={
          confirmState.actionType === 'WIPE' ? 'Clear All Data' :
          confirmState.actionType === 'RESTORE' ? 'Restore Default Products' : 'Delete Specific Component'
        }
        message={
          confirmState.actionType === 'WIPE' ? 'WARNING: This will completely WIPE all data (Sales, Inventory, Wholesalers) and leave it EMPTY. This action cannot be undone. Are you absolutely sure?' :
          confirmState.actionType === 'RESTORE' ? 'WARNING: This will delete all your sales, inventory, and purchases data, and restore the default base products. Are you absolutely sure?' :
          `Are you sure you want to permanently delete ${confirmState.config?.name}?`
        }
        confirmText={confirmState.actionType === 'RESTORE' ? 'Restore Defaults' : 'Execute Deletion'}
        danger={true}
        onConfirm={confirmState.actionType === 'DELETE_ITEM' ? executeDeleteItem : executeReset}
        onCancel={() => setConfirmState({ isOpen: false, actionType: 'WIPE', config: null })}
      />
    </div>
  );
}

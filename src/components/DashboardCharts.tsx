'use client';

import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type OnboardingPeriod = 'weekly' | 'monthly' | 'quarterly';

type RevenuePoint = {
  date: string;
  amount: number;
};

type ProductSalesPoint = {
  name: string;
  unitsSold: number;
  revenue: number;
};

type CustomerOnboardingPoint = {
  period: string;
  count: number;
  revenue: number;
};

function EmptyChart({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', border: '2px dashed var(--border-light)', borderRadius: 'var(--radius-lg)' }}>
      {children}
    </div>
  );
}

export function RevenueTimeline({ sales }: { sales: RevenuePoint[] }) {
  if (sales.length === 0) {
    return <EmptyChart>No sales data yet. Start selling to see the chart!</EmptyChart>;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={sales} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
        <defs>
          <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.4}/>
            <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-light)" />
        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: 'var(--text-secondary)' }} dy={10} />
        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: 'var(--text-secondary)' }} tickFormatter={(value) => `₹${value}`} />
        <Tooltip
          contentStyle={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-lg)' }}
          formatter={(value: unknown) => [`₹${Number(value || 0).toFixed(2)}`, 'Revenue']}
        />
        <Area type="monotone" dataKey="amount" stroke="var(--accent-primary)" strokeWidth={4} fillOpacity={1} fill="url(#colorAmount)" activeDot={{ r: 6, strokeWidth: 0, fill: 'var(--accent-primary)' }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ProductSalesPerformance({ productSalesData }: { productSalesData: ProductSalesPoint[] }) {
  if (productSalesData.length === 0) {
    return <EmptyChart>No product sales data yet. Complete a checkout to see this chart!</EmptyChart>;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={productSalesData} margin={{ top: 10, right: 30, left: 0, bottom: 50 }}>
        <defs>
          <linearGradient id="barGradientUnits" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" stopOpacity={1} />
            <stop offset="100%" stopColor="#6366f1" stopOpacity={0.8} />
          </linearGradient>
          <linearGradient id="barGradientRevenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0.8} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-light)" />
        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
          angle={-35}
          textAnchor="end"
          height={60}
          interval={0}
        />
        <YAxis
          yAxisId="units"
          orientation="left"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: '#818cf8' }}
          label={{ value: 'Units', angle: -90, position: 'insideLeft', style: { fill: '#818cf8', fontSize: 12 } }}
        />
        <YAxis
          yAxisId="revenue"
          orientation="right"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: '#10b981' }}
          tickFormatter={(value) => `₹${value}`}
          label={{ value: 'Revenue', angle: 90, position: 'insideRight', style: { fill: '#10b981', fontSize: 12 } }}
        />
        <Tooltip
          contentStyle={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-lg)', backgroundColor: 'var(--bg-secondary)' }}
          formatter={(value: unknown, name: string) => {
            if (name === 'unitsSold') return [value, 'Units Sold'];
            return [`₹${Number(value).toFixed(2)}`, 'Revenue'];
          }}
        />
        <Legend
          verticalAlign="top"
          height={36}
          formatter={(value) => value === 'unitsSold' ? 'Units Sold' : 'Revenue (₹)'}
        />
        <Bar yAxisId="units" dataKey="unitsSold" fill="url(#barGradientUnits)" radius={[6, 6, 0, 0]} barSize={28} />
        <Bar yAxisId="revenue" dataKey="revenue" fill="url(#barGradientRevenue)" radius={[6, 6, 0, 0]} barSize={28} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function CustomerOnboardingChart({ onboardingData }: { period: OnboardingPeriod; onboardingData: CustomerOnboardingPoint[] }) {
  if (onboardingData.length === 0) {
    return <EmptyChart>No customer data available for this period.</EmptyChart>;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={onboardingData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
        <defs>
          <linearGradient id="barGradientCust" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity={1}/>
            <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.7}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-light)" />
        <XAxis dataKey="period" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
        <YAxis
          yAxisId="count"
          orientation="left"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: '#7c3aed' }}
          allowDecimals={false}
          label={{ value: 'Customers', angle: -90, position: 'insideLeft', style: { fill: '#7c3aed', fontSize: 11 } }}
        />
        <YAxis
          yAxisId="rev"
          orientation="right"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: '#10b981' }}
          tickFormatter={(value) => `₹${value}`}
          label={{ value: 'Revenue', angle: 90, position: 'insideRight', style: { fill: '#10b981', fontSize: 11 } }}
        />
        <Tooltip
          contentStyle={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-lg)', backgroundColor: 'var(--bg-secondary)' }}
          formatter={(value: unknown, name: string) => {
            if (name === 'count') return [value, 'New Customers'];
            return [`₹${Number(value).toFixed(2)}`, 'Revenue'];
          }}
        />
        <Legend
          verticalAlign="top"
          height={36}
          formatter={(value) => value === 'count' ? 'New Customers' : 'Revenue (₹)'}
        />
        <Bar yAxisId="count" dataKey="count" fill="url(#barGradientCust)" radius={[6, 6, 0, 0]} barSize={32} />
        <Line yAxisId="rev" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} dot={{ r: 5, fill: '#10b981', strokeWidth: 0 }} activeDot={{ r: 7 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

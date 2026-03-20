'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ShoppingCart, PackageSearch, Truck, PieChart, Store, History, Users, LogOut, ScanLine, Shield } from 'lucide-react';
import { useAuth, EMPLOYEE_ROUTES } from '@/context/AuthContext';

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  // Don't render sidebar on login page or if not logged in
  if (!user || pathname === '/login') return null;

  const allNavItems = [
    { name: 'Dashboard', href: '/', icon: <LayoutDashboard size={20} />, adminOnly: true },
    { name: 'Point of Sale', href: '/pos', icon: <ShoppingCart size={20} />, adminOnly: false },
    { name: 'Sales History', href: '/sales', icon: <History size={20} />, adminOnly: true },
    { name: 'Inventory', href: '/inventory', icon: <PackageSearch size={20} />, adminOnly: true },
    { name: 'Customers', href: '/customers', icon: <Users size={20} />, adminOnly: true },
    { name: 'Wholesalers', href: '/wholesaler', icon: <Truck size={20} />, adminOnly: true },
    { name: 'Finance', href: '/finance', icon: <PieChart size={20} />, adminOnly: true },
  ];

  const navItems = user.role === 'admin' 
    ? allNavItems 
    : allNavItems.filter(item => !item.adminOnly);

  return (
    <aside className="sidebar">
      <div style={{ padding: '0 1rem 2rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{ background: 'var(--accent-primary)', color: 'white', padding: '0.5rem', borderRadius: 'var(--radius-md)' }}>
          <Store size={24} />
        </div>
        <h2 style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '1.25rem', letterSpacing: '-0.025em', margin: 0 }}>SmartPOS</h2>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`nav-link ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User info & Logout */}
      <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem 0.75rem', marginBottom: '0.75rem' }}>
          <div style={{ 
            width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: user.role === 'admin' ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'linear-gradient(135deg, #10b981, #059669)',
            color: 'white', fontSize: '0.75rem', fontWeight: 700
          }}>
            {user.role === 'admin' ? <Shield size={16} /> : <ShoppingCart size={16} />}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)', textTransform: 'capitalize' }}>{user.username}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{user.role}</div>
          </div>
        </div>
        <button 
          onClick={logout}
          className="nav-link"
          style={{ width: '100%', border: 'none', cursor: 'pointer', color: 'var(--danger)', background: 'transparent', display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 600 }}
        >
          <LogOut size={20} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}

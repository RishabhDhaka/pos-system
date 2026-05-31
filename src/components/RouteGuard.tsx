'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth, EMPLOYEE_ROUTES } from '@/context/AuthContext';

export default function RouteGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // Not logged in — allow only /login
    if (!user) {
      if (pathname !== '/login') {
        const search = window.location.search;
        router.replace(`/login?returnUrl=${encodeURIComponent(pathname + search)}`);
      }
      return;
    }

    // Logged in but on /login — redirect to default page
    if (pathname === '/login') {
      router.replace(user.role === 'employee' ? '/pos' : '/');
      return;
    }

    // Employee trying to access admin-only route
    if (user.role === 'employee' && !EMPLOYEE_ROUTES.includes(pathname)) {
      router.replace('/pos');
    }
  }, [user, isLoading, pathname, router]);

  // Show nothing while loading auth state
  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <div style={{ width: '40px', height: '40px', border: '4px solid var(--border-light)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem' }} />
          Loading...
        </div>
      </div>
    );
  }

  // Not logged in — only show login page
  if (!user && pathname !== '/login') return null;

  // Employee on unauthorized route — don't render
  if (user && user.role === 'employee' && pathname !== '/login' && !EMPLOYEE_ROUTES.includes(pathname)) return null;

  return <>{children}</>;
}

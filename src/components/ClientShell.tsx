'use client';
import { AuthProvider } from '@/context/AuthContext';
import RouteGuard from '@/components/RouteGuard';
import Sidebar from '@/components/Sidebar';
import { Toaster } from 'react-hot-toast';

export default function ClientShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <RouteGuard>
        <div className="layout-container">
          <Sidebar />
          <main className="main-content">
            {children}
          </main>
        </div>
      </RouteGuard>
    </AuthProvider>
  );
}

'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, UserRole } from '@/context/AuthContext';
import { Store, Shield, ShoppingCart, Eye, EyeOff, LogIn } from 'lucide-react';

export default function LoginPage() {
  const { login, user } = useAuth();
  const router = useRouter();
  
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isShaking, setIsShaking] = useState(false);

  // If already logged in, redirect will happen via RouteGuard
  if (user) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    
    const success = login(username, password, selectedRole);
    if (success) {
      const searchParams = new URLSearchParams(window.location.search);
      const returnUrl = searchParams.get('returnUrl');
      router.replace(returnUrl || (selectedRole === 'employee' ? '/pos' : '/'));
    } else {
      setError('Invalid credentials. Please try again.');
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
    }
  };

  return (
    <div className="login-page">
      <div className="login-particles">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="login-particle" style={{ animationDelay: `${i * 0.8}s`, left: `${15 + i * 14}%` }} />
        ))}
      </div>

      <div className={`login-card ${isShaking ? 'shake' : ''}`}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ 
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)', 
            width: '72px', height: '72px', borderRadius: '1.25rem', 
            display: 'flex', alignItems: 'center', justifyContent: 'center', 
            margin: '0 auto 1.25rem', color: 'white',
            boxShadow: '0 8px 24px rgba(99, 102, 241, 0.35)'
          }}>
            <Store size={36} />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em', margin: 0 }}>
            SmartPOS
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.35rem', fontSize: '0.9rem' }}>
            Sign in to continue
          </p>
        </div>

        {/* Role Selection */}
        {!selectedRole ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p style={{ fontWeight: 600, textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Select your role
            </p>
            
            <button 
              onClick={() => setSelectedRole('admin')}
              className="login-role-card"
            >
              <div className="login-role-icon" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                <Shield size={28} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>Administrator</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                  Full access to all modules
                </div>
              </div>
            </button>
            
            <button 
              onClick={() => setSelectedRole('employee')}
              className="login-role-card"
            >
              <div className="login-role-icon" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                <ShoppingCart size={28} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>Employee</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                  POS &amp; Scanner access only
                </div>
              </div>
            </button>
          </div>
        ) : (
          /* Login Form */
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Role Badge */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button 
                type="button"
                onClick={() => { setSelectedRole(null); setError(''); setUsername(''); setPassword(''); }}
                className="login-role-badge"
                style={{ borderColor: selectedRole === 'admin' ? '#6366f1' : '#10b981', color: selectedRole === 'admin' ? '#6366f1' : '#10b981' }}
              >
                {selectedRole === 'admin' ? <Shield size={14} /> : <ShoppingCart size={14} />}
                {selectedRole === 'admin' ? 'Administrator' : 'Employee'}
                <span style={{ fontSize: '0.7rem', opacity: 0.6 }}>✕ change</span>
              </button>
            </div>

            <div>
              <label className="login-label">Username</label>
              <input 
                type="text"
                value={username}
                onChange={e => { setUsername(e.target.value); setError(''); }}
                placeholder={selectedRole === 'admin' ? 'admin' : 'employee'}
                autoFocus
                required
                className="login-input"
              />
            </div>

            <div>
              <label className="login-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(''); }}
                  placeholder="••••••••"
                  required
                  className="login-input"
                  style={{ paddingRight: '3rem' }}
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', padding: '0.25rem' }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ padding: '0.65rem 1rem', background: '#fef2f2', color: '#dc2626', borderRadius: '0.5rem', fontSize: '0.85rem', fontWeight: 500, border: '1px solid #fecaca' }}>
                {error}
              </div>
            )}

            <button type="submit" className="login-submit">
              <LogIn size={18} />
              Sign In
            </button>
          </form>
        )}

        {/* Footer */}
        <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)', opacity: 0.6 }}>
          SmartPOS v1.0 • Secure Login
        </div>
      </div>
    </div>
  );
}

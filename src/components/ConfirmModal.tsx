import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  danger?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({ isOpen, title = 'Confirm Action', message = 'Are you sure you want to proceed?', confirmText = 'Confirm', danger = false, onConfirm, onCancel }: ConfirmModalProps) {
  if (!isOpen) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s ease-out' }}>
      <div className="card glass-panel" style={{ width: '90%', maxWidth: '420px', backgroundColor: 'var(--bg-primary)', padding: '2rem', boxShadow: 'var(--shadow-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: danger ? 'var(--danger)' : 'var(--text-primary)' }}>
         {danger && <AlertTriangle size={24} />}
         <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{title}</h3>
        </div>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem', lineHeight: 1.6, fontSize: '0.95rem' }}>
          {message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button onClick={onCancel} style={{ padding: '0.65rem 1.25rem', background: 'var(--bg-secondary)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 500, borderRadius: 'var(--radius-md)', transition: 'background 0.2s' }} onMouseOver={e=>e.currentTarget.style.background='var(--border-light)'} onMouseOut={e=>e.currentTarget.style.background='var(--bg-secondary)'}>
            Cancel
          </button>
          <button onClick={onConfirm} style={{ padding: '0.65rem 1.5rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', border: 'none', color: 'white', backgroundColor: danger ? 'var(--danger)' : 'var(--accent-primary)', fontWeight: 500, transition: 'opacity 0.2s', boxShadow: 'var(--shadow-sm)' }} onMouseOver={e=>e.currentTarget.style.opacity='0.9'} onMouseOut={e=>e.currentTarget.style.opacity='1'}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

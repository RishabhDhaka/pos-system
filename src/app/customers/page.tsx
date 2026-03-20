'use client';

import { useState, useEffect } from 'react';
import { Trash2, Edit2, UserPlus, Gift } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmModal from '@/components/ConfirmModal';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Customer = any;

export default function CustomersView() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', points: 0 });
  const [confirmState, setConfirmState] = useState<{isOpen: boolean, id: string, name: string}>({ isOpen: false, id: '', name: '' });

  useEffect(() => {
    fetchCustomers();
  }, []);

  function fetchCustomers() {
    fetch('/api/customers')
      .then(r => r.json())
      .then(data => {
        if (!data.error) setCustomers(data);
      })
      .catch(console.error);
  }

  const openCreateModal = () => {
    setEditingId(null);
    setFormData({ name: '', phone: '', email: '', points: 0 });
    setIsModalOpen(true);
  };

  const openEditModal = (cust: Customer) => {
    setEditingId(cust.id);
    setFormData({
      name: cust.name,
      phone: cust.phone,
      email: cust.email || '',
      points: cust.points
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      return toast.error('Name and Mobile Number are required.');
    }

    const url = editingId ? `/api/customers/${editingId}` : '/api/customers';
    const method = editingId ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    const data = await res.json();

    if (res.ok) {
      toast.success(editingId ? 'Customer Profile Updated.' : 'New Customer Added.');
      setIsModalOpen(false);
      setEditingId(null);
      fetchCustomers();
    } else {
      toast.error(data.error || 'Failed to save customer.');
    }
  };

  const handleDeleteTrigger = (id: string, name: string) => {
    setConfirmState({ isOpen: true, id, name });
  };

  const executeDelete = async () => {
    const { id, name } = confirmState;
    setConfirmState({ isOpen: false, id: '', name: '' });
    
    try {
       // Using fetch to trigger delete
      const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(`Removed customer ${name}.`);
        fetchCustomers();
      } else {
        toast.error('Failed to delete customer.');
      }
    } catch {
      toast.error('Network error during deletion.');
    }
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
             Customers & Loyalty
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Manage customer profiles and reward points</p>
        </div>
        <button className="btn-primary" onClick={openCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <UserPlus size={18} /> Add Customer
        </button>
      </div>

      <div className="card">
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
              <th style={{ padding: '0.75rem 0.5rem' }}>Name</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Phone Number</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Email Address</th>
              <th style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>Loyalty Points</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Joined Date</th>
              <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map(cust => (
              <tr key={cust.id} style={{ borderBottom: '1px solid var(--border-light)', transition: 'background 0.2s' }}>
                <td style={{ padding: '0.75rem 0.5rem', fontWeight: 'bold' }}>{cust.name}</td>
                <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'monospace', fontSize: '1rem' }}>{cust.phone}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>{cust.email || '-'}</td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', background: 'var(--accent-light)', color: 'var(--accent-primary)', padding: '0.25rem 0.75rem', borderRadius: '999px', fontWeight: 'bold', fontSize: '0.875rem' }}>
                    <Gift size={14} /> {Number(cust.points).toFixed(4).replace(/\.?0+$/, '') || '0'}
                  </div>
                </td>
                <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                  {new Date(cust.createdAt).toLocaleDateString()}
                </td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                    <button onClick={() => openEditModal(cust)} style={{ color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem' }} title="Edit Profile">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDeleteTrigger(cust.id, cust.name)} style={{ color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem' }} title="Delete Customer">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {customers.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            <UserPlus size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
            <p>No customers registered yet.</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(4px)', animation: 'fadeIn 0.2s' }}>
          <div className="card glass-panel" style={{ width: '100%', maxWidth: '400px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{editingId ? 'Edit Profile' : 'New Customer'}</h2>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Customer Name *</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="John Doe" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Mobile Number *</label>
                <input required type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="e.g. 555-0100" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Email Address</label>
                <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="john@example.com" />
              </div>
              
              {editingId && (
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Loyalty Points</label>
                  <input type="number" step="any" min="0" value={formData.points} onChange={e => setFormData({...formData, points: parseFloat(e.target.value) || 0})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} />
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn-primary" style={{ flex: 2, padding: '0.75rem' }}>Save Profile</button>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', backgroundColor: 'transparent', cursor: 'pointer', fontWeight: 500 }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal 
        isOpen={confirmState.isOpen}
        title="Delete Customer Profile"
        message={`Are you sure you want to permanently delete ${confirmState.name}? Their loyalty points will be lost.`}
        confirmText="Yes, Delete"
        danger={true}
        onConfirm={executeDelete}
        onCancel={() => setConfirmState({ isOpen: false, id: '', name: '' })}
      />
    </div>
  );
}

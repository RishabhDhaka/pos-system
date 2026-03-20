'use client';

import { useState, useEffect } from 'react';
import { Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmModal from '@/components/ConfirmModal';

export default function InventoryView() {
  const [items, setItems] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<{name: string, sku: string, stock: number, costPrice: number, sellingPrice: number, expiryDate: string}>({ name: '', sku: '', stock: 0, costPrice: 0, sellingPrice: 0, expiryDate: '' });
  const [confirmState, setConfirmState] = useState<{isOpen: boolean, id: string, name: string}>({ isOpen: false, id: '', name: '' });

  useEffect(() => {
    fetchItems();
  }, []);

  function fetchItems() {
    fetch('/api/items')
      .then(r => r.json())
      .then(data => setItems(data));
  }

  const openCreateModal = () => {
    setEditingId(null);
    setFormData({ name: '', sku: '', stock: 0, costPrice: 0, sellingPrice: 0, expiryDate: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (item: any) => {
    setEditingId(item.id);
    setFormData({
      name: item.name,
      sku: item.sku || '',
      stock: item.stock,
      costPrice: item.costPrice,
      sellingPrice: item.sellingPrice,
      expiryDate: item.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.name.trim()) return toast.error('Validation Error: Item Name cannot be empty.');
    if (Number.isNaN(formData.costPrice) || formData.costPrice < 0) return toast.error('Validation Error: Cost Price must be 0 or greater.');
    if (Number.isNaN(formData.sellingPrice) || formData.sellingPrice < 0) return toast.error('Validation Error: Selling Price must be 0 or greater.');
    if (Number.isNaN(formData.stock) || formData.stock < 0) return toast.error('Validation Error: Initial Stock cannot be negative.');
    if (formData.sellingPrice < formData.costPrice) return toast.error('Validation Error: Selling Price cannot be less than Cost Price.');

    const url = editingId ? `/api/items/${editingId}` : '/api/items';
    const method = editingId ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    if (res.ok) {
      toast.success(editingId ? 'Product successfully updated.' : 'Product successfully added to catalog.');
      setIsModalOpen(false);
      setFormData({ name: '', sku: '', stock: 0, costPrice: 0, sellingPrice: 0, expiryDate: '' });
      setEditingId(null);
      fetchItems();
    } else {
      toast.error('Failed to save product. Please check your inputs and try again.');
    }
  };

  const handleDeleteTrigger = (id: string, name: string) => {
    setConfirmState({ isOpen: true, id, name });
  };

  const executeDelete = async () => {
    const { id, name } = confirmState;
    setConfirmState({ isOpen: false, id: '', name: '' });
    
    try {
      const res = await fetch(`/api/items/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(`${name} was permanently deleted.`);
        fetchItems();
      } else {
        toast.error('Failed to delete item. It may be locked by constraints.');
      }
    } catch {
      toast.error('Network error during deletion.');
    }
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1>Inventory Management</h1>
        <button className="btn-primary" onClick={openCreateModal}>+ Add New Item</button>
      </div>

      <div className="card">
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
              <th style={{ padding: '0.75rem 0.5rem' }}>SKU</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Name</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Cost Price</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Selling Price</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Stock</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Added On</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Expiry Date</th>
              <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>{item.sku || '-'}</td>
                <td style={{ padding: '0.75rem 0.5rem', fontWeight: '500' }}>{item.name}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>₹{item.costPrice.toFixed(2)}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: 'var(--success)', fontWeight: '500' }}>₹{item.sellingPrice.toFixed(2)}</td>
                <td style={{ padding: '0.75rem 0.5rem', fontWeight: 'bold', color: item.stock < 10 ? 'var(--danger)' : 'var(--text-primary)' }}>{item.stock}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{new Date(item.createdAt).toLocaleDateString()}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: item.expiryDate && new Date(item.expiryDate) < new Date() ? 'var(--danger)' : 'var(--text-secondary)', fontWeight: item.expiryDate && new Date(item.expiryDate) < new Date() ? 'bold' : 'normal', fontSize: '0.875rem' }}>
                  {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : '-'}
                </td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                    <button onClick={() => openEditModal(item)} style={{ color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem' }} title="Edit Item">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDeleteTrigger(item.id, item.name)} style={{ color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem' }} title="Delete SKU">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>No items found in inventory.</p>
        )}
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(4px)', animation: 'fadeIn 0.2s' }}>
          <div className="card glass-panel" style={{ width: '100%', maxWidth: '500px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{editingId ? 'Edit Item' : 'Add New Item'}</h2>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Item Name</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="e.g. Premium Coffee Beans" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>SKU Code (Optional)</label>
                <input type="text" value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="SKU-12345" />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Cost Price (₹)</label>
                  <input required type="number" step="0.01" value={formData.costPrice || ''} onChange={e => setFormData({...formData, costPrice: parseFloat(e.target.value)})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="0.00" />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Selling Price (₹)</label>
                  <input required type="number" step="0.01" value={formData.sellingPrice || ''} onChange={e => setFormData({...formData, sellingPrice: parseFloat(e.target.value)})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="0.00" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Initial Stock</label>
                  <input required type="number" value={formData.stock || ''} onChange={e => setFormData({...formData, stock: parseInt(e.target.value)})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="0" />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Expiry Date (Optional)</label>
                  <input type="date" value={formData.expiryDate || ''} onChange={e => setFormData({...formData, expiryDate: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none', color: 'var(--text-primary)' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '0.75rem' }}>Save Form</button>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', backgroundColor: 'transparent', cursor: 'pointer', fontWeight: 500 }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal 
        isOpen={confirmState.isOpen}
        title="Delete SKU"
        message={`Are you sure you want to completely delete ${confirmState.name}? This will permanently remove its SKU from the catalog and all records.`}
        confirmText="Yes, Delete Product"
        danger={true}
        onConfirm={executeDelete}
        onCancel={() => setConfirmState({ isOpen: false, id: '', name: '' })}
      />
    </div>
  );
}

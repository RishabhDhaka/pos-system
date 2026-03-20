'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, Eye, PlusCircle } from 'lucide-react';

export default function WholesalerView() {
  const [wholesalers, setWholesalers] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [formData, setFormData] = useState({ name: '', contact: '' });
  
  const [selectedWholesaler, setSelectedWholesaler] = useState<any | null>(null);
  const [purchaseHistory, setPurchaseHistory] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [purchaseForm, setPurchaseForm] = useState({
    productName: '',
    quantity: 1,
    costAtPurchase: 0,
    batchNumber: '',
    returnPolicy: '',
    expiryDate: ''
  });

  useEffect(() => {
    fetchWholesalers();
    fetchItems();
  }, []);

  useEffect(() => {
    if (selectedWholesaler) {
      fetchPurchaseHistory(selectedWholesaler.id);
    }
  }, [selectedWholesaler]);

  const fetchWholesalers = () => {
    fetch('/api/wholesalers')
      .then(r => r.json())
      .then(data => setWholesalers(data));
  };

  const fetchItems = () => {
    fetch('/api/items')
      .then(r => r.json())
      .then(data => setItems(data));
  };

  const fetchPurchaseHistory = (id: string) => {
    fetch(`/api/purchases?wholesalerId=${id}`)
      .then(r => r.json())
      .then(data => setPurchaseHistory(data));
  };

  const handleCreateWholesaler = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.name.trim()) return toast.error('Validation Error: Company Name cannot be empty.');
    if (!formData.contact || !formData.contact.trim()) return toast.error('Validation Error: Contact Info cannot be empty.');

    const res = await fetch('/api/wholesalers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    if (res.ok) {
      toast.success('Wholesaler successfully registered!');
      setFormData({ name: '', contact: '' });
      fetchWholesalers();
    } else {
      toast.error('Failed to save wholesaler. Please try again.');
    }
  };

  const handlePurchaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseForm.productName || !purchaseForm.productName.trim()) return toast.error('Please enter a product name.');
    if (purchaseForm.quantity < 1) return toast.error('Quantity must be at least 1.');
    
    setIsSubmitting(true);
    const totalAmount = purchaseForm.quantity * purchaseForm.costAtPurchase;
    const payload = {
      wholesalerId: selectedWholesaler.id,
      totalAmount,
      items: [{
        ...purchaseForm
      }]
    };
    
    try {
      const res = await fetch('/api/purchases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        toast.success('Purchase successfully logged!');
        setPurchaseForm({ productName: '', quantity: 1, costAtPurchase: 0, batchNumber: '', returnPolicy: '', expiryDate: '' });
        fetchPurchaseHistory(selectedWholesaler.id);
        fetchItems(); // refresh items list in case a new item was added on the fly
      } else {
        toast.error('Failed to log purchase. Check input constraints.');
      }
    } catch {
      toast.error('Network error during purchase logging.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (selectedWholesaler) {
    return (
      <div className="fade-in">
        <button 
          onClick={() => setSelectedWholesaler(null)}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '1.5rem', fontWeight: 500 }}
        >
          <ArrowLeft size={18} /> Back to Wholesalers
        </button>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '2rem' }}>{selectedWholesaler.name}</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Contact Element: {selectedWholesaler.contact || 'N/A'}</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
          
          <div className="card glass-panel fade-in" style={{ padding: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-primary)' }}>
              <PlusCircle size={20} /> Log Incoming Purchase
            </h2>
            <form onSubmit={handlePurchaseSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Add Product (Name)</label>
                <input 
                  required 
                  type="text"
                  list="product-suggestions"
                  value={purchaseForm.productName} 
                  onChange={e => setPurchaseForm({...purchaseForm, productName: e.target.value})}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none', backgroundColor: 'var(--bg-primary)' }}
                  placeholder="Type an item or select..."
                />
                <datalist id="product-suggestions">
                  {items.map(i => <option key={i.id} value={i.name} />)}
                </datalist>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Quantity</label>
                <input required type="number" min="1" value={purchaseForm.quantity || ''} onChange={e => setPurchaseForm({...purchaseForm, quantity: parseInt(e.target.value)})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="0" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Unit Cost (₹)</label>
                <input required type="number" step="0.01" value={purchaseForm.costAtPurchase || ''} onChange={e => setPurchaseForm({...purchaseForm, costAtPurchase: parseFloat(e.target.value)})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="0.00" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Batch Number / ID</label>
                <input type="text" value={purchaseForm.batchNumber} onChange={e => setPurchaseForm({...purchaseForm, batchNumber: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="Optional Batch No" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Return Policy / Time</label>
                <input type="text" value={purchaseForm.returnPolicy} onChange={e => setPurchaseForm({...purchaseForm, returnPolicy: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="e.g. 30 Days" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Batch Expiry Date</label>
                <input type="date" value={purchaseForm.expiryDate} onChange={e => setPurchaseForm({...purchaseForm, expiryDate: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} />
              </div>
              
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ padding: '0.75rem 2rem' }}>
                  {isSubmitting ? 'Logging...' : 'Log Purchase'}
                </button>
              </div>
            </form>
          </div>

          <div className="card fade-in">
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Purchase History</h2>
            {purchaseHistory.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No purchases logged. They will appear here once added!</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-light)' }}>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Date</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Product</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Batch No.</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Qty</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Amount Spent</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Return Policy</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Expiry</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseHistory.map(purchase => 
                    purchase.items.map((pi: any) => (
                      <tr key={pi.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                        <td style={{ padding: '0.75rem 0.5rem', fontSize: '0.875rem' }}>{new Date(purchase.createdAt).toLocaleDateString()}</td>
                        <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>{pi.item?.name || 'Unknown Item'}</td>
                        <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{pi.batchNumber || '-'}</td>
                        <td style={{ padding: '0.75rem 0.5rem', fontWeight: 'bold' }}>{pi.quantity}</td>
                        <td style={{ padding: '0.75rem 0.5rem', color: 'var(--danger)', fontWeight: 500 }}>₹{(pi.quantity * pi.costAtPurchase).toFixed(2)}</td>
                        <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{pi.returnPolicy || '-'}</td>
                        <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{pi.expiryDate ? new Date(pi.expiryDate).toLocaleDateString() : '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <h1 style={{ marginBottom: '2rem' }}>Wholesaler Management</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr', gap: '2rem' }}>
        <div className="card glass-panel" style={{ height: 'fit-content' }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', color: 'var(--accent-primary)' }}>Register Wholesaler</h2>
          <form onSubmit={handleCreateWholesaler} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Company Name</label>
              <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="Company Ltd" />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Contact Info</label>
              <input type="text" value={formData.contact} onChange={e => setFormData({...formData, contact: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} placeholder="Email or Phone" />
            </div>
            <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem', padding: '0.75rem' }}>Save Wholesaler</button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Active Partners</h2>
          {wholesalers.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>No wholesalers found.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-light)' }}>
                  <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Organization</th>
                  <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>Contact Data</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right', color: 'var(--text-secondary)' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {wholesalers.map(w => (
                  <tr key={w.id} style={{ borderBottom: '1px solid var(--border-light)', transition: 'background 0.2s' }}>
                    <td style={{ padding: '1rem 0.5rem', fontWeight: '600' }}>{w.name}</td>
                    <td style={{ padding: '1rem 0.5rem', color: 'var(--text-secondary)' }}>{w.contact || 'N/A'}</td>
                    <td style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>
                      <button 
                        onClick={() => setSelectedWholesaler(w)}
                        className="btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', borderRadius: '2rem', cursor: 'pointer', border: '1px solid var(--accent-light)', color: 'var(--accent-primary)', backgroundColor: 'transparent', transition: 'all 0.2s', fontWeight: 500 }}
                        onMouseOver={(e) => { e.currentTarget.style.backgroundColor = 'var(--accent-light)'; }}
                        onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <Eye size={16} /> History
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

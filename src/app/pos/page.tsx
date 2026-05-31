'use client';
import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Edit2, Smartphone, User, Gift, Receipt } from 'lucide-react';
import QRCode from 'react-qr-code';
import BillPreview, { BillData } from '@/components/BillPreview';

type Item = { id: string; name: string; sku: string; stock: number; sellingPrice: number };
type CartItem = Item & { cartQuantity: number };

export default function POSView() {
  const [items, setItems] = useState<Item[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [qtyModal, setQtyModal] = useState<{isOpen: boolean, itemId: string, itemStock: number, currentQty: number}>({ isOpen: false, itemId: '', itemStock: 0, currentQty: 1 });
  
  // Customer linking
  const [customers, setCustomers] = useState<any[]>([]);
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [custPhone, setCustPhone] = useState('');
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [foundCust, setFoundCust] = useState<any>(null);
  const [usePoints, setUsePoints] = useState(false);
  
  // Bill print
  const [wantsBill, setWantsBill] = useState(true);
  const [billData, setBillData] = useState<BillData | null>(null);
  
  // Mobile Scanner Sync
  const [sessionId] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('pos_session_id');
      if (stored) return stored;
      const newId = Math.random().toString(36).substring(2, 8);
      sessionStorage.setItem('pos_session_id', newId);
      return newId;
    }
    return Math.random().toString(36).substring(2, 8);
  });
  const [showQr, setShowQr] = useState(false);
  const itemsRef = useRef(items);
  const processedScansRef = useRef<Set<string>>(new Set());

  // Sync items to ref for the SSE closure
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    fetchItems();
    fetch('/api/customers').then(r => r.json()).then(data => setCustomers(data)).catch(err => console.error('Customers fetch error:', err));
  }, []);

  // Robust Polling Listener for Mobile Scanner
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    const pollScans = async () => {
      try {
        const res = await fetch(`/api/scans?sessionId=${sessionId}`);
        if (!res.ok) return;
        
        const data = await res.json();
        if (data && data.scans && data.scans.length > 0) {
          for (const scan of data.scans) {
            // Strict Deduplication: Ignore if we have already processed this exact physical scan ID from the database
            if (processedScansRef.current.has(scan.id)) continue;
            processedScansRef.current.add(scan.id);

            const skuStr = String(scan.sku).toLowerCase().trim();
            
            // First match against exact SKU, then Name, then Fallback to ID
            const foundItem = itemsRef.current.find(
              i => (i.sku && String(i.sku).toLowerCase().trim() === skuStr) ||
                   String(i.name).toLowerCase().trim() === skuStr ||
                   i.id === scan.sku
            );
            
            if (foundItem) {
              addToCart(foundItem);
              toast.success(`Scanned: ${foundItem.name}`, { icon: '📱' });
            } else {
              toast.loading(`Looking up product: ${scan.sku}...`, { id: `create-${scan.sku}` });
              
              fetch('/api/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  name: scan.sku, // Backend automatically resolves the real name if name === sku
                  sku: scan.sku,
                  stock: 100,
                  costPrice: 0,
                  sellingPrice: 0
                })
              })
              .then(async res => {
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || "Failed to create item");
                return data;
              })
              .then(newItem => {
                toast.success(`Created & Added: ${newItem.name}`, { id: `create-${scan.sku}`, icon: '✨' });
                setItems(prev => [...prev, newItem]);
                addToCart(newItem);
              })
              .catch(err => {
                console.error("Auto-create error:", err);
                toast.error(`Failed to create ${scan.sku}`, { id: `create-${scan.sku}` });
              });
            }
          }
        }
      } catch (err) {
        console.error("Error polling remote scans", err);
      }
    };

    intervalId = setInterval(pollScans, 1500);
    return () => clearInterval(intervalId);
  }, [sessionId]);

  const fetchItems = () => {
    fetch('/api/items')
      .then(r => r.json())
      .then(data => setItems(data))
      .catch(err => console.error('Items fetch error:', err));
  };

  const addToCart = (item: Item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        if (existing.cartQuantity >= item.stock) {
          toast.success(`Stock warning: Selling more than recorded inventory (${item.stock})`, { icon: '⚠️' });
        }
        return prev.map(i => i.id === item.id ? { ...i, cartQuantity: i.cartQuantity + 1 } : i);
      }
      if (item.stock < 1) {
        toast.success(`Stock warning: Item inventory is currently ${item.stock}`, { icon: '⚠️' });
      }
      return [...prev, { ...item, cartQuantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const updateQuantity = (itemId: string, newQty: number, itemStock: number) => {
    if (newQty > itemStock) {
      toast.error(`Cannot exceed available stock (${itemStock})!`);
      return;
    }
    if (Number.isNaN(newQty) || newQty < 1) {
      toast.error('Quantity must be at least 1.');
      return;
    }
    setCart(prev => prev.map(i => i.id === itemId ? { ...i, cartQuantity: newQty } : i));
    setQtyModal({ isOpen: false, itemId: '', itemStock: 0, currentQty: 1 });
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.sellingPrice * item.cartQuantity), 0);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustPhone(val);
    const existing = customers.find(c => c.phone === val);
    if (existing) {
      setFoundCust(existing);
      setCustName(existing.name);
      setCustEmail(existing.email || '');
    } else {
      setFoundCust(null);
      setUsePoints(false);
    }
  };

  const initiateCheckout = () => {
    if (cart.length === 0) return toast.error('Cart is empty!');
    setCheckoutModal(true);
    setUsePoints(false);
  };

  const processSale = async (proceedWithoutCustomer: boolean = false) => {
    setIsCheckingOut(true);
    let finalCustomerId = foundCust?.id || null;

    if (!proceedWithoutCustomer && !finalCustomerId && custPhone && custName) {
      try {
        const cr = await fetch('/api/customers', { 
           method: 'POST', 
           headers: { 'Content-Type': 'application/json'},
           body: JSON.stringify({ phone: custPhone, name: custName, email: custEmail }) 
        });
        if (cr.ok) {
           const crData = await cr.json();
           finalCustomerId = crData.customer.id;
        } else {
           toast.error('Failed to register new customer.');
           setIsCheckingOut(false);
           return;
        }
      } catch (err) {
         toast.error('Network error registering customer.');
         setIsCheckingOut(false);
         return;
      }
    }

    const payload = {
      totalAmount,
      customerId: finalCustomerId,
      pointsRedeemed: (usePoints && foundCust && !proceedWithoutCustomer) ? Math.min(totalAmount, foundCust.points) : 0,
      items: cart.map(i => ({
        itemId: i.id,
        quantity: i.cartQuantity,
        priceAtSale: i.sellingPrice
      }))
    };

    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const saleResult = await res.json();
        toast.success(finalCustomerId ? `Sale completed & Loyalty Points awarded!` : 'Checkout successful!');
        
        // Build bill data if bill is wanted
        if (wantsBill) {
          const now = new Date();
          const pointsUsed = (usePoints && foundCust && !proceedWithoutCustomer) ? Math.min(totalAmount, foundCust.points) : 0;
          const finalTotal = Math.max(0, totalAmount - pointsUsed);
          setBillData({
            invoiceNo: (saleResult.id || '').slice(0, 8).toUpperCase(),
            date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
            time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
            customerName: proceedWithoutCustomer ? undefined : (foundCust?.name || custName || undefined),
            customerPhone: proceedWithoutCustomer ? undefined : (foundCust?.phone || custPhone || undefined),
            items: cart.map(i => ({
              name: i.name,
              sku: i.sku,
              quantity: i.cartQuantity,
              priceAtSale: i.sellingPrice
            })),
            subtotal: totalAmount,
            pointsDiscount: pointsUsed,
            grandTotal: finalTotal
          });
        }
        
        setCart([]);
        fetchItems(); 
        fetch('/api/customers').then(r => r.json()).then(data => setCustomers(data));
        setCheckoutModal(false);
        setCustPhone(''); setCustName(''); setCustEmail(''); setFoundCust(null);
      } else {
        const errorData = await res.json();
        toast.error(errorData.error || 'Checkout failed.');
      }
    } catch {
      toast.error('Network error during checkout.');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const filteredItems = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || (i.sku && i.sku.toLowerCase().includes(search.toLowerCase())));

  return (
    <div className="fade-in" style={{ display: 'flex', gap: '2rem', height: 'calc(100vh - 4rem)' }}>
      {/* Product Selection */}
      <div style={{ flex: 2, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h1 style={{ margin: 0 }}>Point of Sale</h1>
          <button 
            onClick={() => setShowQr(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', background: 'var(--bg-secondary)', cursor: 'pointer', color: 'var(--text-primary)', fontWeight: 500 }}
            onMouseOver={e=>e.currentTarget.style.background='var(--border-light)'} 
            onMouseOut={e=>e.currentTarget.style.background='var(--bg-secondary)'}
          >
             <Smartphone size={18} />
             Mobile Scanner
          </button>
        </div>
        <input 
          type="text" 
          placeholder="Search product name or SKU..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', marginBottom: '1.5rem', outline: 'none' }}
        />
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', overflowY: 'auto', paddingRight: '0.5rem' }}>
          {filteredItems.map(item => (
            <div 
              key={item.id} 
              className="card glass-panel" 
              style={{ cursor: 'pointer', opacity: item.stock > 0 ? 1 : 0.7 }}
              onClick={() => addToCart(item)}
            >
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>SKU: {item.sku || 'N/A'}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                <span style={{ fontWeight: 'bold', color: 'var(--accent-primary)' }}>₹{item.sellingPrice.toFixed(2)}</span>
                <span style={{ fontSize: '0.875rem', color: item.stock < 10 ? 'var(--danger)' : 'var(--success)', fontWeight: '500' }}>Stock: {item.stock}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cart / Checkout */}
      <div className="card glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', position: 'sticky', top: 0 }}>
        <h2 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>Current Order</h2>
        
        <div style={{ flex: 1, overflowY: 'auto', marginBottom: '1.5rem' }}>
          {cart.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>Cart is empty.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {cart.map(item => (
                <li key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600' }}>{item.name}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span>{item.cartQuantity} x ₹{item.sellingPrice.toFixed(2)}</span>
                      <button 
                        onClick={() => setQtyModal({ isOpen: true, itemId: item.id, itemStock: item.stock, currentQty: item.cartQuantity })} 
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', padding: '0.1rem' }} 
                        title="Edit Quantity"
                      >
                        <Edit2 size={12} strokeWidth={3} />
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <span style={{ fontWeight: 'bold' }}>₹{(item.cartQuantity * item.sellingPrice).toFixed(2)}</span>
                    <button onClick={() => removeFromCart(item.id)} style={{ color: 'var(--danger)', fontSize: '1.5rem', lineHeight: 1, background: 'none', border: 'none', cursor: 'pointer' }}>&times;</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>
            <span>Total</span>
            <span style={{ color: 'var(--accent-primary)' }}>₹{totalAmount.toFixed(2)}</span>
          </div>
          <button 
            className="btn-primary" 
            style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
            onClick={initiateCheckout}
            disabled={cart.length === 0 || isCheckingOut}
          >
            {isCheckingOut ? 'Processing...' : 'Complete Sale'}
          </button>
        </div>
      </div>

      {/* Manual Quantity Modal */}
      {qtyModal.isOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s ease-out' }}>
          <div className="card glass-panel" style={{ width: '90%', maxWidth: '350px', backgroundColor: 'var(--bg-primary)', padding: '2rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '0.5rem', fontSize: '1.15rem' }}>Update Quantity</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>Maximum stock limit: <span style={{ fontWeight: 'bold', color: 'var(--success)' }}>{qtyModal.itemStock}</span></p>
            
            <input 
              type="number" 
              min="1" 
              max={qtyModal.itemStock} 
              value={qtyModal.currentQty || ''} 
              onChange={e => setQtyModal({...qtyModal, currentQty: parseInt(e.target.value)})}
              style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none', marginBottom: '1.5rem', fontSize: '1.1rem' }} 
              autoFocus
            />
            
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                type="button" 
                onClick={() => setQtyModal({isOpen:false, itemId:'', itemStock:0, currentQty:1})} 
                style={{ flex: 1, padding: '0.75rem', background: 'var(--bg-secondary)', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 500, color: 'var(--text-primary)', transition: 'background 0.2s' }}
                onMouseOver={e=>e.currentTarget.style.background='var(--border-light)'} 
                onMouseOut={e=>e.currentTarget.style.background='var(--bg-secondary)'}
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={() => updateQuantity(qtyModal.itemId, qtyModal.currentQty, qtyModal.itemStock)} 
                className="btn-primary" 
                style={{ flex: 1, padding: '0.75rem' }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Scanner QR Modal */}
      {showQr && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s ease-out' }}>
          <div className="card glass-panel" style={{ width: '90%', maxWidth: '350px', backgroundColor: 'var(--bg-primary)', padding: '2.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ background: 'var(--accent-primary)', color: 'white', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
              <Smartphone size={32} />
            </div>
            <h3 style={{ marginTop: 0, marginBottom: '0.5rem', fontSize: '1.25rem' }}>Link Mobile Scanner</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem', lineHeight: 1.4 }}>
              Scan this QR code with your phone to use it as a wireless barcode scanner for this terminal.
            </p>
            
            <div style={{ background: 'white', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
              <QRCode value={`${typeof window !== 'undefined' ? window.location.origin : ''}/scanner?session=${sessionId}`} size={200} />
            </div>

            <p style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '1.5rem', letterSpacing: '2px', color: 'var(--text-primary)' }}>
              SESSION: <span style={{ color: 'var(--accent-primary)' }}>{sessionId.toUpperCase()}</span>
            </p>
            
            <button 
              type="button" 
              onClick={() => setShowQr(false)} 
              style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 600, color: 'var(--text-primary)', transition: 'background 0.2s' }}
              onMouseOver={e=>e.currentTarget.style.background='var(--border-light)'} 
              onMouseOut={e=>e.currentTarget.style.background='var(--bg-secondary)'}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Customer Link / Checkout Modal */}
      {checkoutModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s ease-out' }}>
          <div className="card glass-panel" style={{ width: '90%', maxWidth: '400px', backgroundColor: 'var(--bg-primary)', padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', color: 'var(--accent-primary)' }}>
              <User size={24} />
              <h2 style={{ margin: 0 }}>Customer Details</h2>
            </div>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Mobile Number (Search)</label>
              <input 
                type="tel" 
                value={custPhone} 
                onChange={handlePhoneChange}
                placeholder="Enter customer number"
                style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} 
              />
            </div>

            {foundCust ? (
              <div style={{ background: 'var(--accent-light)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
                 <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold', color: 'var(--accent-primary)' }}>Welcome back, {foundCust.name}!</p>
                 <p style={{ margin: '0 0 1rem 0', fontSize: '0.875rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Gift size={14}/> Current Loyalty Points: <strong>{Number(foundCust.points).toFixed(4).replace(/\.?0+$/, '')}</strong></p>
                 
                 {foundCust.points > 0 && (
                   <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}>
                     <input type="checkbox" checked={usePoints} onChange={e => setUsePoints(e.target.checked)} style={{ width: '1.1rem', height: '1.1rem' }} />
                     Redeem {Math.min(foundCust.points, totalAmount).toFixed(4).replace(/\.?0+$/, '')} Points for ₹{Math.min(foundCust.points, totalAmount).toFixed(2)} OFF
                   </label>
                 )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Customer Name</label>
                  <input type="text" value={custName} onChange={e => setCustName(e.target.value)} placeholder="New customer name" style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: 500 }}>Email (Optional)</label>
                  <input type="email" value={custEmail} onChange={e => setCustEmail(e.target.value)} placeholder="email@example.com" style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none' }} />
                </div>
              </div>
            )}

            {usePoints && foundCust ? (
              <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', border: '1px solid var(--border-light)' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                   <span>Subtotal:</span>
                   <span>₹{totalAmount.toFixed(2)}</span>
                 </div>
                 <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--danger)' }}>
                   <span>Points Discount:</span>
                   <span>-₹{Math.min(foundCust.points, totalAmount).toFixed(4).replace(/\.?0+$/, '')}</span>
                 </div>
                 <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', paddingTop: '0.5rem', borderTop: '1px solid var(--border-light)' }}>
                   <span>Total Due:</span>
                   <span style={{ color: 'var(--success)' }}>₹{Math.max(0, totalAmount - foundCust.points).toFixed(2)}</span>
                 </div>
              </div>
            ) : (
              <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', border: '1px solid var(--border-light)' }}>
                 <span>Total Due:</span>
                 <span style={{ color: 'var(--success)' }}>₹{totalAmount.toFixed(2)}</span>
              </div>
            )}

            {/* Print Bill Toggle */}
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '0.75rem 1rem', background: 'var(--accent-light)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', marginBottom: '0.5rem' }}>
              <input 
                type="checkbox" 
                checked={wantsBill} 
                onChange={e => setWantsBill(e.target.checked)} 
                style={{ width: '1.2rem', height: '1.2rem', accentColor: 'var(--accent-primary)' }} 
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                <Receipt size={16} />
                Print Bill after checkout
              </div>
            </label>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button 
                className="btn-primary" 
                onClick={() => processSale(false)}
                disabled={isCheckingOut || (!foundCust && (!custPhone || !custName))}
                style={{ padding: '0.75rem', fontWeight: 600 }}
              >
                {isCheckingOut ? 'Processing...' : (foundCust ? 'Confirm Sale & Award Points' : 'Register Customer & Sale')}
              </button>
              
              <button 
                onClick={() => processSale(true)}
                disabled={isCheckingOut}
                style={{ padding: '0.75rem', background: 'transparent', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', fontWeight: 500, cursor: 'pointer' }}
              >
                Skip & Proceed as Guest
              </button>

              <button 
                onClick={() => setCheckoutModal(false)}
                disabled={isCheckingOut}
                style={{ padding: '0.5rem', background: 'none', border: 'none', color: 'var(--danger)', fontWeight: 500, cursor: 'pointer', marginTop: '0.5rem' }}
              >
                Cancel Checkout
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Bill Preview Modal */}
      <BillPreview 
        isOpen={billData !== null} 
        onClose={() => setBillData(null)} 
        billData={billData} 
      />
    </div>
  );
}

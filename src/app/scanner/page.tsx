'use client';
import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Scan, Send, Camera, X, CheckCircle } from 'lucide-react';
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode';

function ScannerContent() {
  const searchParams = useSearchParams();
  const initialSessionId = searchParams.get('session') || '';
  
  const [sessionId, setSessionId] = useState(initialSessionId);
  const [sku, setSku] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [scanCount, setScanCount] = useState(0);
  const [lastScanned, setLastScanned] = useState('');

  const [isSecure, setIsSecure] = useState(true);
  
  // Cooldown ref to prevent duplicate rapid scans
  const lastScanTimeRef = useRef<number>(0);
  const lastScanSkuRef = useRef<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsSecure(window.isSecureContext || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    }
  }, []);

  const submitScan = async (targetSku: string) => {
    if (!sessionId || !targetSku) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionId.toLowerCase(), sku: targetSku })
      });

      if (res.ok) {
        toast.success(`Scanned: ${targetSku} ✅`);
        setSku('');
        setScanCount(prev => prev + 1);
        setLastScanned(targetSku);
      } else {
        toast.error('Failed to send scan. Try again.');
      }
    } catch (_err) {
      toast.error('Connection Dropped.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isCameraOpen) return;

    let scanner: Html5QrcodeScanner | null = null;
    let timer: NodeJS.Timeout;

    timer = setTimeout(() => {
      scanner = new Html5QrcodeScanner(
        "reader",
        { 
          fps: 10, 
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
          supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA]
        },
        false
      );

      scanner.render(
        (decodedText) => {
          // Cooldown: ignore same barcode within 2 seconds
          const now = Date.now();
          if (decodedText === lastScanSkuRef.current && now - lastScanTimeRef.current < 2000) {
            return; // Skip duplicate rapid scan
          }
          lastScanSkuRef.current = decodedText;
          lastScanTimeRef.current = now;
          
          // Keep camera open — just submit the scan
          submitScan(decodedText);
        },
        () => {
          // ignore parsing stream errors
        }
      );
    }, 100);

    return () => {
      clearTimeout(timer);
      if (scanner) {
        scanner.clear().catch(e => console.error("Scanner clear:", e));
      }
    };
  }, [isCameraOpen, sessionId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitScan(sku);
  };

  return (
    <div className="fade-in" style={{ padding: '2rem', maxWidth: '400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', minHeight: '100vh', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <div style={{ background: 'var(--accent-primary)', width: '64px', height: '64px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
          <Scan size={32} />
        </div>
        <h1 style={{ marginBottom: '0.5rem', fontSize: '1.5rem' }}>Mobile Scanner</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Scan or enter barcodes to add items to the active POS terminal.</p>
      </div>

      <div className="card glass-panel" style={{ padding: '2rem' }}>
        {isCameraOpen ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                Scanner Active
                {scanCount > 0 && (
                  <span style={{ background: 'var(--accent-primary)', color: 'white', padding: '0.15rem 0.6rem', borderRadius: '2rem', fontSize: '0.75rem', fontWeight: 700 }}>
                    {scanCount} scanned
                  </span>
                )}
              </h3>
              <button 
                type="button"
                onClick={() => setIsCameraOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', display: 'flex', alignItems: 'center', fontWeight: 'bold' }}
              >
                <X size={20} /> Close
              </button>
            </div>
            
            {!isSecure && (
               <div style={{ padding: '1rem', background: '#ffebee', color: '#c62828', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', lineHeight: 1.4 }}>
                 <strong>Camera Blocked by Phone:</strong> Most modern mobile browsers (iOS/Android) completely disable camera access on `http://` network addresses for security. To test the camera on your phone, you must serve this application over HTTPS. You can still manually type barcodes below.
               </div>
            )}

            <div id="reader" style={{ width: '100%', minHeight: '300px', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '2px solid var(--border-light)', background: 'var(--bg-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}></div>
            
            {lastScanned ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', color: '#065f46' }}>
                <CheckCircle size={16} />
                <span>Last scanned: <strong>{lastScanned}</strong></span>
              </div>
            ) : (
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center', margin: 0 }}>Camera stays open — keep scanning!</p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>SESSION ID</label>
              <input 
                type="text" 
                value={sessionId} 
                onChange={e => setSessionId(e.target.value)}
                placeholder="e.g. 5x8a2"
                required
                style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', outline: 'none', background: 'var(--bg-secondary)', fontSize: '1rem', textTransform: 'lowercase', transition: 'border-color 0.2s', fontFamily: 'monospace' }} 
              />
            </div>
            
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>BARCODE / SKU</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input 
                  type="text" 
                  value={sku} 
                  onChange={e => setSku(e.target.value)}
                  placeholder="Scan or type barcode"
                  required
                  style={{ flex: 1, minWidth: 0, padding: '1rem', borderRadius: 'var(--radius-md)', border: '2px solid var(--border-light)', outline: 'none', background: 'var(--bg-primary)', fontSize: '1.25rem', fontWeight: 500, transition: 'border-color 0.2s' }} 
                />
                <button
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  style={{ flexShrink: 0, width: '64px', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent-primary)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  title="Open Camera"
                >
                  <Camera size={24} />
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              className="btn-primary" 
              disabled={isSubmitting || !sessionId || !sku}
              style={{ padding: '1rem', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', opacity: (isSubmitting || !sessionId || !sku) ? 0.7 : 1 }}
            >
              {isSubmitting ? 'Sending...' : (
                <>
                  <Send size={18} />
                  Send to POS
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ScannerView() {
  return (
    <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading scanner interface...</div>}>
      <ScannerContent />
    </Suspense>
  );
}

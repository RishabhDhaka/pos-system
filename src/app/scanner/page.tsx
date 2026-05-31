'use client';
import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Scan, Send, Camera, X, CheckCircle, Upload, Loader2 } from 'lucide-react';
import { BrowserMultiFormatReader, NotFoundException, BarcodeFormat, DecodeHintType } from '@zxing/library';

function ScannerContent() {
  const searchParams = useSearchParams();
  const initialSessionId = searchParams.get('session') || '';

  const [sessionId, setSessionId] = useState(initialSessionId);
  const [sku, setSku] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [scanCount, setScanCount] = useState(0);
  const [lastScanned, setLastScanned] = useState('');

  const [isImageProcessing, setIsImageProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSecure, setIsSecure] = useState(true);

  // Cooldown ref to prevent duplicate rapid scans
  const lastScanTimeRef = useRef<number>(0);
  const lastScanSkuRef = useRef<string>('');
  const isSubmittingRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsSecure(window.isSecureContext || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    }
  }, []);

  const submitScan = async (targetSku: string) => {
    if (!sessionId || !targetSku || isSubmittingRef.current) return;
    setIsSubmitting(true);
    isSubmittingRef.current = true;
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
      isSubmittingRef.current = false;
    }
  };

  const handleImageCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImageProcessing(true);
    let codeReader: BrowserMultiFormatReader | null = null;
    let imageUrl: string | null = null;

    try {
      imageUrl = URL.createObjectURL(file);

      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.CODE_128
      ]);

      codeReader = new BrowserMultiFormatReader(hints);

      const imgElement = document.createElement('img');
      imgElement.src = imageUrl;

      // Wait for image to load before decoding
      await new Promise((resolve, reject) => {
        imgElement.onload = resolve;
        imgElement.onerror = reject;
      });

      const result = await codeReader.decodeFromImageElement(imgElement);
      if (result) {
        const decodedText = result.getText();
        submitScan(decodedText);
      }

    } catch (err) {
      console.error(err);
      toast.error('Could not detect a clear barcode in that photo. Try again!');
    } finally {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      if (codeReader) codeReader.reset();
      setIsImageProcessing(false);
      // Reset input so the exact same file can be selected again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (!isCameraOpen) return;

    let active = true;
    let stream: MediaStream | null = null;
    let scanInterval: NodeJS.Timeout;
    let zxingReader: BrowserMultiFormatReader | null = null;

    const handleSuccessfulScan = (decodedText: string) => {
      if (isSubmittingRef.current) return;

      const now = Date.now();

      // Prevent repeated scanning of the SAME product
      if (decodedText === lastScanSkuRef.current) {
        if (now - lastScanTimeRef.current < 8000) return;
      } else {
        if (now - lastScanTimeRef.current < 2000) return;
      }

      lastScanSkuRef.current = decodedText;
      lastScanTimeRef.current = now;

      // Submit the scan and IMMEDIATELY close the camera to guarantee no duplicate rapid scans
      submitScan(decodedText);
      setIsCameraOpen(false);
    };

    const startZxingFallback = () => {
      if (!active) return;
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.CODE_128
      ]);

      zxingReader = new BrowserMultiFormatReader(hints);
      zxingReader.decodeFromVideoDevice(undefined, 'video-scanner', (result, err) => {
        if (result) {
          handleSuccessfulScan(result.getText());
        }
      }).catch(e => console.error("ZXing Camera Error:", e));
    };

    const startScanner = async () => {
      const videoEl = document.getElementById('video-scanner') as HTMLVideoElement;
      if (!videoEl) return;

      // 1. Try Native Google ML Kit first (Hardware Accelerated)
      const hasNativeDetector = ('BarcodeDetector' in window);

      if (hasNativeDetector) {
        try {
          const barcodeDetector = new (window as any).BarcodeDetector({
            formats: ['upc_a', 'upc_e', 'ean_13', 'ean_8', 'code_128']
          });

          // Request highest resolution rear camera
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
          });

          if (!active) {
            stream.getTracks().forEach(track => track.stop());
            return;
          }

          videoEl.srcObject = stream;
          videoEl.onloadedmetadata = () => { videoEl.play(); };

          // Poll detector at 5 FPS
          scanInterval = setInterval(async () => {
            if (!active || videoEl.readyState < 2) return;
            try {
              const barcodes = await barcodeDetector.detect(videoEl);
              if (barcodes && barcodes.length > 0) {
                handleSuccessfulScan(barcodes[0].rawValue);
              }
            } catch (err) {
              // Ignore frames where detector fails
            }
          }, 200);

        } catch (err) {
          console.warn("Native ML Kit failed or blocked. Falling back to ZXing Engine.", err);
          startZxingFallback();
        }
      } else {
        // 2. Fallback to Javascript Engine if ML Kit is completely unsupported (e.g. Firefox)
        startZxingFallback();
      }
    };

    startScanner();

    return () => {
      active = false;
      if (scanInterval) clearInterval(scanInterval);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (zxingReader) {
        zxingReader.reset();
      }
    };
  }, [isCameraOpen, sessionId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitScan(sku);
  };

  return (
    <div className="fade-in" style={{ padding: '2rem', maxWidth: '400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', minHeight: '100vh', justifyContent: 'center' }}>
      <style>{`
        @keyframes scan-laser {
          0% { top: 15%; opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { top: 85%; opacity: 0; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        .laser-beam {
          position: absolute;
          left: 15%;
          right: 15%;
          height: 3px;
          background: #ff3b30;
          box-shadow: 0 0 10px #ff3b30, 0 0 20px #ff3b30;
          animation: scan-laser 2.5s infinite ease-in-out;
          z-index: 10;
        }
        .scanner-overlay {
          position: absolute;
          inset: 0;
          border-top: 40px solid rgba(0, 0, 0, 0.45);
          border-bottom: 40px solid rgba(0, 0, 0, 0.45);
          border-left: 30px solid rgba(0, 0, 0, 0.45);
          border-right: 30px solid rgba(0, 0, 0, 0.45);
          pointer-events: none;
          z-index: 5;
        }
        .reticle-corner {
          position: absolute;
          width: 25px;
          height: 25px;
          border-color: #ff3b30;
          border-style: solid;
          z-index: 6;
        }
        .top-left { top: 40px; left: 30px; border-width: 4px 0 0 4px; }
        .top-right { top: 40px; right: 30px; border-width: 4px 4px 0 0; }
        .bottom-left { bottom: 40px; left: 30px; border-width: 0 0 4px 4px; }
        .bottom-right { bottom: 40px; right: 30px; border-width: 0 4px 4px 0; }
      `}</style>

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
                <strong>Camera Blocked by Phone:</strong> Most modern mobile browsers (iOS/Android) completely disable camera access on \`http://\` network addresses for security. To test the camera on your phone, you must serve this application over HTTPS. You can still manually type barcodes below.
              </div>
            )}

            <div style={{ position: 'relative', width: '100%', minHeight: '320px', borderRadius: '0.5rem', overflow: 'hidden', border: '2px solid var(--border-light)', background: 'black', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <video id="video-scanner" autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }}></video>

              <div className="scanner-overlay"></div>
              <div className="reticle-corner top-left"></div>
              <div className="reticle-corner top-right"></div>
              <div className="reticle-corner bottom-left"></div>
              <div className="reticle-corner bottom-right"></div>
              <div className="laser-beam"></div>

              <div style={{ position: 'absolute', bottom: '15px', left: 0, right: 0, textAlign: 'center', color: 'white', zIndex: 10, fontSize: '0.85rem', fontWeight: 600, textShadow: '0 2px 4px rgba(0,0,0,0.9)' }}>
                Align barcode inside the frame
              </div>
            </div>

            {lastScanned ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', color: '#065f46' }}>
                <CheckCircle size={16} />
                <span>Last scanned: <strong>{lastScanned}</strong></span>
              </div>
            ) : (
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center', margin: 0 }}>Camera will close automatically after a successful scan!</p>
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
                  required={!isImageProcessing}
                  style={{ flex: 1, minWidth: 0, padding: '1rem', borderRadius: 'var(--radius-md)', border: '2px solid var(--border-light)', outline: 'none', background: 'var(--bg-primary)', fontSize: '1.25rem', fontWeight: 500, transition: 'border-color 0.2s' }}
                />

                {/* Live Video Scanner Button */}
                <button
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  style={{ flexShrink: 0, width: '56px', borderRadius: 'var(--radius-md)', border: 'none', background: 'var(--accent-primary)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  title="Live Video Scanner"
                >
                  <Camera size={24} />
                </button>

                {/* Photo Capture / Upload Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isImageProcessing}
                  style={{ flexShrink: 0, width: '56px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', cursor: isImageProcessing ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  title="Take High-Res Photo"
                >
                  {isImageProcessing ? <Loader2 size={24} className="animate-spin" /> : <Upload size={24} />}
                </button>

                {/* Hidden File Input for Native Camera App */}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleImageCapture}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting || !sessionId || (!sku && !isImageProcessing)}
              style={{ padding: '1rem', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', opacity: (isSubmitting || !sessionId || (!sku && !isImageProcessing)) ? 0.7 : 1 }}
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

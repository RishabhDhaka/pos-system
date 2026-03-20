'use client';
import { Printer, X } from 'lucide-react';

export interface BillItem {
  name: string;
  sku?: string;
  quantity: number;
  priceAtSale: number;
}

export interface BillData {
  invoiceNo: string;
  date: string;
  time: string;
  customerName?: string;
  customerPhone?: string;
  items: BillItem[];
  subtotal: number;
  pointsDiscount: number;
  grandTotal: number;
}

interface BillPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  billData: BillData | null;
}

function numberToWords(num: number): string {
  if (num === 0) return 'Zero';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const convert = (n: number): string => {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  };

  const intPart = Math.floor(num);
  const decPart = Math.round((num - intPart) * 100);
  let result = 'Rupees ' + convert(intPart);
  if (decPart > 0) result += ' and ' + convert(decPart) + ' Paise';
  return result + ' Only';
}

// Inline styles for the bill (so they survive print isolation)
const S = {
  overlay: {
    position: 'fixed' as const, inset: 0, backgroundColor: 'rgba(0,0,0,0.55)',
    backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex',
    alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s ease-out'
  },
  wrapper: {
    width: '95%', maxWidth: '440px', maxHeight: '90vh', display: 'flex',
    flexDirection: 'column' as const, borderRadius: '1rem',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow: 'hidden',
    backgroundColor: 'var(--bg-primary)'
  },
  toolbar: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-light)',
    backgroundColor: 'var(--bg-secondary)', flexShrink: 0 as const
  },
  scrollArea: {
    flex: 1, overflowY: 'auto' as const, padding: '0'
  },
  bill: {
    width: '100%', padding: '1.5rem', fontFamily: "'Courier New', Courier, monospace",
    fontSize: '12px', lineHeight: 1.5, color: '#000', backgroundColor: '#fff'
  },
  blankLine: {
    borderBottom: '1px dashed #aaa', display: 'inline-block', minWidth: '180px',
    height: '1.2em', verticalAlign: 'bottom'
  },
  blankLineFull: {
    borderBottom: '1px dashed #aaa', display: 'block', width: '100%',
    height: '1.2em', margin: '2px 0'
  },
  hr: {
    border: 'none', borderTop: '1px dashed #555', margin: '8px 0'
  },
  hrThick: {
    border: 'none', borderTop: '2px solid #333', margin: '8px 0'
  },
  center: {
    textAlign: 'center' as const
  },
  right: {
    textAlign: 'right' as const
  },
  bold: {
    fontWeight: 'bold' as const
  },
  table: {
    width: '100%', borderCollapse: 'collapse' as const, fontSize: '11px'
  },
  th: {
    padding: '4px 2px', borderBottom: '1px solid #333', borderTop: '1px solid #333',
    fontWeight: 'bold' as const, fontSize: '10px', textTransform: 'uppercase' as const
  },
  td: {
    padding: '3px 2px', verticalAlign: 'top' as const
  }
};

export default function BillPreview({ isOpen, onClose, billData }: BillPreviewProps) {
  if (!isOpen || !billData) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={S.overlay}>
      <div style={S.wrapper}>
        {/* Toolbar — hidden during print */}
        <div style={S.toolbar} className="bill-toolbar">
          <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>Invoice Preview</h3>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              onClick={handlePrint}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.5rem 1.25rem', borderRadius: '0.5rem', border: 'none',
                backgroundColor: 'var(--accent-primary)', color: 'white',
                fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem'
              }}
            >
              <Printer size={16} /> Print
            </button>
            <button
              onClick={onClose}
              style={{
                display: 'flex', alignItems: 'center', padding: '0.5rem',
                borderRadius: '0.5rem', border: '1px solid var(--border-light)',
                backgroundColor: 'transparent', cursor: 'pointer', color: 'var(--text-secondary)'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Bill Content */}
        <div style={S.scrollArea}>
          <div id="bill-print-area" style={S.bill}>
            {/* ═══ COMPANY HEADER (blank for manual fill) ═══ */}
            <div style={{ ...S.center, marginBottom: '12px' }}>
              <div style={{ fontSize: '16px', fontWeight: 'bold', letterSpacing: '1px', marginBottom: '6px' }}>
                <span style={S.blankLine}>&nbsp;</span>
              </div>
              <div style={{ fontSize: '10px', color: '#555', marginBottom: '2px' }}>
                Company Name
              </div>

              <div style={{ margin: '6px 0' }}>
                <span style={{ fontSize: '10px', color: '#555' }}>Address: </span>
                <span style={S.blankLine}>&nbsp;</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '10px' }}>
                  <span style={{ color: '#555' }}>GSTIN: </span>
                  <span style={{ ...S.blankLine, minWidth: '140px' }}>&nbsp;</span>
                </span>
              </div>

              <div style={{ margin: '4px 0' }}>
                <span style={{ fontSize: '10px' }}>
                  <span style={{ color: '#555' }}>Contact: </span>
                  <span style={{ ...S.blankLine, minWidth: '120px' }}>&nbsp;</span>
                </span>
              </div>
            </div>

            <hr style={S.hrThick} />

            {/* ═══ INVOICE TITLE ═══ */}
            <div style={{ ...S.center, ...S.bold, fontSize: '14px', margin: '6px 0', letterSpacing: '3px' }}>
              *** Invoice ***
            </div>

            <hr style={S.hr} />

            {/* ═══ INVOICE META ═══ */}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', margin: '4px 0' }}>
              <span>Invoice No: <b>{billData.invoiceNo}</b></span>
              <span>Date: <b>{billData.date}</b></span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', margin: '4px 0 8px' }}>
              <span>Time: <b>{billData.time}</b></span>
            </div>

            {billData.customerName && (
              <div style={{ fontSize: '11px', marginBottom: '4px' }}>
                Customer: <b>{billData.customerName}</b>
                {billData.customerPhone && (
                  <span style={{ marginLeft: '12px' }}>Ph: <b>{billData.customerPhone}</b></span>
                )}
              </div>
            )}

            <hr style={S.hr} />

            {/* ═══ ITEMS TABLE ═══ */}
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={{ ...S.th, width: '24px', textAlign: 'center' }}>#</th>
                  <th style={{ ...S.th, textAlign: 'left' }}>Item</th>
                  <th style={{ ...S.th, width: '34px', textAlign: 'center' }}>Qty</th>
                  <th style={{ ...S.th, width: '56px', textAlign: 'right' }}>Rate</th>
                  <th style={{ ...S.th, width: '64px', textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {billData.items.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px dotted #ccc' }}>
                    <td style={{ ...S.td, textAlign: 'center' }}>{idx + 1}</td>
                    <td style={S.td}>
                      <div style={S.bold}>{item.name}</div>
                      {item.sku && <div style={{ fontSize: '9px', color: '#888' }}>{item.sku}</div>}
                    </td>
                    <td style={{ ...S.td, textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ ...S.td, textAlign: 'right' }}>₹{item.priceAtSale.toFixed(2)}</td>
                    <td style={{ ...S.td, textAlign: 'right', fontWeight: 'bold' }}>₹{(item.quantity * item.priceAtSale).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <hr style={S.hrThick} />

            {/* ═══ TOTALS ═══ */}
            <div style={{ fontSize: '11px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', margin: '3px 0' }}>
                <span>Subtotal:</span>
                <span>₹{billData.subtotal.toFixed(2)}</span>
              </div>

              {billData.pointsDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', margin: '3px 0', color: '#dc2626' }}>
                  <span>Loyalty Points Discount:</span>
                  <span>-₹{billData.pointsDiscount.toFixed(2)}</span>
                </div>
              )}

              {/* Tax lines — blank for manual fill */}
              <div style={{ display: 'flex', justifyContent: 'space-between', margin: '3px 0' }}>
                <span>CGST:</span>
                <span style={S.blankLine}>&nbsp;</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', margin: '3px 0' }}>
                <span>SGST:</span>
                <span style={S.blankLine}>&nbsp;</span>
              </div>

              <hr style={S.hr} />

              <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0', fontSize: '14px', fontWeight: 'bold' }}>
                <span>GRAND TOTAL:</span>
                <span>₹{billData.grandTotal.toFixed(2)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', margin: '3px 0' }}>
                <span>Round Off:</span>
                <span>₹{(Math.round(billData.grandTotal) - billData.grandTotal).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', margin: '3px 0', fontSize: '13px', fontWeight: 'bold' }}>
                <span>Net Payable:</span>
                <span>₹{Math.round(billData.grandTotal).toFixed(2)}</span>
              </div>
            </div>

            <hr style={S.hr} />

            {/* ═══ AMOUNT IN WORDS ═══ */}
            <div style={{ fontSize: '10px', margin: '6px 0', fontStyle: 'italic' }}>
              <b>Amount (in words):</b><br />
              {numberToWords(Math.round(billData.grandTotal))}
            </div>

            <hr style={S.hrThick} />

            {/* ═══ TERMS ═══ */}
            <div style={{ fontSize: '9px', color: '#555', margin: '6px 0', lineHeight: 1.6 }}>
              <b>Terms &amp; Conditions:</b><br />
              1. Goods once sold will not be taken back or exchanged.<br />
              2. No refund on discounted items.<br />
              3. Please retain this bill for any future reference.<br />
              4. E. &amp; O.E.
            </div>

            <hr style={S.hr} />

            {/* ═══ FOOTER ═══ */}
            <div style={{ ...S.center, fontSize: '11px', margin: '10px 0 4px', fontWeight: 'bold' }}>
              Thank you for shopping with us!
            </div>
            <div style={{ ...S.center, fontSize: '9px', color: '#888' }}>
              *** Have a great day! ***
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

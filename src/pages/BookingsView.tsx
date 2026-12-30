import { useState } from 'react';
import {
  Calendar,
  MapPin,
  MessageSquare,
  FileText,
  Star,
  Send,
  CreditCard,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../data/catalog';
import type { Booking, UserProfile } from '../types';

interface Props {
  bookings: Booking[];
  user: UserProfile | null;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}

const STATUS_BADGE: Record<Booking['status'], string> = {
  Pending: 'badge-amber',
  Confirmed: 'badge-teal',
  'Technician assigned': 'badge-teal',
  'Technician on the way': 'badge-teal',
  'Service started': 'badge-navy',
  'Service completed': 'badge-green',
  Cancelled: 'badge-danger',
};

export function BookingsView({ bookings, user, onRefresh, onToast }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(bookings[0]?.id || null);
  const [chatInput, setChatInput] = useState('');
  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const filtered = bookings.filter((b) => {
    if (filter === 'active') return !['Service completed', 'Cancelled'].includes(b.status);
    if (filter === 'completed') return b.status === 'Service completed';
    return true;
  });

  const activeBooking = filtered.find((b) => b.id === selectedId) || filtered[0] || null;

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBooking || !chatInput.trim()) return;
    try {
      await api.sendMessage(activeBooking.id, 'customer', user?.name || activeBooking.customerName, chatInput.trim());
      setChatInput('');
      onRefresh();
    } catch {
      onToast('Could not send message.');
    }
  }

  async function cancelBooking(id: string) {
    try {
      await api.updateBookingStatus(id, { status: 'Cancelled', note: 'Cancelled by customer.' });
      onToast('Booking cancelled.');
      onRefresh();
    } catch {
      onToast('Could not cancel booking.');
    }
  }

  async function recordDemoPay(id: string) {
    try {
      const res = await api.demoPayment(id, 'UPI');
      onToast(res.message);
      onRefresh();
    } catch {
      onToast('Payment recording failed.');
    }
  }

  async function submitReview(id: string) {
    if (!reviewText.trim()) return;
    try {
      await api.reviewBooking(id, ratingVal, reviewText.trim());
      setReviewText('');
      onToast('Thank you for reviewing your technician!');
      onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Review failed.');
    }
  }

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: 26 }}>Bookings & Live Tracking</h1>
          <p className="small muted">Track technician progress, chat directly, review quotations, and download digital invoices.</p>
        </div>
        <div className="chip-row">
          <button className={`chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All ({bookings.length})</button>
          <button className={`chip ${filter === 'active' ? 'active' : ''}`} onClick={() => setFilter('active')}>Active</button>
          <button className={`chip ${filter === 'completed' ? 'active' : ''}`} onClick={() => setFilter('completed')}>Completed</button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36 }}>
          <h3>No bookings found</h3>
          <p className="small muted" style={{ marginTop: 6 }}>Select any appliance from Home or Categories to book your first service.</p>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          {/* Booking list */}
          <div className="stack-sm">
            {filtered.map((b) => {
              const active = activeBooking?.id === b.id;
              return (
                <button
                  key={b.id}
                  className="card"
                  style={{
                    textAlign: 'left',
                    borderColor: active ? 'var(--teal)' : 'var(--border)',
                    background: active ? 'var(--teal-soft)' : 'var(--surface)',
                  }}
                  onClick={() => setSelectedId(b.id)}
                >
                  <div className="row-between">
                    <strong className="small">{b.bookingRef}</strong>
                    <span className={`badge ${STATUS_BADGE[b.status]}`}>{b.status}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 16, marginTop: 6 }}>{b.serviceName}</div>
                  <div className="small muted">{b.applianceName} · {b.providerType === 'brand' ? `${b.brandName} Directory` : b.technicianName}</div>
                  <div className="row-between small" style={{ marginTop: 10 }}>
                    <span><Calendar size={12} style={{ verticalAlign: -1, marginRight: 4 }} />{b.scheduledDate} · {b.timeSlot}</span>
                    <strong>{formatINR(b.finalPrice || b.estimatedPrice)}</strong>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail pane */}
          {activeBooking && (
            <div className="card stack-md">
              <div className="row-between">
                <div>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="badge badge-navy">{activeBooking.bookingRef}</span>
                    {activeBooking.emergency && <span className="badge badge-amber"><AlertTriangle size={11} /> Emergency</span>}
                  </div>
                  <h2 style={{ fontSize: 20, marginTop: 6 }}>{activeBooking.serviceName}</h2>
                  <p className="small muted">{activeBooking.applianceName}</p>
                </div>
                <span className={`badge ${STATUS_BADGE[activeBooking.status]}`}>{activeBooking.status}</span>
              </div>

              <div className="stack-sm small" style={{ background: 'var(--surface-subtle)', padding: 12, borderRadius: 12 }}>
                <div className="row"><MapPin size={14} color="var(--teal)" /><span>{activeBooking.addressText}</span></div>
                <div className="row-between">
                  <span>Provider</span>
                  <strong>{activeBooking.providerType === 'brand' ? `${activeBooking.brandName} Official Support` : activeBooking.technicianName || 'Assigning'}</strong>
                </div>
                <div className="row-between">
                  <span>Estimated / Final</span>
                  <strong>{formatINR(activeBooking.estimatedPrice)}{activeBooking.finalPrice ? ` → Final ${formatINR(activeBooking.finalPrice)}` : ' (est.)'}</strong>
                </div>
                <div className="row-between">
                  <span>Payment</span>
                  <strong>{activeBooking.paymentStatus}</strong>
                </div>
              </div>

              {/* Service transparency notes */}
              {(activeBooking.quotationNotes || activeBooking.beforeNotes || activeBooking.afterNotes) && (
                <div className="card" style={{ background: 'var(--navy-soft)', padding: 12 }}>
                  <div className="small stack-sm">
                    <strong>Service Transparency Report</strong>
                    {activeBooking.quotationNotes && <div><span className="muted">Quotation:</span> {activeBooking.quotationNotes}</div>}
                    {activeBooking.beforeNotes && <div><span className="muted">Before check:</span> {activeBooking.beforeNotes}</div>}
                    {activeBooking.afterNotes && <div><span className="muted">After work:</span> {activeBooking.afterNotes}</div>}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <button className="btn btn-outline btn-sm" onClick={() => setInvoiceBooking(activeBooking)}>
                  <FileText size={14} /> Digital Invoice
                </button>
                {activeBooking.status !== 'Cancelled' && activeBooking.paymentStatus === 'Pending' && (
                  <button className="btn btn-teal btn-sm" onClick={() => recordDemoPay(activeBooking.id)}>
                    <CreditCard size={14} /> Mark Demo Paid (UPI)
                  </button>
                )}
                {!['Service completed', 'Cancelled'].includes(activeBooking.status) && (
                  <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(activeBooking.id)}>
                    Cancel Booking
                  </button>
                )}
              </div>

              {/* Status timeline */}
              <div className="stack-sm">
                <strong className="small">Status History</strong>
                <div className="timeline">
                  {activeBooking.history.map((h) => (
                    <div key={h.id} className="timeline-item small">
                      <span className="timeline-dot" />
                      <strong>{h.status}</strong> — <span className="muted">{h.note}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* In-app chat */}
              <div className="stack-sm">
                <strong className="small"><MessageSquare size={14} style={{ verticalAlign: -2, marginRight: 5 }} />In-App Technician Chat</strong>
                <div className="chat-window" style={{ maxHeight: 210 }}>
                  {activeBooking.messages.length === 0 ? (
                    <p className="small muted">No messages yet. Share gate instructions or appliance questions.</p>
                  ) : (
                    activeBooking.messages.map((m) => (
                      <div key={m.id} className={`chat-bubble ${m.senderRole === 'customer' ? 'user' : 'assistant'}`}>
                        <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 2 }}>{m.senderName}</div>
                        {m.message}
                      </div>
                    ))
                  )}
                </div>
                <form className="row" onSubmit={sendChat}>
                  <input className="input" placeholder="Message your technician…" value={chatInput} onChange={(e) => setChatInput(e.target.value)} />
                  <button className="btn btn-primary btn-sm" type="submit" aria-label="Send message"><Send size={15} /></button>
                </form>
              </div>

              {/* Review completed service */}
              {activeBooking.status === 'Service completed' && (
                <div className="card" style={{ background: 'var(--green-soft)' }}>
                  {activeBooking.rating ? (
                    <div className="small">
                      <strong><CheckCircle2 size={14} style={{ verticalAlign: -2, marginRight: 4 }} />Reviewed ({activeBooking.rating}/5 ★):</strong> {activeBooking.reviewComment}
                    </div>
                  ) : (
                    <div className="stack-sm">
                      <strong className="small">Rate your completed service</strong>
                      <div className="row">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" className={`chip ${ratingVal >= n ? 'active' : ''}`} onClick={() => setRatingVal(n)}>
                            <Star size={12} /> {n}
                          </button>
                        ))}
                      </div>
                      <input className="input" placeholder="Share feedback on punctuality, cleaning quality, pricing…" value={reviewText} onChange={(e) => setReviewText(e.target.value)} />
                      <button className="btn btn-primary btn-sm" onClick={() => submitReview(activeBooking.id)}>Submit Review</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Printable Digital Invoice Modal */}
      {invoiceBooking && (
        <div className="modal-backdrop" onClick={() => setInvoiceBooking(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="row-between" style={{ marginBottom: 14 }}>
              <div>
                <h3>HomeEase Digital Invoice</h3>
                <p className="small muted">Reference: {invoiceBooking.bookingRef}</p>
              </div>
              <button className="icon-btn" onClick={() => setInvoiceBooking(null)}><X size={18} /></button>
            </div>
            <div className="stack-sm small" style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '14px 0' }}>
              <div className="row-between"><span>Customer</span><strong>{invoiceBooking.customerName}</strong></div>
              <div className="row-between"><span>Service</span><strong>{invoiceBooking.serviceName}</strong></div>
              <div className="row-between"><span>Appliance</span><strong>{invoiceBooking.applianceName}</strong></div>
              <div className="row-between"><span>Provider</span><strong>{invoiceBooking.technicianName || invoiceBooking.brandName || 'HomeEase'}</strong></div>
              <div className="row-between"><span>Scheduled</span><strong>{invoiceBooking.scheduledDate}</strong></div>
              <div className="row-between"><span>Payment Status</span><strong>{invoiceBooking.paymentStatus}</strong></div>
              <div className="row-between" style={{ fontSize: 16, marginTop: 6 }}>
                <strong>Total Amount</strong>
                <strong>{formatINR(invoiceBooking.finalPrice || invoiceBooking.estimatedPrice)}</strong>
              </div>
            </div>
            <p className="small muted" style={{ margin: '12px 0' }}>
              Demo invoice receipt for service record keeping. Live GST-compliant invoicing enables once a payment gateway is configured.
            </p>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => window.print()}>Print / Save PDF</button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Star, MapPin, ToggleLeft, ToggleRight, Send } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../data/catalog';
import type { Booking, Technician } from '../types';

interface Props {
  technicians: Technician[];
  onToast: (msg: string) => void;
  onGlobalRefresh: () => void;
}

const NEXT_STATUS: Record<string, Booking['status'] | null> = {
  Pending: 'Confirmed',
  Confirmed: 'Technician assigned',
  'Technician assigned': 'Technician on the way',
  'Technician on the way': 'Service started',
  'Service started': 'Service completed',
  'Service completed': null,
  Cancelled: null,
};

export function TechnicianDashboard({ technicians, onToast, onGlobalRefresh }: Props) {
  const [selectedTechId, setSelectedTechId] = useState<string>('tech-1');
  const activeTech = technicians.find((t) => t.id === selectedTechId) || technicians[0] || null;
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [beforeNotes, setBeforeNotes] = useState('');
  const [afterNotes, setAfterNotes] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [finalPrice, setFinalPrice] = useState('');
  const [chatMsg, setChatMsg] = useState('');
  const [available, setAvailable] = useState(activeTech?.available ?? true);

  async function loadJobs() {
    const res = await api.getBookings('technician', activeTech?.id);
    setBookings(res.bookings);
    if (!selectedId && res.bookings[0]) setSelectedId(res.bookings[0].id);
  }

  useEffect(() => {
    loadJobs().catch(() => {});
  }, [activeTech?.id]);

  const current = bookings.find((b) => b.id === selectedId) || bookings[0] || null;

  useEffect(() => {
    if (current) {
      setBeforeNotes(current.beforeNotes || '');
      setAfterNotes(current.afterNotes || '');
      setQuoteNotes(current.quotationNotes || '');
      setFinalPrice(current.finalPrice ? String(current.finalPrice) : String(current.estimatedPrice));
    }
  }, [current?.id]);

  const completed = bookings.filter((b) => b.status === 'Service completed');
  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const estEarnings = completed.reduce((acc, b) => acc + (b.finalPrice || b.estimatedPrice), 0);

  async function updateStatus(status: Booking['status'], note: string) {
    if (!current) return;
    try {
      await api.updateBookingStatus(current.id, {
        status,
        note,
        technicianId: activeTech?.id,
        finalPrice: Number(finalPrice) > 0 ? Number(finalPrice) : undefined,
        beforeNotes,
        afterNotes,
        quotationNotes: quoteNotes,
      });
      onToast(`Job ${current.bookingRef} moved to ${status}`);
      await loadJobs();
      onGlobalRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function toggleAvail() {
    if (!activeTech) return;
    const next = !available;
    setAvailable(next);
    await api.setTechnicianAvailability(activeTech.id, next);
    onToast(next ? 'You are now visible as Available' : 'Marked as Unavailable');
  }

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!current || !chatMsg.trim()) return;
    await api.sendMessage(current.id, 'technician', activeTech?.name || 'Technician', chatMsg.trim());
    setChatMsg('');
    await loadJobs();
  }

  return (
    <div className="stack-lg">
      <div className="notice small">
        <strong>Technician Portal Preview:</strong> Showing live assigned & pending bookings for <strong>{activeTech?.name || 'Rajesh Nair'}</strong>. Changes persist straight to the HomeEase database and reflect in the Customer & Admin views.
      </div>

      {/* Technician Header */}
      <div className="card row-between">
        <div className="row">
          {activeTech && <img src={activeTech.photo} alt={activeTech.name} className="tech-avatar" />}
          <div>
            <h1 style={{ fontSize: 22 }}>{activeTech?.name || 'Technician Dashboard'}</h1>
            <p className="small muted">{activeTech?.area}, {activeTech?.city} · {activeTech?.specializations.join(', ')}</p>
          </div>
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 'auto', minWidth: 165, padding: '7px 10px', fontSize: 13 }}
            aria-label="Switch technician account"
            value={selectedTechId}
            onChange={(e) => setSelectedTechId(e.target.value)}
          >
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>{t.name} ({t.city})</option>
            ))}
          </select>
          <button className="btn btn-outline btn-sm" onClick={toggleAvail}>
            {available ? <ToggleRight size={18} color="var(--green)" /> : <ToggleLeft size={18} />}
            {available ? 'Available' : 'Paused'}
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid-4">
        <div className="card"><span className="small muted">Pending requests</span><div className="stat-value" style={{ marginTop: 4 }}>{pendingCount}</div></div>
        <div className="card"><span className="small muted">Active & total jobs</span><div className="stat-value" style={{ marginTop: 4 }}>{bookings.length}</div></div>
        <div className="card"><span className="small muted">Completed earnings (est.)</span><div className="stat-value" style={{ marginTop: 4 }}>{formatINR(estEarnings)}</div></div>
        <div className="card"><span className="small muted">Average rating</span><div className="stat-value" style={{ marginTop: 4 }}><Star size={20} color="#eab308" style={{ verticalAlign: -2 }} /> {activeTech?.rating ?? 4.9}</div></div>
      </div>

      {/* Job workspace */}
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="stack-sm">
          <h3>Assigned & Incoming Requests</h3>
          {bookings.map((b) => (
            <button
              key={b.id}
              className="card"
              style={{
                textAlign: 'left',
                borderColor: current?.id === b.id ? 'var(--teal)' : 'var(--border)',
                background: current?.id === b.id ? 'var(--teal-soft)' : 'var(--surface)',
              }}
              onClick={() => setSelectedId(b.id)}
            >
              <div className="row-between">
                <strong className="small">{b.bookingRef}</strong>
                <span className="badge badge-navy">{b.status}</span>
              </div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>{b.serviceName} · {b.applianceName}</div>
              <div className="small muted">{b.customerName} · {b.scheduledDate} · {b.timeSlot}</div>
            </button>
          ))}
        </div>

        {current && (
          <div className="card stack-md">
            <div className="row-between">
              <div>
                <span className="badge badge-teal">{current.status}</span>
                <h2 style={{ fontSize: 19, marginTop: 6 }}>{current.serviceName}</h2>
                <p className="small muted">{current.customerName} · {current.customerPhone}</p>
              </div>
              <strong>{formatINR(current.finalPrice || current.estimatedPrice)}</strong>
            </div>

            <div className="small" style={{ background: 'var(--surface-subtle)', padding: 12, borderRadius: 10 }}>
              <div className="row"><MapPin size={14} color="var(--teal)" />{current.addressText}</div>
              {current.issueDescription && <p className="muted" style={{ marginTop: 6 }}>Customer note: {current.issueDescription}</p>}
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="tech-quote">Quotation / Parts note</label>
                <input id="tech-quote" className="input" value={quoteNotes} onChange={(e) => setQuoteNotes(e.target.value)} placeholder="e.g., No parts needed" />
              </div>
              <div className="field">
                <label htmlFor="tech-final">Final amount (₹)</label>
                <input id="tech-final" className="input" type="number" value={finalPrice} onChange={(e) => setFinalPrice(e.target.value)} />
              </div>
            </div>

            <div className="field">
              <label htmlFor="tech-before">Before-service inspection note</label>
              <input id="tech-before" className="input" value={beforeNotes} onChange={(e) => setBeforeNotes(e.target.value)} placeholder="Observed dust / residue / issue before cleaning" />
            </div>
            <div className="field">
              <label htmlFor="tech-after">After-service report</label>
              <input id="tech-after" className="input" value={afterNotes} onChange={(e) => setAfterNotes(e.target.value)} placeholder="Work completed and tested" />
            </div>

            <div className="row" style={{ flexWrap: 'wrap' }}>
              {current.status === 'Pending' && (
                <>
                  <button className="btn btn-teal btn-sm" onClick={() => updateStatus('Confirmed', 'Accepted by technician.')}>
                    <CheckCircle2 size={14} /> Accept Request
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => updateStatus('Cancelled', 'Declined by technician.')}>
                    <XCircle size={14} /> Reject
                  </button>
                </>
              )}
              {current.status !== 'Pending' && NEXT_STATUS[current.status] && (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => updateStatus(NEXT_STATUS[current.status]!, `Technician updated status to ${NEXT_STATUS[current.status]}.`)}
                >
                  Advance → {NEXT_STATUS[current.status]}
                </button>
              )}
              <button className="btn btn-outline btn-sm" onClick={() => updateStatus(current.status, 'Saved updated quotation & report notes.')}>
                Save Report & Quote
              </button>
            </div>

            <div className="stack-sm">
              <strong className="small">Reply to Customer</strong>
              <div className="chat-window" style={{ maxHeight: 160 }}>
                {current.messages.map((m) => (
                  <div key={m.id} className={`chat-bubble ${m.senderRole === 'technician' ? 'user' : 'assistant'}`}>
                    <div style={{ fontSize: 11, opacity: 0.75 }}>{m.senderName}</div>
                    {m.message}
                  </div>
                ))}
              </div>
              <form className="row" onSubmit={sendReply}>
                <input className="input" placeholder="Send ETA or question…" value={chatMsg} onChange={(e) => setChatMsg(e.target.value)} />
                <button className="btn btn-primary btn-sm" type="submit"><Send size={14} /></button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, Plus, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../data/catalog';
import type { Booking, Offer, Technician } from '../types';

interface Props {
  onToast: (msg: string) => void;
  onGlobalRefresh: () => void;
}

export function AdminDashboard({ onToast, onGlobalRefresh }: Props) {
  const [tab, setTab] = useState<'overview' | 'technicians' | 'bookings' | 'offers' | 'complaints'>('overview');
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof api.adminOverview>> | null>(null);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountPercent, setDiscountPercent] = useState(15);

  async function loadAll() {
    const [ov, ts, bs, os] = await Promise.all([
      api.adminOverview(),
      api.getTechnicians({ includePending: true }),
      api.getBookings('admin'),
      api.getOffers(true),
    ]);
    setOverview(ov);
    setTechnicians(ts.technicians);
    setBookings(bs.bookings);
    setOffers(os.offers);
  }

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  async function verifyTech(id: string, status: Technician['verificationStatus']) {
    await api.verifyTechnician(id, status);
    onToast(`Technician marked as ${status}`);
    await loadAll();
    onGlobalRefresh();
  }

  async function createOffer(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createOffer({
        code,
        title,
        description: `Save ${discountPercent}% on eligible HomeEase appliance services.`,
        discountPercent,
        maxDiscount: 300,
        minOrder: 499,
        validUntil: '2027-06-30',
      });
      setCode('');
      setTitle('');
      onToast('Promotional coupon published!');
      await loadAll();
      onGlobalRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to create coupon.');
    }
  }

  async function resolveComplaint(id: string) {
    await api.updateComplaint(id, 'Resolved', 'Resolved by HomeEase Operations Admin.');
    onToast('Complaint marked Resolved');
    await loadAll();
  }

  const m = overview?.metrics;

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: 26 }}>HomeEase Admin Operations</h1>
          <p className="small muted">Verify technicians, monitor bookings, resolve complaints, and manage offers.</p>
        </div>
        <span className="badge badge-navy"><ShieldCheck size={13} /> Operations Panel</span>
      </div>

      <div className="chip-row">
        {(['overview', 'technicians', 'bookings', 'offers', 'complaints'] as const).map((t) => (
          <button key={t} className={`chip ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)} style={{ textTransform: 'capitalize' }}>
            {t}
          </button>
        ))}
      </div>

      {m && (
        <div className="grid-4">
          <div className="card"><span className="small muted">Total Bookings</span><div className="stat-value" style={{ marginTop: 4 }}>{m.bookingsTotal}</div></div>
          <div className="card"><span className="small muted">Pending Verifications</span><div className="stat-value" style={{ marginTop: 4, color: m.pendingVerifications > 0 ? 'var(--amber)' : 'var(--text)' }}>{m.pendingVerifications}</div></div>
          <div className="card"><span className="small muted">Booking Value (est.)</span><div className="stat-value" style={{ marginTop: 4 }}>{formatINR(m.revenueEstimate)}</div></div>
          <div className="card"><span className="small muted">Open Complaints</span><div className="stat-value" style={{ marginTop: 4 }}>{m.openComplaints}</div></div>
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid-2">
          <div className="card stack-sm">
            <h3>Platform Snapshot</h3>
            <div className="row-between small"><span>Registered Customers</span><strong>{m?.customers ?? 0}</strong></div>
            <div className="row-between small"><span>Service Professionals</span><strong>{m?.technicians ?? 0}</strong></div>
            <div className="row-between small"><span>Completed Services</span><strong>{m?.completedTotal ?? 0}</strong></div>
            <div className="row-between small"><span>Active HomeCare Plans</span><strong>{m?.activeSubs ?? 0}</strong></div>
          </div>
          <div className="card stack-sm">
            <h3>Recent Bookings</h3>
            {bookings.slice(0, 4).map((b) => (
              <div key={b.id} className="row-between small" style={{ padding: '8px 10px', background: 'var(--surface-subtle)', borderRadius: 10 }}>
                <div><strong>{b.bookingRef}</strong> · {b.serviceName}</div>
                <span className="badge badge-teal">{b.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'technicians' && (
        <div className="card table-wrap" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr><th>Technician</th><th>City / Area</th><th>Categories</th><th>Jobs</th><th>Verification</th><th>Action</th></tr>
            </thead>
            <tbody>
              {technicians.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.name}</strong><div className="small muted">{t.phone}</div></td>
                  <td>{t.city}<div className="small muted">{t.area}</div></td>
                  <td style={{ textTransform: 'capitalize' }}>{t.categories.join(', ')}</td>
                  <td>{t.completedBookings}</td>
                  <td>
                    <span className={`badge ${t.verificationStatus === 'Verified' ? 'badge-green' : t.verificationStatus === 'Pending Review' ? 'badge-amber' : 'badge-danger'}`}>
                      {t.verificationStatus}
                    </span>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      {t.verificationStatus !== 'Verified' && (
                        <button className="btn btn-teal btn-sm" onClick={() => verifyTech(t.id, 'Verified')}>Verify</button>
                      )}
                      {t.verificationStatus === 'Verified' && (
                        <button className="btn btn-outline btn-sm" onClick={() => verifyTech(t.id, 'Suspended')}>Suspend</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="card table-wrap" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr><th>Ref</th><th>Customer</th><th>Service</th><th>Provider</th><th>Schedule</th><th>Estimate</th><th>Status</th></tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.bookingRef}</strong></td>
                  <td>{b.customerName}<div className="small muted">{b.city}</div></td>
                  <td>{b.serviceName}<div className="small muted">{b.applianceName}</div></td>
                  <td>{b.technicianName || b.brandName || 'Unassigned'}</td>
                  <td>{b.scheduledDate}<div className="small muted">{b.timeSlot}</div></td>
                  <td>{formatINR(b.finalPrice || b.estimatedPrice)}</td>
                  <td><span className="badge badge-navy">{b.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'offers' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form className="card stack-md" onSubmit={createOffer}>
            <h3><Plus size={16} style={{ verticalAlign: -2, marginRight: 4 }} />Create Promotional Coupon</h3>
            <div className="field"><label htmlFor="adm-code">Coupon Code</label><input id="adm-code" className="input" placeholder="MONSOON15" value={code} onChange={(e) => setCode(e.target.value)} required /></div>
            <div className="field"><label htmlFor="adm-title">Offer Title</label><input id="adm-title" className="input" placeholder="Monsoon RO & Washer Care" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
            <div className="field"><label htmlFor="adm-disc">Discount (%)</label><input id="adm-disc" className="input" type="number" min={1} max={75} value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} required /></div>
            <button className="btn btn-teal" type="submit">Publish Coupon</button>
          </form>
          <div className="card stack-sm">
            <h3>Active Coupons ({offers.length})</h3>
            {offers.map((o) => (
              <div key={o.id} className="row-between small" style={{ padding: 10, borderRadius: 10, background: 'var(--surface-subtle)' }}>
                <div><strong>{o.code}</strong> — {o.title}</div>
                <span className="badge badge-green">{o.discountPercent}% OFF</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="stack-sm">
          {overview?.complaints.map((c) => (
            <div key={c.id} className="card row-between">
              <div>
                <div className="row" style={{ gap: 6 }}>
                  <AlertCircle size={15} color={c.status === 'Resolved' ? 'var(--green)' : 'var(--amber)'} />
                  <strong>{c.subject}</strong>
                  {c.bookingRef && <span className="badge badge-navy">{c.bookingRef}</span>}
                </div>
                <p className="small muted" style={{ marginTop: 4 }}>{c.customerName}: {c.description}</p>
                {c.resolutionNote && <p className="small" style={{ color: '#21814f', marginTop: 4 }}>Resolution: {c.resolutionNote}</p>}
              </div>
              {c.status === 'Resolved' ? (
                <span className="badge badge-green"><CheckCircle2 size={12} /> Resolved</span>
              ) : (
                <button className="btn btn-teal btn-sm" onClick={() => resolveComplaint(c.id)}>Mark Resolved</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

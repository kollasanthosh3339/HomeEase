import { useMemo, useState } from 'react';
import { X, CheckCircle2, ShieldCheck, AlertTriangle, Calendar, Star, Building2 } from 'lucide-react';
import { api } from '../lib/api';
import { BRANDS_LIST, CITIES, TIME_SLOTS, formatINR, getApplianceBySlug } from '../data/catalog';
import type { Booking, Offer, RegisteredAppliance, Technician, UserProfile } from '../types';

interface Props {
  initialSlug: string;
  initialServiceType?: string;
  initialTechId?: string;
  emergencyDefault?: boolean;
  appliances: RegisteredAppliance[];
  technicians: Technician[];
  offers: Offer[];
  selectedCity: string;
  user: UserProfile | null;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
  onToast: (msg: string) => void;
}

export function BookingModal({
  initialSlug,
  initialServiceType,
  initialTechId,
  emergencyDefault = false,
  appliances,
  technicians,
  offers,
  selectedCity,
  user,
  onClose,
  onBooked,
  onToast,
}: Props) {
  const appliance = getApplianceBySlug(initialSlug);
  const defaultService =
    appliance.services.find((s) => s.type === initialServiceType) || appliance.services[1] || appliance.services[0];

  const [serviceType, setServiceType] = useState(defaultService.type);
  const [providerType, setProviderType] = useState<'local' | 'brand'>('local');
  const [selectedTechId, setSelectedTechId] = useState(initialTechId || '');
  const [brandName, setBrandName] = useState(BRANDS_LIST[0]);
  const [linkedApplianceId, setLinkedApplianceId] = useState(
    appliances.find((a) => a.applianceSlug === appliance.slug)?.id || ''
  );
  const [issueDescription, setIssueDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + (emergencyDefault ? 0 : 1));
    return d.toISOString().slice(0, 10);
  });
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [customerName, setCustomerName] = useState(user?.name || 'Guest Homeowner');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '+91 98450 22104');
  const [city, setCity] = useState(selectedCity !== 'All' ? selectedCity : 'Bengaluru');
  const [addressText, setAddressText] = useState('Flat 402, Greenview Residency, Indiranagar, Bengaluru 560038');
  const [emergency, setEmergency] = useState(emergencyDefault);
  const [couponCode, setCouponCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const selectedService = appliance.services.find((s) => s.type === serviceType) || appliance.services[0];

  const matchingTechs = useMemo(() => {
    const byCat = technicians.filter((t) => t.verificationStatus === 'Verified' && t.categories.includes(appliance.categoryId));
    return byCat.length ? byCat : technicians.filter((t) => t.verificationStatus === 'Verified');
  }, [technicians, appliance.categoryId]);

  const effectiveTechId = selectedTechId || matchingTechs[0]?.id || '';

  const pricing = useMemo(() => {
    const base = selectedService.price;
    const emergencyFee = emergency ? 199 : 0;
    const subtotal = base + emergencyFee;
    let discount = 0;
    if (couponCode.trim()) {
      const offer = offers.find((o) => o.code.toUpperCase() === couponCode.trim().toUpperCase() && o.active);
      if (offer && subtotal >= offer.minOrder) {
        discount = Math.min(Math.round((subtotal * offer.discountPercent) / 100), offer.maxDiscount);
      }
    }
    return { base, emergencyFee, discount, total: Math.max(199, subtotal - discount) };
  }, [selectedService.price, emergency, couponCode, offers]);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createBooking({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        applianceId: linkedApplianceId || null,
        applianceName: appliance.name,
        applianceSlug: appliance.slug,
        serviceType: selectedService.type,
        serviceName: selectedService.name,
        providerType,
        technicianId: providerType === 'local' ? effectiveTechId : null,
        brandName: providerType === 'brand' ? brandName : null,
        issueDescription: issueDescription.trim(),
        scheduledDate,
        timeSlot,
        addressText: addressText.trim(),
        city,
        estimatedPrice: selectedService.price,
        emergency,
        couponCode: couponCode.trim() || undefined,
      });
      setConfirmed(res.booking);
      onBooked(res.booking);
      onToast(`Booking ${res.booking.bookingRef} confirmed!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {confirmed ? (
          <div className="stack-md" style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{ margin: '0 auto', width: 58, height: 58, borderRadius: '50%', background: 'var(--green-soft)', color: '#21814f', display: 'grid', placeItems: 'center' }}>
              <CheckCircle2 size={32} />
            </div>
            <div>
              <h2>Booking Request Saved</h2>
              <p className="muted" style={{ marginTop: 6 }}>
                Reference: <strong style={{ color: 'var(--text)' }}>{confirmed.bookingRef}</strong>
              </p>
            </div>
            <div className="card" style={{ textAlign: 'left', background: 'var(--surface-subtle)' }}>
              <div className="stack-sm small">
                <div className="row-between"><span>Appliance</span><strong>{confirmed.applianceName}</strong></div>
                <div className="row-between"><span>Service</span><strong>{confirmed.serviceName}</strong></div>
                <div className="row-between">
                  <span>Provider</span>
                  <strong>{confirmed.providerType === 'brand' ? `${confirmed.brandName} Official Directory` : confirmed.technicianName}</strong>
                </div>
                <div className="row-between"><span>Schedule</span><strong>{confirmed.scheduledDate} · {confirmed.timeSlot}</strong></div>
                <div className="row-between"><span>Estimated charge</span><strong>{formatINR(confirmed.estimatedPrice)}</strong></div>
                <div className="row-between"><span>Status</span><span className="badge badge-teal">{confirmed.status}</span></div>
              </div>
            </div>
            <p className="small muted">
              Final quotations (if spare parts are required) are always approved by you before work begins.
            </p>
            <button className="btn btn-primary" onClick={onClose}>Done — View in Bookings</button>
          </div>
        ) : (
          <form className="stack-md" onSubmit={handleConfirm}>
            <div className="row-between">
              <div>
                <h3>Book {appliance.name}</h3>
                <p className="small muted">Transparent estimate · No hidden visit charges</p>
              </div>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close booking modal">
                <X size={18} />
              </button>
            </div>

            {error && <div className="notice notice-amber">{error}</div>}

            <div className="field">
              <label>1. Choose service type</label>
              <div className="grid-2">
                {appliance.services.map((s) => (
                  <button
                    key={s.type}
                    type="button"
                    className="card"
                    style={{
                      padding: 12,
                      textAlign: 'left',
                      borderColor: serviceType === s.type ? 'var(--teal)' : 'var(--border)',
                      background: serviceType === s.type ? 'var(--teal-soft)' : 'var(--surface)',
                    }}
                    onClick={() => setServiceType(s.type)}
                  >
                    <div className="row-between">
                      <strong className="small">{s.name}</strong>
                      <strong className="small">{formatINR(s.price)}</strong>
                    </div>
                    <p className="small muted" style={{ marginTop: 4 }}>{s.durationMins} mins · {s.description.slice(0, 52)}…</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>2. Provider preference</label>
              <div className="chip-row">
                <button type="button" className={`chip ${providerType === 'local' ? 'active' : ''}`} onClick={() => setProviderType('local')}>
                  <ShieldCheck size={14} style={{ verticalAlign: -2, marginRight: 5 }} /> Verified Local Technician
                </button>
                <button type="button" className={`chip ${providerType === 'brand' ? 'active' : ''}`} onClick={() => setProviderType('brand')}>
                  <Building2 size={14} style={{ verticalAlign: -2, marginRight: 5 }} /> Brand Service Centre Request
                </button>
              </div>
            </div>

            {providerType === 'local' ? (
              <div className="field">
                <label>Select technician</label>
                <div className="stack-sm">
                  {matchingTechs.slice(0, 3).map((t) => {
                    const active = effectiveTechId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className="card"
                        style={{
                          padding: 10,
                          textAlign: 'left',
                          borderColor: active ? 'var(--teal)' : 'var(--border)',
                          background: active ? 'var(--teal-soft)' : 'var(--surface)',
                        }}
                        onClick={() => setSelectedTechId(t.id)}
                      >
                        <div className="row">
                          <img src={t.photo} alt={t.name} className="tech-avatar" style={{ width: 44, height: 44 }} />
                          <div style={{ flex: 1 }}>
                            <div className="row-between">
                              <strong className="small">{t.name}</strong>
                              <span className="badge badge-green"><Star size={11} /> {t.rating}</span>
                            </div>
                            <div className="small muted">{t.area}, {t.city} · {t.experienceYears} yrs · {t.completedBookings} jobs</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="field">
                <label htmlFor="bk-brand">Appliance brand</label>
                <select id="bk-brand" className="select" value={brandName} onChange={(e) => setBrandName(e.target.value)}>
                  {BRANDS_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <p className="small muted">HomeEase logs this as a brand support preference and links you to the brand's official directory without falsely claiming brand authorization.</p>
              </div>
            )}

            {appliances.length > 0 && (
              <div className="field">
                <label htmlFor="bk-app">Link to registered appliance (optional)</label>
                <select id="bk-app" className="select" value={linkedApplianceId} onChange={(e) => setLinkedApplianceId(e.target.value)}>
                  <option value="">Do not link</option>
                  {appliances.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.brand} · {a.qrCode})</option>)}
                </select>
              </div>
            )}

            <div className="grid-2">
              <div className="field">
                <label htmlFor="bk-date"><Calendar size={13} style={{ verticalAlign: -2 }} /> Preferred date</label>
                <input id="bk-date" className="input" type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="bk-slot">Time slot</label>
                <select id="bk-slot" className="select" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
                  {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="bk-name">Your name</label>
                <input id="bk-name" className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="bk-phone">Mobile number</label>
                <input id="bk-phone" className="input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} required />
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="bk-city">City</label>
                <select id="bk-city" className="select" value={city} onChange={(e) => setCity(e.target.value)}>
                  {CITIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="bk-coupon">Offer / Coupon code</label>
                <input id="bk-coupon" className="input" placeholder="e.g. WELCOME15" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
              </div>
            </div>

            <div className="field">
              <label htmlFor="bk-addr">Full service address</label>
              <input id="bk-addr" className="input" value={addressText} onChange={(e) => setAddressText(e.target.value)} required />
            </div>

            <div className="field">
              <label htmlFor="bk-issue">Describe issue or cleaning requirement</label>
              <textarea id="bk-issue" className="textarea" placeholder="E.g., weak cooling, odour, heavy grease buildup, gate entry instructions…" value={issueDescription} onChange={(e) => setIssueDescription(e.target.value)} />
            </div>

            <label className="row card" style={{ padding: 12, cursor: 'pointer', background: emergency ? 'var(--amber-soft)' : 'var(--surface-subtle)' }}>
              <input type="checkbox" checked={emergency} onChange={(e) => setEmergency(e.target.checked)} />
              <AlertTriangle size={16} color="#b45309" />
              <span className="small"><strong>Priority Emergency Service (+₹199)</strong> — Urgent same-day dispatch where available</span>
            </label>

            <div className="card" style={{ background: 'var(--navy-soft)' }}>
              <div className="stack-sm small">
                <div className="row-between"><span>Estimated service charge</span><span>{formatINR(pricing.base)}</span></div>
                {pricing.emergencyFee > 0 && <div className="row-between"><span>Priority emergency fee</span><span>+{formatINR(pricing.emergencyFee)}</span></div>}
                {pricing.discount > 0 && <div className="row-between" style={{ color: '#21814f' }}><span>Coupon applied ({couponCode.toUpperCase()})</span><span>-{formatINR(pricing.discount)}</span></div>}
                <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 8, fontSize: 15 }}>
                  <strong>Estimated Total (Pay after service)</strong>
                  <strong>{formatINR(pricing.total)}</strong>
                </div>
              </div>
            </div>

            <button className="btn btn-teal" type="submit" disabled={submitting} style={{ padding: '13px 20px', fontSize: 15 }}>
              {submitting ? 'Confirming booking…' : `Confirm Booking · Est. ${formatINR(pricing.total)}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

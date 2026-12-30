import { useState } from 'react';
import {
  Building2,
  ExternalLink,
  Phone,
  ShieldCheck,
  Calendar,
  Tag,
  Check,
  HelpCircle,
  Moon,
  Sun,
  LogOut,
  LogIn,
  FileText,
} from 'lucide-react';
import { APPLIANCE_CATALOG, CATEGORIES, SUBSCRIPTION_PLANS, formatINR } from '../data/catalog';
import { api } from '../lib/api';
import type {
  Booking,
  BrandCentre,
  CategoryId,
  Offer,
  RegisteredAppliance,
  SubscriptionRecord,
  UserProfile,
} from '../types';

export function CategoriesView({
  initialCategory,
  onOpenAppliance,
}: {
  initialCategory: CategoryId | 'all';
  onOpenAppliance: (slug: string) => void;
}) {
  const [selected, setSelected] = useState<CategoryId | 'all'>(initialCategory);
  const items = selected === 'all' ? APPLIANCE_CATALOG : APPLIANCE_CATALOG.filter((a) => a.categoryId === selected);

  return (
    <div className="stack-lg">
      <div>
        <h1 style={{ fontSize: 26 }}>All Household Appliances ({APPLIANCE_CATALOG.length})</h1>
        <p className="small muted">Choose an appliance to view cleaning packages, estimated pricing, common faults, tips, and matching specialists.</p>
      </div>
      <div className="chip-row">
        <button className={`chip ${selected === 'all' ? 'active' : ''}`} onClick={() => setSelected('all')}>
          All ({APPLIANCE_CATALOG.length})
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={`chip ${selected === c.id ? 'active' : ''}`} onClick={() => setSelected(c.id)}>
            {c.name}
          </button>
        ))}
      </div>
      <div className="grid-3">
        {items.map((item) => (
          <button
            key={item.slug}
            className="card card-hover stack-sm"
            style={{ textAlign: 'left' }}
            onClick={() => onOpenAppliance(item.slug)}
          >
            <div className="row-between">
              <span className="badge badge-navy" style={{ textTransform: 'capitalize' }}>{item.categoryId}</span>
              <span className="small muted">from {formatINR(item.services[0].price)}</span>
            </div>
            <h3 style={{ fontSize: 17 }}>{item.name}</h3>
            <p className="small muted">{item.shortDesc}</p>
            <span className="small" style={{ color: 'var(--teal-strong)', fontWeight: 600 }}>View services & pricing →</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function BrandsDirectoryView({ brands }: { brands: BrandCentre[] }) {
  const [q, setQ] = useState('');
  const list = brands.filter((b) => b.brand.toLowerCase().includes(q.toLowerCase()) || b.coverageNote.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="stack-lg">
      <div>
        <h1 style={{ fontSize: 26 }}>Official Brand Service Centre Directory</h1>
        <p className="small muted">For appliances under manufacturer warranty, contact official support portals directly.</p>
      </div>
      <div className="notice notice-amber small">
        <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          <strong>Honesty notice:</strong> HomeEase does not falsely claim official brand authorization. Verify helpline numbers and warranty coverage on each brand's official portal before booking.
        </span>
      </div>
      <input className="input" style={{ maxWidth: 420 }} placeholder="Search Samsung, LG, IFB, Bosch, Voltas…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid-2">
        {list.map((b) => (
          <div key={b.id} className="card stack-sm">
            <div className="row-between">
              <div className="row">
                <Building2 size={18} color="var(--navy)" />
                <h3 style={{ fontSize: 17 }}>{b.brand}</h3>
              </div>
              <span className="badge badge-navy">{b.city}</span>
            </div>
            <p className="small muted">{b.coverageNote}</p>
            <div className="row small">
              <Phone size={13} color="var(--teal)" />
              <strong>{b.supportPhone}</strong>
            </div>
            <div className="row-between" style={{ marginTop: 6 }}>
              <span className="small muted">{b.verifiedStatus}</span>
              <a className="btn btn-outline btn-sm" href={b.supportUrl} target="_blank" rel="noreferrer">
                Official Portal <ExternalLink size={13} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SubscriptionsView({
  subscriptions,
  onRefresh,
  onToast,
}: {
  subscriptions: SubscriptionRecord[];
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [cycle, setCycle] = useState<'Monthly' | 'Quarterly' | 'Annual'>('Annual');

  async function subscribe(planId: string, planName: string, price: number, appliancesLimit: number) {
    try {
      await api.createSubscription({ planId, planName, billingCycle: cycle, price, appliancesLimit });
      onToast(`${planName} (${cycle}) activated in Demo Mode — no charge made.`);
      onRefresh();
    } catch {
      onToast('Could not activate plan.');
    }
  }

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: 26 }}>HomeCare Subscriptions & AMC Plans</h1>
          <p className="small muted">Keep every appliance running efficiently year-round with scheduled preventive care.</p>
        </div>
        <div className="chip-row">
          {(['Monthly', 'Quarterly', 'Annual'] as const).map((c) => (
            <button key={c} className={`chip ${cycle === c ? 'active' : ''}`} onClick={() => setCycle(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-3">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const price = cycle === 'Monthly' ? plan.monthly : cycle === 'Quarterly' ? plan.quarterly : plan.annual;
          return (
            <div
              key={plan.id}
              className="card stack-md"
              style={{
                borderColor: plan.popular ? 'var(--teal)' : 'var(--border)',
                borderWidth: plan.popular ? 2 : 1,
              }}
            >
              <div className="row-between">
                <h3>{plan.name}</h3>
                {plan.popular && <span className="badge badge-teal">Popular</span>}
              </div>
              <p className="small muted">{plan.tagline}</p>
              <div>
                <span className="stat-value">{formatINR(price)}</span>
                <span className="small muted"> / {cycle.toLowerCase()}</span>
              </div>
              <div className="stack-sm small">
                {plan.features.map((f) => (
                  <div key={f} className="row"><Check size={14} color="var(--green)" /><span>{f}</span></div>
                ))}
              </div>
              <button
                className={`btn ${plan.popular ? 'btn-teal' : 'btn-primary'}`}
                onClick={() => subscribe(plan.id, plan.name, price, plan.appliancesLimit)}
              >
                Select Plan (Demo)
              </button>
            </div>
          );
        })}
      </div>

      {subscriptions.length > 0 && (
        <div className="card stack-sm">
          <h3>Active Plans</h3>
          {subscriptions.map((s) => (
            <div key={s.id} className="row-between small" style={{ padding: 10, borderRadius: 10, background: 'var(--surface-subtle)' }}>
              <div><strong>{s.planName}</strong> · {s.billingCycle} · Up to {s.appliancesLimit} appliances</div>
              <span className="badge badge-green">{s.status} · Renews {s.renewalDate}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CalendarView({
  appliances,
  onStartBooking,
}: {
  appliances: RegisteredAppliance[];
  onStartBooking: (slug: string, serviceType?: string) => void;
}) {
  const sorted = appliances.slice().sort((a, b) => a.nextServiceDate.localeCompare(b.nextServiceDate));
  return (
    <div className="stack-lg">
      <div>
        <h1 style={{ fontSize: 26 }}>Smart Maintenance Calendar</h1>
        <p className="small muted">Automatically generated from purchase age, usage intensity, and recommended service intervals.</p>
      </div>
      {sorted.length === 0 ? (
        <div className="card">Register an appliance in My Appliances to generate your maintenance calendar.</div>
      ) : (
        <div className="stack-sm">
          {sorted.map((a) => {
            const daysLeft = Math.ceil((new Date(a.nextServiceDate).getTime() - Date.now()) / 86400000);
            const urgent = daysLeft <= 15;
            return (
              <div key={a.id} className="card row-between">
                <div className="row">
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: urgent ? 'var(--amber-soft)' : 'var(--teal-soft)', color: urgent ? '#b45309' : 'var(--teal-strong)', display: 'grid', placeItems: 'center' }}>
                    <Calendar size={20} />
                  </div>
                  <div>
                    <strong>{a.name}</strong>
                    <div className="small muted">{a.brand} · {a.usageFrequency} usage · Next due {a.nextServiceDate}</div>
                  </div>
                </div>
                <div className="row">
                  <span className={`badge ${urgent ? 'badge-amber' : 'badge-green'}`}>
                    {daysLeft < 0 ? 'Overdue' : daysLeft === 0 ? 'Due today' : `In ${daysLeft} days`}
                  </span>
                  <button className="btn btn-primary btn-sm" onClick={() => onStartBooking(a.applianceSlug, 'regular')}>
                    Book
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function OffersView({ offers, onToast }: { offers: Offer[]; onToast: (msg: string) => void }) {
  return (
    <div className="stack-lg">
      <div>
        <h1 style={{ fontSize: 26 }}>Offers & Promotional Coupons</h1>
        <p className="small muted">Copy any code below and paste it during booking checkout.</p>
      </div>
      <div className="grid-2">
        {offers.map((o) => (
          <div key={o.id} className="card stack-sm">
            <div className="row-between">
              <span className="badge badge-green"><Tag size={12} /> {o.discountPercent}% OFF</span>
              <span className="small muted">Valid till {o.validUntil}</span>
            </div>
            <h3>{o.title}</h3>
            <p className="small muted">{o.description}</p>
            <div className="row-between small" style={{ marginTop: 6 }}>
              <span className="muted">Min order {formatINR(o.minOrder)} · Max savings {formatINR(o.maxDiscount)}</span>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  navigator.clipboard?.writeText(o.code).catch(() => {});
                  onToast(`Copied ${o.code}`);
                }}
              >
                Copy {o.code}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SupportView({ user, onToast }: { user: UserProfile | null; onToast: (msg: string) => void }) {
  const [name, setName] = useState(user?.name || '');
  const [bookingRef, setBookingRef] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createComplaint({ customerName: name || 'HomeEase Guest', bookingRef, subject, description });
      setSent(true);
      setSubject('');
      setDescription('');
      onToast('Support request submitted to Admin Helpdesk.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to send request.');
    }
  }

  return (
    <div className="grid-2" style={{ alignItems: 'start' }}>
      <div className="card stack-md">
        <h2><HelpCircle size={20} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--teal)' }} />Frequently Asked Questions</h2>
        <div className="stack-sm small">
          <div><strong>How does pricing work?</strong><p className="muted">Base service charges are shown before booking. Extra repairs or spare parts require your explicit quotation approval.</p></div>
          <div><strong>Can I cancel a booking?</strong><p className="muted">Yes—open the Bookings tab to cancel anytime prior to service start.</p></div>
          <div><strong>Is HomeEase an official brand partner?</strong><p className="muted">Local pros are independent verified technicians. For warranty appliances, our Brand Directory links directly to official brand portals.</p></div>
        </div>
      </div>
      <div className="card stack-md">
        <h3>Submit Support Request / Complaint</h3>
        {sent && <div className="notice">Your ticket has been logged in the HomeEase Admin Helpdesk.</div>}
        <form className="stack-sm" onSubmit={submit}>
          <div className="field"><label htmlFor="sup-name">Your name</label><input id="sup-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="field"><label htmlFor="sup-ref">Booking Ref (optional)</label><input id="sup-ref" className="input" placeholder="e.g. HE-2026-1042" value={bookingRef} onChange={(e) => setBookingRef(e.target.value)} /></div>
          <div className="field"><label htmlFor="sup-sub">Subject</label><input id="sup-sub" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} required /></div>
          <div className="field"><label htmlFor="sup-desc">Details</label><textarea id="sup-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} required /></div>
          <button className="btn btn-teal" type="submit">Submit Ticket</button>
        </form>
      </div>
    </div>
  );
}

export function ProfileView({
  user,
  bookings,
  darkMode,
  onToggleTheme,
  onOpenAuth,
  onLogout,
  onNavigate,
}: {
  user: UserProfile | null;
  bookings: Booking[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onNavigate: (tab: 'plans' | 'brands' | 'offers' | 'support' | 'calendar') => void;
}) {
  return (
    <div className="stack-lg">
      <div className="card row-between">
        <div>
          <h2>{user ? user.name : 'Guest Homeowner'}</h2>
          <p className="small muted">{user ? `${user.email} · ${user.phone} · ${user.city}` : 'Exploring HomeEase without sign-in — sign in anytime to sync personal records.'}</p>
        </div>
        {user ? (
          <button className="btn btn-outline btn-sm" onClick={onLogout}><LogOut size={14} /> Logout</button>
        ) : (
          <button className="btn btn-primary btn-sm" onClick={onOpenAuth}><LogIn size={14} /> Sign In / Register</button>
        )}
      </div>

      <div className="grid-2">
        <div className="card stack-md">
          <h3>Quick Access</h3>
          <div className="stack-sm">
            <button className="btn btn-outline" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('plans')}>HomeCare Subscriptions & AMC <span>→</span></button>
            <button className="btn btn-outline" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('calendar')}>Smart Maintenance Calendar <span>→</span></button>
            <button className="btn btn-outline" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('brands')}>Official Brand Service Centres <span>→</span></button>
            <button className="btn btn-outline" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('offers')}>Offers & Coupons <span>→</span></button>
            <button className="btn btn-outline" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('support')}>Help & Support <span>→</span></button>
          </div>
        </div>

        <div className="card stack-md">
          <h3>Settings & Invoice Vault</h3>
          <div className="row-between" style={{ padding: 12, borderRadius: 12, background: 'var(--surface-subtle)' }}>
            <span className="small"><strong>Appearance</strong> ({darkMode ? 'Dark mode' : 'Light mode'})</span>
            <button className="btn btn-outline btn-sm" onClick={onToggleTheme}>
              {darkMode ? <Sun size={14} /> : <Moon size={14} />} Toggle
            </button>
          </div>
          <div className="stack-sm">
            <strong className="small"><FileText size={14} style={{ verticalAlign: -2, marginRight: 4 }} />Digital Invoices ({bookings.length})</strong>
            {bookings.slice(0, 4).map((b) => (
              <div key={b.id} className="row-between small" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 10 }}>
                <span>{b.bookingRef} · {b.serviceName}</span>
                <strong>{formatINR(b.finalPrice || b.estimatedPrice)}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

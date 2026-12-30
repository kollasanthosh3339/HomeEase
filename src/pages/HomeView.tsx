import { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  AlertTriangle,
  Sparkles,
  Calendar,
  Tag,
  ShieldCheck,
  Building2,
  Leaf,
  ArrowRight,
  Star,
  Clock,
} from 'lucide-react';
import { APPLIANCE_CATALOG, CATEGORIES, CITIES, formatINR } from '../data/catalog';
import type { CategoryId, CustomerTab, Offer, RegisteredAppliance, Technician } from '../types';

interface Props {
  selectedCity: string;
  onCityChange: (city: string) => void;
  appliances: RegisteredAppliance[];
  technicians: Technician[];
  offers: Offer[];
  onNavigate: (tab: CustomerTab) => void;
  onOpenCategory: (catId: CategoryId) => void;
  onOpenAppliance: (slug: string) => void;
  onStartBooking: (slug: string, serviceType?: string, emergency?: boolean) => void;
  onToast: (msg: string) => void;
}

export function HomeView({
  selectedCity,
  onCityChange,
  appliances,
  technicians,
  offers,
  onNavigate,
  onOpenCategory,
  onOpenAppliance,
  onStartBooking,
  onToast,
}: Props) {
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return APPLIANCE_CATALOG.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.shortDesc.toLowerCase().includes(q) ||
        a.categoryId.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [query]);

  const popularSlugs = [
    'split-ac',
    'kitchen-chimney',
    'front-load-washing-machine',
    'ro-water-purifier',
    'refrigerator',
    'geyser',
  ];

  const popularItems = popularSlugs
    .map((slug) => APPLIANCE_CATALOG.find((a) => a.slug === slug)!)
    .filter(Boolean);

  const dueAppliances = appliances
    .slice()
    .sort((a, b) => a.nextServiceDate.localeCompare(b.nextServiceDate))
    .slice(0, 3);

  const topTechs = technicians
    .filter((t) => t.verificationStatus === 'Verified')
    .slice(0, 3);

  return (
    <div>
      {/* Hero Banner */}
      <section className="hero" aria-label="HomeEase Hero">
        <div className="hero-copy">
          <div className="hero-location">
            <MapPin size={15} />
            <span>Service city:</span>
            <select
              aria-label="Select service city"
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value)}
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>{c === 'All' ? 'All India' : c}</option>
              ))}
            </select>
          </div>

          <h1 className="hero-title">Your Home Appliances, Our Care.</h1>
          <p className="hero-sub">
            Book verified local specialists or discover official brand service centres for AC, kitchen, laundry, and RO cleaning, maintenance, and repair.
          </p>

          <div style={{ position: 'relative' }}>
            <div className="search-bar">
              <Search size={18} color="#5A6B7C" />
              <input
                id="home-search-input"
                type="text"
                placeholder="What appliance needs care today?"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                className="btn btn-teal btn-sm"
                type="button"
                onClick={() => {
                  if (searchResults[0]) onOpenAppliance(searchResults[0].slug);
                  else onNavigate('categories');
                }}
              >
                Explore
              </button>
            </div>
            {searchResults.length > 0 && (
              <div
                className="card"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  right: 0,
                  maxWidth: 520,
                  zIndex: 30,
                  padding: 8,
                  color: 'var(--text)',
                }}
              >
                {searchResults.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    className="row-between"
                    style={{
                      width: '100%',
                      padding: '9px 10px',
                      border: 'none',
                      background: 'transparent',
                      borderRadius: 8,
                      textAlign: 'left',
                    }}
                    onClick={() => {
                      setQuery('');
                      onOpenAppliance(item.slug);
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                      <div className="small muted">{item.shortDesc}</div>
                    </div>
                    <span className="small" style={{ color: 'var(--teal-strong)', fontWeight: 600 }}>
                      from {formatINR(item.services[0].price)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <button className="btn btn-teal btn-sm" onClick={() => onStartBooking('split-ac', 'deep-cleaning', true)}>
              <AlertTriangle size={15} /> Emergency Service
            </button>
            <button
              className="btn btn-sm"
              style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', border: '1px solid rgba(255,255,255,0.24)' }}
              onClick={() => onNavigate('ai')}
            >
              <Sparkles size={15} /> Ask AI Assistant
            </button>
          </div>
        </div>

        <div className="hero-media">
          <img src="/images/hero-homeease.jpg" alt="HomeEase technician inspecting a stainless steel kitchen chimney in a bright Indian home" />
        </div>
      </section>

      {/* Appliance Categories */}
      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Appliance Categories</h2>
            <p className="section-sub">26 dedicated appliance service pages with transparent Indian pricing.</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => onNavigate('categories')}>
            View all 26 <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid-5">
          {CATEGORIES.map((cat) => (
            <button key={cat.id} className="cat-card" onClick={() => onOpenCategory(cat.id)}>
              <img src={cat.image} alt={cat.name} className="cat-card-img" />
              <div className="cat-card-body">
                <div className="cat-card-title">{cat.name}</div>
                <div className="cat-card-meta">{cat.countLabel} · {cat.tagline}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Popular Services */}
      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Popular Cleaning & Care Services</h2>
            <p className="section-sub">Estimated base pricing before any technician-approved spare parts.</p>
          </div>
        </div>
        <div className="grid-3">
          {popularItems.map((item) => {
            const deep = item.services.find((s) => s.type === 'deep-cleaning') || item.services[0];
            return (
              <div key={item.slug} className="card card-hover stack-sm">
                <div className="row-between">
                  <span className="badge badge-navy" style={{ textTransform: 'capitalize' }}>{item.categoryId}</span>
                  <span className="small muted"><Clock size={12} style={{ verticalAlign: -1, marginRight: 3 }} />{deep.durationMins} min</span>
                </div>
                <h3 style={{ fontSize: 17 }}>{item.name}</h3>
                <p className="small muted">{item.shortDesc}</p>
                <div className="row-between" style={{ marginTop: 8 }}>
                  <div>
                    <div className="small muted">Deep clean est.</div>
                    <strong style={{ fontSize: 17 }}>{formatINR(deep.price)}</strong>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => onOpenAppliance(item.slug)}>Details</button>
                    <button className="btn btn-primary btn-sm" onClick={() => onStartBooking(item.slug, 'deep-cleaning')}>Book</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reminders & Offers */}
      <section className="section grid-2">
        <div className="card stack-md">
          <div className="row-between">
            <div>
              <h2 className="section-title" style={{ fontSize: 18 }}>
                <Calendar size={18} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--teal)' }} />
                Upcoming Maintenance Reminders
              </h2>
              <p className="small muted">Predicted from appliance age & usage frequency</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('calendar')}>Calendar</button>
          </div>
          {dueAppliances.length === 0 ? (
            <p className="small muted">Register an appliance to unlock smart reminders and QR passports.</p>
          ) : (
            <div className="stack-sm">
              {dueAppliances.map((a) => (
                <div
                  key={a.id}
                  className="row-between"
                  style={{ padding: 12, borderRadius: 12, background: 'var(--surface-subtle)' }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{a.name}</div>
                    <div className="small muted">{a.brand} · Next due: {a.nextServiceDate}</div>
                  </div>
                  <button className="btn btn-teal btn-sm" onClick={() => onStartBooking(a.applianceSlug, 'deep-cleaning')}>
                    Schedule
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card stack-md">
          <div className="row-between">
            <div>
              <h2 className="section-title" style={{ fontSize: 18 }}>
                <Tag size={18} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--green)' }} />
                Active Offers & Coupons
              </h2>
              <p className="small muted">Tap to copy coupon code for checkout</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('offers')}>All offers</button>
          </div>
          <div className="stack-sm">
            {offers.slice(0, 3).map((offer) => (
              <div
                key={offer.id}
                className="row-between"
                style={{ padding: 12, borderRadius: 12, background: 'var(--green-soft)' }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{offer.title}</div>
                  <div className="small muted">{offer.description}</div>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(offer.code).catch(() => {});
                    onToast(`Copied coupon code ${offer.code}`);
                  }}
                >
                  {offer.code}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual Service Providers Highlight */}
      <section className="section grid-2">
        <div className="card stack-md">
          <div className="row">
            <span className="badge badge-teal"><ShieldCheck size={14} /> Verified Local Specialists</span>
          </div>
          <h2 className="section-title">Top-Rated Neighbourhood Pros</h2>
          <p className="small muted">Background-checked specialists matched by appliance category and city.</p>
          <div className="stack-sm">
            {topTechs.map((t) => (
              <div key={t.id} className="row" style={{ padding: 10, borderRadius: 12, background: 'var(--surface-subtle)' }}>
                <img src={t.photo} alt={t.name} className="tech-avatar" />
                <div style={{ flex: 1 }}>
                  <div className="row-between">
                    <strong>{t.name}</strong>
                    <span className="badge badge-green"><Star size={11} /> {t.rating}</span>
                  </div>
                  <div className="small muted">{t.area}, {t.city} · {t.experienceYears} yrs exp · {t.completedBookings} jobs</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-navy stack-md" style={{ justifyContent: 'space-between' }}>
          <div className="stack-sm">
            <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', width: 'fit-content' }}>
              <Building2 size={14} /> Official Brand Directory
            </span>
            <h2 className="section-title" style={{ color: '#fff' }}>Need Warranty-Safe Brand Support?</h2>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>
              Discover official customer-care portals and toll-free helplines for Samsung, LG, Whirlpool, IFB, Bosch, Haier, Godrej, Panasonic, Voltas and more. We never falsely claim authorization.
            </p>
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn btn-teal" onClick={() => onNavigate('brands')}>
              Browse Brand Directory <ArrowRight size={15} />
            </button>
            <button
              className="btn"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1px solid rgba(255,255,255,0.22)' }}
              onClick={() => onNavigate('plans')}
            >
              View HomeCare Plans
            </button>
          </div>
        </div>
      </section>

      {/* Eco-Friendly HomeCare Strip */}
      <section className="section">
        <div className="card" style={{ background: 'var(--teal-soft)', borderColor: 'rgba(22,166,161,0.25)' }}>
          <div className="row-between">
            <div className="row" style={{ maxWidth: 740 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--green)', color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Leaf size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: 17 }}>Eco-Friendly HomeCare</h3>
                <p className="small muted">
                  Timely filter cleaning, balanced fridge gaskets, and descaled geysers help reduce avoidable power and water waste in Indian homes.
                </p>
              </div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('ai')}>
              Ask Eco Tips
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

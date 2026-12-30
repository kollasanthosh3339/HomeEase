import { ArrowLeft, Clock, Wrench, Lightbulb, Leaf, ShieldCheck, Star, Building2, CheckCircle2 } from 'lucide-react';
import { formatINR, getApplianceBySlug, getCategoryById } from '../data/catalog';
import type { BrandCentre, Technician } from '../types';

interface Props {
  slug: string;
  technicians: Technician[];
  brands: BrandCentre[];
  onBack: () => void;
  onStartBooking: (slug: string, serviceType?: string, emergency?: boolean, techId?: string) => void;
  onOpenBrands: () => void;
}

export function ApplianceDetailView({ slug, technicians, brands, onBack, onStartBooking, onOpenBrands }: Props) {
  const item = getApplianceBySlug(slug);
  const category = getCategoryById(item.categoryId);

  const matchingTechs = technicians.filter(
    (t) => t.verificationStatus === 'Verified' && t.categories.includes(item.categoryId)
  );
  const matchingBrands = brands.filter((b) => b.categories.includes(item.categoryId)).slice(0, 4);

  return (
    <div className="stack-lg">
      <div className="row">
        <button className="btn btn-outline btn-sm" onClick={onBack}>
          <ArrowLeft size={15} /> Back
        </button>
        <span className="badge badge-navy">{category.name}</span>
      </div>

      {/* Header card */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="grid-2" style={{ gap: 0 }}>
          <img
            src={item.image}
            alt={item.name}
            style={{ width: '100%', height: '100%', minHeight: 240, maxHeight: 340, objectFit: 'cover' }}
          />
          <div className="stack-md" style={{ padding: 24, justifyContent: 'center' }}>
            <div>
              <h1 style={{ fontSize: 30 }}>{item.name}</h1>
              <p className="muted" style={{ marginTop: 8 }}>{item.description}</p>
            </div>
            <div className="chip-row">
              <span className="badge badge-teal">Recommended every {item.recommendedIntervalMonths} months</span>
              <span className="badge badge-green">Est. from {formatINR(item.services[0].price)}</span>
            </div>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <button className="btn btn-teal" onClick={() => onStartBooking(item.slug, 'deep-cleaning')}>
                Book Deep Cleaning
              </button>
              <button className="btn btn-outline" onClick={() => onStartBooking(item.slug, 'repair')}>
                Request Diagnosis
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Services & Pricing */}
      <section>
        <div className="section-header">
          <div>
            <h2 className="section-title">Services & Cost Estimator</h2>
            <p className="section-sub">Base estimated charges. Any spare parts require your approval of a technician quotation first.</p>
          </div>
        </div>
        <div className="grid-2">
          {item.services.map((s) => (
            <div key={s.type} className="card stack-sm">
              <div className="row-between">
                <h3 style={{ fontSize: 17 }}>{s.name}</h3>
                <strong style={{ fontSize: 19, color: 'var(--navy)' }}>{formatINR(s.price)}</strong>
              </div>
              <p className="small muted">{s.description}</p>
              <div className="row-between" style={{ marginTop: 6 }}>
                <span className="small muted">
                  <Clock size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                  Approx. {s.durationMins} mins
                </span>
                <button className="btn btn-primary btn-sm" onClick={() => onStartBooking(item.slug, s.type)}>
                  Select & Book
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Common problems & tips */}
      <section className="grid-2">
        <div className="card stack-md">
          <h2 className="section-title" style={{ fontSize: 18 }}>
            <Wrench size={17} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--amber)' }} />
            Common Problems Covered
          </h2>
          <div className="stack-sm">
            {item.commonProblems.map((p) => (
              <div key={p} className="row small">
                <CheckCircle2 size={15} color="var(--teal)" />
                <span>{p}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card stack-md">
          <h2 className="section-title" style={{ fontSize: 18 }}>
            <Lightbulb size={17} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--green)' }} />
            Preventive Maintenance Tips
          </h2>
          <div className="stack-sm">
            {item.maintenanceTips.map((t) => (
              <div key={t} className="row small">
                <CheckCircle2 size={15} color="var(--green)" />
                <span>{t}</span>
              </div>
            ))}
          </div>
          <div className="notice" style={{ marginTop: 4 }}>
            <Leaf size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span className="small"><strong>Eco tip:</strong> {item.ecoTip}</span>
          </div>
        </div>
      </section>

      {/* Suitable Technicians */}
      <section>
        <div className="section-header">
          <div>
            <h2 className="section-title">Suitable Verified Technicians</h2>
            <p className="section-sub">Matched to the {category.name} category</p>
          </div>
        </div>
        <div className="grid-3">
          {matchingTechs.map((t) => (
            <div key={t.id} className="card stack-md">
              <div className="row">
                <img src={t.photo} alt={t.name} className="tech-avatar" />
                <div>
                  <div style={{ fontWeight: 700 }}>{t.name}</div>
                  <div className="small muted">{t.area}, {t.city}</div>
                  <div className="row" style={{ gap: 6, marginTop: 4 }}>
                    <span className="badge badge-green"><Star size={11} /> {t.rating}</span>
                    <span className="badge badge-teal"><ShieldCheck size={11} /> Verified</span>
                  </div>
                </div>
              </div>
              <p className="small muted">{t.bio}</p>
              <div className="row-between">
                <span className="small muted">{t.experienceYears} yrs · {t.completedBookings} jobs</span>
                <button className="btn btn-primary btn-sm" onClick={() => onStartBooking(item.slug, 'deep-cleaning', false, t.id)}>
                  Book {t.name.split(' ')[0]}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official Brand Service Discovery */}
      <section className="card stack-md">
        <div className="row-between">
          <div>
            <h2 className="section-title" style={{ fontSize: 18 }}>
              <Building2 size={17} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--navy)' }} />
              Official Brand Service Centres
            </h2>
            <p className="small muted">Directory links for warranty-covered appliances. Always confirm authorization on the brand website.</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={onOpenBrands}>Full Directory</button>
        </div>
        <div className="grid-4">
          {matchingBrands.map((b) => (
            <a
              key={b.id}
              href={b.supportUrl}
              target="_blank"
              rel="noreferrer"
              className="card card-hover stack-sm"
              style={{ padding: 14, color: 'inherit' }}
            >
              <strong>{b.brand}</strong>
              <span className="small muted">{b.supportPhone}</span>
              <span className="small" style={{ color: 'var(--teal-strong)', fontWeight: 600 }}>Official Support →</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

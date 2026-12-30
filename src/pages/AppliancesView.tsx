import { useState } from 'react';
import { Plus, QrCode, Shield, Trash2, Calendar, Activity, X, Wrench } from 'lucide-react';
import { api } from '../lib/api';
import { APPLIANCE_CATALOG, BRANDS_LIST, CATEGORIES, getCategoryById } from '../data/catalog';
import { QrBadge } from '../components/QrBadge';
import type { CategoryId, RegisteredAppliance } from '../types';

interface Props {
  appliances: RegisteredAppliance[];
  onRefresh: () => void;
  onStartBooking: (slug: string, serviceType?: string) => void;
  onToast: (msg: string) => void;
}

export function AppliancesView({ appliances, onRefresh, onStartBooking, onToast }: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [qrModal, setQrModal] = useState<RegisteredAppliance | null>(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>('cooling');
  const [applianceSlug, setApplianceSlug] = useState('split-ac');
  const [brand, setBrand] = useState('LG');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('2025-04-10');
  const [warrantyExpiry, setWarrantyExpiry] = useState('2027-04-10');
  const [usageFrequency, setUsageFrequency] = useState('Daily');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const catItems = APPLIANCE_CATALOG.filter((a) => a.categoryId === categoryId);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createAppliance({
        name: name.trim(),
        categoryId,
        applianceSlug,
        brand,
        model: model.trim(),
        serialNumber: serialNumber.trim(),
        purchaseDate,
        installationDate: purchaseDate,
        warrantyExpiry,
        usageFrequency,
        notes: notes.trim(),
      });
      setShowAdd(false);
      setName('');
      setModel('');
      setSerialNumber('');
      setNotes('');
      onToast('Appliance registered with QR Passport!');
      onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to register appliance');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, appName: string) {
    try {
      await api.deleteAppliance(id);
      onToast(`Removed ${appName}`);
      onRefresh();
    } catch {
      onToast('Could not remove appliance.');
    }
  }

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: 26 }}>My Appliances & Health Cards</h1>
          <p className="small muted">Track warranty status, service schedules, and unique QR Code Appliance Passports.</p>
        </div>
        <button className="btn btn-teal" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Register Appliance
        </button>
      </div>

      {appliances.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h3>No appliances registered yet</h3>
          <p className="small muted" style={{ margin: '8px 0 16px' }}>Add your AC, washer, chimney, or RO purifier to unlock predictive maintenance reminders and QR passports.</p>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>Add Your First Appliance</button>
        </div>
      ) : (
        <div className="grid-2">
          {appliances.map((a) => {
            const cat = getCategoryById(a.categoryId);
            const scoreColor = a.healthScore >= 85 ? 'var(--green)' : a.healthScore >= 72 ? 'var(--amber)' : 'var(--danger)';
            const warrantyValid = a.warrantyExpiry ? new Date(a.warrantyExpiry) >= new Date() : false;
            return (
              <div key={a.id} className="card stack-md">
                <div className="row-between">
                  <div className="row">
                    <img src={cat.image} alt={cat.name} className="tech-avatar" style={{ objectPosition: 'center' }} />
                    <div>
                      <h3 style={{ fontSize: 17 }}>{a.name}</h3>
                      <div className="small muted">{a.brand} · {a.model}</div>
                    </div>
                  </div>
                  <span className={`badge ${a.status === 'Healthy' ? 'badge-green' : a.status === 'Attention Needed' ? 'badge-danger' : 'badge-amber'}`}>
                    {a.status}
                  </span>
                </div>

                {/* Health Bar */}
                <div className="stack-sm">
                  <div className="row-between small">
                    <span><Activity size={13} style={{ verticalAlign: -2, marginRight: 4 }} />Digital Health Score</span>
                    <strong>{a.healthScore}/100</strong>
                  </div>
                  <div className="health-track">
                    <div className="health-fill" style={{ width: `${a.healthScore}%`, background: scoreColor }} />
                  </div>
                </div>

                <div className="grid-2 small" style={{ background: 'var(--surface-subtle)', padding: 12, borderRadius: 12 }}>
                  <div><span className="muted">Purchased</span><br /><strong>{a.purchaseDate}</strong></div>
                  <div>
                    <span className="muted">Warranty</span><br />
                    <strong style={{ color: warrantyValid ? '#21814f' : 'var(--text-muted)' }}>
                      <Shield size={12} style={{ verticalAlign: -1, marginRight: 3 }} />
                      {a.warrantyExpiry ? (warrantyValid ? `Active till ${a.warrantyExpiry}` : `Expired ${a.warrantyExpiry}`) : 'Not added'}
                    </strong>
                  </div>
                  <div><span className="muted">Last serviced</span><br /><strong>{a.lastServiceDate || 'Not yet'}</strong></div>
                  <div><span className="muted">Next recommended</span><br /><strong><Calendar size={12} style={{ verticalAlign: -1, marginRight: 3 }} />{a.nextServiceDate}</strong></div>
                </div>

                {a.notes && <p className="small muted">{a.notes}</p>}

                <div className="row-between">
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setQrModal(a)}>
                      <QrCode size={14} /> QR Passport
                    </button>
                    <button className="btn btn-primary btn-sm" onClick={() => onStartBooking(a.applianceSlug, 'deep-cleaning')}>
                      <Wrench size={14} /> Book Care
                    </button>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(a.id, a.name)} aria-label={`Delete ${a.name}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Appliance Modal */}
      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <form className="stack-md" onSubmit={handleAdd}>
              <div className="row-between">
                <h3>Register Home Appliance</h3>
                <button type="button" className="icon-btn" onClick={() => setShowAdd(false)}><X size={18} /></button>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="add-cat">Category</label>
                  <select
                    id="add-cat"
                    className="select"
                    value={categoryId}
                    onChange={(e) => {
                      const next = e.target.value as CategoryId;
                      setCategoryId(next);
                      const first = APPLIANCE_CATALOG.find((x) => x.categoryId === next);
                      if (first) setApplianceSlug(first.slug);
                    }}
                  >
                    {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="add-type">Appliance type</label>
                  <select id="add-type" className="select" value={applianceSlug} onChange={(e) => setApplianceSlug(e.target.value)}>
                    {catItems.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="add-name">Nickname (e.g., Bedroom Split AC)</label>
                <input id="add-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="add-brand">Brand</label>
                  <select id="add-brand" className="select" value={brand} onChange={(e) => setBrand(e.target.value)}>
                    {BRANDS_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="add-model">Model number</label>
                  <input id="add-model" className="input" value={model} onChange={(e) => setModel(e.target.value)} required />
                </div>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="add-serial">Serial number (optional)</label>
                  <input id="add-serial" className="input" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="add-freq">Usage frequency</label>
                  <select id="add-freq" className="select" value={usageFrequency} onChange={(e) => setUsageFrequency(e.target.value)}>
                    <option value="Heavy">Heavy (8+ hrs/day)</option>
                    <option value="Daily">Daily</option>
                    <option value="Occasional">Occasional (2–3x/week)</option>
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="add-purchase">Purchase date</label>
                  <input id="add-purchase" className="input" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="add-warranty">Warranty expiry</label>
                  <input id="add-warranty" className="input" type="date" value={warrantyExpiry} onChange={(e) => setWarrantyExpiry(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="add-notes">Notes (optional)</label>
                <input id="add-notes" className="input" placeholder="e.g., hard water area, extended warranty details" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <button className="btn btn-teal" type="submit" disabled={saving}>
                {saving ? 'Registering…' : 'Create Digital Appliance Passport'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* QR Code Appliance Passport Modal */}
      {qrModal && (
        <div className="modal-backdrop" onClick={() => setQrModal(null)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-label="QR Appliance Passport" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420, textAlign: 'center' }}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3>QR Appliance Passport</h3>
              <button className="icon-btn" aria-label="Close modal" onClick={() => setQrModal(null)}><X size={18} /></button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', margin: '12px 0' }}>
              <QrBadge value={`HomeEase Passport | ${qrModal.qrCode} | ${qrModal.name} | ${qrModal.brand} ${qrModal.model} | Next Service: ${qrModal.nextServiceDate}`} size={180} />
            </div>
            <div style={{ fontWeight: 700, fontSize: 17 }}>{qrModal.name}</div>
            <p className="small muted">{qrModal.brand} · {qrModal.model}</p>
            <div className="badge badge-navy" style={{ margin: '10px auto' }}>{qrModal.qrCode}</div>
            <div className="card" style={{ textAlign: 'left', background: 'var(--surface-subtle)', marginTop: 10 }}>
              <div className="stack-sm small">
                <div className="row-between"><span>Health score</span><strong>{qrModal.healthScore}/100</strong></div>
                <div className="row-between"><span>Usage</span><strong>{qrModal.usageFrequency}</strong></div>
                <div className="row-between"><span>Next recommended</span><strong>{qrModal.nextServiceDate}</strong></div>
                {qrModal.serialNumber && <div className="row-between"><span>Serial #</span><strong>{qrModal.serialNumber}</strong></div>}
              </div>
            </div>
            <p className="small muted" style={{ marginTop: 12 }}>
              Print or stick this QR code on your appliance for instant service history lookup by any HomeEase technician.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

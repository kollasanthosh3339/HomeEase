import { useState } from 'react';
import { X, ShieldCheck, Smartphone, Mail } from 'lucide-react';
import { api, setToken } from '../lib/api';
import { CITIES } from '../data/catalog';
import type { UserProfile } from '../types';

interface Props {
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
  onToast: (msg: string) => void;
}

export function AuthModal({ onClose, onSuccess, onToast }: Props) {
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>('login');
  const [email, setEmail] = useState('ananya@homeease.demo');
  const [password, setPassword] = useState('HomeEase@123');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 98450 22104');
  const [city, setCity] = useState('Bengaluru');
  const [role, setRole] = useState<'customer' | 'technician'>('customer');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(email, password);
      setToken(res.token);
      onSuccess(res.user);
      onToast(`Welcome back, ${res.user.name}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function submitRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.register({ name, email, phone, password, city, role });
      setToken(res.token);
      onSuccess(res.user);
      onToast(`Account created for ${res.user.name}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!otpSent) {
        const res = await api.otpDemo(phone);
        setOtpSent(true);
        onToast(res.message || 'Demo OTP ready: 123456');
      } else {
        const res = await api.otpDemo(phone, otpCode);
        if (res.token && res.user) {
          setToken(res.token);
          onSuccess(res.user);
          onToast('Verified in Demo OTP mode');
          onClose();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <div className="row-between" style={{ marginBottom: 16 }}>
          <div>
            <h3>Sign in to HomeEase</h3>
            <p className="small muted">Browse is always free — sign in to save personal records.</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close login modal">
            <X size={18} />
          </button>
        </div>

        <div className="chip-row" style={{ marginBottom: 16 }}>
          <button className={`chip ${mode === 'login' ? 'active' : ''}`} onClick={() => { setMode('login'); setError(''); }}>
            <Mail size={13} style={{ marginRight: 4, verticalAlign: -2 }} /> Email
          </button>
          <button className={`chip ${mode === 'otp' ? 'active' : ''}`} onClick={() => { setMode('otp'); setError(''); }}>
            <Smartphone size={13} style={{ marginRight: 4, verticalAlign: -2 }} /> Mobile OTP
          </button>
          <button className={`chip ${mode === 'register' ? 'active' : ''}`} onClick={() => { setMode('register'); setError(''); }}>
            Create account
          </button>
        </div>

        {error && (
          <div className="notice notice-amber" style={{ marginBottom: 12 }}>
            {error}
          </div>
        )}

        {mode === 'login' && (
          <form className="stack-md" onSubmit={submitLogin}>
            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input id="auth-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input id="auth-password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
            <div className="notice" style={{ flexDirection: 'column', gap: 6 }}>
              <span className="small" style={{ fontWeight: 700 }}>Quick-fill demo accounts:</span>
              <div className="chip-row">
                <button type="button" className="chip" onClick={() => { setEmail('ananya@homeease.demo'); setPassword('HomeEase@123'); }}>Customer</button>
                <button type="button" className="chip" onClick={() => { setEmail('rajesh.tech@homeease.demo'); setPassword('TechCare@123'); }}>Technician</button>
                <button type="button" className="chip" onClick={() => { setEmail('admin@homeease.demo'); setPassword('AdminEase@123'); }}>Admin</button>
              </div>
            </div>
            <div className="small muted">
              <ShieldCheck size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
              Google Sign-In activates automatically once Firebase Auth is connected.
            </div>
          </form>
        )}

        {mode === 'otp' && (
          <form className="stack-md" onSubmit={submitOtp}>
            <div className="notice notice-amber small">
              Demo OTP Mode: No SMS is dispatched without a connected SMS/Firebase Auth provider. Use code <strong>123456</strong> to verify.
            </div>
            <div className="field">
              <label htmlFor="otp-phone">Mobile number</label>
              <input id="otp-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>
            {otpSent && (
              <div className="field">
                <label htmlFor="otp-code">6-digit OTP</label>
                <input id="otp-code" className="input" maxLength={6} placeholder="123456" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} required />
              </div>
            )}
            <button className="btn btn-teal" type="submit" disabled={loading}>
              {loading ? 'Please wait…' : otpSent ? 'Verify OTP' : 'Send Demo OTP'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form className="stack-md" onSubmit={submitRegister}>
            <div className="field">
              <label htmlFor="reg-name">Full name</label>
              <input id="reg-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="reg-email">Email</label>
                <input id="reg-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="reg-phone">Mobile</label>
                <input id="reg-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="reg-city">City</label>
                <select id="reg-city" className="select" value={city} onChange={(e) => setCity(e.target.value)}>
                  {CITIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="reg-role">Account type</label>
                <select id="reg-role" className="select" value={role} onChange={(e) => setRole(e.target.value as 'customer' | 'technician')}>
                  <option value="customer">Homeowner / Customer</option>
                  <option value="technician">Local Technician</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="reg-pass">Password (min 6 chars)</label>
              <input id="reg-pass" className="input" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Creating account…' : 'Create HomeEase Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

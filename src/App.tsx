import { useCallback, useEffect, useState } from 'react';
import {
  Home,
  Cpu,
  CalendarCheck,
  Sparkles,
  User,
  Bell,
  Moon,
  Sun,
  Wrench,
  X,
  CheckCircle2,
} from 'lucide-react';
import { api, getToken, setToken } from './lib/api';
import type {
  Booking,
  BrandCentre,
  CategoryId,
  CustomerTab,
  NotificationItem,
  Offer,
  RegisteredAppliance,
  Role,
  SubscriptionRecord,
  Technician,
  UserProfile,
} from './types';
import { HomeView } from './pages/HomeView';
import { ApplianceDetailView } from './pages/ApplianceDetailView';
import { AppliancesView } from './pages/AppliancesView';
import { BookingsView } from './pages/BookingsView';
import { AiAssistantView } from './pages/AiAssistantView';
import {
  BrandsDirectoryView,
  CalendarView,
  CategoriesView,
  OffersView,
  ProfileView,
  SubscriptionsView,
  SupportView,
} from './pages/SecondaryViews';
import { TechnicianDashboard } from './pages/TechnicianDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { BookingModal } from './components/BookingModal';
import { AuthModal } from './components/AuthModal';

export default function App() {
  const [role, setRole] = useState<Role>('customer');
  const [tab, setTab] = useState<CustomerTab>('home');
  const [selectedCity, setSelectedCity] = useState('All');
  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('all');
  const [activeSlug, setActiveSlug] = useState('split-ac');
  const [darkMode, setDarkMode] = useState(false);

  const [aiMode, setAiMode] = useState('demo');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [brands, setBrands] = useState<BrandCentre[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [appliances, setAppliances] = useState<RegisteredAppliance[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [showNotifs, setShowNotifs] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [bookingRequest, setBookingRequest] = useState<{
    slug: string;
    serviceType?: string;
    emergency?: boolean;
    techId?: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const loadData = useCallback(async () => {
    const [h, t, b, o, a, bk, s, n] = await Promise.all([
      api.health().catch(() => ({ ok: true, aiMode: 'demo', paymentMode: 'demo' })),
      api.getTechnicians({ city: selectedCity !== 'All' ? selectedCity : undefined }),
      api.getBrands(),
      api.getOffers(),
      api.getAppliances(),
      api.getBookings('customer'),
      api.getSubscriptions(),
      api.getNotifications(),
    ]);
    setAiMode(h.aiMode);
    setTechnicians(t.technicians);
    setBrands(b.brands);
    setOffers(o.offers);
    setAppliances(a.appliances);
    setBookings(bk.bookings);
    setSubscriptions(s.subscriptions);
    setNotifications(n.notifications);
  }, [selectedCity]);

  useEffect(() => {
    loadData().catch(() => {
      showToast('Running offline preview — start backend server for full persistence.');
    });
  }, [loadData, showToast]);

  useEffect(() => {
    if (getToken()) {
      api.me()
        .then((res) => setUser(res.user))
        .catch(() => setToken(null));
    }
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  function openCustomerTab(next: CustomerTab) {
    setRole('customer');
    setTab(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenAppliance(slug: string) {
    setActiveSlug(slug);
    setRole('customer');
    setTab('appliance-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenCategory(catId: CategoryId) {
    setActiveCategory(catId);
    setRole('customer');
    setTab('categories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function markAllRead() {
    await api.markNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  return (
    <div className="app-shell">
      {/* Sticky Top Header */}
      <header className="topbar">
        <div className="container topbar-inner">
          <button className="brand-mark" onClick={() => openCustomerTab('home')}>
            <div className="brand-icon"><Wrench size={19} /></div>
            <div>
              <span className="brand-name">HomeEase</span>
              <span className="brand-sub">Your Home Appliances, Our Care.</span>
            </div>
          </button>

          {role === 'customer' && (
            <nav className="desktop-nav" aria-label="Primary navigation">
              <button className={`nav-link ${tab === 'home' ? 'active' : ''}`} onClick={() => openCustomerTab('home')}>Home</button>
              <button className={`nav-link ${tab === 'categories' || tab === 'appliance-detail' ? 'active' : ''}`} onClick={() => openCustomerTab('categories')}>Services</button>
              <button className={`nav-link ${tab === 'appliances' ? 'active' : ''}`} onClick={() => openCustomerTab('appliances')}>My Appliances</button>
              <button className={`nav-link ${tab === 'bookings' ? 'active' : ''}`} onClick={() => openCustomerTab('bookings')}>Bookings</button>
              <button className={`nav-link ${tab === 'ai' ? 'active' : ''}`} onClick={() => openCustomerTab('ai')}>AI Assistant</button>
              <button className={`nav-link ${tab === 'brands' ? 'active' : ''}`} onClick={() => openCustomerTab('brands')}>Brands</button>
            </nav>
          )}

          <div className="topbar-actions">
            <div className="role-switch" role="tablist" aria-label="Switch portal mode">
              {(['customer', 'technician', 'admin'] as Role[]).map((r) => (
                <button
                  key={r}
                  role="tab"
                  aria-selected={role === r}
                  className={`role-pill ${role === r ? 'active' : ''}`}
                  onClick={() => {
                    setRole(r);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  style={{ textTransform: 'capitalize' }}
                >
                  {r}
                </button>
              ))}
            </div>

            <button className="icon-btn" onClick={() => setDarkMode((d) => !d)} aria-label="Toggle color theme">
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button className="icon-btn" onClick={() => setShowNotifs((v) => !v)} aria-label="Notifications">
              <Bell size={17} />
              {unreadCount > 0 && <span className="notif-dot" />}
            </button>

            <button className="icon-btn" onClick={() => (user ? openCustomerTab('profile') : setShowAuth(true))} aria-label="Account profile">
              <User size={17} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile role switcher strip */}
      <div className="container mobile-portal-strip">
        <div className="chip-row">
          <span className="small muted" style={{ alignSelf: 'center', marginRight: 4 }}>Portal:</span>
          {(['customer', 'technician', 'admin'] as Role[]).map((r) => (
            <button
              key={r}
              className={`chip ${role === r ? 'active' : ''}`}
              style={{ padding: '4px 11px', fontSize: 12, textTransform: 'capitalize' }}
              onClick={() => setRole(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <main className="main-content">
        <div className="container">
          {role === 'technician' && (
            <TechnicianDashboard technicians={technicians} onToast={showToast} onGlobalRefresh={loadData} />
          )}

          {role === 'admin' && (
            <AdminDashboard onToast={showToast} onGlobalRefresh={loadData} />
          )}

          {role === 'customer' && tab === 'home' && (
            <HomeView
              selectedCity={selectedCity}
              onCityChange={setSelectedCity}
              appliances={appliances}
              technicians={technicians}
              offers={offers}
              onNavigate={openCustomerTab}
              onOpenCategory={handleOpenCategory}
              onOpenAppliance={handleOpenAppliance}
              onStartBooking={(slug, serviceType, emergency) => setBookingRequest({ slug, serviceType, emergency })}
              onToast={showToast}
            />
          )}

          {role === 'customer' && tab === 'categories' && (
            <CategoriesView initialCategory={activeCategory} onOpenAppliance={handleOpenAppliance} />
          )}

          {role === 'customer' && tab === 'appliance-detail' && (
            <ApplianceDetailView
              slug={activeSlug}
              technicians={technicians}
              brands={brands}
              onBack={() => openCustomerTab('categories')}
              onStartBooking={(slug, serviceType, emergency, techId) =>
                setBookingRequest({ slug, serviceType, emergency, techId })
              }
              onOpenBrands={() => openCustomerTab('brands')}
            />
          )}

          {role === 'customer' && tab === 'appliances' && (
            <AppliancesView
              appliances={appliances}
              onRefresh={loadData}
              onStartBooking={(slug, serviceType) => setBookingRequest({ slug, serviceType })}
              onToast={showToast}
            />
          )}

          {role === 'customer' && tab === 'bookings' && (
            <BookingsView bookings={bookings} user={user} onRefresh={loadData} onToast={showToast} />
          )}

          {role === 'customer' && tab === 'ai' && (
            <AiAssistantView
              aiMode={aiMode}
              onStartBooking={(slug, serviceType) => setBookingRequest({ slug, serviceType })}
            />
          )}

          {role === 'customer' && tab === 'brands' && <BrandsDirectoryView brands={brands} />}

          {role === 'customer' && tab === 'plans' && (
            <SubscriptionsView subscriptions={subscriptions} onRefresh={loadData} onToast={showToast} />
          )}

          {role === 'customer' && tab === 'calendar' && (
            <CalendarView
              appliances={appliances}
              onStartBooking={(slug, serviceType) => setBookingRequest({ slug, serviceType })}
            />
          )}

          {role === 'customer' && tab === 'offers' && <OffersView offers={offers} onToast={showToast} />}

          {role === 'customer' && tab === 'support' && <SupportView user={user} onToast={showToast} />}

          {role === 'customer' && tab === 'profile' && (
            <ProfileView
              user={user}
              bookings={bookings}
              darkMode={darkMode}
              onToggleTheme={() => setDarkMode((d) => !d)}
              onOpenAuth={() => setShowAuth(true)}
              onLogout={() => {
                setToken(null);
                setUser(null);
                showToast('Logged out safely.');
              }}
              onNavigate={openCustomerTab}
            />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="stack-sm">
            <div className="row">
              <div className="brand-icon" style={{ width: 32, height: 32 }}><Wrench size={16} /></div>
              <strong style={{ fontSize: 16 }}>HomeEase</strong>
            </div>
            <p className="small muted">Your Home Appliances, Our Care. Transparent cleaning, preventive maintenance, verified local specialists, and brand-safe directory links across India.</p>
          </div>
          <div className="stack-sm small">
            <strong>Services</strong>
            <button className="btn-ghost" style={{ border: 'none', padding: 0, textAlign: 'left' }} onClick={() => handleOpenCategory('cooling')}>AC & Cooling Care</button>
            <button className="btn-ghost" style={{ border: 'none', padding: 0, textAlign: 'left' }} onClick={() => handleOpenCategory('kitchen')}>Kitchen Appliances</button>
            <button className="btn-ghost" style={{ border: 'none', padding: 0, textAlign: 'left' }} onClick={() => handleOpenCategory('laundry')}>Laundry & Washers</button>
            <button className="btn-ghost" style={{ border: 'none', padding: 0, textAlign: 'left' }} onClick={() => handleOpenCategory('water')}>RO & Water Heaters</button>
          </div>
          <div className="stack-sm small">
            <strong>Platform</strong>
            <button className="btn-ghost" style={{ border: 'none', padding: 0, textAlign: 'left' }} onClick={() => openCustomerTab('brands')}>Official Brand Directory</button>
            <button className="btn-ghost" style={{ border: 'none', padding: 0, textAlign: 'left' }} onClick={() => openCustomerTab('plans')}>HomeCare Subscriptions & AMC</button>
            <button className="btn-ghost" style={{ border: 'none', padding: 0, textAlign: 'left' }} onClick={() => openCustomerTab('offers')}>Offers & Coupons</button>
            <button className="btn-ghost" style={{ border: 'none', padding: 0, textAlign: 'left' }} onClick={() => openCustomerTab('support')}>Help & Support</button>
          </div>
          <div className="stack-sm small">
            <strong>Transparency</strong>
            <span className="muted">AI Assistant: {aiMode === 'demo' ? 'Demo Mode' : 'Live'}</span>
            <span className="muted">Payments: Demo Mode until gateway key is set</span>
            <span className="muted">No login required to browse all services</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom 5-Tab Navigation */}
      <nav className="bottom-nav" aria-label="Mobile bottom navigation">
        <button className={`bottom-tab ${role === 'customer' && tab === 'home' ? 'active' : ''}`} onClick={() => openCustomerTab('home')}>
          <Home size={19} /><span>Home</span>
        </button>
        <button className={`bottom-tab ${role === 'customer' && tab === 'appliances' ? 'active' : ''}`} onClick={() => openCustomerTab('appliances')}>
          <Cpu size={19} /><span>Appliances</span>
        </button>
        <button className={`bottom-tab ${role === 'customer' && tab === 'bookings' ? 'active' : ''}`} onClick={() => openCustomerTab('bookings')}>
          <CalendarCheck size={19} /><span>Bookings</span>
        </button>
        <button className={`bottom-tab ${role === 'customer' && tab === 'ai' ? 'active' : ''}`} onClick={() => openCustomerTab('ai')}>
          <Sparkles size={19} /><span>AI</span>
        </button>
        <button className={`bottom-tab ${role === 'customer' && tab === 'profile' ? 'active' : ''}`} onClick={() => openCustomerTab('profile')}>
          <User size={19} /><span>Profile</span>
        </button>
      </nav>

      {/* Notifications Drawer */}
      {showNotifs && (
        <div className="modal-backdrop" onClick={() => setShowNotifs(false)} style={{ alignItems: 'start', justifyItems: 'end', paddingTop: 76 }}>
          <div className="modal-card" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3>Notifications</h3>
              <div className="row">
                <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
                <button className="icon-btn" onClick={() => setShowNotifs(false)}><X size={16} /></button>
              </div>
            </div>
            <div className="stack-sm">
              {notifications.length === 0 ? (
                <p className="small muted">All caught up!</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="card"
                    style={{
                      padding: 12,
                      background: n.read ? 'var(--surface)' : 'var(--teal-soft)',
                    }}
                  >
                    <strong className="small">{n.title}</strong>
                    <p className="small muted" style={{ marginTop: 2 }}>{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {bookingRequest && (
        <BookingModal
          initialSlug={bookingRequest.slug}
          initialServiceType={bookingRequest.serviceType}
          initialTechId={bookingRequest.techId}
          emergencyDefault={bookingRequest.emergency}
          appliances={appliances}
          technicians={technicians}
          offers={offers}
          selectedCity={selectedCity}
          user={user}
          onClose={() => setBookingRequest(null)}
          onBooked={() => {
            loadData().catch(() => {});
          }}
          onToast={showToast}
        />
      )}

      {/* Auth Modal */}
      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onSuccess={(u) => {
            setUser(u);
            loadData().catch(() => {});
          }}
          onToast={showToast}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={16} color="var(--green)" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

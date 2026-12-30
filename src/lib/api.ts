import type {
  Booking,
  BrandCentre,
  NotificationItem,
  Offer,
  RegisteredAppliance,
  SubscriptionRecord,
  Technician,
  UserProfile,
} from '../types';

const TOKEN_KEY = 'homeease_token';
const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage quota errors
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const resp = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data as T;
}

export const api = {
  health: () =>
    request<{ ok: boolean; aiMode: string; paymentMode: string }>('/api/health'),

  login: (email: string, password: string) =>
    request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    city: string;
    role?: 'customer' | 'technician';
  }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  otpDemo: (phone: string, code?: string) =>
    request<{ sent?: boolean; mode: string; message?: string; token?: string; user?: UserProfile }>(
      '/api/auth/otp-demo',
      { method: 'POST', body: JSON.stringify({ phone, code }) }
    ),

  me: () =>
    request<{
      user: UserProfile;
      addresses: Array<{ id: string; label: string; line1: string; area: string; city: string; pincode: string; isDefault: boolean }>;
    }>('/api/auth/me'),

  getTechnicians: (params?: { category?: string; city?: string; search?: string; includePending?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.city) qs.set('city', params.city);
    if (params?.search) qs.set('search', params.search);
    if (params?.includePending) qs.set('includePending', 'true');
    const q = qs.toString();
    return request<{ technicians: Technician[] }>(`/api/technicians${q ? `?${q}` : ''}`);
  },

  setTechnicianAvailability: (technicianId: string, available: boolean) =>
    request<{ ok: boolean }>('/api/technicians/availability', {
      method: 'POST',
      body: JSON.stringify({ technicianId, available }),
    }),

  getBrands: () => request<{ brands: BrandCentre[] }>('/api/brands'),

  getOffers: (all = false) => request<{ offers: Offer[] }>(`/api/offers${all ? '?all=true' : ''}`),

  getAppliances: () => request<{ appliances: RegisteredAppliance[]; isDemoScope: boolean }>('/api/appliances'),

  createAppliance: (payload: Omit<RegisteredAppliance, 'id' | 'qrCode' | 'nextServiceDate' | 'healthScore' | 'status'>) =>
    request<RegisteredAppliance>('/api/appliances', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateAppliance: (id: string, payload: Partial<RegisteredAppliance>) =>
    request<{ ok: boolean; nextServiceDate: string }>(`/api/appliances/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteAppliance: (id: string) =>
    request<{ ok: boolean }>(`/api/appliances/${id}`, { method: 'DELETE' }),

  getBookings: (scope?: 'customer' | 'technician' | 'admin', technicianId?: string) => {
    const qs = new URLSearchParams();
    if (scope) qs.set('scope', scope);
    if (technicianId) qs.set('technicianId', technicianId);
    const q = qs.toString();
    return request<{ bookings: Booking[] }>(`/api/bookings${q ? `?${q}` : ''}`);
  },

  createBooking: (payload: {
    customerName: string;
    customerPhone: string;
    applianceId?: string | null;
    applianceName: string;
    applianceSlug: string;
    serviceType: string;
    serviceName: string;
    providerType: 'local' | 'brand';
    technicianId?: string | null;
    brandName?: string | null;
    issueDescription: string;
    scheduledDate: string;
    timeSlot: string;
    addressText: string;
    city: string;
    estimatedPrice: number;
    emergency?: boolean;
    couponCode?: string;
  }) =>
    request<{ booking: Booking }>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateBookingStatus: (
    id: string,
    payload: {
      status: Booking['status'];
      note?: string;
      finalPrice?: number;
      quotationNotes?: string;
      beforeNotes?: string;
      afterNotes?: string;
      technicianId?: string;
    }
  ) =>
    request<{ booking: Booking }>(`/api/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  reviewBooking: (id: string, rating: number, comment: string) =>
    request<{ ok: boolean }>(`/api/bookings/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    }),

  sendMessage: (bookingId: string, senderRole: 'customer' | 'technician' | 'support', senderName: string, message: string) =>
    request<{ id: string; senderRole: string; senderName: string; message: string; createdAt: string }>(
      `/api/bookings/${bookingId}/messages`,
      { method: 'POST', body: JSON.stringify({ senderRole, senderName, message }) }
    ),

  demoPayment: (bookingId: string, method: string) =>
    request<{ ok: boolean; mode: string; message: string }>('/api/payments/demo-intent', {
      method: 'POST',
      body: JSON.stringify({ bookingId, method }),
    }),

  aiChat: (message: string) =>
    request<{ mode: string; isDemo: boolean; reply: string; suggestedService: string | null; suggestedSlug: string | null }>(
      '/api/ai/chat',
      { method: 'POST', body: JSON.stringify({ message }) }
    ),

  aiAnalyzeImage: (payload: { fileName?: string; hintCategory?: string; imageDataUrl?: string }) =>
    request<{
      mode: string;
      isDemo: boolean;
      disclaimer: string;
      detectedCategory: string;
      suggestedSlug: string;
      visibleComponents: string[];
      visibleConcerns?: string[];
      recommendedService: string;
      summary?: string;
    }>('/api/ai/analyze-image', { method: 'POST', body: JSON.stringify(payload) }),

  getSubscriptions: () => request<{ subscriptions: SubscriptionRecord[] }>('/api/subscriptions'),

  createSubscription: (payload: {
    planId: string;
    planName: string;
    billingCycle: 'Monthly' | 'Quarterly' | 'Annual';
    price: number;
    appliancesLimit: number;
  }) =>
    request<SubscriptionRecord>('/api/subscriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getNotifications: () => request<{ notifications: NotificationItem[] }>('/api/notifications'),

  markNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),

  createComplaint: (payload: { customerName: string; bookingRef?: string; subject: string; description: string }) =>
    request<{ id: string; status: string }>('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminOverview: () =>
    request<{
      metrics: {
        customers: number;
        technicians: number;
        pendingVerifications: number;
        bookingsTotal: number;
        completedTotal: number;
        openComplaints: number;
        revenueEstimate: number;
        activeSubs: number;
      };
      complaints: Array<{
        id: string;
        customerName: string;
        bookingRef: string;
        subject: string;
        description: string;
        status: string;
        resolutionNote: string;
        createdAt: string;
      }>;
    }>('/api/admin/overview'),

  verifyTechnician: (id: string, verificationStatus: Technician['verificationStatus']) =>
    request<{ ok: boolean }>(`/api/admin/technicians/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    }),

  createOffer: (payload: {
    code: string;
    title: string;
    description: string;
    discountPercent: number;
    maxDiscount: number;
    minOrder: number;
    validUntil: string;
  }) =>
    request<Offer>('/api/admin/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateComplaint: (id: string, status: 'Open' | 'In Progress' | 'Resolved', resolutionNote: string) =>
    request<{ ok: boolean }>(`/api/admin/complaints/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolutionNote }),
    }),
};

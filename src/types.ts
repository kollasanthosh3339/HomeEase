export type Role = 'customer' | 'technician' | 'admin';

export type CustomerTab =
  | 'home'
  | 'appliances'
  | 'bookings'
  | 'ai'
  | 'profile'
  | 'categories'
  | 'appliance-detail'
  | 'brands'
  | 'plans'
  | 'calendar'
  | 'offers'
  | 'support';

export type CategoryId = 'kitchen' | 'laundry' | 'cooling' | 'water' | 'electronics';

export interface ApplianceCategory {
  id: CategoryId;
  name: string;
  tagline: string;
  image: string;
  countLabel: string;
}

export interface ServiceOption {
  type: 'cleaning' | 'deep-cleaning' | 'regular' | 'repair';
  name: string;
  price: number;
  durationMins: number;
  description: string;
}

export interface ApplianceCatalogItem {
  slug: string;
  name: string;
  categoryId: CategoryId;
  shortDesc: string;
  description: string;
  image: string;
  commonProblems: string[];
  maintenanceTips: string[];
  ecoTip: string;
  recommendedIntervalMonths: number;
  services: ServiceOption[];
}

export interface RegisteredAppliance {
  id: string;
  userId?: string;
  name: string;
  categoryId: CategoryId;
  applianceSlug: string;
  brand: string;
  model: string;
  serialNumber?: string;
  purchaseDate: string;
  installationDate?: string;
  warrantyExpiry?: string;
  usageFrequency: string;
  lastServiceDate?: string;
  nextServiceDate: string;
  qrCode: string;
  healthScore: number;
  status: string;
  notes?: string;
}

export interface Technician {
  id: string;
  userId?: string | null;
  name: string;
  photo: string;
  experienceYears: number;
  specializations: string[];
  categories: CategoryId[];
  city: string;
  area: string;
  rating: number;
  completedBookings: number;
  verified: boolean;
  verificationStatus: 'Verified' | 'Pending Review' | 'Suspended';
  baseCharge: number;
  available: boolean;
  phone: string;
  bio: string;
  responseMins: number;
}

export interface BrandCentre {
  id: string;
  brand: string;
  supportPhone: string;
  supportUrl: string;
  email: string;
  city: string;
  coverageNote: string;
  verifiedStatus: string;
  categories: CategoryId[];
}

export interface BookingMessage {
  id: string;
  senderRole: 'customer' | 'technician' | 'support';
  senderName: string;
  message: string;
  createdAt: string;
}

export interface BookingHistoryItem {
  id: string;
  status: string;
  note: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  applianceId?: string | null;
  applianceName: string;
  applianceSlug: string;
  serviceType: string;
  serviceName: string;
  providerType: 'local' | 'brand';
  technicianId?: string | null;
  technicianName?: string | null;
  brandName?: string | null;
  issueDescription: string;
  scheduledDate: string;
  timeSlot: string;
  addressText: string;
  city: string;
  estimatedPrice: number;
  finalPrice?: number | null;
  status:
    | 'Pending'
    | 'Confirmed'
    | 'Technician assigned'
    | 'Technician on the way'
    | 'Service started'
    | 'Service completed'
    | 'Cancelled';
  emergency: boolean;
  paymentStatus: string;
  paymentMethod: string;
  rating?: number | null;
  reviewComment?: string | null;
  beforeNotes?: string;
  afterNotes?: string;
  quotationNotes?: string;
  createdAt: string;
  updatedAt: string;
  history: BookingHistoryItem[];
  messages: BookingMessage[];
}

export interface Offer {
  id: string;
  code: string;
  title: string;
  description: string;
  discountPercent: number;
  maxDiscount: number;
  minOrder: number;
  active: boolean;
  validUntil: string;
}

export interface SubscriptionRecord {
  id: string;
  planId: string;
  planName: string;
  billingCycle: 'Monthly' | 'Quarterly' | 'Annual';
  price: number;
  appliancesLimit: number;
  status: string;
  startDate: string;
  renewalDate: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  city: string;
}

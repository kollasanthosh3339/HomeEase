import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { db, initDatabase } from './db.js';
import { generateAssistantReply, analyzeApplianceImage } from './aiService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT) || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-homeease-secret-change-in-production';

initDatabase();

const app = express();
app.use(cors());
app.use(express.json({ limit: '6mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Technician assigned',
  'Technician on the way',
  'Service started',
  'Service completed',
  'Cancelled',
];

function makeId(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function makeRef() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `HE-${new Date().getFullYear()}-${num}`;
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function parseAuth(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(auth.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const payload = parseAuth(req);
  if (!payload) return res.status(401).json({ error: 'Authentication required.' });
  req.user = payload;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    const payload = parseAuth(req);
    if (!payload) return res.status(401).json({ error: 'Authentication required.' });
    if (!roles.includes(payload.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this action.' });
    }
    req.user = payload;
    next();
  };
}

function serializeTechnician(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    photo: row.photo,
    experienceYears: row.experience_years,
    specializations: JSON.parse(row.specializations_json || '[]'),
    categories: JSON.parse(row.categories_json || '[]'),
    city: row.city,
    area: row.area,
    rating: row.rating,
    completedBookings: row.completed_bookings,
    verified: Boolean(row.verified),
    verificationStatus: row.verification_status,
    baseCharge: row.base_charge,
    available: Boolean(row.available),
    phone: row.phone,
    bio: row.bio,
    responseMins: row.response_mins,
  };
}

function serializeBooking(row) {
  const history = db
    .prepare('SELECT id, status, note, created_at as createdAt FROM booking_history WHERE booking_id = ? ORDER BY created_at ASC')
    .all(row.id);
  const messages = db
    .prepare('SELECT id, sender_role as senderRole, sender_name as senderName, message, created_at as createdAt FROM chat_messages WHERE booking_id = ? ORDER BY created_at ASC')
    .all(row.id);
  return {
    id: row.id,
    bookingRef: row.booking_ref,
    userId: row.user_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    applianceId: row.appliance_id,
    applianceName: row.appliance_name,
    applianceSlug: row.appliance_slug,
    serviceType: row.service_type,
    serviceName: row.service_name,
    providerType: row.provider_type,
    technicianId: row.technician_id,
    technicianName: row.technician_name,
    brandName: row.brand_name,
    issueDescription: row.issue_description,
    scheduledDate: row.scheduled_date,
    timeSlot: row.time_slot,
    addressText: row.address_text,
    city: row.city,
    estimatedPrice: row.estimated_price,
    finalPrice: row.final_price,
    status: row.status,
    emergency: Boolean(row.emergency),
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method,
    rating: row.rating,
    reviewComment: row.review_comment,
    beforeNotes: row.before_notes,
    afterNotes: row.after_notes,
    quotationNotes: row.quotation_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    history,
    messages,
  };
}

function addNotification(userId, title, body, type = 'info') {
  db.prepare(
    'INSERT INTO notifications (id, user_id, title, body, type, read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
  ).run(makeId('nt'), userId || 'usr-customer-1', title, body, type, new Date().toISOString());
}

function computeNextServiceDate(lastDate, frequency) {
  const base = lastDate ? new Date(lastDate) : new Date();
  const months = frequency === 'Heavy' ? 4 : frequency === 'Daily' ? 6 : 9;
  base.setMonth(base.getMonth() + months);
  return base.toISOString().slice(0, 10);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'HomeEase API',
    database: 'SQLite (node:sqlite)',
    aiMode: process.env.GEMINI_API_KEY ? 'live-gemini' : process.env.OPENAI_API_KEY ? 'live-openai' : 'demo',
    paymentMode: process.env.RAZORPAY_KEY_ID ? 'live-razorpay' : 'demo',
  });
});

// ---- AUTH ----
const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(8).max(20),
  password: z.string().min(6).max(100),
  city: z.string().min(2).max(50).optional(),
  role: z.enum(['customer', 'technician']).optional(),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please check your registration details.', details: parsed.error.flatten() });
  const { name, email, phone, password, city = 'Bengaluru', role = 'customer' } = parsed.data;
  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email);
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const id = makeId('usr');
  const now = new Date().toISOString();
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(
    'INSERT INTO users (id, name, email, phone, password_hash, role, city, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, name, email.toLowerCase(), phone, hash, role, city, now);

  if (role === 'technician') {
    db.prepare(
      `INSERT INTO technicians (id, user_id, name, photo, experience_years, specializations_json, categories_json, city, area, rating, completed_bookings, verified, verification_status, base_charge, available, phone, bio, response_mins)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      makeId('tech'), id, name, '/images/tech-1.jpg', 2,
      JSON.stringify(['Split AC', 'Kitchen Chimney']),
      JSON.stringify(['cooling', 'kitchen']),
      city, 'Central', 4.8, 0, 0, 'Pending Review', 399, 1, phone,
      'Newly registered HomeEase technician awaiting admin document verification.', 40
    );
  }

  const user = { id, name, email: email.toLowerCase(), phone, role, city };
  res.status(201).json({ token: signToken(user), user });
});

app.post('/api/auth/login', (req, res) => {
  const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Valid email and password are required.' });
  const row = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(parsed.data.email);
  if (!row || !bcrypt.compareSync(parsed.data.password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const user = { id: row.id, name: row.name, email: row.email, phone: row.phone, role: row.role, city: row.city };
  res.json({ token: signToken(user), user });
});

app.post('/api/auth/otp-demo', (req, res) => {
  const schema = z.object({ phone: z.string().min(8).max(20), code: z.string().length(6).optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid mobile number.' });
  if (!parsed.data.code) {
    return res.json({
      sent: true,
      mode: 'demo',
      message: 'Demo OTP mode: use code 123456 to verify (no SMS sent without Firebase Auth/SMS gateway).',
    });
  }
  if (parsed.data.code !== '123456') {
    return res.status(400).json({ error: 'Invalid OTP code. In Demo OTP mode, enter 123456.' });
  }
  const row = db.prepare("SELECT * FROM users WHERE role = 'customer' LIMIT 1").get();
  const user = { id: row.id, name: row.name, email: row.email, phone: parsed.data.phone, role: row.role, city: row.city };
  res.json({ token: signToken(user), user, mode: 'demo' });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const row = db.prepare('SELECT id, name, email, phone, role, city, created_at as createdAt FROM users WHERE id = ?').get(req.user.sub);
  if (!row) return res.status(404).json({ error: 'User not found.' });
  const addresses = db.prepare('SELECT id, label, line1, area, city, pincode, is_default as isDefault FROM addresses WHERE user_id = ?').all(row.id);
  res.json({ user: row, addresses: addresses.map((a) => ({ ...a, isDefault: Boolean(a.isDefault) })) });
});

app.post('/api/addresses', requireAuth, (req, res) => {
  const schema = z.object({
    label: z.string().min(2).max(40),
    line1: z.string().min(4).max(160),
    area: z.string().min(2).max(80),
    city: z.string().min(2).max(60),
    pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please fill all address fields with a 6-digit PIN code.' });
  const id = makeId('addr');
  db.prepare('INSERT INTO addresses (id, user_id, label, line1, area, city, pincode, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, 0)')
    .run(id, req.user.sub, parsed.data.label, parsed.data.line1, parsed.data.area, parsed.data.city, parsed.data.pincode);
  res.status(201).json({ id, ...parsed.data, isDefault: false });
});

// ---- PUBLIC CATALOGUE / PROVIDERS / BRANDS / OFFERS ----
app.get('/api/technicians', (req, res) => {
  const { category, city, search, includePending } = req.query;
  let sql = 'SELECT * FROM technicians WHERE 1=1';
  const params = [];
  if (includePending !== 'true') {
    sql += " AND verification_status = 'Verified'";
  }
  if (city && city !== 'All') {
    sql += ' AND LOWER(city) = LOWER(?)';
    params.push(String(city));
  }
  const rows = db.prepare(sql + ' ORDER BY rating DESC, completed_bookings DESC').all(...params);
  let list = rows.map(serializeTechnician);
  if (category && category !== 'all') {
    list = list.filter((t) => t.categories.includes(String(category)));
  }
  if (search) {
    const q = String(search).toLowerCase();
    list = list.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.area.toLowerCase().includes(q) ||
        t.specializations.some((s) => s.toLowerCase().includes(q))
    );
  }
  res.json({ technicians: list });
});

app.get('/api/brands', (_req, res) => {
  const rows = db.prepare('SELECT * FROM brand_centres ORDER BY brand ASC').all();
  res.json({
    brands: rows.map((b) => ({
      id: b.id,
      brand: b.brand,
      supportPhone: b.support_phone,
      supportUrl: b.support_url,
      email: b.email,
      city: b.city,
      coverageNote: b.coverage_note,
      verifiedStatus: b.verified_status,
      categories: JSON.parse(b.categories_json || '[]'),
    })),
  });
});

app.get('/api/offers', (req, res) => {
  const all = req.query.all === 'true';
  const rows = db
    .prepare(all ? 'SELECT * FROM offers ORDER BY discount_percent DESC' : 'SELECT * FROM offers WHERE active = 1 ORDER BY discount_percent DESC')
    .all();
  res.json({
    offers: rows.map((o) => ({
      id: o.id,
      code: o.code,
      title: o.title,
      description: o.description,
      discountPercent: o.discount_percent,
      maxDiscount: o.max_discount,
      minOrder: o.min_order,
      active: Boolean(o.active),
      validUntil: o.valid_until,
    })),
  });
});

app.get('/api/pricing-overrides', (_req, res) => {
  const rows = db.prepare('SELECT * FROM service_pricing').all();
  res.json({ overrides: rows });
});

// ---- APPLIANCES ----
app.get('/api/appliances', (req, res) => {
  const user = parseAuth(req);
  const ownerId = user ? user.sub : 'usr-customer-1';
  const rows = db.prepare('SELECT * FROM appliances WHERE user_id = ? ORDER BY created_at DESC').all(ownerId);
  res.json({
    isDemoScope: !user,
    appliances: rows.map((a) => ({
      id: a.id,
      userId: a.user_id,
      name: a.name,
      categoryId: a.category_id,
      applianceSlug: a.appliance_slug,
      brand: a.brand,
      model: a.model,
      serialNumber: a.serial_number,
      purchaseDate: a.purchase_date,
      installationDate: a.installation_date,
      warrantyExpiry: a.warranty_expiry,
      usageFrequency: a.usage_frequency,
      lastServiceDate: a.last_service_date,
      nextServiceDate: a.next_service_date,
      qrCode: a.qr_code,
      healthScore: a.health_score,
      status: a.status,
      notes: a.notes,
      createdAt: a.created_at,
    })),
  });
});

const applianceSchema = z.object({
  name: z.string().min(2).max(80),
  categoryId: z.string().min(2),
  applianceSlug: z.string().min(2),
  brand: z.string().min(2).max(50),
  model: z.string().min(1).max(80),
  serialNumber: z.string().max(80).optional(),
  purchaseDate: z.string().min(4),
  installationDate: z.string().optional(),
  warrantyExpiry: z.string().optional(),
  usageFrequency: z.string().min(2),
  lastServiceDate: z.string().optional(),
  notes: z.string().max(400).optional(),
});

app.post('/api/appliances', (req, res) => {
  const parsed = applianceSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please complete required appliance details.', details: parsed.error.flatten() });
  const user = parseAuth(req);
  const ownerId = user ? user.sub : 'usr-customer-1';
  const d = parsed.data;
  const id = makeId('app');
  const qr = `HE-QR-${d.brand.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, 'X')}-${Math.floor(1000 + Math.random() * 9000)}`;
  const nextDate = computeNextServiceDate(d.lastServiceDate || d.purchaseDate, d.usageFrequency);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO appliances (id, user_id, name, category_id, appliance_slug, brand, model, serial_number, purchase_date, installation_date, warranty_expiry, usage_frequency, last_service_date, next_service_date, qr_code, health_score, status, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id, ownerId, d.name, d.categoryId, d.applianceSlug, d.brand, d.model, d.serialNumber || '',
    d.purchaseDate, d.installationDate || d.purchaseDate, d.warrantyExpiry || '',
    d.usageFrequency, d.lastServiceDate || '', nextDate, qr, 90, 'Healthy', d.notes || '', now
  );
  addNotification(ownerId, `Appliance registered: ${d.name}`, `QR Passport ${qr} created. Next recommended service: ${nextDate}.`, 'reminder');
  res.status(201).json({
    id,
    ...d,
    qrCode: qr,
    nextServiceDate: nextDate,
    healthScore: 90,
    status: 'Healthy',
    createdAt: now,
  });
});

app.put('/api/appliances/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM appliances WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Appliance not found.' });
  const parsed = applianceSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid update data.' });
  const d = parsed.data;
  const freq = d.usageFrequency || existing.usage_frequency;
  const last = d.lastServiceDate ?? existing.last_service_date;
  const nextDate = computeNextServiceDate(last || existing.purchase_date, freq);
  db.prepare(
    `UPDATE appliances SET name=?, brand=?, model=?, serial_number=?, warranty_expiry=?, usage_frequency=?, last_service_date=?, next_service_date=?, notes=? WHERE id=?`
  ).run(
    d.name ?? existing.name,
    d.brand ?? existing.brand,
    d.model ?? existing.model,
    d.serialNumber ?? existing.serial_number,
    d.warrantyExpiry ?? existing.warranty_expiry,
    freq,
    last,
    nextDate,
    d.notes ?? existing.notes,
    req.params.id
  );
  res.json({ ok: true, id: req.params.id, nextServiceDate: nextDate });
});

app.delete('/api/appliances/:id', (req, res) => {
  const info = db.prepare('DELETE FROM appliances WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Appliance not found.' });
  res.json({ ok: true });
});

// ---- BOOKINGS ----
app.get('/api/bookings', (req, res) => {
  const { scope, technicianId } = req.query;
  let rows;
  if (scope === 'admin' || scope === 'technician') {
    if (technicianId) {
      rows = db.prepare('SELECT * FROM bookings WHERE technician_id = ? OR status = ? ORDER BY created_at DESC').all(String(technicianId), 'Pending');
    } else {
      rows = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all();
    }
  } else {
    const user = parseAuth(req);
    const ownerId = user ? user.sub : 'usr-customer-1';
    rows = db.prepare('SELECT * FROM bookings WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC').all(ownerId);
  }
  res.json({ bookings: rows.map(serializeBooking) });
});

const bookingSchema = z.object({
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(8).max(20),
  applianceId: z.string().optional().nullable(),
  applianceName: z.string().min(2),
  applianceSlug: z.string().min(2),
  serviceType: z.string().min(2),
  serviceName: z.string().min(2),
  providerType: z.enum(['local', 'brand']),
  technicianId: z.string().optional().nullable(),
  brandName: z.string().optional().nullable(),
  issueDescription: z.string().max(500).optional(),
  scheduledDate: z.string().min(6),
  timeSlot: z.string().min(4),
  addressText: z.string().min(6).max(300),
  city: z.string().min(2).default('Bengaluru'),
  estimatedPrice: z.number().int().positive(),
  emergency: z.boolean().optional(),
  couponCode: z.string().optional(),
});

app.post('/api/bookings', (req, res) => {
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please complete all booking details.', details: parsed.error.flatten() });
  const d = parsed.data;
  const user = parseAuth(req);
  const ownerId = user ? user.sub : 'usr-customer-1';

  // Conflict prevention: ensure same technician isn't double-booked for exact date + slot
  if (d.providerType === 'local' && d.technicianId) {
    const conflict = db
      .prepare(
        `SELECT booking_ref FROM bookings WHERE technician_id = ? AND scheduled_date = ? AND time_slot = ? AND status NOT IN ('Cancelled','Service completed')`
      )
      .get(d.technicianId, d.scheduledDate, d.timeSlot);
    if (conflict) {
      return res.status(409).json({
        error: `Selected technician is already booked for ${d.scheduledDate} (${d.timeSlot}). Please pick another slot or provider.`,
      });
    }
  }

  let techName = null;
  if (d.technicianId) {
    const tech = db.prepare('SELECT name FROM technicians WHERE id = ?').get(d.technicianId);
    techName = tech ? tech.name : null;
  }

  let price = d.estimatedPrice;
  if (d.emergency) price += 199;
  if (d.couponCode) {
    const offer = db.prepare('SELECT * FROM offers WHERE UPPER(code) = UPPER(?) AND active = 1').get(d.couponCode);
    if (offer && price >= offer.min_order) {
      const discount = Math.min(Math.round((price * offer.discount_percent) / 100), offer.max_discount);
      price = Math.max(199, price - discount);
    }
  }

  const id = makeId('bk');
  const bookingRef = makeRef();
  const now = new Date().toISOString();
  const initialStatus = d.providerType === 'brand' ? 'Confirmed' : 'Pending';

  db.prepare(
    `INSERT INTO bookings (id, booking_ref, user_id, customer_name, customer_phone, appliance_id, appliance_name, appliance_slug, service_type, service_name, provider_type, technician_id, technician_name, brand_name, issue_description, scheduled_date, time_slot, address_text, city, estimated_price, final_price, status, emergency, payment_status, payment_method, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 'Pending', 'UPI / Card (Pay after service)', ?, ?)`
  ).run(
    id, bookingRef, ownerId, d.customerName, d.customerPhone, d.applianceId || null,
    d.applianceName, d.applianceSlug, d.serviceType, d.serviceName, d.providerType,
    d.technicianId || null, techName, d.brandName || null, d.issueDescription || '',
    d.scheduledDate, d.timeSlot, d.addressText, d.city, price, initialStatus, d.emergency ? 1 : 0, now, now
  );

  db.prepare('INSERT INTO booking_history (id, booking_id, status, note, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(makeId('bh'), id, initialStatus, d.providerType === 'brand' ? 'Official brand support request logged.' : `Booking created for ${techName || 'available specialist'}.`, now);

  if (techName) {
    db.prepare('INSERT INTO chat_messages (id, booking_id, sender_role, sender_name, message, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(makeId('ch'), id, 'technician', techName, `Hi ${d.customerName}, I received your request for ${d.serviceName} (${bookingRef}). Feel free to message here with any access notes.`, now);
  }

  addNotification(ownerId, `Booking created: ${bookingRef}`, `${d.serviceName} scheduled for ${d.scheduledDate}, ${d.timeSlot}.`, 'booking');

  const created = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  res.status(201).json({ booking: serializeBooking(created) });
});

app.patch('/api/bookings/:id/status', (req, res) => {
  const schema = z.object({
    status: z.enum(BOOKING_STATUSES),
    note: z.string().max(300).optional(),
    finalPrice: z.number().int().positive().optional(),
    quotationNotes: z.string().max(400).optional(),
    beforeNotes: z.string().max(400).optional(),
    afterNotes: z.string().max(400).optional(),
    technicianId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid booking update.' });
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Booking not found.' });

  const now = new Date().toISOString();
  const d = parsed.data;
  let techName = existing.technician_name;
  let techId = existing.technician_id;
  if (d.technicianId) {
    const t = db.prepare('SELECT id, name FROM technicians WHERE id = ?').get(d.technicianId);
    if (t) {
      techId = t.id;
      techName = t.name;
    }
  }

  db.prepare(
    `UPDATE bookings SET status=?, final_price=?, quotation_notes=?, before_notes=?, after_notes=?, technician_id=?, technician_name=?, updated_at=? WHERE id=?`
  ).run(
    d.status,
    d.finalPrice ?? existing.final_price,
    d.quotationNotes ?? existing.quotation_notes,
    d.beforeNotes ?? existing.before_notes,
    d.afterNotes ?? existing.after_notes,
    techId,
    techName,
    now,
    existing.id
  );

  db.prepare('INSERT INTO booking_history (id, booking_id, status, note, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(makeId('bh'), existing.id, d.status, d.note || `Status updated to ${d.status}.`, now);

  if (d.status === 'Service completed' && techId) {
    db.prepare('UPDATE technicians SET completed_bookings = completed_bookings + 1 WHERE id = ?').run(techId);
    if (existing.appliance_id) {
      const nextDate = computeNextServiceDate(now.slice(0, 10), 'Daily');
      db.prepare("UPDATE appliances SET last_service_date = ?, next_service_date = ?, health_score = 95, status = 'Healthy' WHERE id = ?")
        .run(now.slice(0, 10), nextDate, existing.appliance_id);
    }
  }

  addNotification(existing.user_id, `Update on ${existing.booking_ref}`, `Status is now: ${d.status}.`, 'booking');
  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(existing.id);
  res.json({ booking: serializeBooking(updated) });
});

app.post('/api/bookings/:id/review', (req, res) => {
  const schema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().min(2).max(400) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please select a rating (1–5) and write a brief review.' });
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Booking not found.' });
  db.prepare('UPDATE bookings SET rating = ?, review_comment = ?, updated_at = ? WHERE id = ?')
    .run(parsed.data.rating, parsed.data.comment, new Date().toISOString(), existing.id);
  res.json({ ok: true });
});

app.post('/api/bookings/:id/messages', (req, res) => {
  const schema = z.object({
    senderRole: z.enum(['customer', 'technician', 'support']),
    senderName: z.string().min(1).max(60),
    message: z.string().min(1).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Message cannot be empty.' });
  const exists = db.prepare('SELECT id FROM bookings WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ error: 'Booking not found.' });
  const id = makeId('ch');
  const createdAt = new Date().toISOString();
  db.prepare('INSERT INTO chat_messages (id, booking_id, sender_role, sender_name, message, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, req.params.id, parsed.data.senderRole, parsed.data.senderName, parsed.data.message, createdAt);
  res.status(201).json({ id, ...parsed.data, createdAt });
});

app.post('/api/payments/demo-intent', (req, res) => {
  const schema = z.object({ bookingId: z.string(), method: z.string().min(2) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payment request.' });
  const bk = db.prepare('SELECT * FROM bookings WHERE id = ?').get(parsed.data.bookingId);
  if (!bk) return res.status(404).json({ error: 'Booking not found.' });
  const liveConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  if (!liveConfigured) {
    db.prepare('UPDATE bookings SET payment_status = ?, payment_method = ?, updated_at = ? WHERE id = ?')
      .run('Demo Recorded (No real charge)', `${parsed.data.method} (Demo Mode)`, new Date().toISOString(), bk.id);
    return res.json({
      ok: true,
      mode: 'demo',
      message: 'Demo Mode: No real payment gateway key is configured, so no money was charged. Status saved as Demo Recorded.',
    });
  }
  return res.json({ ok: true, mode: 'live-ready', message: 'Razorpay keys detected—connect frontend Checkout SDK.' });
});

// ---- AI ----
app.post('/api/ai/chat', async (req, res) => {
  const schema = z.object({ message: z.string().min(2).max(800) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a question about your appliance.' });
  const result = await generateAssistantReply(parsed.data.message);
  db.prepare('INSERT INTO ai_logs (id, user_id, mode, prompt, response, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(makeId('ai'), parseAuth(req)?.sub || null, result.mode, parsed.data.message, result.reply, new Date().toISOString());
  res.json(result);
});

app.post('/api/ai/analyze-image', async (req, res) => {
  const schema = z.object({
    fileName: z.string().max(120).optional(),
    hintCategory: z.string().max(80).optional(),
    imageDataUrl: z.string().max(5_000_000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid image payload.' });
  const result = await analyzeApplianceImage(parsed.data);
  res.json(result);
});

// ---- SUBSCRIPTIONS / NOTIFICATIONS / COMPLAINTS ----
app.get('/api/subscriptions', (req, res) => {
  const ownerId = parseAuth(req)?.sub || 'usr-customer-1';
  const rows = db.prepare('SELECT * FROM subscriptions WHERE user_id = ? ORDER BY start_date DESC').all(ownerId);
  res.json({
    subscriptions: rows.map((s) => ({
      id: s.id,
      planId: s.plan_id,
      planName: s.plan_name,
      billingCycle: s.billing_cycle,
      price: s.price,
      appliancesLimit: s.appliances_limit,
      status: s.status,
      startDate: s.start_date,
      renewalDate: s.renewal_date,
    })),
  });
});

app.post('/api/subscriptions', (req, res) => {
  const schema = z.object({
    planId: z.string(),
    planName: z.string(),
    billingCycle: z.enum(['Monthly', 'Quarterly', 'Annual']),
    price: z.number().int().positive(),
    appliancesLimit: z.number().int().positive(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid plan details.' });
  const ownerId = parseAuth(req)?.sub || 'usr-customer-1';
  const start = new Date();
  const renew = new Date(start);
  renew.setMonth(renew.getMonth() + (parsed.data.billingCycle === 'Monthly' ? 1 : parsed.data.billingCycle === 'Quarterly' ? 3 : 12));
  const id = makeId('sub');
  db.prepare(
    'INSERT INTO subscriptions (id, user_id, plan_id, plan_name, billing_cycle, price, appliances_limit, status, start_date, renewal_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, ownerId, parsed.data.planId, parsed.data.planName, parsed.data.billingCycle, parsed.data.price, parsed.data.appliancesLimit, 'Active (Demo)', start.toISOString().slice(0, 10), renew.toISOString().slice(0, 10));
  addNotification(ownerId, `Plan activated: ${parsed.data.planName}`, `${parsed.data.billingCycle} plan recorded in demo mode (no real charge).`, 'offer');
  res.status(201).json({ id, ...parsed.data, status: 'Active (Demo)', startDate: start.toISOString().slice(0, 10), renewalDate: renew.toISOString().slice(0, 10) });
});

app.get('/api/notifications', (req, res) => {
  const ownerId = parseAuth(req)?.sub || 'usr-customer-1';
  const rows = db.prepare('SELECT id, title, body, type, read, created_at as createdAt FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 30').all(ownerId);
  res.json({ notifications: rows.map((n) => ({ ...n, read: Boolean(n.read) })) });
});

app.post('/api/notifications/read-all', (req, res) => {
  const ownerId = parseAuth(req)?.sub || 'usr-customer-1';
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ? OR user_id IS NULL').run(ownerId);
  res.json({ ok: true });
});

app.post('/api/complaints', (req, res) => {
  const schema = z.object({
    customerName: z.string().min(2),
    bookingRef: z.string().optional(),
    subject: z.string().min(3),
    description: z.string().min(6),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please complete the support request.' });
  const id = makeId('cmp');
  db.prepare('INSERT INTO complaints (id, user_id, customer_name, booking_ref, subject, description, status, resolution_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, parseAuth(req)?.sub || 'usr-customer-1', parsed.data.customerName, parsed.data.bookingRef || '', parsed.data.subject, parsed.data.description, 'Open', '', new Date().toISOString());
  res.status(201).json({ id, ...parsed.data, status: 'Open' });
});

// ---- ADMIN ANALYTICS & MANAGEMENT ----
app.get('/api/admin/overview', (_req, res) => {
  const customers = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'").get().c;
  const technicians = db.prepare('SELECT COUNT(*) as c FROM technicians').get().c;
  const pendingVerifications = db.prepare("SELECT COUNT(*) as c FROM technicians WHERE verification_status != 'Verified'").get().c;
  const bookingsTotal = db.prepare('SELECT COUNT(*) as c FROM bookings').get().c;
  const completedTotal = db.prepare("SELECT COUNT(*) as c FROM bookings WHERE status = 'Service completed'").get().c;
  const openComplaints = db.prepare("SELECT COUNT(*) as c FROM complaints WHERE status != 'Resolved'").get().c;
  const revenueEstimate = db.prepare("SELECT COALESCE(SUM(COALESCE(final_price, estimated_price)), 0) as total FROM bookings WHERE status != 'Cancelled'").get().total;
  const activeSubs = db.prepare('SELECT COUNT(*) as c FROM subscriptions').get().c;
  const complaints = db.prepare('SELECT id, customer_name as customerName, booking_ref as bookingRef, subject, description, status, resolution_note as resolutionNote, created_at as createdAt FROM complaints ORDER BY created_at DESC').all();
  res.json({
    metrics: { customers, technicians, pendingVerifications, bookingsTotal, completedTotal, openComplaints, revenueEstimate, activeSubs },
    complaints,
  });
});

app.patch('/api/admin/technicians/:id/verify', (req, res) => {
  const schema = z.object({ verificationStatus: z.enum(['Verified', 'Pending Review', 'Suspended']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid verification status.' });
  const isVerified = parsed.data.verificationStatus === 'Verified' ? 1 : 0;
  db.prepare('UPDATE technicians SET verification_status = ?, verified = ? WHERE id = ?')
    .run(parsed.data.verificationStatus, isVerified, req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/offers', (req, res) => {
  const schema = z.object({
    code: z.string().min(3).max(24),
    title: z.string().min(3).max(80),
    description: z.string().min(4).max(200),
    discountPercent: z.number().int().min(1).max(75),
    maxDiscount: z.number().int().min(10).max(5000),
    minOrder: z.number().int().min(0).max(20000),
    validUntil: z.string().min(6),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please check offer fields.' });
  const id = makeId('off');
  db.prepare('INSERT INTO offers (id, code, title, description, discount_percent, max_discount, min_order, active, valid_until) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)')
    .run(id, parsed.data.code.toUpperCase(), parsed.data.title, parsed.data.description, parsed.data.discountPercent, parsed.data.maxDiscount, parsed.data.minOrder, parsed.data.validUntil);
  res.status(201).json({ id, ...parsed.data, code: parsed.data.code.toUpperCase(), active: true });
});

app.patch('/api/admin/complaints/:id', (req, res) => {
  const schema = z.object({ status: z.enum(['Open', 'In Progress', 'Resolved']), resolutionNote: z.string().max(400).optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid complaint update.' });
  db.prepare('UPDATE complaints SET status = ?, resolution_note = ? WHERE id = ?')
    .run(parsed.data.status, parsed.data.resolutionNote || '', req.params.id);
  res.json({ ok: true });
});

app.post('/api/technicians/availability', (req, res) => {
  const schema = z.object({ technicianId: z.string(), available: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid availability payload.' });
  db.prepare('UPDATE technicians SET available = ? WHERE id = ?').run(parsed.data.available ? 1 : 0, parsed.data.technicianId);
  res.json({ ok: true });
});

// Require auth helper kept active on profile updates
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
});

// Serve production Vite build when dist/ exists
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res) => {
    if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not found' });
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`HomeEase API running on http://localhost:${PORT}`);
});

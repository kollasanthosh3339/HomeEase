import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const dbPath = process.env.DB_PATH || path.join(dataDir, 'homeease.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','technician','admin')),
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      label TEXT NOT NULL,
      line1 TEXT NOT NULL,
      area TEXT NOT NULL,
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appliances (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category_id TEXT NOT NULL,
      appliance_slug TEXT NOT NULL,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      serial_number TEXT DEFAULT '',
      purchase_date TEXT NOT NULL,
      installation_date TEXT DEFAULT '',
      warranty_expiry TEXT DEFAULT '',
      usage_frequency TEXT NOT NULL DEFAULT 'Daily',
      last_service_date TEXT DEFAULT '',
      next_service_date TEXT DEFAULT '',
      qr_code TEXT UNIQUE NOT NULL,
      health_score INTEGER NOT NULL DEFAULT 88,
      status TEXT NOT NULL DEFAULT 'Good',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS technicians (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      name TEXT NOT NULL,
      photo TEXT NOT NULL,
      experience_years INTEGER NOT NULL,
      specializations_json TEXT NOT NULL,
      categories_json TEXT NOT NULL,
      city TEXT NOT NULL,
      area TEXT NOT NULL,
      rating REAL NOT NULL DEFAULT 4.8,
      completed_bookings INTEGER NOT NULL DEFAULT 0,
      verified INTEGER NOT NULL DEFAULT 1,
      verification_status TEXT NOT NULL DEFAULT 'Verified',
      base_charge INTEGER NOT NULL DEFAULT 399,
      available INTEGER NOT NULL DEFAULT 1,
      phone TEXT NOT NULL,
      bio TEXT NOT NULL,
      response_mins INTEGER NOT NULL DEFAULT 35,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS brand_centres (
      id TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      support_phone TEXT NOT NULL,
      support_url TEXT NOT NULL,
      email TEXT NOT NULL,
      city TEXT NOT NULL,
      coverage_note TEXT NOT NULL,
      verified_status TEXT NOT NULL,
      categories_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_pricing (
      slug TEXT PRIMARY KEY,
      regular_price INTEGER NOT NULL,
      deep_clean_price INTEGER NOT NULL,
      repair_base_price INTEGER NOT NULL,
      duration_mins INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      booking_ref TEXT UNIQUE NOT NULL,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      appliance_id TEXT,
      appliance_name TEXT NOT NULL,
      appliance_slug TEXT NOT NULL,
      service_type TEXT NOT NULL,
      service_name TEXT NOT NULL,
      provider_type TEXT NOT NULL DEFAULT 'local' CHECK(provider_type IN ('local','brand')),
      technician_id TEXT,
      technician_name TEXT,
      brand_name TEXT,
      issue_description TEXT DEFAULT '',
      scheduled_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      address_text TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      estimated_price INTEGER NOT NULL,
      final_price INTEGER,
      status TEXT NOT NULL DEFAULT 'Pending',
      emergency INTEGER NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      payment_method TEXT DEFAULT 'UPI / Card (Pay after service)',
      rating INTEGER,
      review_comment TEXT,
      before_notes TEXT DEFAULT '',
      after_notes TEXT DEFAULT '',
      quotation_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS booking_history (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS offers (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_percent INTEGER NOT NULL,
      max_discount INTEGER NOT NULL,
      min_order INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      valid_until TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      billing_cycle TEXT NOT NULL,
      price INTEGER NOT NULL,
      appliances_limit INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      start_date TEXT NOT NULL,
      renewal_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      booking_ref TEXT DEFAULT '',
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      resolution_note TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      mode TEXT NOT NULL,
      prompt TEXT NOT NULL,
      response TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count === 0) {
    seedDatabase();
  }
}

function seedDatabase() {
  const now = new Date().toISOString();
  const custHash = bcrypt.hashSync('HomeEase@123', 10);
  const techHash = bcrypt.hashSync('TechCare@123', 10);
  const adminHash = bcrypt.hashSync('AdminEase@123', 10);

  const insertUser = db.prepare(
    `INSERT INTO users (id, name, email, phone, password_hash, role, city, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertUser.run('usr-customer-1', 'Ananya Sharma', 'ananya@homeease.demo', '+91 98450 22104', custHash, 'customer', 'Bengaluru', now);
  insertUser.run('usr-tech-1', 'Rajesh Nair', 'rajesh.tech@homeease.demo', '+91 98801 44512', techHash, 'technician', 'Bengaluru', now);
  insertUser.run('usr-admin-1', 'Priya Menon', 'admin@homeease.demo', '+91 99000 10020', adminHash, 'admin', 'Bengaluru', now);

  const insertAddr = db.prepare(
    `INSERT INTO addresses (id, user_id, label, line1, area, city, pincode, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertAddr.run('addr-1', 'usr-customer-1', 'Home', 'Flat 402, Greenview Residency, 12th Main', 'Indiranagar', 'Bengaluru', '560038', 1);
  insertAddr.run('addr-2', 'usr-customer-1', 'Parents Home', '18, 4th Cross, Malleswaram', 'Malleswaram', 'Bengaluru', '560003', 0);

  const insertTech = db.prepare(
    `INSERT INTO technicians (id, user_id, name, photo, experience_years, specializations_json, categories_json, city, area, rating, completed_bookings, verified, verification_status, base_charge, available, phone, bio, response_mins)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertTech.run(
    'tech-1', 'usr-tech-1', 'Rajesh Nair', '/images/tech-1.jpg', 9,
    JSON.stringify(['Split AC', 'Window AC', 'Refrigerator', 'Kitchen Chimney', 'Gas Stove']),
    JSON.stringify(['cooling', 'kitchen']),
    'Bengaluru', 'Indiranagar', 4.9, 642, 1, 'Verified', 399, 1, '+91 98801 44512',
    'Certified HVAC & kitchen appliance specialist focusing on jet-pump AC deep cleaning, gas pressure checks, and eco-safe chimney degreasing.', 25
  );
  insertTech.run(
    'tech-2', null, 'Kavya Kulkarni', '/images/tech-2.jpg', 6,
    JSON.stringify(['RO Water Purifier', 'UV Water Purifier', 'Water Heater', 'Geyser', 'Television', 'Vacuum Cleaner']),
    JSON.stringify(['water', 'electronics']),
    'Bengaluru', 'Koramangala', 4.8, 418, 1, 'Verified', 349, 1, '+91 98451 67209',
    'Water quality and home electronics technician specializing in TDS calibration, membrane replacement, and smart TV wall-mounting & diagnostics.', 30
  );
  insertTech.run(
    'tech-3', null, 'Suresh Verma', '/images/tech-3.jpg', 12,
    JSON.stringify(['Front-Load Washing Machine', 'Top-Load Washing Machine', 'Clothes Dryer', 'Dishwasher', 'Microwave Oven', 'OTG Oven']),
    JSON.stringify(['laundry', 'kitchen']),
    'Bengaluru', 'Whitefield', 4.9, 895, 1, 'Verified', 449, 1, '+91 97400 88211',
    'Senior laundry & built-in kitchen appliance expert experienced across IFB, Bosch, LG, and Samsung front-load drums and heating elements.', 35
  );
  insertTech.run(
    'tech-4', null, 'Imran Siddiqui', '/images/tech-1.jpg', 7,
    JSON.stringify(['Split AC', 'Air Cooler', 'Ceiling Fan', 'Air Purifier', 'Exhaust Fan']),
    JSON.stringify(['cooling', 'electronics']),
    'Mumbai', 'Andheri West', 4.7, 376, 1, 'Verified', 379, 1, '+91 98204 51092',
    'Coastal-climate cooling maintenance specialist preventing coil corrosion and keeping indoor air quality filters fresh year-round.', 40
  );
  insertTech.run(
    'tech-5', null, 'Deepa Iyer', '/images/tech-2.jpg', 5,
    JSON.stringify(['Kitchen Chimney', 'Gas Stove', 'Induction Stove', 'Mixer Grinder', 'Steam Iron']),
    JSON.stringify(['kitchen', 'laundry']),
    'Hyderabad', 'Madhapur', 4.8, 254, 1, 'Pending Review', 299, 1, '+91 90001 33418',
    'Detail-oriented kitchen appliance cleaning and small-motor repair technician offering transparent pricing and spotless post-service cleanup.', 30
  );
  insertTech.run(
    'tech-6', null, 'Arjun Deshmukh', '/images/tech-3.jpg', 8,
    JSON.stringify(['RO Water Purifier', 'Water Dispenser', 'Geyser', 'Refrigerator', 'Split AC']),
    JSON.stringify(['water', 'cooling', 'kitchen']),
    'Pune', 'Baner', 4.8, 512, 1, 'Verified', 369, 0, '+91 98230 77420',
    'Multi-appliance preventive maintenance technician offering quarterly home health audits and hard-water descaling.', 45
  );

  const insertBrand = db.prepare(
    `INSERT INTO brand_centres (id, brand, support_phone, support_url, email, city, coverage_note, verified_status, categories_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const brands = [
    ['bc-samsung', 'Samsung', '1800-5-7267864', 'https://www.samsung.com/in/support/', 'support.india@samsung.com', 'Pan-India', 'Official brand portal link for warranty & authorized technician scheduling.', 'Directory info — confirm on official portal', ['cooling', 'laundry', 'kitchen', 'electronics']],
    ['bc-lg', 'LG', '1800-315-9999', 'https://www.lg.com/in/support/', 'serviceindia@lge.com', 'Pan-India', 'Covers LG ThinQ ACs, refrigerators, washing machines, microwaves & TVs.', 'Directory info — confirm on official portal', ['cooling', 'laundry', 'kitchen', 'water', 'electronics']],
    ['bc-whirlpool', 'Whirlpool', '1800-208-1800', 'https://www.whirlpoolindia.com/support', 'helpdeskindia@whirlpool.com', 'Pan-India', 'Brand warranty checks and authorized refrigerator & washer repair booking.', 'Directory info — confirm on official portal', ['kitchen', 'laundry', 'cooling', 'water']],
    ['bc-ifb', 'IFB', '1800-3000-5678', 'https://www.ifbappliances.com/customer-support', 'customerservice@ifbglobal.com', 'Pan-India', 'Front-load washers, dryers, dishwashers, microwaves & kitchen chimneys.', 'Directory info — confirm on official portal', ['laundry', 'kitchen', 'cooling']],
    ['bc-bosch', 'Bosch', '1800-266-1880', 'https://www.bosch-home.in/service', 'service.in@bosch-home.com', 'Major Metro Cities', 'Authorized dishwashers, front-load washing machines, refrigerators & hobs.', 'Directory info — confirm on official portal', ['laundry', 'kitchen']],
    ['bc-haier', 'Haier', '1800-419-9999', 'https://www.haier.com/in/service-support/', 'customercare@haierindia.com', 'Pan-India', 'Refrigerators, washing machines, ACs, LED TVs & water heaters.', 'Directory info — confirm on official portal', ['kitchen', 'laundry', 'cooling', 'water', 'electronics']],
    ['bc-godrej', 'Godrej', '1800-209-5511', 'https://www.godrej.com/appliances/support', 'smartcare@godrej.com', 'Pan-India', 'Appliance warranty verification, AC care, washing machines & refrigerators.', 'Directory info — confirm on official portal', ['cooling', 'kitchen', 'laundry']],
    ['bc-panasonic', 'Panasonic', '1800-103-1333', 'https://www.panasonic.com/in/support.html', 'helpline@in.panasonic.com', 'Pan-India', 'Split ACs, microwaves, TVs, washing machines & smart home care.', 'Directory info — confirm on official portal', ['cooling', 'kitchen', 'laundry', 'electronics']],
    ['bc-voltas', 'Voltas', '1860-599-4555', 'https://www.voltas.com/pages/customer-care', 'vcare@voltas.com', 'Pan-India', 'Split/window AC servicing, air coolers, water dispensers & Voltas Beko.', 'Directory info — confirm on official portal', ['cooling', 'water', 'laundry']],
    ['bc-kent', 'Other Brands (Kent / Havells / Faber / Eureka Forbes)', 'Varies by brand', 'https://www.consumerhelpline.gov.in/', 'verify-on-brand-site@example.invalid', 'Pan-India', 'Always verify authorized service centre credentials via the official brand site before warranty repairs.', 'Reference directory only', ['kitchen', 'water', 'cooling', 'electronics']],
  ];
  for (const b of brands) {
    insertBrand.run(b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], JSON.stringify(b[8]));
  }

  const insertAppliance = db.prepare(
    `INSERT INTO appliances (id, user_id, name, category_id, appliance_slug, brand, model, serial_number, purchase_date, installation_date, warranty_expiry, usage_frequency, last_service_date, next_service_date, qr_code, health_score, status, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertAppliance.run(
    'app-1', 'usr-customer-1', 'Living Room Split AC', 'cooling', 'split-ac', 'LG', 'DualCool Inverter 1.5T (US-Q18JNXE)', 'LGAC24IN88412',
    '2024-03-14', '2024-03-18', '2027-03-14', 'Daily', '2026-07-10', '2027-01-10',
    'HE-QR-LGAC-2401', 84, 'Service Due Soon', 'Foam-jet cleaning recommended every 6 months before peak summer.', now
  );
  insertAppliance.run(
    'app-2', 'usr-customer-1', 'Master Front-Load Washer', 'laundry', 'front-load-washing-machine', 'IFB', 'Senator WSS Steam 8kg', 'IFBWM23IN55109',
    '2023-08-22', '2023-08-25', '2027-08-22', '4–5 times/week', '2026-09-12', '2027-03-12',
    'HE-QR-IFBW-2302', 92, 'Healthy', 'Drum descaled in Sep 2026. Door gasket clean.', now
  );
  insertAppliance.run(
    'app-3', 'usr-customer-1', 'Kitchen Auto-Clean Chimney', 'kitchen', 'kitchen-chimney', 'Faber', 'Hood Crest 60cm Filterless', 'FABCH24IN11209',
    '2024-01-05', '2024-01-09', '2029-01-05', 'Daily', '2026-06-01', '2026-12-31',
    'HE-QR-FABC-2403', 68, 'Attention Needed', 'Oil collector cup filling faster; deep degreasing overdue.', now
  );
  insertAppliance.run(
    'app-4', 'usr-customer-1', 'Kitchen RO Water Purifier', 'water', 'ro-water-purifier', 'Kent', 'Grand+ Mineral RO + UV', 'KENTRO25IN99031',
    '2025-02-11', '2025-02-14', '2026-02-11', 'Daily', '2026-08-20', '2027-02-20',
    'HE-QR-KENT-2504', 89, 'Healthy', 'TDS calibrated to 82 ppm. Sediment filter changed Aug 2026.', now
  );

  const insertOffer = db.prepare(
    `INSERT INTO offers (id, code, title, description, discount_percent, max_discount, min_order, active, valid_until)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertOffer.run('off-1', 'WELCOME15', 'First Service Welcome', 'Save 15% on your first appliance deep cleaning or regular servicing.', 15, 250, 499, 1, '2027-03-31');
  insertOffer.run('off-2', 'SUMMERAC20', 'Early AC Health Check', 'Flat 20% off Split or Window AC foam-jet deep cleaning.', 20, 350, 699, 1, '2027-05-31');
  insertOffer.run('off-3', 'KITCHENCOMBO', 'Chimney + Stove Care', 'Bundle deep kitchen cleaning and save up to ₹400.', 18, 400, 999, 1, '2027-04-30');
  insertOffer.run('off-4', 'ECOCARE10', 'Eco Preventive Bonus', '10% off when booking scheduled preventive maintenance.', 10, 180, 499, 1, '2027-12-31');

  const insertBooking = db.prepare(
    `INSERT INTO bookings (id, booking_ref, user_id, customer_name, customer_phone, appliance_id, appliance_name, appliance_slug, service_type, service_name, provider_type, technician_id, technician_name, brand_name, issue_description, scheduled_date, time_slot, address_text, city, estimated_price, final_price, status, emergency, payment_status, payment_method, rating, review_comment, before_notes, after_notes, quotation_notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertBooking.run(
    'bk-1', 'HE-2026-1042', 'usr-customer-1', 'Ananya Sharma', '+91 98450 22104',
    'app-1', 'Split AC', 'split-ac', 'deep-cleaning', 'Foam-Jet AC Deep Cleaning',
    'local', 'tech-1', 'Rajesh Nair', 'LG',
    'Cooling feels weaker than usual and slight dust smell when starting.',
    '2027-01-03', '10:00 AM – 12:00 PM',
    'Flat 402, Greenview Residency, 12th Main, Indiranagar, Bengaluru 560038', 'Bengaluru',
    699, null, 'Technician assigned', 0, 'Pending', 'UPI / Card (Pay after service)',
    null, null, 'Customer reported reduced airflow.', '', 'Base foam-jet clean ₹699. Gas top-up only if pressure test confirms leak.',
    now, now
  );
  insertBooking.run(
    'bk-2', 'HE-2026-0988', 'usr-customer-1', 'Ananya Sharma', '+91 98450 22104',
    'app-2', 'Front-Load Washing Machine', 'front-load-washing-machine', 'deep-cleaning', 'Drum Descaling & Gasket Clean',
    'local', 'tech-3', 'Suresh Verma', 'IFB',
    'Routine 6-month hygiene wash and rubber seal cleaning.',
    '2026-09-12', '02:00 PM – 04:00 PM',
    'Flat 402, Greenview Residency, 12th Main, Indiranagar, Bengaluru 560038', 'Bengaluru',
    649, 649, 'Service completed', 0, 'Demo Paid', 'UPI (Demo Mode)',
    5, 'Spotless gasket and fresh drum smell. Very punctual and transparent!',
    'Mild soap residue and lint inside rubber bellows.', 'Cleaned bellows, flushed drain pump filter, ran 60°C descale cycle.', 'No spare parts needed.',
    '2026-09-10T09:00:00.000Z', '2026-09-12T10:30:00.000Z'
  );
  insertBooking.run(
    'bk-3', 'HE-2026-1051', 'usr-customer-1', 'Ananya Sharma', '+91 98450 22104',
    'app-3', 'Kitchen Chimney', 'kitchen-chimney', 'deep-cleaning', 'Filterless Chimney Degreasing',
    'local', 'tech-1', 'Rajesh Nair', 'Faber',
    'Heavy oil buildup around baffle tray and suction hood.',
    '2027-01-05', '04:00 PM – 06:00 PM',
    'Flat 402, Greenview Residency, 12th Main, Indiranagar, Bengaluru 560038', 'Bengaluru',
    899, null, 'Pending', 0, 'Pending', 'UPI / Card (Pay after service)',
    null, null, '', '', '',
    now, now
  );

  const insertHist = db.prepare(
    `INSERT INTO booking_history (id, booking_id, status, note, created_at) VALUES (?, ?, ?, ?, ?)`
  );
  insertHist.run('bh-1', 'bk-1', 'Pending', 'Booking request created by customer.', now);
  insertHist.run('bh-2', 'bk-1', 'Confirmed', 'Request accepted by Rajesh Nair.', now);
  insertHist.run('bh-3', 'bk-1', 'Technician assigned', 'Rajesh Nair assigned for Indiranagar slot.', now);
  insertHist.run('bh-4', 'bk-2', 'Service completed', 'Completed drum descaling and invoice generated.', '2026-09-12T10:30:00.000Z');
  insertHist.run('bh-5', 'bk-3', 'Pending', 'Awaiting technician confirmation.', now);

  const insertChat = db.prepare(
    `INSERT INTO chat_messages (id, booking_id, sender_role, sender_name, message, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  );
  insertChat.run('ch-1', 'bk-1', 'technician', 'Rajesh Nair', 'Namaste Ananya! I have received your Split AC foam-jet cleaning request. I will carry protective wall covers and a pressure gauge.', now);
  insertChat.run('ch-2', 'bk-1', 'customer', 'Ananya Sharma', 'Thank you Rajesh! Please ring bell 402 when you reach the gate.', now);

  const insertNotif = db.prepare(
    `INSERT INTO notifications (id, user_id, title, body, type, read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  insertNotif.run('nt-1', 'usr-customer-1', 'Chimney cleaning overdue', 'Your Faber Kitchen Chimney is due for deep degreasing to maintain suction efficiency.', 'reminder', 0, now);
  insertNotif.run('nt-2', 'usr-customer-1', 'Technician assigned: HE-2026-1042', 'Rajesh Nair confirmed your Split AC visit for 3 Jan, 10:00 AM – 12:00 PM.', 'booking', 0, now);
  insertNotif.run('nt-3', 'usr-customer-1', 'Save 20% with SUMMERAC20', 'Early-bird preventive AC health check offer is now live.', 'offer', 1, now);

  const insertSub = db.prepare(
    `INSERT INTO subscriptions (id, user_id, plan_id, plan_name, billing_cycle, price, appliances_limit, status, start_date, renewal_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertSub.run('sub-1', 'usr-customer-1', 'plan-care-plus', 'HomeCare Plus', 'Annual', 3999, 6, 'Active', '2026-06-01', '2027-06-01');

  const insertComplaint = db.prepare(
    `INSERT INTO complaints (id, user_id, customer_name, booking_ref, subject, description, status, resolution_note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertComplaint.run('cmp-1', 'usr-customer-1', 'Vikram Rao', 'HE-2026-0940', 'Reschedule delay notification', 'Technician arrived 25 minutes late due to traffic; requested earlier ETA alert.', 'Resolved', 'Issued ₹100 courtesy coupon and enabled 30-min ETA reminder.', now);
}

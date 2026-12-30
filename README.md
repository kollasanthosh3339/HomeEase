# HomeEase — AI-Powered Home Appliance Cleaning, Repair & Maintenance

> **"Your Home Appliances, Our Care."**

HomeEase is a responsive full-stack web application built for Indian households connecting homeowners with verified local technicians and official brand service centre directories.

## Stack
- **Frontend:** React 19, TypeScript, Vite 8, Vanilla CSS design system (Deep Navy `#142B4A`, Teal `#16A6A1`, Fresh Green `#45B97C`, Soft White `#F8FAFC`, Light & Dark mode), `lucide-react`, `qrcode`.
- **Backend:** Node.js 22, Express 5, built-in SQLite (`node:sqlite`), Zod v4 validation, `bcryptjs`, JWT authentication.
- **Deployment Ready:** `firebase.json` (Firebase Hosting), `vercel.json` (Vercel), and single-server static `dist/` serving via Express for Cloud Run / Render / Railway.

## Features Implemented
- **Public browsing without login:** Full Home Dashboard, 5 appliance categories, 26 dedicated appliance service pages with pricing, duration, common problems, maintenance tips, eco tips, matching technicians, and official brand support directory.
- **Dual Provider Discovery:** Official brand service centre directory (Samsung, LG, Whirlpool, IFB, Bosch, Haier, Godrej, Panasonic, Voltas, etc.) with honest directory verification labels + verified local specialists.
- **My Appliances & Digital Health Cards:** Add/edit/delete registered appliances, health score bar, warranty tracking, smart maintenance calendar, and real scannable **QR Code Appliance Passports**.
- **End-to-End Booking Flow:** Multi-step service booking, technician conflict prevention, emergency priority mode, coupon calculation, live status tracking timeline, in-app technician chat, before/after transparency notes, quotations, digital invoice view, demo payment recording, and reviews.
- **AI Assistant & Image Screening:** Server-side AI adapter supporting live Gemini/OpenAI keys (`GEMINI_API_KEY` / `OPENAI_API_KEY`) with clearly labelled Demo Mode fallback. Photo screening reviews visible external surfaces only and never claims hidden internal fault detection.
- **Technician Portal:** Availability toggle, pending job accept/reject, status stepper, quotation/report notes, earnings snapshot, and customer chat.
- **Admin Operations Panel:** KPI analytics, technician verification workflow, bookings monitor, promotional coupon publisher, and support complaint resolver.

## Running Locally
```bash
npm install
npm run build
npm start
```
Server runs on `http://localhost:3001` (serves both API and production build).

For hot-reload development:
- Terminal 1: `npm run server`
- Terminal 2: `npm run dev` (`http://localhost:5173`, proxies `/api` to `:3001`)

## Demo Accounts (Optional — Browsing Works Without Login)
| Role | Email | Password |
|---|---|---|
| Customer | `ananya@homeease.demo` | `HomeEase@123` |
| Technician | `rajesh.tech@homeease.demo` | `TechCare@123` |
| Admin | `admin@homeease.demo` | `AdminEase@123` |

Demo Mobile OTP Mode accepts code `123456` (no real SMS sent without a configured auth/SMS provider).

## Environment Variables
Copy `.env.example` to `.env` to configure optional live services (`JWT_SECRET`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `VITE_GOOGLE_MAPS_API_KEY`).

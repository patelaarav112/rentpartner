# RentPartner

A full-stack flatmate and shared-housing platform for students and working professionals across India (₹ INR).

## Features

- **Browse & Filter Listings** — Search by area, college, metro, or keyword; filter by city, monthly budget, room type, student/worker preference, diet, smoking, pets, and sleep rhythm; sort by newest, rent, or live compatibility match %.
- **Live Flatmate Compatibility Score** — Calculates a transparent match percentage based on your profile preferences (diet, smoking, pets, sleep schedule, tidiness, and student/worker preference).
- **Post a Listing** — Publish either a **Spare Room** or a **Looking to team up** request with amenities, photo presets or custom image URLs, and a live card preview.
- **Listing Detail & Shortlist** — Photo gallery, monthly rent/deposit/maintenance breakdown, compatibility checklist, save/bookmark button, and direct intro message form.
- **Accounts & Profile** — Sign up, sign in, edit lifestyle preferences, mark listings as filled/active, or delete your listings.
- **Threaded Messages Inbox** — Send inquiries, read incoming requests, reply in threads, and track unread message badges.

## Stack

- **Frontend:** React 19, Vite, React Router, Lucide Icons, custom CSS design system (`Bricolage Grotesque`, `DM Sans`, `JetBrains Mono`)
- **Backend:** Node.js 24, Express 5, built-in `node:sqlite` (`server/data/rentpartner.db`), `scrypt` password hashing with HttpOnly session cookies

## Quick Start

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```

2. **Build the frontend & run the full-stack app:**
   ```bash
   npm run build
   npm start
   ```
   Open [http://localhost:4000](http://localhost:4000).

3. **Development mode (hot reload):**
   Run these in two terminals:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   Open [http://localhost:5173](http://localhost:5173) (Vite proxies `/api` to port `4000`).

## Demo Account

The database seeds automatically on first start with 6 demo members and 12 Indian shared-flat listings (Bengaluru, Pune, Mumbai, Delhi, Hyderabad).

- **Email:** `aarav@demo.rentpartner.in`
- **Password:** `demo1234`

You can reset sample data anytime with:
```bash
node server/src/seed.js --force
```

# NextUp by YCB Tech — System & Product Overview

> **Purpose of this document:** Context brief for building the **YCB Tech** company website so that designers, developers, and AI assistants understand what **YCB Tech** builds and how **NextUp** works.

---

## 1. Company & Product Summary

- **Company:** **YCB Tech**
- **Location:** W376+CGQ, Normal Rd, Zamboanga City, 7000 Zamboanga del Sur, Philippines
- **Flagship Product:** **NextUp**
- **Category:** Full-stack **Geo-Fenced Digital Waitlist, Appointment & Chair Dispatch Platform** (B2C + B2B SaaS)
- **Target Industries (Walk-in Service MSMEs):**
  - Barbershops
  - Hair salons
  - Auto / motorcycle & scooter repair shops
  - Neighborhood medical & dental clinics

---

## 2. The Problem & Value Proposition

### The Problem
- **For Customers:** Unpredictable wait times and crowded physical waiting rooms at local walk-in service businesses.
- **For Local MSMEs:** Paper-reliant queues cause walk-in drop-offs during peak hours, no-shows, and messy counter management—while dedicated kiosk hardware is too expensive.

### NextUp's Solution (Unique Value Proposition)
**Zero-hardware Online-to-Offline (O2O) queueing** combining:
1. **Remote Queue Joining & Live Wait Visibility** via web or mobile app (no mandatory app download required for web users).
2. **50m Geo-Fenced Auto-Check-In** — automatically verifies a customer's arrival when they enter a 50-meter radius of the shop (with indoor GPS drift protection and hysteresis).
3. **Zero-Hardware Doorway QR Verification** — shops simply print a QR placard for their doorway; customers can scan it to check in even if they decline GPS.

---

## 3. Target Users

1. **Consumers (B2C):**
   - Urban students and young professionals (ages 18–35) who want to check live wait times before leaving home, join a queue remotely, or book an appointment.
2. **Partner MSMEs / Shop Owners (B2B):**
   - Local barbershops, salons, mechanics, and clinics looking for a low-touch, hands-free counter/chair dispatch system without buying kiosk hardware.

---

## 4. Core Features

### Customer Experience (Web & Mobile)
- **Shop Discovery & Interactive Map (`/explore`):** Browse nearby partner shops on an interactive Leaflet map (web) or native map (mobile) with live queue counts and wait times.
- **Live Shop Queue & Appointments (`/shops/[slug]`):** View services, staff/chairs, and join the waitlist remotely or schedule an appointment.
- **Live Ticket Tracking (`/ticket/[id]` & `/activity`):** Real-time queue position updates via WebSockets, plus push and in-app notifications.
- **50m Geo-Fenced Auto-Check-In & Doorway QR:** Seamless arrival verification without holding up the front desk.
- **Favorites & Profile (`/profile`):** Save favorite shops and manage profile/address details.

### Merchant / Business Experience (B2B SaaS)
- **For Business Landing (`/for-business`):** Merchant onboarding and plan overview.
- **Counter Desk & Chair Dispatch (`/dashboard`):** Oversized one-tap counter actions, chair/bay countdown timers (based on service duration), and live walk-in + remote ticket management designed for busy hands-on operators.
- **Analytics (`/dashboard/analytics`):** Tracks north-star metrics including daily check-ins, active queues, and no-show reduction rate.
- **Customer CRM (`/dashboard/customers`):** Customer visit history and management.
- **Shop Management & Billing (`/dashboard/manage`):** Manage shop hours, services, staff, chairs, doorway QR codes, and subscriptions.

---

## 5. Business Model

- **Freemium B2B SaaS:**
  - **Free for Consumers**
  - **Free Starter Tier (`free`)** for MSMEs (with starter limits)
  - **Pro Tier (`pro`)** for growing partner shops
- **Payments:** Integrated with **PayMongo Checkout** (supporting **GCash**, **Maya**, and **Card** payments in the Philippines) plus webhook verification.

---

## 6. Technical Architecture

| Layer | Technology |
| --- | --- |
| **Web Frontend** | Next.js 15 (App Router, TypeScript), Leaflet maps |
| **Mobile App** | React Native / Expo (SDK 58, Expo Router, TypeScript), `expo-location`, `expo-camera`, Expo Push |
| **Shared Package** | `@nextup/shared` (TypeScript types, Haversine geo utilities, typed API & WebSocket client) |
| **Backend API & Real-Time** | Python, Django 4.2 LTS, Django REST Framework, Django Channels (WebSockets / ASGI with Daphne), JWT auth |
| **Database & Cache** | MySQL 8 / MariaDB, Redis |
| **Payments & Alerts** | PayMongo Checkout + HMAC webhooks, Expo Push Notifications |

---

## 7. Example Partner Shops (Seeded Zamboanga City Demo)

- **GQ Barbershop — Normal Rd** & **Fort Pilar Classic Cuts** (Barbershop)
- **Zamboanga Moto & Scooter Care** (Auto / Moto Repair)
- **Ciudad Neighborhood Clinic** & **Canelar Dental & Smile Care** (Healthcare / Dental)
- **Bella Tetuan Hair Studio** (Hair Salon)

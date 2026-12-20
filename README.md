# OK Parking — Next.js Frontend (`parking-system-nextjs-headless`)

Headless frontend for **OK Parking**, built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, **shadcn/ui**, and **Three.js / React Three Fiber**, connected to a WordPress backend via **WPGraphQL** and **WP REST API**.

![Next.js](https://img.shields.io/badge/Next.js-15%20App%20Router-000000?logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0F172A) ![TypeScript](https://img.shields.io/badge/TypeScript-5.8+-3178C6?logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?logo=tailwindcss&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-R3F%20%2B%20drei-000000?logo=threedotjs&logoColor=white) ![WPGraphQL](https://img.shields.io/badge/WPGraphQL-GraphQL-E10098?logo=graphql&logoColor=white) ![WordPress](https://img.shields.io/badge/WordPress-Headless%20CMS-21759B?logo=wordpress&logoColor=white)

## Architecture & Booking Flowchart

![OK Parking Architecture & Booking Flowchart](./docs/architecture-flowchart.png)

---

## Live Preview & Interactive Walkthrough

### 3D Smart Parking Animation (Light & Dark Mode)

![3D Smart Parking Animation Demo](./docs/preview/3d-smart-parking-demo.gif)

### Step-by-Step Booking Flow (GIF)

![OK Parking Booking Flow](./docs/preview/booking-steps-flow.gif)

### Desktop Screenshots

| Step | Preview |
| --- | --- |
| **01. Home (`/`)** — Landing & booking guide | ![Home Desktop](./docs/preview/00-home-desktop.png) |
| **02. Step 1 (`/carpark`)** — 2-column vehicle type & quantity repeater (`+ เพิ่มประเภทรถ`) with live summary | ![Step 1 Repeater](./docs/preview/01-step1-repeater-desktop.png) |
| **03. Step 2 (`/carpark/spaces`) — 3D Light Mode** — Architectural daylight, translucent solar-louver canopies, LED light poles & perimeter fence | ![3D Light Mode Overview](./docs/preview/02-3d-light-overview.png) |
| **04. Step 2 (`/carpark/spaces`) — 3D Dark Mode** — Glowing warm-white LED streetlamps, ground light pools, clearcoat EV reflections & SDF bay border | ![3D Dark Mode](./docs/preview/03-3d-dark-mode.png) |
| **05. Rear-In EV Close-Up** — Extruded EV sedan silhouette with tires, rims, underbody & aligned rear-in orientation | ![3D Rear-In Close-Up](./docs/preview/04-3d-rear-in-closeup.png) |
| **06. Pick → Animate → Confirm Bar** — Non-blocking floating confirm bar synced with `onArrival` callback & `Enter`/`Esc` shortcuts | ![3D Confirm Bar](./docs/preview/05-3d-confirm-bar.png) |
| **07. Multi-Car 3D Badges (`F2 #1`, `F3 #2`, `F4 #3`)** — Floating sprite badges, distinct active vs other car colors & row-overview camera | ![3D Multi-Car Badges](./docs/preview/06-3d-multi-car-badges.png) |

### Mobile Screenshots (`390×844`)

| Tap Car → Bottom Sheet (`เปลี่ยนช่อง` / `ยกเลิกช่อง`) | Move-Mode Banner (`กำลังย้ายรถคันที่ 2`) |
| :---: | :---: |
| <img src="./docs/preview/07-mobile-bottom-sheet.png" width="280" alt="Mobile Bottom Sheet" /> | <img src="./docs/preview/08-mobile-move-banner.png" width="280" alt="Mobile Move Banner" /> |

---

## Tech Stack

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| **Framework** | Next.js (`next`) | `^15.2.0` — App Router, Server Components & CSR navigation (`useRouter`) |
| **Interactive UI** | React (`react`, `react-dom`) | `^19.0.0` — Client Components (`'use client'`) |
| **3D Parking Map** | Three.js + React Three Fiber + drei (`three`, `@react-three/fiber`, `@react-three/drei`) | `^0.187.0` / `^9.8.2` / `^10.7.9` — Dynamic (`ssr: false`) 3D lot, InstancedMesh & `GLTFExporter` (`.glb`) |
| **Styling & Design System** | Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/postcss`) | `^4.1.0` — Figma tokens (`px` scale starting at `16px`) in `src/app/globals.css` |
| **Component Primitives** | shadcn/ui + Radix UI (`radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`) | Accessible UI primitives (`src/components/ui/`) |
| **Icons** | Lucide React (`lucide-react`) | `^1.94.0` |
| **GraphQL Client** | `graphql` + `graphql-request` | `^16.10.0` / `^7.1.2` — Queries WordPress `okpPageMeta` & catalog CPTs |
| **WordPress REST API** | Custom endpoints (`/wp-json/custom/v1/*`) | `parking_space`, `parking_availability`, `parking_price`, `validate_coupon`, `parking_booking`, `carrent_booking`, `auth/*` |
| **Language** | TypeScript (`typescript`) | `^5.8.0` |
| **Backend CMS** | WordPress (`parking-system`) + WPGraphQL | `mu-plugins/okpark-page-meta.php` & `mu-plugins/fluffy-graphql.php` |

---

## Project Structure

```text
frontend-next/
├── docs/
│   └── architecture-flowchart.png   # Booking & route flowchart
├── public/
│   ├── favicon.svg                  # Brand favicon
│   └── images/                      # Static image assets
├── src/
│   ├── app/                         # Next.js App Router (14 routes + layout.tsx + globals.css)
│   ├── components/
│   │   ├── parking-3d/              # Dynamic 3D interactive parking map & Export .glb
│   │   ├── ui/                      # shadcn/ui primitives
│   │   ├── AuthSplitShell.tsx       # Shared split-screen auth layout
│   │   ├── BookingSummaryCard.tsx   # Shared booking summary sidebar
│   │   ├── CarparkWizardNav.tsx     # Step navigation bar for carpark flow
│   │   ├── HomeHeroIsland.tsx       # Interactive service-switch hero (Home)
│   │   ├── MobileNavSheet.tsx       # Responsive mobile navigation drawer
│   │   └── ThemeToggleButton.tsx    # Dark / Light mode toggle
│   ├── features/
│   │   ├── auth/                    # Login, Register, Forgot Password, Profile islands
│   │   └── booking/                 # Carpark Step 1–4, Carrent, Checkout, Thank-You islands
│   ├── graphql/
│   │   └── catalog.ts               # WPGraphQL queries & OkpPageMeta types
│   └── lib/
│       ├── graphql/client.ts        # GraphQL client setup
│       ├── wp/api.ts                # WordPress REST API helpers
│       ├── wp/config.ts             # WordPress environment config
│       └── utils.ts                 # Classname & UI utilities
├── .env.example                     # WordPress GraphQL & REST URLs
├── next.config.ts                   # Next.js config (`outputFileTracingRoot`)
├── postcss.config.mjs               # Tailwind v4 PostCSS config
└── package.json
```

---

## Pages & Routes (14 Pages)

| # | Route | File | Description |
| --- | --- | --- | --- |
| 01 | `/` | `src/app/page.tsx` | Home page with service switch tabs |
| 02 | `/carpark` | `src/app/carpark/page.tsx` | Carpark booking — Location & dates |
| 03 | `/carpark/spaces` | `src/app/carpark/spaces/page.tsx` | Carpark booking — Map / List / **3D** space selection & Export `.glb` |
| 04 | `/carpark/customer` | `src/app/carpark/customer/page.tsx` | Carpark booking — Driver info & add-ons |
| 05 | `/carpark/review` | `src/app/carpark/review/page.tsx` | Carpark booking — Live price, coupon & confirm |
| 06 | `/carrent` | `src/app/carrent/page.tsx` | Car rental — Search & dates |
| 07 | `/carrent/results` | `src/app/carrent/results/page.tsx` | Car rental — Filtered packages |
| 08 | `/carrent/booking` | `src/app/carrent/booking/page.tsx` | Car rental — Travel details & booking |
| 09 | `/checkout` | `src/app/checkout/page.tsx` | Checkout & payment |
| 10 | `/thank-you` | `src/app/thank-you/page.tsx` | Booking confirmation & QR code |
| 11 | `/login` | `src/app/login/page.tsx` | Member login |
| 12 | `/register` | `src/app/register/page.tsx` | Member registration |
| 13 | `/forgot-password` | `src/app/forgot-password/page.tsx` | Password recovery |
| 14 | `/profile` | `src/app/profile/page.tsx` | Member profile, bookings & saved plates |

---

## Getting Started

### 1. Environment Variables

Copy `.env.example` to `.env.local` and point to your WordPress instance:

```env
WP_GRAPHQL_URL=http://parking-system.local/graphql
WP_BASE_URL=http://parking-system.local
NEXT_PUBLIC_WP_GRAPHQL_URL=http://parking-system.local/graphql
NEXT_PUBLIC_WP_BASE_URL=http://parking-system.local
```

### 2. Install & Run

```bash
npm install
npm run dev
```

The dev server starts at `http://localhost:3000/`.

### 3. Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js dev server on port `3000` |
| `npm run build` | Build production app |
| `npm run start` | Start production server on port `3000` |
| `npm run lint` | Run ESLint |

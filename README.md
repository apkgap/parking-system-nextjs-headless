# parking-system-nextjs-headless

Headless frontend for **OK Parking**, built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, and **shadcn/ui**, connected to a WordPress backend via **WPGraphQL** and **WP REST API**.

## Tech Stack

- **Framework**: Next.js 15 App Router (`next ^15.2.0`)
- **UI**: React 19, Tailwind CSS v4, Radix UI / shadcn/ui, Lucide React
- **Data**: WPGraphQL (`graphql-request`) & WordPress REST API (`/wp-json/custom/v1/*`)

## Getting Started

1. Copy `.env.example` to `.env.local` and configure your WordPress URLs:
   ```env
   WP_GRAPHQL_URL=http://parking-system.local/graphql
   WP_BASE_URL=http://parking-system.local
   NEXT_PUBLIC_WP_GRAPHQL_URL=http://parking-system.local/graphql
   NEXT_PUBLIC_WP_BASE_URL=http://parking-system.local
   ```
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
   Open `http://localhost:3000`.

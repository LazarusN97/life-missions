# Life Missions

A mission-based progress app for two. Give each other missions (or give yourself one), accept them, complete them, and get them confirmed to earn cash. Spend it on rewards your partner sets up for you.

Built with [Expo](https://expo.dev) (React Native + TypeScript) for iPhone and Android, and [Supabase](https://supabase.com) for accounts, the database and live updates.

## How it works

- **Crew**: you and your partner. One person starts a crew and shares the 6-letter invite code, the other joins with it.
- **Missions**: title, description, points and optional deadline. Flow: `offered` → `accepted` → `submitted` → `completed` (or `declined`, `failed`, `cancelled`). The giver must confirm a submitted mission before points are paid. For a mission you give yourself, your partner confirms it.
- **Points**: every gain and spend is a row in `point_ledger`; balances and lifetime totals come from the `profile_stats` view.
- **Rewards**: each of you creates rewards with a price. Your partner buys them with points, and you mark them delivered (or cancel and refund).

All rules live in the database (`supabase/migrations`), so they can't be bypassed from the app.

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase dashboard, open **SQL Editor** and run each file in `supabase/migrations/` in order (paste its contents, click **Run**, then the next one).
3. Optional while testing: **Authentication > Sign In / Providers > Email**, turn off "Confirm email" so you can sign in right away.
4. Copy `.env.example` to `.env` and fill in the project URL and publishable (anon) key from **Project Settings > API**.
5. Install and run:

   ```bash
   npm install
   npx expo start
   ```

6. Install **Expo Go** on both phones and scan the QR code.

## Roadmap

1. ✅ Foundation: app skeleton, accounts, crew linking, database
2. ✅ Mission loop screens: create, accept, submit, confirm, mission board
3. The look: neon night-city style, "Mission Passed" screens, sounds, ranks
4. Push notifications and installing on both phones

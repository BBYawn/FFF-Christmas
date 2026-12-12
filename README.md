# FFF Christmas

A gift-color bidding site. Everyone gets 100 points to spread across the other people's colors. Once the admin locks the bids, each color is picked in order of who bid the most on it. Ties are settled with a live d20 roll-off.

- Frontend: React, Vite, TypeScript, Tailwind v4, and Framer Motion. It is fully static, so it can be hosted on GitHub Pages.
- Backend: Supabase (Postgres plus Realtime). Every write goes through Postgres functions. Passwords are bcrypt-hashed, and bids stay hidden until picking starts.

## 1. Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql), then [`supabase/seed.sql`](supabase/seed.sql).
   - Re-running `schema.sql` wipes all data. To change the users or colors, edit `seed.sql` and run both files again.
   - To update an existing database without losing data, run the files in [`supabase/migrations/`](supabase/migrations/) instead.
3. In **Project Settings → API**, copy the **Project URL** and the **anon public** key.

## 2. Run locally

```bash
cp .env.example .env.local   # then fill in the two values
npm install
npm run dev
```

## 3. Deploy to GitHub Pages

1. Push this folder to a GitHub repository, using `main` as the branch.
2. In **Settings → Secrets and variables → Actions**, add two repository secrets: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. In **Settings → Pages**, set **Source** to **GitHub Actions**.
4. Every push to `main` builds and deploys the site through [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

The site uses hash routing and relative asset paths, so it works under any repository name.

## How a round works

1. **Bidding**: each user logs in. On first login they set a password; after that they enter it. They split up to 100 points across the other colors and hit **Save bids**.
2. **Lock bids**: the admin (Sam) locks bidding. A random color is chosen and its picking starts immediately.
3. **Picking**: for every round after the first, the owner of the color that just finished chooses the next color from the waiting screen.
   - Everyone except that color's owner is put in order by points bid, highest first.
   - People who bid 0 still pick, at the end.
   - When the order reaches a group of tied players, each of them clicks **Roll the d20**. Everyone sees the dice land. The highest roll goes first, and anyone who ties again re-rolls.
   - The admin clicks **Next** after each person picks.
4. After the last picker, the color is marked as picked and everyone returns to the waiting screen. Once every color is done, the site shows the finished screen.
5. **Reset** (admin only, once picking has started) clears all bids and progress and reopens bidding. Passwords are kept.

## Common admin tasks

- **Forgotten password**: in Supabase **Table Editor → users**, set that user's `password_hash` to `NULL`. They will be asked to set a new password the next time they log in.
- **Change the budget**: update `game_state.budget` in the Table Editor.

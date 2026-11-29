# Referral Portal - Phase 1 & 2

Database schema, auth, RBAC, manual payment verification, and the binary
left/right referral system for the referral portal. Stack: Next.js (App
Router) + TypeScript + Tailwind CSS v4 + Supabase (Postgres, Auth, Storage).

## What's implemented

- **Schema** (`supabase/migrations/0001_init.sql`): `profiles`, `deposits`,
  `wallets`, enums for role/status, a private `receipts` storage bucket, RLS
  on every table, and two RPCs (`approve_deposit`, `reject_deposit`) that do
  the deposit-approval side effects (activate profile, credit wallet,
  generate referral code) atomically.
- **Onboarding**: `/register` -> `/onboarding/payment` (instructions +
  receipt upload) -> pending-review state -> account activated by an
  accountant.
- **RBAC**: role is enforced at three layers - Postgres RLS/RPC, the shared
  `requireRole()` guard used by every protected layout, and route-level
  redirects. Roles: `user`, `accountant`, `admin`, `hr`.
- **Accountant dashboard** (`/accountant`): lists pending deposits with
  identity details and a signed link to the uploaded receipt, with one-click
  Approve/Reject.
- **Binary referral system** (`supabase/migrations/0002_referral_system.sql`):
  `referral_links` (one row per owner/wing, caps at 2 uses, then
  `is_expired = true`) and `binary_tree` (one row per placed user: parent,
  wing, depth). Activating a user (`approve_deposit`) generates their left
  and right links; registering through a link places the new user directly
  under the inviter in that wing, all inside the same `handle_new_user()`
  trigger transaction so the usage count can never race past 2.
- **Dashboard** (`/dashboard`): shows both wing links with a copy button and
  a `used/2` or `Expired` badge.

## Setup

1. **Create a Supabase project**, then in the SQL Editor run, in order:
   `supabase/migrations/0001_init.sql`, then
   `supabase/migrations/0002_referral_system.sql`.
2. In Supabase Auth settings, decide whether "Confirm email" is on. If it's
   on, users must click the confirmation link before they can sign in (the
   register form already handles both cases).
3. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` from
     Project Settings -> API.
   - `NEXT_PUBLIC_EASYPAISA_*` / `NEXT_PUBLIC_JAZZCASH_*` - the platform's own
     receiving account details, shown to every user on the payment page.
   - `NEXT_PUBLIC_APP_URL` - the site's public base URL, used to build the
     `.../register?ref=...&wing=...` links shown on the dashboard.
4. `npm install`
5. `npm run dev`
6. Register a normal account through the app, then promote it to staff from
   the SQL Editor, e.g.:
   ```sql
   update public.profiles set role = 'accountant' where email = 'you@example.com';
   ```
   Sign in again (or refresh) and visit `/accountant`.

## Notes / assumptions

- Approving a deposit credits `wallets.main_balance` and `total_earned` by
  1,000 PKR; `withdrawable_balance` starts at 0 - adjust in
  `approve_deposit()` if the signup bonus should be withdrawable immediately.
- `deposits.receipt_proof_url` stores the **storage path**
  (`<user_id>/<file>`), not a public URL, since the bucket is private. The
  accountant dashboard resolves it to a short-lived signed URL at render
  time.
- `referral_code` (from Phase 1) is still generated on approval but is no
  longer the referral mechanism - `referral_links` (below) is.
- CNIC/phone formats are validated client- and server-side against
  `12345-1234567-1` and `03xxxxxxxxx` - adjust the regexes in
  `src/actions/auth.ts` if the real formats differ.

### Registration now requires a referral link

As of Phase 2, `/register` with no `?ref=&wing=` in the URL only succeeds for
the very first person to ever register (they become the tree root, no
inviter). Everyone after that **must** register through a valid, unused
`app.com/register?ref={USER_ID}&wing=left|right` link, or the trigger raises
"A referral link is required to register." and the signup is rejected. This
is enforced twice: `check_referral_link()` gives `/register` a clean error
before the form is even shown, and `handle_new_user()` re-checks (with a row
lock) at signup time, which is the real, race-safe enforcement.

### If you already have Phase 1 test accounts

`0002_referral_system.sql` backfills `referral_links` for every already-active
profile, but it **cannot** backfill `binary_tree` - Phase 1 signups never
recorded who invited whom, so there's no relationship to reconstruct. Pick
one:

- **Fresh start**: delete the test profiles/auth users and re-register
  through the app so the first one becomes the tree root naturally.
- **Keep them**: manually seed a root row for whichever profile should be
  first -
  `insert into public.binary_tree (user_id, parent_id, wing, depth_level) values ('<uuid>', null, null, 0);`
  - then insert a `binary_tree` row by hand for everyone else, since there's
  no recorded referral relationship to derive parent/wing from.

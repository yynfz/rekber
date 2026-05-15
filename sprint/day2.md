## Goal
Build the first usable application surface: public landing page, Supabase Auth flow, profile creation, and authenticated dashboard shell.

## Scope
Day 2 must include landing-page creation, because the current root page redirects to `/dashboard` and there is no public marketing/onboarding surface yet.

## Tasks

### Landing page
- [ ] Replace root redirect with a real public landing page at `/`.
- [ ] Add clear hero section explaining Rekber Mufakat.
- [ ] Add trust-focused sections:
  - How rekber works
  - Fee preview / pricing summary
  - Buyer benefits
  - Seller benefits
  - Safety and dispute handling
- [ ] Add CTA buttons:
  - Create Transaction
  - Sign In
  - View Pricing
- [ ] Add basic routes or anchors for:
  - `/pricing`
  - `/how-it-works`
  - `/faq`
- [ ] Keep the landing page responsive and production-ready.

### Auth
- [ ] Create login page.
- [ ] Create register page.
- [ ] Create auth callback route for Supabase.
- [ ] Create logout action.
- [ ] Add server-side session helper.
- [ ] Redirect authenticated users away from login/register.
- [ ] Redirect unauthenticated users away from protected dashboard pages.

### Profile creation
- [ ] After signup, create `public.profiles` row using the Supabase Auth user ID.
- [ ] Store user email, full name, and default role `buyer`.
- [ ] Handle duplicate profile creation safely.
- [ ] Add helper to fetch current profile using Prisma.

### Dashboard shell
- [ ] Create dashboard layout.
- [ ] Add sidebar or top navigation.
- [ ] Add placeholder dashboard home.
- [ ] Add placeholder transaction list route.
- [ ] Add placeholder settings route.
- [ ] Show current user profile in dashboard UI.

### Branch coordination
- [ ] Continue from `landing-page` if it remains the active branch.
- [ ] Make sure migrations from `landing-page` are preserved before adding UI work.

## Acceptance criteria
- Public landing page is available at `/`.
- Users can register, sign in, and sign out.
- A profile row is created after signup.
- Authenticated users can access `/dashboard`.
- Unauthenticated users are redirected to login when visiting protected pages.
- Landing page has clear CTA and explains the rekber product in simple language.

## Suggested Codex prompt
```txt
Build Day 2 for Rekber Mufakat.

Implement a public landing page and Supabase Auth flow.

Requirements:
- Replace `/` redirect with a responsive landing page.
- Add sections: hero, how it works, fee preview, buyer benefits, seller benefits, dispute handling, CTA.
- Create login, register, auth callback, and logout flow using Supabase Auth.
- After signup, create a `profiles` row using Prisma with `id = auth.users.id`.
- Create protected dashboard layout.
- Redirect unauthenticated users to login.
- Keep Prisma server-only.
- Keep code clean, typed, and production-ready.
```

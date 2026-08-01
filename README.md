# RentSafe AI

AI-powered rental verification platform. Built in phases — see progress below.

## Project Structure

```
rentsafe-ai/
├── backend/
│   ├── config/         # db.js, cloudinary.js
│   ├── controllers/     # (Phase 1+)
│   ├── routes/          # (Phase 1+)
│   ├── middleware/       # errorHandler.js, rateLimiter.js
│   ├── models/           # (Phase 1+)
│   ├── services/         # (Phase 5+, AI logic)
│   ├── utils/
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── layouts/
    │   ├── hooks/
    │   ├── context/
    │   ├── services/     # axios instance (Phase 1+)
    │   ├── utils/
    │   └── assets/
    └── vite.config.js
```

## Setup

### Backend
```bash
cd backend
npm install
cp .env.example .env   # fill in MongoDB URI, JWT secret, etc.
npm run dev             # starts on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev             # starts on http://localhost:5173
```

Visit `http://localhost:5173` — you should see the RentSafe AI placeholder
landing card with a live "API status" check against the backend, and a
working dark/light mode toggle. This confirms the full stack is wired
correctly before we build on top of it.

## Build Roadmap

- [x] **Phase 0** — Foundation: folder structure, Express + security
      middleware, MongoDB connection, Vite + React + Tailwind skeleton
- [x] **Phase 1** — Authentication: User model, JWT (httpOnly cookies),
      bcrypt password hashing, Google OAuth, email verification, forgot/reset
      password, role-based middleware, Login/Signup/ForgotPassword/ResetPassword/
      VerifyEmail pages, AuthContext, ProtectedRoute, placeholder Dashboard
- [x] **Phase 2** — Property CRUD: Property model (geospatial location,
      amenities, images), Cloudinary image upload (Multer + streaming),
      create/read/update/delete APIs, owner "my listings" endpoint,
      PropertyCard component, browse/listing page, property details page,
      "Add Property" form (owner-only)
- [ ] **Phase 3** — Search & filters
- [ ] **Phase 4** — Map integration (Leaflet/Google Maps + nearby places)
- [x] **Phase 5** — AI features via Google Gemini: scam detection, price
      prediction, review summarizer (backend ready, UI arrives with Phase 6
      reviews), area guide (grounded with real Overpass nearby-place data),
      floating site-wide chatbot, and photo quality/authenticity analysis
      integrated into Add Property
- [x] **Phase 6** — Reviews (rating, comments, images, like, report/auto-hide),
      Booking a visit (date/time request → owner confirm/decline, student
      cancel), real-time Notifications via Socket.io (in-app bell + toast)
      backed by persisted MongoDB records, AI Review Summarizer now wired
      into the UI using real review data
- [x] **Phase 7** — Full role-based Dashboards: Student (bookings, saved
      properties/wishlist, recent searches, AI fraud alerts), Owner
      (visit requests, analytics with Chart.js — views/bookings/reviews per
      property), Admin (site-wide analytics, user management,
      property verification, review moderation)
- [x] **Phase 8** — Professional branding (logo/favicon/icon SVGs, Blue/
      Teal/Emerald design system), complete premium landing page (hero,
      animated stats, AI features showcase, featured properties, how it
      works, testimonials, FAQ, CTA), site-wide Footer, branded transactional
      emails, AI-specific rate limiting, security review, and a full
      Render + Vercel deployment guide (see `DEPLOYMENT.md`)

## Phase 1 setup notes

- **MongoDB is required now** — signup/login write real users to the DB.
  Create a free cluster on MongoDB Atlas, whitelist your IP, and paste the
  connection string into `backend/.env` as `MONGO_URI`.
- **JWT_SECRET / JWT_REFRESH_SECRET** — any random string works for dev
  (e.g. generate one with `openssl rand -hex 32`).
- **Email verification / password reset emails** require `EMAIL_USER` +
  `EMAIL_PASS` in `backend/.env`. For Gmail: enable 2-Factor Auth on the
  account, then generate an "App Password" (Google Account → Security →
  App Passwords) — your regular Gmail password will NOT work here.
  If you skip this for now, signup will still work but the verification
  email won't send (you'll see the error logged in the backend terminal).
- **Google OAuth is optional for now** — if `GOOGLE_CLIENT_ID` /
  `GOOGLE_CLIENT_SECRET` / `GOOGLE_CALLBACK_URL` are left blank, the server
  simply logs a warning and skips registering that strategy; email/password
  login still works fine. To enable it: go to Google Cloud Console →
  APIs & Services → Credentials → Create OAuth Client ID (Web application),
  set the authorized redirect URI to
  `http://localhost:5000/api/auth/google/callback`, then paste the client
  ID/secret into `backend/.env`.

### Testing the auth flow locally
1. Go to `http://localhost:5173/signup`, create an account
2. Check the backend terminal — if email isn't configured yet, you'll see
   the verification link logged as an error; you can also verify manually
   by hitting `GET /api/auth/verify-email/:token` with the real token from
   your database (`emailVerificationToken` is hashed, so grab the token
   from the actual email if you configured email sending)
3. Log in at `/login` — you'll land on a placeholder `/dashboard` showing
   your name, email, and role
4. Try `/forgot-password` → `/reset-password/:token` to test the reset flow

## Phase 2 setup notes

- **Cloudinary is required now** for property image uploads. Sign up free
  at [cloudinary.com](https://cloudinary.com), go to your Dashboard, and
  copy `Cloud Name`, `API Key`, and `API Secret` into `backend/.env`
  (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
  Without these, property creation will fail if images are attached.
- **Latitude/longitude** are entered manually for now (e.g. right-click a
  location on Google Maps → copy coordinates). A proper map picker UI
  comes in Phase 4.
- Only users with role `owner` (or `admin`) can create/edit/delete
  properties — `student` accounts will get a 403 if they hit those routes.

### Testing Phase 2 locally
1. Log in as an `owner` account (sign up choosing "I'm a property owner")
2. Go to `/properties/new`, fill in the form, optionally attach photos
3. After publishing, you're redirected to the property's details page
4. Visit `/properties` to see it in the public browse grid

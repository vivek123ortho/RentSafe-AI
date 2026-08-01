# RentSafe AI — Deployment Guide

This project is **deployment-ready but not yet deployed**. This guide walks
through exactly what to do when you're ready to go live.

---

## 1. Pre-deployment checklist

Before deploying anywhere, confirm locally:

- [ ] `cd backend && npm install && npm run dev` boots with `✅ MongoDB connected`
- [ ] `cd frontend && npm install && npm run build` completes with no errors
- [ ] All features in the [manual testing checklist](#7-post-deploy-smoke-test) work locally

---

## 2. Backend → Render

### 2.1 Create the service
1. Push this repo to GitHub (if not already).
2. On [render.com](https://render.com) → **New** → **Web Service** → connect your repo.
3. Settings:
   - **Root directory:** `backend`
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Instance type:** Free tier is fine to start (note: free instances spin down after inactivity, causing a ~30–60s cold-start delay on the first request after idle)

### 2.2 Environment variables
Set every variable from `backend/.env.example` in Render's **Environment** tab, with **production values** — not the localhost defaults:

| Variable | Production value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | Render sets this automatically — you don't need to set it |
| `CLIENT_URL` | Your deployed Vercel frontend URL, e.g. `https://rentsafe-ai.vercel.app` (no trailing slash) |
| `MONGO_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | Generate strong random values — do not reuse your local dev secrets. e.g. `openssl rand -hex 32` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | From Google Cloud Console |
| `GOOGLE_CALLBACK_URL` | `https://<your-render-backend-url>/api/auth/google/callback` |
| `CLOUDINARY_*` | Same Cloudinary project as local, or a separate production one |
| `EMAIL_*` | Your production SMTP credentials |
| `GEMINI_API_KEY` | Your Gemini API key |

### 2.3 MongoDB Atlas network access
In Atlas → Network Access, either whitelist Render's outbound IPs specifically, or (simpler, common for early-stage projects) allow `0.0.0.0/0` and rely on your strong DB user password for security.

### 2.4 Google OAuth callback URL
In Google Cloud Console → your OAuth Client → Authorized redirect URIs, add your production callback URL (`https://<render-url>/api/auth/google/callback`) in addition to your localhost one — don't remove the localhost entry, so local dev keeps working too.

---

## 3. Frontend → Vercel

### 3.1 Create the project
1. On [vercel.com](https://vercel.com) → **New Project** → import the repo.
2. Settings:
   - **Root directory:** `frontend`
   - **Framework preset:** Vite (auto-detected)
   - **Build command:** `npm run build`
   - **Output directory:** `dist`

### 3.2 Environment variables
Set every variable from `frontend/.env.example`:

| Variable | Production value |
|---|---|
| `VITE_API_URL` | Your deployed Render backend URL + `/api`, e.g. `https://rentsafe-ai-api.onrender.com/api` |
| `VITE_GOOGLE_MAPS_API_KEY` | Not used — RentSafe AI uses OpenStreetMap/Nominatim/Overpass instead of Google Maps. Safe to leave as the placeholder or remove. |
| `VITE_GOOGLE_CLIENT_ID` | Only needed if you later move Google OAuth initiation to the frontend — currently unused (OAuth is initiated server-side) |

### 3.3 Socket.io (real-time notifications)
`NotificationContext.jsx` derives the Socket.io connection URL from `VITE_API_URL` by stripping the `/api` suffix — no separate variable needed. Confirm your Render backend supports WebSocket connections (it does, by default) and that Vercel's rewrites/proxy aren't interfering (they shouldn't, since the frontend connects directly to the Render URL, not through Vercel).

---

## 4. Post-deploy config updates

Once both are live, go back and update:
- [ ] Render's `CLIENT_URL` → your real Vercel URL (if you didn't have it yet when first deploying)
- [ ] Vercel's `VITE_API_URL` → your real Render URL
- [ ] Google Cloud Console's authorized redirect URI → your real Render callback URL
- [ ] Redeploy both after any environment variable change (Render/Vercel don't hot-reload env vars into a running instance)

---

## 5. Security checklist (reviewed in Phase 8)

- [x] Helmet — enabled globally (`app.use(helmet())`), applies secure default headers
- [x] Rate limiting — general API limiter (300 req/15min/IP), stricter auth limiter (20 req/15min/IP), and a dedicated AI limiter (60 req/15min/IP) protecting Gemini quota/cost
- [x] CORS — locked to a single allowed origin (`CLIENT_URL`), not a wildcard
- [x] Cookies — JWTs stored in httpOnly cookies (inaccessible to JS/XSS), with secure:true and sameSite:"none" automatically applied in production (NODE_ENV=production), sameSite:"lax" in development
- [x] Password hashing — bcrypt, salt rounds 12
- [x] Input sanitization — express-mongo-sanitize (NoSQL injection) and xss-clean (script injection) applied globally
- [x] JWT secrets — separate access/refresh secrets; must be regenerated for production, never reuse local dev values
- [ ] Your action: rotate/generate fresh JWT_SECRET/JWT_REFRESH_SECRET for production before going live

---

## 6. Performance notes

- The frontend bundle is currently a single chunk (~850KB minified, ~275KB gzipped) due to Leaflet, Chart.js, and Framer Motion all being in the main bundle. This works correctly but could be further optimized post-launch with route-based code-splitting (React.lazy + Suspense) — not required for functionality, just a future performance improvement.
- MongoDB indexes are already in place on frequently-queried fields (city, price, bhk, text search, geospatial location) from earlier phases.

---

## 7. Post-deploy smoke test

After deploying, manually verify on the live URLs (not localhost):

- [ ] Sign up, verify email, log in
- [ ] Google OAuth login
- [ ] Forgot/reset password (check the email actually arrives)
- [ ] Create a property listing with photos (Cloudinary)
- [ ] Search/filter properties
- [ ] Map view loads (OpenStreetMap tiles), nearby places load (Overpass)
- [ ] Run each of the 6 AI features on a real listing
- [ ] Submit a review, book a visit, confirm/decline as the owner
- [ ] Real-time notification arrives (Socket.io) without a page refresh
- [ ] All three dashboards (Student/Owner/Admin) load correctly
- [ ] Dark mode toggle works across pages

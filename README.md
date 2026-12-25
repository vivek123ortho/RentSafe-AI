# RentSafe AI

> **AI-powered rental verification platform** built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js).

Students and renters frequently face fake property listings, inflated rents, misleading photos, and unverified landlords. **RentSafe AI** solves this practical problem by combining a full-stack rental marketplace with **Google Gemini AI verification tools**, real-time notifications, interactive maps, verified reviews, visit booking workflows, and role-based dashboards.

---

## Features & Core User Workflows

### Role-Based Capabilities
- **Students / Renters**
  - Browse and filter properties, view interactive maps with nearby places, and explore area guides.
  - Run AI tools: scam/fraud detection, price fairness prediction, review summarization, area guide insights, and a floating site-wide AI chatbot.
  - Save properties to a wishlist (favorites), track recent searches, request property visits, leave rated reviews with images, and receive real-time notifications.
- **Property Owners**
  - Create, update, and manage property listings with **Cloudinary** image uploads and **AI photo quality/authenticity analysis**.
  - Confirm or decline visit booking requests from students.
  - View property analytics (views, bookings, reviews) with **Chart.js** visualizations.
- **Administrators**
  - Monitor site-wide analytics.
  - Manage users, verify property listings, and moderate reported reviews.

### Security, Validation & Resilience
- **Authentication & Authorization**: JWT stored in `httpOnly` cookies, `bcryptjs` password hashing, email verification, forgot/reset password flow, optional Google OAuth 2.0 (`passport-google-oauth20`), and role-based route protection (`ProtectedRoute` on frontend, auth middleware on backend).
- **Request Security**: `helmet`, CORS with credentials, `express-mongo-sanitize` (NoSQL injection protection), `xss-clean`, and API/AI rate limiting (`express-rate-limit`).
- **Validation & Error Handling**: `express-validator` via centralized `validateRequest` middleware and a global `errorHandler` handling Mongoose `CastError`, `ValidationError`, duplicate keys (`11000`), Multer upload limits, and custom AI error codes.
- **AI Resilience**: `backend/services/geminiService.js` implements exponential backoff retries, fallback models, per-attempt and total timeouts, strict JSON shape validation (`backend/utils/aiValidators.js`), and safe error responses (no fabricated results or leaked API keys).

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, React Router DOM 6, Tailwind CSS 3, Framer Motion, Axios, React Hook Form, React Hot Toast, React Icons |
| **Maps & Charts** | Leaflet, React Leaflet, Chart.js (`react-chartjs-2`) |
| **Backend** | Node.js (ES Modules), Express 4, Socket.io 4, Passport.js, Nodemailer, Multer, Cloudinary |
| **Database** | MongoDB with Mongoose 8 |
| **AI** | Google Gemini API (configurable primary & fallback models via env vars) |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## Application Architecture

### Request & Data Flow

```mermaid
flowchart LR
    U["User Browser (React + Vite)"] -->|"REST API (Axios + httpOnly JWT)"| E["Express Server (Node.js)"]
    U <-->|"Real-time Events (Socket.io)"| E
    E --> M["Security & Validation Middleware\n(helmet, cors, sanitize, xss, rateLimiter)"]
    M --> R["Route Handlers & Controllers"]
    R --> DB[("MongoDB\n(Mongoose Models)")]
    R --> C["Cloudinary\n(Image Storage)"]
    R --> G["Google Gemini API\n(Retry / Fallback / Validation)"]
    R --> N["Nodemailer\n(Transactional Email)"]
```

### Project Structure

```text
rentsafe-ai/
├── backend/
│   ├── config/          # db.js, cloudinary.js, passport.js
│   ├── controllers/     # Route logic (auth, property, ai, booking, review, admin, ...)
│   ├── middleware/      # authMiddleware, errorHandler, rateLimiter, uploadMiddleware, validateRequest
│   ├── models/          # Mongoose schemas: User, Property, Review, Booking, Favorite, Notification, AIHistory
│   ├── routes/          # Express routers mounted under /api/*
│   ├── scripts/         # Utility scripts (e.g. checkGeminiModels.js)
│   ├── services/        # geminiService, cloudinaryService, mapService, notificationService
│   ├── tests/           # Automated backend unit/route tests (40 tests)
│   ├── utils/           # aiValidators.js and shared helpers
│   ├── .env.example
│   ├── package.json
│   └── server.js        # Entry point (Express + Socket.io + MongoDB)
├── frontend/
│   ├── public/          # favicon.svg, icon.svg, logo.svg
│   ├── src/
│   │   ├── components/  # Reusable UI, Navbar, Footer, ChatWidget, ProtectedRoute, ...
│   │   ├── context/     # Auth / global context providers
│   │   ├── hooks/       # Custom React hooks
│   │   ├── pages/       # Landing, Auth pages, PropertyListing, PropertyDetails, AddProperty, AreaGuide, Dashboards, Profile
│   │   ├── services/    # Axios API clients per domain
│   │   └── utils/       # Leaflet setup, recent searches, helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── DEPLOYMENT.md        # Render + Vercel deployment guide
└── README.md
```

### Mounted API Modules

| Base Path | Purpose |
| --- | --- |
| `GET /api/health` | API health check |
| `/api/auth` | Signup, login, logout, Google OAuth, email verification, password reset |
| `/api/property` | Property CRUD, owner listings, image upload |
| `/api/map` | Geospatial & nearby places data |
| `/api/ai` | Scam detection, price prediction, review summary, area guide, chatbot, photo check |
| `/api/ai-history` | Persisted AI analysis history |
| `/api/review` | Property reviews, likes, reporting/moderation |
| `/api/booking` | Visit booking requests & owner responses |
| `/api/notification` | Persisted notifications & Socket.io delivery |
| `/api/favorite` | Saved properties / wishlist |
| `/api/analytics` | Owner & property analytics |
| `/api/admin` | Admin user management, verification & moderation |

---

## Setup & Installation

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB Atlas** cluster (or local MongoDB instance)
- Optional external keys for full feature access: **Google Gemini API key**, **Cloudinary**, **Gmail App Password (Nodemailer)**, **Google OAuth**, **Google Maps API key**.

### 1. Clone the Repository
```bash
git clone <YOUR_PUBLIC_GITHUB_REPO_URL>
cd rentsafe-ai
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Fill in the required variables in `backend/.env`:
- `PORT` (default `5000`)
- `NODE_ENV` (`development` or `production`)
- `CLIENT_URL` (default `http://localhost:5173`)
- `MONGO_URI` (your MongoDB connection string)
- `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN`
- `GEMINI_API_KEY` (optional `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, retry/timeout vars)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (required for image uploads)
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` (required for verification/reset emails)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` (optional — server starts without Google OAuth if blank)
- `GOOGLE_MAPS_API_KEY` (optional)

*(Tip: Run `npm run check:gemini-models` inside `backend/` to list Gemini Flash models available to your API key.)*

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
```
Configure `frontend/.env`:
- `VITE_API_URL=http://localhost:5000/api`
- `VITE_GOOGLE_MAPS_API_KEY` (optional)
- `VITE_GOOGLE_CLIENT_ID` (optional)

---

## Running the Application & Tests

### Start Backend
```bash
cd backend
npm run dev      # development (nodemon) on http://localhost:5000
# or
npm start        # production
```

### Start Frontend
```bash
cd frontend
npm run dev      # development (Vite) on http://localhost:5173
```

### Production Build (Frontend)
```bash
cd frontend
npm run build
```

### Run Backend Tests
```bash
cd backend
npm test
```
Uses Node's built-in test runner (`node --test "tests/**/*.test.js"`). Latest verified run: **40 passed, 0 failed** covering:
- AI route success/error responses & request validation (`tests/aiRoutes.test.js`)
- Gemini service retries, fallbacks, 429 quota/Retry-After handling, 401/403 auth errors, JSON validation, and timeouts (`tests/geminiService.test.js`)

For cloud deployment (Render + Vercel), see [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## Screenshots & Demo

- **Live Demo (Frontend — Vercel):** https://rent-safe-ai-one.vercel.app
- **Backend API (Render):** https://rentsafe-ai-xo1z.onrender.com/api/health

| Screen | Preview |
| --- | --- |
| **Landing / Home Page** | ![Landing Page](screenshots/homepage.png) |
| **Browse Properties & Filters** | ![Browse Properties](screenshots/properties.png) |
| **Property Details & Booking** | ![Property Details](screenshots/extra.png) |
| **AI Area Guide** | ![AI Area Guide](screenshots/Area_Guide.png) |
| **Student Dashboard** | ![Student Dashboard](screenshots/DashBoard.png) |

---

## AI Development Experience (Code0)

During the development and review of RentSafe AI, I used the **[Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)** (powered by GitHub Copilot CLI) for architecture review, test coverage analysis, duplicate code detection, and frontend route auditing.

*(Environment setup note: before running the tasks, Code0 flagged a protocol version mismatch with the local Copilot CLI; I resolved it by running `copilot update` to upgrade to v`1.0.129` and authenticating via `copilot login`.)*

### Activity 1: Express Middleware Execution Order & Security Audit (`backend/server.js`)
- **How Code0 helped:** Traced `backend/server.js` and all files in `backend/routes/`, explained the exact middleware execution order (`dotenv/config` → `helmet` → CORS → body parsers → `cookieParser` → `mongoSanitize` → `xss-clean` → `morgan` → `/api` rate limiter → `passport` → `/api/health` → mounted routers → `notFound` → `errorHandler`), confirmed all 11 active `/api/*` mounts match files in `backend/routes/` (with `/api/chat`, `/api/report`, and `/api/user` intentionally commented out), and flagged concrete security findings (notably unauthenticated Socket.IO room joining in `server.js:90-94`, `trust proxy` configuration behind reverse proxies, `SameSite=None` + CSRF considerations, and the age of `xss-clean`).
- **What I independently verified:** Checked the 11 mounted routes against `backend/routes/` and confirmed `notFound` and `errorHandler` are registered last in `server.js`.
- **Final outcome:** Validated the Express bootstrap and route mapping with zero unmatched active mounts, and documented the real security/deployment follow-ups under Known Limitations.

### Activity 2: Backend Test Suite & Edge-Case Coverage Review (`backend/tests/`)
- **How Code0 helped:** Read `backend/tests/aiRoutes.test.js` and `backend/tests/geminiService.test.js`, summarized the covered scenarios (scam detection, price prediction, chatbot, retries/backoff, model fallback, 429 quota/`Retry-After`, 401/403/400 failures, malformed JSON, shape validation, timeouts, and secret redaction), and identified uncovered edge cases (multipart image upload/Cloudinary failures, network/DNS transport errors like `ECONNRESET`, missing/malformed Gemini `candidates`/`finishReason` fields, and real DB/cookie auth persistence).
- **What I independently verified:** Ran `npm test` inside `backend/` and confirmed **40 passed, 0 failed** across `tests/**/*.test.js`.
- **Final outcome:** Verified all existing automated backend tests pass and documented the remaining edge-case coverage gaps for future work.

### Activity 3: Duplicate Utility Script & Import Audit (`backend/scripts/`)
- **How Code0 helped:** Compared `backend/scripts/geminiService.js` and `backend/scripts/checkGeminiModels.js` and searched repository imports. Confirmed both files contain identical `/v1beta/models` listing logic (differing only in line endings), that `backend/package.json` invokes `scripts/checkGeminiModels.js`, and that nothing imports `backend/scripts/geminiService.js` (runtime and tests import `backend/services/geminiService.js`).
- **What I independently verified:** Checked the directory contents and verified the file lengths and script logic in `backend/scripts/` versus `backend/services/geminiService.js`.
- **Final outcome:** Clearly isolated an unused duplicate utility script without touching runtime logic.

### Activity 4: Frontend Route & Auth Guard Audit (`frontend/src/App.jsx`)
- **How Code0 helped:** Mapped the full React Router hierarchy in `frontend/src/App.jsx`, separating the 10 public routes (`/`, `/login`, `/signup`, `/forgot-password`, `/reset-password/:token`, `/verify-email/:token`, `/oauth-success`, `/properties`, `/properties/:id`, `/area-guide`) from the 3 protected routes (`/properties/new` restricted to `["owner", "admin"]`, plus `/profile` and `/dashboard` for any authenticated user), verified redirect behavior via `ProtectedRoute`, and flagged that no catch-all `*` fallback (404) route exists.
- **What I independently verified:** Cross-checked the route table against `frontend/src/App.jsx` and verified the production frontend build (`npm run build`) completes cleanly.
- **Final outcome:** Confirmed route-level access control matches the student/owner/admin roles and documented the missing 404 fallback route under Known Limitations.

---

## Known Limitations

- **External API keys required for optional integrations:** Google OAuth, transactional email (Nodemailer/Gmail), Cloudinary image uploads, and Google Gemini AI features require valid credentials in `backend/.env`.
- **Socket.IO room authentication:** `backend/server.js` allows clients to join a room by emitting a `userId` without verifying a socket JWT; authenticating the Socket.IO handshake is a recommended security hardening step before production.
- **Reverse-proxy & cookie hardening:** When deployed behind a reverse proxy, Express `trust proxy` should be configured so rate limiting uses real client IPs, alongside strict `CLIENT_URL` CORS allowlisting and CSRF considerations for `SameSite=None` cookies.
- **Deprecated sanitization package:** `xss-clean` is an older package and should be paired with modern output encoding/escaping practices.
- **Missing frontend 404 fallback route:** `frontend/src/App.jsx` has no catch-all `<Route path="*">`, so unknown URLs render an empty area between the Navbar and Footer.
- **Frontend testing & linting:** Automated tests currently cover the backend AI routes and Gemini service (40 tests). Additional edge cases identified via Code0 (multipart uploads, transport errors, DB/cookie persistence) and frontend automated tests are not yet added. The `lint` script in `frontend/package.json` requires installing `eslint`.
- **Frontend bundle size:** Vite builds cleanly, though the main production JS chunk is ~886 kB (above the 500 kB recommendation); route-based code splitting can reduce initial load size.
- **Unmounted/planned modules:** `server.js` contains commented placeholders for future `chat`, `report`, and `user` route modules.
- **Minor cleanup note:** `backend/scripts/geminiService.js` is an unused duplicate of `backend/scripts/checkGeminiModels.js` (confirmed via Code0).

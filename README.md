# OutfitHub

A full-stack e-commerce fashion storefront with a context-aware Google Gemini AI stylist, built with React, FastAPI, and MongoDB Atlas, and configured for single-project multi-service deployment on Vercel.

---

## Features

- **Editorial Storefront & Catalog** — Browse across `Men`, `Women`, `Kids`, and `Accessories` with live search, price range filtering, featured weekly picks, and responsive product detail views with size/color selection and stock checks.
- **Context-Aware AI Stylist** — Integrated chat drawer powered by Google Gemini (`google-genai`) that injects the customer's live catalog matches, cart items, and recent order history while enforcing strict prompt-guardrail boundaries.
- **Shopping Bag & Atomic Checkout** — Persistent per-user cart, quantity updates, atomic cart claiming and stock decrements during checkout to prevent double-ordering or overselling, order history, and safe single-restore order cancellation.
- **Authentication & Password Reset** — `bcrypt` password hashing, stateless JWT bearer auth, single-use SHA-256 hashed password-reset tokens (30-minute expiry) delivered via Gmail SMTP, and automatic session invalidation across all devices after a password reset.
- **Admin Inventory Dashboard** — Role-protected admin panel with stock health stats (`total`, `low_stock`, `out_of_stock`), inline stock editing, search/filtering, and product CRUD with strict field & image URL validation.
- **Theme & Accessibility** — Persistent light/dark mode applied pre-paint to prevent flash of unstyled content, visible `:focus-visible` outlines, and full-bleed photographic backgrounds with frosted surface panels.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 8, Tailwind CSS 3, React Router 7, Axios, `react-markdown` |
| **Backend** | Python 3.12, FastAPI, Uvicorn, Pydantic v2 |
| **Database** | MongoDB Atlas (`motor` async driver, `pymongo`) |
| **AI** | Google Gemini API (`google-genai`) |
| **Security & Auth** | `bcrypt`, `PyJWT` (HS256), DB-backed rate limiting (`rate_limits` TTL collection) |
| **Email** | Python `smtplib` + `certifi` (Gmail App Password SMTP over SSL) |
| **Deployment** | Vercel (`vercel.json` multi-service routing + security/CSP headers) |

---

## Project Structure

```text
outfithub/
├── api/                        # FastAPI backend
│   ├── index.py                # App entrypoint, CORS, security headers, index setup
│   ├── auth.py                 # bcrypt helpers, JWT creation/validation, role guards
│   ├── db.py                   # AsyncIOMotorClient connection manager
│   ├── ratelimit.py            # MongoDB TTL-backed rate limiter
│   ├── utils.py                # ObjectId parsing, doc cleaning, public_url()
│   ├── models/                 # Pydantic schemas (user, product, cart, order, ai)
│   ├── routes/                 # REST routers (health, auth, products, cart, orders, ai)
│   └── services/               # Gemini AI service & Gmail reset email service
├── frontend/                   # React + Vite frontend
│   ├── index.html              # Fonts, metadata, pre-paint theme script
│   ├── public/                 # Static imagery (hero, backgrounds, categories, products) & robots.txt
│   └── src/
│       ├── api/client.js       # Axios client with auth header & 401 expiry broadcast
│       ├── components/         # Navbar, ProductCard, ChatPanel, Img, PasswordInput, ProtectedRoute
│       ├── context/            # AuthContext, CartContext, ThemeContext
│       └── pages/              # Home, ProductDetail, Cart, Orders, Admin, Login/Signup/Reset
├── scripts/                    # Operational CLI scripts
│   ├── seed.py                 # Populate initial 12 sample products
│   ├── set_images.py           # Link frontend/public/products/* to MongoDB products
│   └── make_admin.py           # Promote an existing registered user to admin
├── requirements.txt            # Python backend dependencies
├── vercel.json                 # Vercel multi-service config & HTTP security/CSP headers
├── .python-version             # Python 3.12 runtime pin
└── .env.example                # Environment variable template
```

---

## Security Architecture

- **No Self-Service Admin Takeover:** `/api/auth/signup` always assigns `role: "customer"`. Admin privileges can only be granted explicitly via `scripts/make_admin.py`.
- **Database-Backed Rate Limiting:** Protects `/api/auth/login` (10 tries / 15 min per IP+email; 60 / 15 min per IP), `/api/auth/signup` (10 / hour), `/api/auth/forgot-password` (5 / hour), `/api/auth/reset-password` (10 / hour), and `/api/ai/chat` (30 / hour per user).
- **Atomic Checkout & Cancellation:** Checkout atomically claims the active cart (`find_one_and_update`) and decrements stock conditionally (`stock >= quantity`) with rollback on failure; order cancellation atomically transitions `placed -> cancelled` so stock is restored once.
- **Session Invalidation on Password Reset:** `password_changed_at` is checked against JWT `iat`, invalidating older sessions immediately.
- **Strict Input & Header Hardening:** Product image URLs reject `javascript:`, `data:`, and protocol-relative `//` URLs; FastAPI docs (`/docs`, `/openapi.json`) are disabled when `VERCEL_ENV=production`; `vercel.json` enforces HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and a hash-pinned `Content-Security-Policy`.

---

## Local Development

### Prerequisites

- Python 3.12+ (recommended: [`uv`](https://docs.astral.sh/uv/))
- Node.js 18+ and `npm`
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster and a [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key

### 1. Clone and configure environment

```bash
git clone https://github.com/Atul-Singh-S/outfithub.git
cd outfithub
cp .env.example .env
```

Generate a strong `JWT_SECRET` (minimum 32 characters) and populate `.env`:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

### 2. Backend setup

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn api.index:app --reload --port 8000
```

> Local API docs are available at `http://localhost:8000/docs` when `VERCEL_ENV` is not `production`.

### 3. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:8000`.

### 4. Seed catalog & create an admin account

From the project root with your virtual environment active:

```bash
python scripts/seed.py
python scripts/set_images.py
```

Sign up for an account in the app, then promote it to admin:

```bash
python scripts/make_admin.py you@example.com
```

Log out and sign back in to access `/admin`.

---

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `MONGODB_DB` | No | Database name (default: `outfithub`; e.g. `outfithub_prod` in production) |
| `JWT_SECRET` | Yes | Random signing secret (≥ 32 characters) |
| `JWT_EXPIRE_DAYS` | No | Token lifetime in days (default: `30`; `7` recommended in production) |
| `GEMINI_API_KEY` | Yes | Google Gemini API key for the AI stylist |
| `GEMINI_MODEL` | No | Gemini model ID (default: `gemini-2.5-flash`) |
| `GMAIL_USER` | No | Gmail address for password reset emails (logs link to console if omitted) |
| `GMAIL_APP_PASSWORD` | No | Gmail App Password for SMTP SSL |
| `FRONTEND_URL` | No | Public site URL for reset links (auto-uses `VERCEL_PROJECT_PRODUCTION_URL` on Vercel) |
| `CORS_ORIGINS` | No | Comma-separated allowed origins (defaults to `public_url()`) |

---

## API Overview

| Group | Endpoints |
| --- | --- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| **Products** | `GET /api/products`, `GET /api/products/stats` (admin), `GET /api/products/{id}`, `POST /api/products` (admin), `PUT /api/products/{id}` (admin), `DELETE /api/products/{id}` (admin) |
| **Cart** | `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/{item_id}`, `DELETE /api/cart/items/{item_id}`, `DELETE /api/cart` |
| **Orders** | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/{id}`, `PUT /api/orders/{id}/cancel`, `PUT /api/orders/{id}/status` (admin) |
| **AI Stylist** | `POST /api/ai/chat`, `GET /api/ai/history`, `DELETE /api/ai/history` |

---

## Deploying to Vercel

This repository is configured via [`vercel.json`](vercel.json) to deploy both the Vite React frontend and FastAPI backend in one Vercel project:

1. In MongoDB Atlas, allow network access (`0.0.0.0/0` for serverless functions) and scope your database user to `readWrite` on your `outfithub` database(s).
2. Import the repository at [vercel.com/new](https://vercel.com/new) without overriding Root Directory or build commands.
3. Add production environment variables (`MONGODB_URI`, `MONGODB_DB=outfithub_prod`, a fresh 64-char `JWT_SECRET`, `JWT_EXPIRE_DAYS=7`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`). Leave `FRONTEND_URL`, `CORS_ORIGINS`, and `VITE_API_URL` unset so Vercel handles same-origin routing and URL detection automatically.
4. Deploy, sign up with your admin email on the live site, and initialize the production database:

   ```bash
   MONGODB_DB=outfithub_prod python scripts/seed.py
   MONGODB_DB=outfithub_prod python scripts/set_images.py
   MONGODB_DB=outfithub_prod python scripts/make_admin.py you@example.com
   ```

---

## Author

**Atul Singh** — [github.com/Atul-Singh-S](https://github.com/Atul-Singh-S)

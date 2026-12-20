# SubTrack — Subscription Tracking & Management Platform (Phase 1)

SubTrack is a multi-user **MERN stack** web application that helps users register, log in, track recurring subscriptions, monitor estimated monthly and yearly spending, manage subscription statuses, and visualize expenses by category.

> **Important scope note:** SubTrack is a **subscription tracking** platform — it does **not** process payments or cancel plans on external websites. Marking a subscription as **Cancelled** only records your confirmation that you cancelled it with the provider, and **Deleting** a record only removes it from SubTrack.

### Core Features
- **Authentication & Isolation:** Register, login, logout, `bcrypt` password hashing, JWT stored in an `httpOnly` cookie, Helmet, CORS, rate limiting, and strict `{ _id, userId }` ownership checks on every subscription route.
- **Subscription Management:** Full CRUD with pause, resume, external-cancellation confirmation, and delete confirmation dialogs.
- **Accurate UTC Billing Dates:** Pure UTC calendar math (`weekly`, `monthly`, `quarterly`, `yearly`) with month-end and leap-year handling. Opening the dashboard never auto-advances `nextBillingDate`.
- **Dashboard & Currency Conversion:** KPI cards, category-wise expense bar chart, status summary donut chart, upcoming renewals, and recently added lists. Supports a single **Currency** dropdown on the dashboard (`INR`, `USD`, `EUR`, `GBP`, `AUD`, `CAD`, `SGD`, `JPY`) powered by the free Frankfurter API (1-hour cache + offline fallback rates).
- **Search, Filter, Sort & Pagination:** Search by name, filter by category/status, sort by next billing date, amount, or creation date, with paginated results.
- **Clean JavaScript Stack:** Plain ES module JavaScript throughout with straightforward manual request validation middlewares (no Zod/Joi, no TypeScript).

### Tech Stack
- **Frontend:** React.js (Vite), Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt, Helmet, CORS, express-rate-limit
- **Testing:** Node.js built-in test runner (`node --test`), Supertest, `mongodb-memory-server`

---

## Seeding

SubTrack includes an idempotent seed script ([`server/src/utils/seed.js`](server/src/utils/seed.js)) that creates two demo accounts with realistic subscriptions covering all billing cycles (`weekly`, `monthly`, `quarterly`, `yearly`), all statuses (`active`, `paused`, `cancelled`, `expired`), upcoming renewals, and one overdue sample.

```bash
# Add demo users and subscriptions (safe to run multiple times)
npm run seed:server

# Wipe and re-seed only the demo accounts' subscriptions
npm run seed:reset
```

### Demo Accounts (local development only)

| Email | Password | Seeded Data |
| --- | --- | --- |
| `aarav@subtrack.dev` | `Password123` | 10 subscriptions (mixed cycles, statuses, upcoming renewals + 1 overdue item) |
| `priya@subtrack.dev` | `Password123` | 4 subscriptions (for testing multi-user data isolation) |

> Dates are generated relative to today in UTC so charts and upcoming renewals show live data immediately.

---

## Application Architecture

SubTrack follows a clean client-server MERN architecture with a layered backend (thin controllers, business logic in services, and plain-JS validation middlewares):

```mermaid
flowchart LR
    UI["React + Vite Client<br/>(Pages & Components)"] -->|Axios + httpOnly Cookie| Proxy["Vite /api Proxy<br/>(CORS in prod)"]
    Proxy --> Routes["Express Routes<br/>(/auth, /subscriptions, /dashboard)"]
    Routes --> MW["Auth & Rate Limit<br/>+ JS Validators"]
    MW --> Ctrl["Controllers<br/>(Thin HTTP layer)"]
    Ctrl --> Svc["Services<br/>(Business Logic)"]
    Svc --> Utils["Utils<br/>(billingDates, expenseCalc, currencyRates)"]
    Svc --> DB[("MongoDB<br/>(Users & Subscriptions)")]
    Utils --> FX["Frankfurter FX API<br/>(1h Cache + Fallback)"]
```

- **Request flow:** Every protected route verifies the `subtrack_token` `httpOnly` JWT cookie, validates and whitelists input fields, derives `userId` from the authenticated session (never `req.body`), and enforces `{ _id, userId }` ownership checks in MongoDB queries.

---

## Folder Structure

```text
project-1/
├── package.json                  # Root helper scripts
├── README.md
├── docs/
│   └── screenshots/              # README preview screenshots
│       ├── Screenshot 2026-12-20 201056.png
│       ├── Screenshot 2026-12-20 201111.png
│       ├── Screenshot 2026-12-20 201118.png
│       └── Screenshot 2026-12-20 201124.png
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js             # MongoDB connection helper
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── Subscription.js
│   │   ├── validators/
│   │   │   ├── auth.validator.js
│   │   │   └── subscription.validator.js
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js
│   │   │   ├── error.middleware.js
│   │   │   └── rateLimit.middleware.js
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── subscription.service.js
│   │   │   └── dashboard.service.js
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── subscription.controller.js
│   │   │   └── dashboard.controller.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── subscription.routes.js
│   │   │   └── dashboard.routes.js
│   │   ├── utils/
│   │   │   ├── AppError.js
│   │   │   ├── asyncHandler.js
│   │   │   ├── billingDates.js   # Pure UTC date calculations
│   │   │   ├── cookies.js
│   │   │   ├── currencyRates.js  # Live FX rates + cache + fallback
│   │   │   ├── expenseCalc.js    # Monthly/yearly & currency summaries
│   │   │   ├── response.js       # Consistent ok/created helpers
│   │   │   └── seed.js           # Demo data seeder
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
│       ├── billingDates.test.js
│       ├── expenseCalc.test.js
│       └── api.test.js
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js            # /api proxy + manual chunk splitting
    ├── tailwind.config.js
    └── src/
        ├── api/                  # Axios client & API helpers
        ├── components/
        │   ├── common/           # ProtectedRoute, ConfirmDialog, Pagination, Toast, etc.
        │   ├── layout/           # AppLayout, Sidebar, TopNav
        │   └── subscriptions/    # SubscriptionForm, SubscriptionTable, CancelDialog
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── SubscriptionsPage.jsx
        │   ├── AddSubscriptionPage.jsx
        │   ├── EditSubscriptionPage.jsx
        │   ├── SubscriptionDetailPage.jsx
        │   ├── SettingsPage.jsx
        │   └── NotFoundPage.jsx
        ├── utils/                # constants.js, formatters.js
        ├── App.jsx
        └── main.jsx
```

---

## AI Development Experience (Code0 / CodeZero)

During development, I used the **Code0 (CodeZero)** VS Code extension as an engineering review, analysis, and security-check companion alongside the codebase.

### Specific Tasks Where Code0 Helped
1. **Repository & flow analysis:** Mapped the full-stack flow across React/Vite, Express routes, validators, auth middleware, controllers, services, and Mongoose models.
2. **Caught the mixed-currency bug (Major):** Flagged that `expenseCalc.js` could show zero totals and an empty category breakdown when a user's preferred currency didn't match their active subscriptions (e.g., `INR` preferred with `USD` and `EUR` plans).
3. **Caught boolean coercion in validation (Minor):** Flagged that `Boolean(recalculateNextBillingDate)` in `subscription.validator.js` treated the string `"false"` as `true`.
4. **Caught the edit-form date clearing gap (Minor):** Flagged that clearing `nextBillingDate` on the edit form omitted the field instead of resetting/recalculating it.
5. **Flagged frontend bundle size (Nit):** Noted Vite's 500 kB chunk warning on the ~738 kB bundle, which led to splitting `react`, `charts`, and `vendor` chunks in `vite.config.js`.
6. **Ran a security review:** Checked authentication, cross-user isolation, mass assignment, validation, cookies, CORS, rate limiting, secrets, injection safety, and data exposure — reporting **no vulnerabilities found (Low overall risk)**.

---

## How to Run the Repo

### Prerequisites
- **Node.js** 18+ (tested with v22.19.0)
- **npm** 9+
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas)

### 1. Clone and install dependencies

```bash
git clone https://github.com/08Niraj/SubTrack.git
cd SubTrack
npm run install:all
```

*(Or install separately: `cd server && npm install` and `cd ../client && npm install`.)*

### 2. Configure environment variables

Copy the example files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

#### `server/.env`

| Variable | Description | Example |
| --- | --- | --- |
| `NODE_ENV` | `development` or `production` | `development` |
| `PORT` | Backend server port | `5000` |
| `MONGO_URI` | MongoDB connection URI (include database name) | `mongodb://127.0.0.1:27017/subtrack` |
| `JWT_SECRET` | Strong random secret (32+ chars; **never commit**) | `replace-with-random-32-plus-char-secret` |
| `JWT_EXPIRES_IN` | Token expiration window | `7d` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `COOKIE_NAME` | `httpOnly` auth cookie name | `subtrack_token` |

#### `client/.env`

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Leave **blank** in local dev to use Vite's `/api` proxy (recommended for `httpOnly` cookies). Set to your backend `/api` URL in production. | *(empty)* |

### 3. Seed demo data (optional)

```bash
npm run seed:server
```

### 4. Start backend and frontend

Open two terminals in the project root:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend App (http://localhost:5173)
npm run dev:client
```

### 5. Run tests & production build

```bash
# Run all 10 backend unit & API integration tests (uses mongodb-memory-server)
npm run test:server

# Build frontend for production
npm run build:client
```

---

## Screenshots

### Dashboard Overview & Currency Dropdown
Shows active subscription count, monthly/yearly totals in the selected currency, upcoming renewals, overdue date reminder, and the single currency conversion dropdown.

![Dashboard Overview](docs/screenshots/Screenshot%202026-12-20%20201056.png)

### Category Expense Breakdown & Status Summary
Interactive monthly-equivalent category bar chart, status summary donut chart, upcoming renewals, and recently added subscriptions.

![Dashboard Charts](docs/screenshots/Screenshot%202026-12-20%20201111.png)

### All Subscriptions
Search, category/status filters, sorting, monthly-equivalent values, status badges, relative due dates (including overdue alerts), and quick action buttons.

![All Subscriptions](docs/screenshots/Screenshot%202026-12-20%20201118.png)

### Add Subscription Form
Clean form supporting currency selection, billing cycles, optional payment method label, reminder lead days, and automatic next billing date calculation.

![Add Subscription Form](docs/screenshots/Screenshot%202026-12-20%20201124.png)

---

## API Overview

Base URL: `http://localhost:5000/api` (all protected routes require the `subtrack_token` `httpOnly` cookie or `Authorization: Bearer <token>` header).

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public (rate limited) | Register user & set auth cookie |
| `POST` | `/api/auth/login` | Public (rate limited) | Sign in & set auth cookie |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | Required | Get current user profile |
| `GET` | `/api/subscriptions` | Required | List subscriptions (`search`, `category`, `status`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `POST` | `/api/subscriptions` | Required | Create subscription |
| `GET` | `/api/subscriptions/:id` | Required | Get subscription details |
| `PUT` | `/api/subscriptions/:id` | Required | Update subscription (`nextBillingDate: null` recalculates date) |
| `PATCH` | `/api/subscriptions/:id/pause` | Required | Pause tracking (`active` → `paused`) |
| `PATCH` | `/api/subscriptions/:id/resume` | Required | Resume tracking (`paused` → `active`) |
| `PATCH` | `/api/subscriptions/:id/cancel` | Required | Record external cancellation confirmation |
| `DELETE` | `/api/subscriptions/:id` | Required | Permanently delete tracking record |
| `GET` | `/api/dashboard/stats` | Required | Dashboard stats (`upcomingDays`, `convert`, `displayCurrency`) |

---

## Future Roadmap

Planned enhancements beyond Phase 1:

- **Budget management:** Set monthly/yearly spending limits (overall and per category) with usage progress bars and overspending warnings.
- **Financial analytics and expense intelligence:** Month-over-month spending trends, renewal forecasting, duplicate/overlap detection, and savings insights.
- **Socket.IO notifications:** Real-time in-app alerts for upcoming renewals, overdue billing dates, and budget threshold crossings.
- **Gmail integration:** Opt-in receipt scanning to detect recurring subscription emails and suggest new subscriptions or renewal updates automatically.
- **CSV/PDF reports:** Export subscription lists and monthly/annual expense summaries as downloadable CSV or formatted PDF reports.

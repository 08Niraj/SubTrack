# SubTrack — Subscription Tracking & Management Platform (Phase 1)

SubTrack is a multi-user MERN stack application for tracking recurring subscriptions, monitoring estimated monthly/yearly expenses, managing subscription statuses, and visualizing spending by category.

> **Important scope note:** SubTrack is a subscription **tracking** platform, **not** a payment processor or cancellation agent. Marking a subscription as cancelled only records your external cancellation confirmation, and deleting a record removes it from SubTrack without affecting your actual provider subscription.

---

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT (httpOnly cookies), bcrypt, Helmet, CORS, express-rate-limit
- **Validation:** Plain JavaScript validation middlewares (no Zod/Joi) with explicit field whitelisting
- **Language:** JavaScript (ES Modules)

---

## Project Structure

```text
project-1/
├── package.json
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── config/        # env.js, db.js
│   │   ├── models/        # User.js, Subscription.js
│   │   ├── validators/    # Plain JS request validation middlewares
│   │   ├── middlewares/   # auth, error, rateLimit
│   │   ├── services/      # auth, subscription, dashboard business logic
│   │   ├── controllers/   # Thin HTTP handlers
│   │   ├── routes/        # auth, subscription, dashboard, index
│   │   ├── utils/         # AppError, asyncHandler, response, billingDates, expenseCalc, cookies
│   │   ├── app.js
│   │   └── server.js
│   └── tests/             # Unit & API integration tests (node --test)
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/           # Axios client & API helpers
        ├── components/    # layout, common, subscriptions
        ├── context/       # AuthContext
        ├── pages/         # Login, Register, Dashboard, Subscriptions, Add, Edit, Detail, Settings
        └── utils/         # constants, formatters
```

---

## Prerequisites

- **Node.js** 18+ (tested on v22.19.0)
- **npm** 9+
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas connection string)

---

## Setup Instructions

### 1. Install dependencies

From the project root:

```bash
npm run install:all
```

Or separately:

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment variables

Copy the example files and fill in your values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

#### `server/.env`

| Variable | Description | Example |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment (`development` / `production`) | `development` |
| `PORT` | Backend HTTP port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/subtrack` |
| `JWT_SECRET` | Strong random secret (32+ chars; **never commit**) | `your-random-32-plus-char-secret` |
| `JWT_EXPIRES_IN` | JWT lifetime (`7d`, `24h`, etc.) | `7d` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `COOKIE_NAME` | Name of the httpOnly auth cookie | `subtrack_token` |

#### `client/.env`

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Leave blank in local dev to use Vite's `/api` proxy (recommended for httpOnly cookies). Set in production. | *(empty)* |

### 3. Seed demo data (optional)

Populate MongoDB with two demo users and sample subscriptions (covers all billing cycles, statuses, upcoming renewals, and an overdue sample):

```bash
npm run seed:server
```

To reset and re-seed only the demo accounts' subscriptions:

```bash
npm run seed:reset
```

Demo login credentials (local development only):
- `aarav@subtrack.dev` / `Password123` (10 subscriptions)
- `priya@subtrack.dev` / `Password123` (4 subscriptions)

### 4. Run in development

Open two terminals from the project root:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend App (http://localhost:5173)
npm run dev:client
```

### 4. Build frontend for production

```bash
npm run build:client
```

---

## API Documentation

Base URL: `http://localhost:5000/api`

All protected routes require a valid JWT sent via the `subtrack_token` httpOnly cookie (or `Authorization: Bearer <token>` header).

### Consistent Response Format

Success:
```json
{
  "success": true,
  "message": "Subscriptions retrieved successfully",
  "data": { ... },
  "meta": { "pagination": { ... } }
}
```

Error:
```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

### Health Check

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API status check |

### Authentication

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public (rate limited) | Register a new user & set auth cookie (`201`) |
| `POST` | `/api/auth/login` | Public (rate limited) | Authenticate user & set auth cookie (`200`) |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie (`200`) |
| `GET` | `/api/auth/me` | Required | Get current authenticated user profile |

### Subscriptions

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/subscriptions` | Required | List user's subscriptions (supports search, filter, sort, pagination) |
| `POST` | `/api/subscriptions` | Required | Create subscription (`201`) |
| `GET` | `/api/subscriptions/:id` | Required | Get subscription details (ownership enforced) |
| `PUT` | `/api/subscriptions/:id` | Required | Edit subscription details (ownership enforced) |
| `PATCH` | `/api/subscriptions/:id/pause` | Required | Pause tracking (`active` → `paused`) |
| `PATCH` | `/api/subscriptions/:id/resume` | Required | Resume tracking (`paused` → `active`) |
| `PATCH` | `/api/subscriptions/:id/cancel` | Required | Record external cancellation confirmation (`active\|paused` → `cancelled`) |
| `DELETE` | `/api/subscriptions/:id` | Required | Permanently delete tracking record from SubTrack |

Query parameters for `GET /api/subscriptions`:
- `search` — case-insensitive substring match on `name`
- `category` — filter by category
- `status` — `active`, `paused`, `cancelled`, or `expired`
- `sortBy` — `nextBillingDate` (default), `amount`, `createdAt`, `name`
- `sortOrder` — `asc` (default) or `desc`
- `page` — page number (default `1`)
- `limit` — items per page (default `10`, max `100`)

### Dashboard

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/stats` | Required | Returns active count, monthly/yearly totals, upcoming renewals, recently added, category breakdown, and status summary. Accepts optional `?upcomingDays=30&convert=true&displayCurrency=INR`. |

---

## Billing Date & Expense Rules

- All dates are validated and calculated in **pure UTC calendar math** (`YYYY-MM-DD`) to prevent local timezone drift.
- Month-end dates and leap years are preserved with anchor-day clamping (e.g., `2025-01-31` → `2025-02-28` → `2025-03-31`, `2024-01-31` → `2024-02-29` → `2024-03-31`).
- Opening the dashboard **never** mutates or auto-advances `nextBillingDate`.
- Monthly equivalent conversions:
  - `weekly`: `amount * 52 / 12`
  - `monthly`: `amount`
  - `quarterly`: `amount / 3`
  - `yearly`: `amount / 12`
- Yearly equivalent conversions:
  - `weekly`: `amount * 52`
  - `monthly`: `amount * 12`
  - `quarterly`: `amount * 4`
  - `yearly`: `amount`
- Only `active` subscriptions are included in estimated recurring spending totals and category expense breakdowns.

---

## Testing

For a record of how CodeZero was used to inspect, fix, test, and review this
application, see [CODEZERO_USAGE.md](CODEZERO_USAGE.md).

Run all backend unit and API integration tests (uses Node.js built-in test runner + `mongodb-memory-server`):

```bash
npm run test:server
```

Run only pure unit tests (no MongoDB download required):

```bash
node --test server/tests/billingDates.test.js server/tests/expenseCalc.test.js
```

What is tested:
- Billing cycle calculations (weekly, monthly, quarterly, yearly, month-end, leap year, invalid dates)
- Expense conversions and exclusion of paused/cancelled/expired records
- Registration, duplicate email, login, invalid credentials, logout, protected route `401`
- Subscription CRUD & validation
- Strict cross-user data isolation
- Mass-assignment protection (`userId` in request body ignored)
- Dashboard calculations & read-only behavior (stored `nextBillingDate` untouched)
- Status transitions (pause, resume, cancel, invalid duplicate transitions)

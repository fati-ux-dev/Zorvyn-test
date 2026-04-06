# Finance Dashboard API

A RESTful backend for a multi-role finance dashboard, built with **Node.js**, **Express**, and **SQLite**.

Supports user management with role-based access control (Viewer / Analyst / Admin), full financial record CRUD, and aggregated dashboard analytics.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Role Model & Permissions](#role-model--permissions)
- [API Reference](#api-reference)
  - [Auth](#auth-endpoints)
  - [Users](#user-endpoints-admin-only)
  - [Financial Records](#financial-record-endpoints)
  - [Dashboard](#dashboard-endpoints)
- [Error Handling](#error-handling)
- [Design Decisions & Tradeoffs](#design-decisions--tradeoffs)

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Runtime | Node.js 18+ | Stable LTS |
| Framework | Express 5 | Minimal, no magic |
| Database | SQLite (`better-sqlite3`) | Zero-infrastructure, runs anywhere |
| Auth | JWT (`jsonwebtoken`) | Stateless, simple to demo |
| Validation | Zod | Schema-first, excellent error messages |
| Password hashing | bcryptjs | Industry standard |

---

## Project Structure

```
├── src/
│   ├── config/
│   │   └── database.js          # SQLite connection + schema bootstrap
│   ├── middleware/
│   │   ├── auth.js              # JWT verification
│   │   ├── rbac.js              # Role-based access guards
│   │   └── errorHandler.js      # Global error handler
│   ├── modules/
│   │   ├── auth/                # Register, login, /me
│   │   ├── users/               # Admin user management
│   │   ├── records/             # Financial record CRUD
│   │   └── dashboard/           # Summary analytics
│   ├── utils/
│   │   ├── ApiError.js          # Custom error class
│   │   └── validators.js        # All Zod schemas
│   └── app.js                   # Express app setup
├── server.js                    # Entry point
├── seed.js                      # Demo data seeder
├── .env.example                 # Environment variable template
└── data/                        # SQLite DB file (auto-created, git-ignored)
```

---

## Getting Started

### 1. Clone & install

```bash
git clone <repo-url>
cd finance-dashboard-api
npm install
```

### 2. Configure environment

```bash
# Copy the template
cp .env.example .env

# Open .env and set your own JWT_SECRET (required)
# A random one can be generated with:
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Seed the database

```bash
npm run seed
```

This creates the SQLite file at `data/finance.db` with:
- **4 users** (admin / analyst / viewer / inactive)
- **50 financial records** spanning all 12 months of 2025

Demo credentials:

| Email | Password | Role |
|---|---|---|
| admin@demo.com | Admin1234! | admin |
| analyst@demo.com | Analyst1234! | analyst |
| viewer@demo.com | Viewer1234! | viewer |

### 4. Start the server

```bash
npm start          # Production
npm run dev        # Development (with nodemon hot-reload)
```

Server starts at **http://localhost:3000**

Health check: `GET http://localhost:3000/health`

---

## Role Model & Permissions

The system uses three roles with a hierarchical permission model. **Higher roles inherit all lower-role access.**

| Action | Viewer | Analyst | Admin |
|---|:---:|:---:|:---:|
| Login / register | ✅ | ✅ | ✅ |
| View financial records | ✅ | ✅ | ✅ |
| Filter / search records | ✅ | ✅ | ✅ |
| View dashboard summary | ✅ | ✅ | ✅ |
| View recent activity | ✅ | ✅ | ✅ |
| View by-category breakdown | ✅ | ✅ | ✅ |
| View monthly / weekly trends | ❌ | ✅ | ✅ |
| Create financial records | ❌ | ❌ | ✅ |
| Update financial records | ❌ | ❌ | ✅ |
| Delete financial records | ❌ | ❌ | ✅ |
| View all users | ❌ | ❌ | ✅ |
| Create / update users | ❌ | ❌ | ✅ |
| Change user status (activate/deactivate) | ❌ | ❌ | ✅ |

---

## API Reference

All protected endpoints require an `Authorization: Bearer <token>` header.

Successful responses follow the shape:
```json
{ "success": true, "data": { ... } }
```

Error responses follow the shape:
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [{ "field": "amount", "message": "Amount must be a positive number" }]
}
```

---

### Auth Endpoints

#### `POST /api/auth/register`
Register a new account (always creates a `viewer`).

```json
// Request body
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "SecurePass123!"
}
```

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"SecurePass123!"}'
```

---

#### `POST /api/auth/login`
Login and receive a JWT token.

```json
// Request body
{
  "email": "admin@demo.com",
  "password": "Admin1234!"
}
```

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.com","password":"Admin1234!"}'
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { "id": 1, "name": "Alice Admin", "role": "admin", ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

#### `GET /api/auth/me`
Returns the currently authenticated user's profile.

```bash
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <token>"
```

---

### User Endpoints (Admin Only)

#### `GET /api/users`
List all users. Optional filter: `?role=viewer|analyst|admin`

#### `GET /api/users/:id`
Get a user by ID.

#### `POST /api/users`
Create a user with any role (admin privilege).

```json
{
  "name": "New Analyst",
  "email": "newanalyst@example.com",
  "password": "Secure1234!",
  "role": "analyst"
}
```

#### `PATCH /api/users/:id`
Update `name`, `email`, and/or `role`.

```json
{ "role": "analyst" }
```

#### `PATCH /api/users/:id/status`
Activate or deactivate a user. Cannot deactivate your own account.

```json
{ "is_active": false }
```

---

### Financial Record Endpoints

#### `GET /api/records`
Paginated list of records (all authenticated roles).

**Query parameters:**

| Param | Type | Description |
|---|---|---|
| `type` | string | `income` or `expense` |
| `category` | string | Partial match (e.g. `Sal` matches `Salary`) |
| `from` | date | Start date (YYYY-MM-DD) |
| `to` | date | End date (YYYY-MM-DD) |
| `page` | number | Page number (default: 1) |
| `limit` | number | Records per page (default: 20, max: 100) |

```bash
# All income records in Q1 2025, page 1
curl "http://localhost:3000/api/records?type=income&from=2025-01-01&to=2025-03-31&page=1&limit=10" \
  -H "Authorization: Bearer <token>"
```

**Response:**
```json
{
  "success": true,
  "data": [ ... ],
  "meta": {
    "total": 15,
    "page": 1,
    "limit": 10,
    "totalPages": 2
  }
}
```

---

#### `GET /api/records/:id`
Get a single record.

#### `POST /api/records` _(Admin only)_
Create a financial record.

```json
{
  "amount": 5000.00,
  "type": "income",
  "category": "Consulting",
  "date": "2025-07-15",
  "description": "Q3 strategy session"
}
```

#### `PUT /api/records/:id` _(Admin only)_
Update a record. Only pass fields you want to change.

```json
{ "amount": 5500.00, "description": "Updated amount" }
```

#### `DELETE /api/records/:id` _(Admin only)_
Soft-deletes the record (`is_deleted = 1`). The row is retained in the DB.

---

### Dashboard Endpoints

All routes require authentication.

#### `GET /api/dashboard/summary`
Overall financial snapshot.

```json
{
  "success": true,
  "data": {
    "total_income": 1107500.00,
    "total_expenses": 53830.00,
    "net_balance": 1053670.00,
    "total_records": 50
  }
}
```

#### `GET /api/dashboard/by-category`
Totals grouped by category and type — useful for chart rendering.

```json
{
  "success": true,
  "data": [
    { "category": "Salary",     "type": "income",  "total": 1020000, "count": 12 },
    { "category": "Investment", "type": "income",  "total": 65000,   "count": 4  },
    { "category": "Rent",       "type": "expense", "total": 14400,   "count": 12 },
    ...
  ]
}
```

#### `GET /api/dashboard/recent`
Last N records with creator name. Optional: `?limit=5` (default 10, max 50).

#### `GET /api/dashboard/trends/monthly` _(Analyst + Admin)_
Monthly income vs expense trend. Optional: `?months=6` (default 12, max 24).

```json
{
  "success": true,
  "data": [
    { "month": "2025-01", "income": 88200,  "expenses": 2540,  "net": 85660  },
    { "month": "2025-02", "income": 90500,  "expenses": 2130,  "net": 88370  },
    ...
  ]
}
```

#### `GET /api/dashboard/trends/weekly` _(Analyst + Admin)_
Weekly income vs expense trend. Optional: `?weeks=4` (default 8, max 52).

---

## Error Handling

The API uses standard HTTP status codes consistently:

| Code | Meaning |
|---|---|
| `200` | Success |
| `201` | Resource created |
| `400` | Bad request / validation failure |
| `401` | Missing or invalid token |
| `403` | Authenticated but insufficient role |
| `404` | Resource not found |
| `409` | Conflict (e.g. email already exists) |
| `500` | Unexpected internal error |

Validation errors include a field-level `errors` array:
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "amount", "message": "Amount must be a positive number" },
    { "field": "date",   "message": "Date must be in YYYY-MM-DD format" }
  ]
}
```

---

## Design Decisions & Tradeoffs

### SQLite instead of PostgreSQL
**Why:** Zero infrastructure overhead. Anyone can clone, `npm install`, and run `npm start` immediately. For an assessment, this removes all setup friction.
**Tradeoff:** Not suitable for multi-process production deployments. Would switch to PostgreSQL for real-world use.

### `better-sqlite3` (synchronous)
**Why:** Eliminates async/await complexity in simple DB calls, making service code easier to read and reason about.
**Tradeoff:** Blocks the Node.js event loop on heavy queries. Acceptable at this scale.

### Soft delete on records
**Why:** Financial data should never be permanently destroyed. Soft delete allows audit trails and potential recovery.
**Implementation:** `is_deleted = 1` flag; all queries filter `WHERE is_deleted = 0`.

### Role hierarchy in `authorize()` middleware
**Why:** Instead of listing every allowed role per route, the `authorize('analyst')` guard lets analyst _and_ admin through automatically. Makes adding new roles or adjusting permissions trivial — change one place.

### JWT loaded fresh user on every request
**Why:** The `authenticate` middleware re-fetches the user from the DB on each request. This means deactivating a user takes effect immediately, even for tokens that haven't expired yet.
**Tradeoff:** One extra DB read per request — negligible with SQLite.

### Zod validation at the request boundary
**Why:** All validation happens in `utils/validators.js` before business logic runs. Services can assume data is already clean.

### No refresh tokens
**Tradeoff:** JWTs are valid for 24h by default. For production, implement a refresh token flow with a token blacklist or short-lived access tokens.

# Receipt Metadata API & Interactive Demo Console

A standalone, production-style REST API backend for managing synthetic receipt references and metadata with JWT authentication and strict service-layer ownership checks, paired with a React demo frontend (`FrontendDemo`) for interactively testing all API behaviors.

> **Simulation Notice:** All users (`USER-101`–`USER-103`), merchants (`NovaMart`, `OrbitGrocer`, `CloudBazaar`, `HyperStationery`), and receipt references (`REC-1001`–`REC-1004`) are completely fictional synthetic data. There are no real transactions, payment providers, or external company integrations.

---

## 1. Repository Structure

```text
Receipt_metadata_api/
├── Backend/                                # Standalone Node.js + Express + PostgreSQL REST API
│   ├── src/
│   │   ├── config/                         # PostgreSQL pool (db.js) & env validation (env.js)
│   │   ├── controllers/                    # HTTP request/response handlers
│   │   ├── services/                       # Business logic & strict ownership verification
│   │   ├── repositories/                   # Parameterized PostgreSQL queries
│   │   ├── routes/                         # Express route definitions
│   │   ├── middleware/                     # JWT auth, Zod validation, centralized error handler
│   │   ├── validators/                     # Strict Zod schemas
│   │   ├── utils/                          # AppError & asyncHandler
│   │   ├── app.js                          # Express app setup
│   │   └── server.js                       # Server startup & graceful shutdown
│   ├── database/
│   │   ├── init.js                         # Node-based schema & seed runner
│   │   ├── schema.sql                      # PostgreSQL tables, constraints & indexes
│   │   └── seed.sql                        # Synthetic users & receipts
│   ├── tests/
│   │   ├── setup.js                        # Isolated test DB lifecycle
│   │   ├── auth.test.js                    # 6 authentication tests
│   │   └── receipt.test.js                 # 14 receipt CRUD & ownership tests
│   ├── postman/
│   │   └── receipt-api.postman_collection.json
│   ├── docs/
│   │   └── implementation-notes.md
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── README.md
│
├── FrontendDemo/                           # React + Vite interactive API test console
│   ├── src/
│   │   ├── api.js                          # Fetch client for all 8 backend endpoints
│   │   ├── App.jsx                         # Auth, CRUD, Ownership Probe & Response Inspector UI
│   │   ├── index.css                       # Dark console styling
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js                      # Dev proxy (/api and /health -> localhost:5000)
│   └── package.json
│
└── README.md                               # This root guide
```

---

## 2. Technology Stack

### Backend (`Backend/`)
- **Runtime & Framework**: Node.js (CommonJS), Express.js
- **Database**: PostgreSQL (tested with Neon Cloud PostgreSQL) via `pg`
- **Auth & Security**: `jsonwebtoken` (JWT), `bcrypt` (10 salt rounds)
- **Validation**: `zod` (strict schemas rejecting unexpected/prohibited fields)
- **Configuration**: `dotenv`
- **Automated Testing**: Jest + Supertest

### Demo Frontend (`FrontendDemo/`)
- **Framework & Build Tool**: React 19 + Vite 6
- **API Integration**: Native `fetch` via Vite dev proxy (`/api` and `/health` -> `http://localhost:5000`)

---

## 3. Backend Architecture & Key Security Policies

### Layered Monolithic Flow
```text
Client -> Routes -> Middleware (Auth / Zod Validation) -> Controllers -> Services -> Repositories -> PostgreSQL
```

### Ownership Validation (Highest Priority)
- **JWT-Derived Ownership**: `user_id` is **never** accepted from the client request body or URL. It is always extracted from `req.user.id` (`sub` claim of the verified JWT).
- **Service-Layer Enforcement**: `verifyOwnership(receiptId, userId)` in `Backend/src/services/receipt.service.js`:
  - Returns **`404 RECEIPT_NOT_FOUND`** if the receipt UUID does not exist.
  - Returns **`403 ACCESS_DENIED`** if the receipt exists but belongs to another user.
- **Anti-Tampering**:
  - Zod `.strict()` schemas reject `user_id` or any unexpected keys with **`400 VALIDATION_ERROR`**.
  - `receipt.repository.js` uses an explicit `ALLOWED_UPDATE_COLUMNS` allowlist for `PATCH` updates.

### Receipt Reference Uniqueness Policy
- The `receipts` table enforces `UNIQUE (user_id, receipt_reference)`.
- Repeated `POST /api/receipts` calls with the same `receipt_reference` by the same user return **`409 Conflict`** (`DUPLICATE_RECEIPT_REFERENCE`), preventing accidental duplicates without leaking another user's receipt references.

---

## 4. Database Schema & Synthetic Seed Data

### Tables (`Backend/database/schema.sql`)
- **`users`**: `id` (UUID PK), `name`, `email` (UNIQUE), `password_hash` (TEXT), `created_at`
- **`receipts`**: `id` (UUID PK), `receipt_reference`, `user_id` (UUID FK -> `users.id` ON DELETE CASCADE), `merchant`, `amount` (`NUMERIC(12,2) CHECK (amount > 0)`), `currency` (`^[A-Z]{3}$`), `purchase_date` (`DATE`), `created_at`, `updated_at`

### Seeded Synthetic Credentials (`Backend/database/seed.sql`)
All seeded users share the password **`Password123!`** (stored as bcrypt hashes):

| User Label | Email | Password | Seeded Receipts |
| :--- | :--- | :--- | :--- |
| `USER-101` | `user101@novamart.example` | `Password123!` | `REC-1001` (`22222222-2222-4222-8222-222222222001`), `REC-1002` |
| `USER-102` | `user102@novamart.example` | `Password123!` | `REC-1003` |
| `USER-103` | `user103@novamart.example` | `Password123!` | `REC-1004` |

---

## 5. Setup & Running the Project

### Step 1: Configure Backend Environment
Create `Backend/.env` from `Backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://user:password@host/neondb?sslmode=require
TEST_DATABASE_URL=postgresql://user:password@host/neondb_test?sslmode=require
JWT_SECRET=replace_with_a_64_char_random_hex_secret
JWT_EXPIRES_IN=24h
```
*(You can generate `JWT_SECRET` with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)*

### Step 2: Install Dependencies & Initialize Database
```powershell
cd Backend
npm install
npm run db:init
```
`npm run db:init` applies `schema.sql` and `seed.sql` to `DATABASE_URL` without requiring `psql`.

### Step 3: Start the Backend Server (Terminal 1)
```powershell
cd Backend
npm start
```
The API runs at `http://localhost:5000`. Verify with `GET http://localhost:5000/health`.

### Step 4: Start the React Demo Frontend (Terminal 2)
```powershell
cd FrontendDemo
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## 6. API Endpoints Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | No | Server health check |
| `POST` | `/api/auth/register` | No | Register a new user |
| `POST` | `/api/auth/login` | No | Authenticate and receive JWT |
| `POST` | `/api/receipts` | Bearer JWT | Create a receipt for the authenticated user |
| `GET` | `/api/receipts` | Bearer JWT | List all receipts owned by the authenticated user |
| `GET` | `/api/receipts/:receiptId` | Bearer JWT | Get a specific owned receipt |
| `PATCH` | `/api/receipts/:receiptId` | Bearer JWT | Update metadata of an owned receipt |
| `DELETE` | `/api/receipts/:receiptId` | Bearer JWT | Delete an owned receipt |

### Consistent JSON Response Format
- **Success**:
  ```json
  {
    "success": true,
    "message": "Receipt created successfully",
    "data": { ... }
  }
  ```
- **Error**:
  ```json
  {
    "success": false,
    "message": "Access denied: you do not have permission to access this receipt",
    "error": {
      "code": "ACCESS_DENIED"
    }
  }
  ```

---

## 7. How to Demonstrate API Testing Using `FrontendDemo`

With both `Backend` (port `5000`) and `FrontendDemo` (port `5173`) running, open `http://localhost:5173`. Every action updates the **API Response Inspector** at the bottom with the exact HTTP method, path, status code badge, and JSON response.

### Demo Walkthrough
1. **Verify Backend Connectivity**:
   - Check the top-right badge: it should display **`API: Online (port 5000)`**.
2. **Register a New User (`201` & `409`)**:
   - Click the **Register** tab, enter `USER-104`, `user104@novamart.example`, and `Password123!`, then submit -> Inspector shows **`HTTP 201`**.
   - Register the same email again -> Inspector shows **`HTTP 409`** (`EMAIL_ALREADY_EXISTS`).
3. **Login & Capture JWT (`200` & `401`)**:
   - Switch to **Login** (or click the **USER-101** quick-fill button) and click **Login & Get JWT** -> Inspector shows **`HTTP 200`** with the signed JWT, and **My Receipts** loads `USER-101`'s seeded receipts (`REC-1001`, `REC-1002`).
4. **Create, Inspect, Update & Delete Receipts (`201`, `200`, `409`)**:
   - Submit the **Create Receipt** form (e.g., `REC-2001`, `NovaMart`, `1499.50`, `INR`) -> **`HTTP 201`**.
   - Submit the exact same `receipt_reference` again -> **`HTTP 409`** (`DUPLICATE_RECEIPT_REFERENCE`).
   - Click **Inspect GET** on a card -> **`HTTP 200`**.
   - Click **Edit**, change the merchant or amount, and click **Save** -> **`HTTP 200`**.
   - Click **Delete** -> **`HTTP 200`**, and the receipt is removed from PostgreSQL.
5. **Demonstrate Input Validation & Anti-Spoofing (`400`)**:
   - In the **Ownership & Security Probe** panel, click **Test Spoofed user_id (400)** -> sends a `POST /api/receipts` payload containing `user_id` -> Inspector shows **`HTTP 400`** (`VALIDATION_ERROR`: `Unrecognized key: "user_id"`).
6. **Demonstrate Cross-User Ownership Denial (`403 ACCESS_DENIED`)**:
   - Click **Logout** in the header.
   - Click the **USER-102** quick-fill button and **Login & Get JWT**.
   - Notice **My Receipts** only shows `USER-102`'s receipt (`REC-1003`).
   - In **Ownership & Security Probe**, keep `USER-101`'s seeded receipt ID (`22222222-2222-4222-8222-222222222001`) and click **GET /:id**, **PATCH /:id**, or **DELETE /:id** -> Inspector shows **`HTTP 403`** (`ACCESS_DENIED`).

---

## 8. Automated Testing & Postman

### Automated Tests (Jest + Supertest)
Runs 20 integration tests (6 auth + 14 receipt/ownership tests) against `TEST_DATABASE_URL`:
```powershell
cd Backend
npm test
```

### Postman Collection
Import `Backend/postman/receipt-api.postman_collection.json` into Postman. The **Login** and **Create Receipt** requests automatically save `{{token}}` and `{{receiptId}}` into Postman variables for subsequent requests.

---

## 9. Deployment Guide (Hidden Backend URL)

`FrontendDemo` never embeds the backend URL in client-side JavaScript. All browser requests go to relative `/api/*` and `/health` paths on the frontend's own origin:
- **Local dev**: `FrontendDemo/vite.config.js` proxies `/api` and `/health` to `http://localhost:5000`.
- **Production (Vercel)**: `FrontendDemo/vercel.json` rewrites `/api/*` and `/health` to the server-side function `FrontendDemo/api/proxy.js`, which reads the secret `BACKEND_URL` environment variable on the server and forwards requests to your deployed backend. The browser never sees `BACKEND_URL`, and no CORS configuration is needed on the backend.

### 1. Deploy `Backend` (Render / Railway / Fly.io)
- **Root Directory**: `Backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `DATABASE_URL=<your Neon production connection string>`
  - `JWT_SECRET=<your 64-char secret>`
  - `JWT_EXPIRES_IN=24h`

### 2. Deploy `FrontendDemo` (Vercel)
- **Root Directory**: `FrontendDemo`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable** *(server-side only — do NOT prefix with `VITE_`)*:
  - `BACKEND_URL=https://<your-deployed-backend-domain>`



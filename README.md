# Receipt Metadata API

## 1. Project Overview

The **Receipt Metadata API** is a standalone, production-style RESTful backend service built with Node.js, Express, and PostgreSQL. It stores synthetic receipt references and associated metadata with JWT-based authentication and strict service-layer ownership enforcement.

All data, users, and merchants (such as **NovaMart**) are completely fictional and operate in a simulated environment with no external payment or company integrations.

## 2. Problem Statement

Multi-user backend APIs that manage financial or transactional metadata must guarantee that users can only view, modify, or delete their own records. Relying solely on client-supplied `user_id` values or checking only record existence creates Broken Object Level Authorization (BOLA / IDOR) vulnerabilities. This project demonstrates a clean, layered backend where ownership is derived exclusively from a verified JWT and enforced in the service layer.

## 3. Key Features

- **JWT Authentication**: User registration and login with `bcrypt` password hashing and signed JWTs.
- **Strict Ownership Enforcement**: Every receipt operation (`GET`, `PATCH`, `DELETE`) verifies ownership in `src/services/receipt.service.js` against the authenticated user ID from the JWT.
- **Input Validation**: Request bodies and UUID route parameters validated with `Zod`, rejecting unexpected or prohibited fields such as `user_id`.
- **PostgreSQL Persistence**: Parameterized SQL queries via `pg` connection pooling, supporting local PostgreSQL and cloud PostgreSQL (e.g., Neon).
- **Duplicate Prevention**: Unique `(user_id, receipt_reference)` constraint returning `409 Conflict` on duplicate receipt creation.
- **Centralized Error Handling**: Consistent JSON responses across validation, auth, database, and unexpected errors.
- **Automated Testing & Postman**: Jest + Supertest integration suite and an importable Postman collection.

## 4. Technology Stack

- **Runtime**: Node.js (CommonJS)
- **Framework**: Express.js
- **Database**: PostgreSQL (`pg` driver)
- **Authentication**: `jsonwebtoken` (JWT) & `bcrypt`
- **Validation**: `zod`
- **Configuration**: `dotenv`
- **Testing**: Jest + Supertest
- **API Client**: Postman

## 5. Architecture Explanation

The project follows a **modular monolithic architecture** with clear separation of concerns:

```text
Client -> Routes -> Middleware (Auth / Zod Validation) -> Controllers -> Services -> Repositories -> PostgreSQL
```

- **Routes (`src/routes/`)**: Define HTTP endpoints and attach middleware.
- **Middleware (`src/middleware/`)**: Handle JWT verification, Zod request validation, and centralized error formatting.
- **Controllers (`src/controllers/`)**: Extract validated inputs, invoke services, and format HTTP responses.
- **Services (`src/services/`)**: Implement business logic, password hashing, and strict ownership validation.
- **Repositories (`src/repositories/`)**: Execute parameterized SQL queries against PostgreSQL.

## 6. Directory Structure

```text
Receipt_metadata_api/
├── src/
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── receipt.controller.js
│   ├── services/
│   │   ├── auth.service.js
│   │   └── receipt.service.js
│   ├── repositories/
│   │   ├── user.repository.js
│   │   └── receipt.repository.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── receipt.routes.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── validate.middleware.js
│   │   └── error.middleware.js
│   ├── validators/
│   │   ├── auth.validator.js
│   │   └── receipt.validator.js
│   ├── utils/
│   │   ├── AppError.js
│   │   └── asyncHandler.js
│   ├── app.js
│   └── server.js
├── database/
│   ├── init.js
│   ├── schema.sql
│   └── seed.sql
├── tests/
│   ├── auth.test.js
│   ├── receipt.test.js
│   └── setup.js
├── postman/
│   └── receipt-api.postman_collection.json
├── docs/
│   └── implementation-notes.md
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## 7. Database Schema

### `users` Table
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `name` | `VARCHAR(255)` | `NOT NULL` |
| `email` | `VARCHAR(255)` | `NOT NULL UNIQUE` |
| `password_hash` | `TEXT` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `receipts` Table
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `receipt_reference` | `VARCHAR(100)` | `NOT NULL` |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` |
| `merchant` | `VARCHAR(255)` | `NOT NULL` |
| `amount` | `NUMERIC(12,2)` | `NOT NULL CHECK (amount > 0)` |
| `currency` | `VARCHAR(3)` | `NOT NULL CHECK (currency ~ '^[A-Z]{3}$')` |
| `purchase_date` | `DATE` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

**Constraints & Indexes**:
- `uq_receipts_user_reference`: `UNIQUE (user_id, receipt_reference)` prevents accidental duplicate receipt creation by the same user.
- `idx_receipts_user_id` & `idx_receipts_user_created_at`: Accelerate per-user receipt queries.

## 8. Installation Instructions

```bash
git clone <repository-url>
cd Receipt_metadata_api
npm install
```

## 9. Environment Configuration

Copy `.env.example` to `.env` and fill in your values:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
TEST_DATABASE_URL=postgresql://user:password@host/test_dbname?sslmode=require
JWT_SECRET=replace_with_a_secure_secret_at_least_16_chars
JWT_EXPIRES_IN=1h
```

> **Note**: The server validates required environment variables at startup and exits safely if `DATABASE_URL` (or `TEST_DATABASE_URL` in test mode) or `JWT_SECRET` is missing.

## 10. Database Setup and Seeding

Run the schema and synthetic seed scripts using the built-in Node initializer (works with Neon or any PostgreSQL instance without requiring `psql` locally):

```bash
npm run db:schema
npm run db:seed
```

Or run both together:

```bash
npm run db:init
```

### Synthetic Seed Credentials
All three seeded users share the password `Password123!` (stored as bcrypt hashes in `database/seed.sql`):
- **USER-101**: `user101@novamart.example` / `Password123!`
- **USER-102**: `user102@novamart.example` / `Password123!`
- **USER-103**: `user103@novamart.example` / `Password123!`

## 11. Running the Server

```bash
npm start
```

Verify health:
```bash
curl http://localhost:5000/health
```

## 12. API Endpoint Documentation

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | No | Service health check |
| `POST` | `/api/auth/register` | No | Register a new user |
| `POST` | `/api/auth/login` | No | Authenticate user and return JWT |
| `POST` | `/api/receipts` | Yes (Bearer) | Create a receipt for the authenticated user |
| `GET` | `/api/receipts` | Yes (Bearer) | List all receipts owned by the authenticated user |
| `GET` | `/api/receipts/:receiptId` | Yes (Bearer) | Retrieve a specific owned receipt |
| `PATCH` | `/api/receipts/:receiptId` | Yes (Bearer) | Update metadata of an owned receipt |
| `DELETE` | `/api/receipts/:receiptId` | Yes (Bearer) | Delete an owned receipt |

## 13. Request and Response Examples

### Register (`POST /api/auth/register`)
```json
{
  "name": "USER-101",
  "email": "user101@novamart.example",
  "password": "Password123!"
}
```
Response (`201 Created`):
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "11111111-1111-4111-8111-111111111101",
      "name": "USER-101",
      "email": "user101@novamart.example",
      "created_at": "2026-12-12T00:00:00.000Z"
    }
  }
}
```

### Create Receipt (`POST /api/receipts`)
```json
{
  "receipt_reference": "REC-1001",
  "merchant": "NovaMart",
  "amount": 2500,
  "currency": "INR",
  "purchase_date": "2026-12-10"
}
```
Response (`201 Created`):
```json
{
  "success": true,
  "message": "Receipt created successfully",
  "data": {
    "id": "22222222-2222-4222-8222-222222222001",
    "receipt_reference": "REC-1001",
    "user_id": "11111111-1111-4111-8111-111111111101",
    "merchant": "NovaMart",
    "amount": "2500.00",
    "currency": "INR",
    "purchase_date": "2026-12-10T00:00:00.000Z",
    "created_at": "2026-12-12T00:00:00.000Z",
    "updated_at": "2026-12-12T00:00:00.000Z"
  }
}
```

### Error Example (`404` / `403`)
```json
{
  "success": false,
  "message": "Receipt not found",
  "error": {
    "code": "RECEIPT_NOT_FOUND"
  }
}
```

## 14. Authentication Instructions

1. Call `POST /api/auth/register` or use a seeded user.
2. Call `POST /api/auth/login` to receive a JWT in `data.token`.
3. Include the header `Authorization: Bearer <token>` on all `/api/receipts` requests.

## 15. Postman Testing Instructions

1. Import `postman/receipt-api.postman_collection.json` into Postman.
2. Verify the collection variable `baseUrl` is set to `http://localhost:5000`.
3. Run **Authentication -> Login**; the test script automatically saves `token` to the Postman environment and collection variables.
4. Run **Receipt Management -> Create Receipt**; the test script automatically saves `receiptId` for subsequent `Get Receipt by ID`, `Update Receipt`, and `Delete Receipt` requests.

## 16. Automated Testing Instructions

Set `TEST_DATABASE_URL` in `.env` to an isolated PostgreSQL test database (never your production database), then run:

```bash
npm test
```

## 17. Known Limitations

- No refresh token rotation or token revocation blacklist (tokens remain valid until `JWT_EXPIRES_IN` expires).
- No pagination, filtering, or sorting query parameters on `GET /api/receipts`.
- No rate limiting middleware configured (recommended via reverse proxy or `express-rate-limit` for public deployments).


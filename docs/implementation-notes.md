# Implementation Notes

## 1. Architecture Selection

The project uses a **modular monolithic layered architecture**:

`Routes -> Middleware (Auth / Validation) -> Controllers -> Services -> Repositories -> PostgreSQL`

This separation was chosen because:
- **Controllers** stay thin and focus strictly on HTTP request/response mapping.
- **Services** encapsulate business rules (such as ownership verification, duplicate reference handling, and password hashing).
- **Repositories** isolate parameterized SQL queries so database logic never leaks into HTTP or business layers.
- **Validators & Middleware** enforce input contracts and centralized error formatting before requests reach controllers.

## 2. Ownership Validation

Ownership enforcement is the highest-priority business rule and is implemented in `src/services/receipt.service.js` via `verifyOwnership(receiptId, userId)`:

1. The repository fetches the receipt by `id`.
2. If no receipt exists, the service throws `404 RECEIPT_NOT_FOUND`.
3. If the receipt exists but `receipt.user_id !== userId` (where `userId` comes strictly from the verified JWT `sub` claim), the service throws `403 ACCESS_DENIED`.

### Policy for Nonexistent vs. Unauthorized Resources
- **404 (`RECEIPT_NOT_FOUND`)**: Returned when no record exists for the requested UUID.
- **403 (`ACCESS_DENIED`)**: Returned when the record exists, the caller is authenticated, but the caller does not own the receipt.

This makes authorization failures explicit in audit logs and automated tests while preventing unauthorized reads, updates, or deletions.

### Preventing Ownership Manipulation
- `createReceiptSchema` and `updateReceiptSchema` use Zod `.strict()`, which rejects any unexpected or prohibited fields such as `user_id` or `id`.
- `receipt.service.js` always sets `user_id` from `req.user.id` (extracted from the verified JWT).
- `receipt.repository.js` uses an explicit `ALLOWED_UPDATE_COLUMNS` allowlist for `PATCH` updates, making it impossible to alter `user_id` even at the persistence layer.

## 3. Authentication

- Passwords are hashed using `bcrypt` with 10 salt rounds (`SALT_ROUNDS = 10`). Plaintext passwords are never stored or returned in API responses.
- `POST /api/auth/login` verifies the email and password hash, then signs a JWT containing `sub` (user UUID) and `email` with `JWT_SECRET` and `JWT_EXPIRES_IN`.
- `src/middleware/auth.middleware.js` validates `Authorization: Bearer <token>`, distinguishes missing (`AUTH_TOKEN_MISSING`), expired (`AUTH_TOKEN_EXPIRED`), and malformed/invalid (`AUTH_TOKEN_INVALID`) tokens, and attaches `req.user = { id, email }`.

## 4. Database Persistence & Uniqueness Policy

- Uses `pg` connection pooling (`src/config/db.js`) with automatic SSL detection for cloud PostgreSQL providers such as Neon (`sslmode=require` or `neon.tech`).
- All SQL queries use parameterized placeholders (`$1`, `$2`, ...) to prevent SQL injection.
- **Receipt Reference Uniqueness Policy**: The `receipts` table enforces `CONSTRAINT uq_receipts_user_reference UNIQUE (user_id, receipt_reference)`.
  - If the same user submits a repeated `POST /api/receipts` with an existing `receipt_reference`, PostgreSQL raises unique violation `23505`, which the service translates to `409 Conflict` (`DUPLICATE_RECEIPT_REFERENCE`).
  - Scoping uniqueness to `(user_id, receipt_reference)` prevents accidental duplicate creation per user without leaking whether another user has used a given reference string.

## 5. Error Handling

Centralized error handling in `src/middleware/error.middleware.js` converts all operational (`AppError`), validation (`ZodError`), JSON parsing, and PostgreSQL driver errors into a consistent JSON envelope:

```json
{
  "success": false,
  "message": "Human-readable message",
  "error": {
    "code": "MACHINE_READABLE_CODE"
  }
}
```

Database connection strings, credentials, and stack traces are never returned to clients.


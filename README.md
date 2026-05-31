# Scalable Backend Architecture

The codebase follows a modular, feature-based architecture that promotes clear separation of concerns.

```text
src/
├── config/
├── middlewares/
├── models/
├── modules/
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.routes.ts
│   │   ├── auth.types.ts
│   │   ├── auth.utils.ts
│   │   └── auth.validation.ts
│   └── user/
├── utils/
├── types/
├── app.ts
└── server.ts
```

### Benefits

- Clear separation of concerns.
- Easier feature expansion.
- Better maintainability as the codebase grows.
- Reusable middleware and utilities.
- Reduced coupling between modules.
- Team-friendly organization for larger projects.

---

# Authentication System (Node.js + Express + MongoDB + JWT)

## Overview

This project implements a production-style authentication system using:

- Express
- TypeScript
- MongoDB + Mongoose
- JWT Access Tokens
- JWT Refresh Tokens
- HTTP-only Cookies
- Refresh Token Rotation
- Session Tracking
- Session Limits
- Centralized Error Handling

The goal is to provide secure authentication while keeping the codebase easy to understand and maintain.

---

## Architecture Flow

![Auth Flow](./architecture-flow.png)

### Request Lifecycle

1. Client sends request.
2. Controller executes inside `asyncHandler()`.
3. Success → response returned to client.
4. Error thrown → `next(error)`.
5. Global `errorHandler` classifies the error.
6. Proper HTTP response is returned.

### Why use `asyncHandler`?

Without it, every controller needs:

```ts
try {
   ...
} catch(err) {
   next(err);
}
```

With `asyncHandler`, controllers only focus on business logic and can simply:

```ts
throw new AppError(400, "Validation failed");
```

---

## Authentication Strategy

### Access Token

Short-lived JWT.

Purpose:
- Authenticate API requests.
- Sent in Authorization header.
- Contains user identity.

Example:

```http
Authorization: Bearer <access-token>
```

Why short-lived?

If stolen, attacker only gets temporary access.

---

### Refresh Token

Long-lived JWT stored in:

```http
HttpOnly Cookie
```

Purpose:

- Generate new access tokens.
- Keep user logged in.
- Never exposed to JavaScript.

Why cookie?

Protects against token theft through XSS.

---

## Registration Flow

### POST /api/auth/register

1. Validate request body with Zod.
2. Check if username/email already exists.
3. Hash password using bcrypt.
4. Create user.
5. Generate access token.
6. Generate refresh token.
7. Create session record and store hashed refresh token in DB.
8. Store refresh token cookie.
9. Return access token.

Result:

User is registered and immediately signed in.

---

## Login Flow

### POST /api/auth/login

1. Validate request.
2. Find user.
3. Compare password hash.
4. Enforce session cap.
5. Generate access token.
6. Generate refresh token.
7. Store hashed refresh token in DB.
8. Send refresh cookie.
9. Return access token.

### Why store hashed refresh tokens?

Never store raw tokens.

Just like passwords:

```text
Token -> SHA256 -> Database
```

If database leaks, refresh tokens remain protected.

---

## Session Management

Each login creates a session document.

Stored data:

- userId
- refreshTokenHash
- IP
- User-Agent
- revoked flag
- expiresAt

### Why track sessions?

Allows:

- logout from one device
- logout from all devices
- token rotation
- replay attack detection
- session limits

### Automatic Session Cleanup

Sessions contain an `expiresAt` field configured with a MongoDB TTL index.

Benefits:

- Expired sessions are automatically removed.
- No background cleanup jobs required.
- Prevents unbounded growth of the sessions collection.

---

## Session Cap

Implemented through:

```ts
enforceSessionCap(userId)
```

Behavior:

- Fetch active sessions.
- Sort oldest first.
- If maximum limit reached:
  - remove oldest session
  - allow new login

Why?

Prevents unlimited active sessions.

---

## Refresh Token Rotation

### POST /api/auth/refresh-token

When access token expires:

1. Browser sends refresh cookie.
2. JWT signature verified.
3. Refresh token hashed.
4. Matching session searched.
5. New access token generated.
6. New refresh token generated.
7. Session hash atomically replaced.
8. New cookie returned.

This is called:

**Refresh Token Rotation**

---

## Replay Attack Protection

Imagine:

- User has refresh token A.
- Refresh request rotates A → B.
- Attacker tries using old token A.

Database lookup fails because A no longer exists.

System assumes possible theft.

Action:

```ts
updateMany(...)
```

All sessions revoked.

User must log in again.

Why?

Impossible to reliably distinguish:

- attacker replay
- legitimate race condition

Safer to revoke everything.

---

## Logout

### POST /api/auth/logout

1. Find session using refresh token hash.
2. Mark session revoked.
3. Clear cookie.
4. Return success.

Only current device is logged out.

---

## Logout All

### POST /api/auth/logout-all

1. Verify refresh token.
2. Find all user sessions.
3. Mark all revoked.
4. Clear cookie.

Result:

All devices are logged out.

---

## Route Protection

Protected routes use:

```ts
UserAuthMiddleware
```

Flow:

1. Read Authorization header.
2. Verify access token.
3. Load user from database.
4. Attach user to request.
5. Continue request.

If verification fails:

```ts
throw new AppError(401, "Unauthorized Access");
```

---

## Validation

Validation uses Zod.

Example:

```ts
registerSchema.safeParse(req.body)
```

Benefits:

- Type safety
- Input validation
- Consistent errors

---

## Error Handling

Custom error:

```ts
new AppError(
    400,
    "Validation failed",
    details
)
```

Contains:

- statusCode
- message
- details
- isOperational

### Operational Errors

Expected errors:

- invalid credentials
- validation failure
- unauthorized access
- duplicate resource

Returned directly to users.

### Unknown Errors

Unexpected bugs:

- coding mistakes
- infrastructure failures

Response:

```json
{
  "success": false,
  "message": "Internal server error."
}
```

Prevents leaking implementation details.

---

## Database Design

### users

```text
_id
username
email
passwordHash
createdAt
updatedAt
```

### sessions

```text
_id
userId
refreshTokenHash
ip
userAgent
revoked
expiresAt
createdAt
updatedAt
```

---

## Security Features

### Password Hashing

```ts
bcrypt.hash()
```

Passwords are never stored in plaintext.

### HTTP-only Cookies

JavaScript cannot read refresh tokens.

### Token Rotation

Every refresh generates a new refresh token.

### Replay Detection

Old refresh tokens immediately become invalid.

### Session Revocation

Supports single-device and multi-device logout.

### Session Limits

Prevents unlimited concurrent logins.

### Centralized Errors

Consistent and secure API responses.

---

## Key Takeaway

This project demonstrates a production-ready authentication system built with security, scalability, and maintainability in mind.

### Highlights

- Feature-based scalable backend architecture.
- JWT Access Token authentication.
- Refresh Tokens stored in secure HTTP-only cookies.
- Refresh Token Rotation.
- Refresh Token Replay Attack Detection.
- Session Tracking and Session Limits.
- Single-device and multi-device logout.
- Centralized Error Handling.
- Strong request validation with Zod.
- Type-safe development using TypeScript.

The result is a secure, scalable, and maintainable authentication foundation suitable for real-world applications.
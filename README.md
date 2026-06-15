# Adith Massage Parlour

A premium, high-performance, enterprise-grade Node.js/Express application featuring a stunning responsive frontend, layered architecture, JWT authentication with One-Time Password (OTP) MFA, structured logging with correlation IDs, and a SQLite database powered by Prisma ORM.

---

## 🌟 Key Features

- **Layered Architecture**: Strict separation of concerns (Controllers, Services, Repositories via Prisma, and Middlewares).
- **Premium Design System**: Stunning dark mode landing page and client dashboard using custom HSL colors, smooth CSS micro-animations, Inter & Outfit typography, and glassmorphic components.
- **Robust Multi-Step Auth**:
  1. Signup/Login with standard email and password.
  2. Temporary session authentication using secure 6-digit OTP codes.
  3. Short-lived Access Token & Rotating Refresh Token cookies for maximum session security.
- **Structured JSON Logging**: Standardized JSON logs via **Winston** matching request tracking with UUID Correlation IDs (`x-correlation-id`).
- **Global Error Handling**: Centralized middleware mapping runtime errors into uniform API JSON envelopes.
- **Input Validation**: Zero-trust client boundary protection checking body parameters, queries, and headers via **Zod schemas**.
- **Security Protocols**: Integration of **Helmet** CSP protections, **CORS** restrictions, and rate-limiting request thresholds.

---

## 🛠️ Technology Stack

- **Runtime**: Node.js (v20+ LTS recommended)
- **Language**: TypeScript (strict-mode compiler rules)
- **Framework**: Express.js
- **Database**: SQLite
- **ORM**: Prisma Client v5.x
- **Testing**: Jest & Supertest
- **Validation**: Zod

---

## 📁 Folder Structure

```
├── prisma/
│   ├── schema.prisma       # SQLite Schema & Models
│   └── dev.db              # Database file (generated)
├── src/
│   ├── config/
│   │   ├── db.ts           # Prisma client initializer
│   │   └── logger.ts       # Winston logger setup
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── booking.controller.ts
│   │   └── session.controller.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts        # JWT and role validation
│   │   ├── correlationId.middleware.ts # Request correlation tracker
│   │   ├── error.middleware.ts       # Centralized error mapping
│   │   └── validation.middleware.ts  # Zod validation runner
│   ├── public/             # Premium Frontend Web Client
│   │   ├── app.js
│   │   ├── index.html
│   │   └── styles.css
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── booking.routes.ts
│   │   └── session.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── booking.service.ts
│   │   └── session.service.ts
│   ├── utils/
│   │   ├── errors.ts       # Custom AppError definitions
│   │   ├── response.ts     # Success envelop response helpers
│   │   └── schemas.ts      # Input validation definitions
│   ├── app.ts              # App configurations
│   └── server.ts           # Entry bootstrap
├── tests/
│   └── api.test.ts         # Jest integration tests
├── jest.config.js          # Jest configurations
├── tsconfig.json           # Compiler rules
└── eslint.config.js        # ESLint flat config
```

---

## 🚀 Getting Started

### 1. Prerequisites
Verify you have Node.js and npm installed:
```bash
node -v
npm -v
```

### 2. Configure Environment Variables
Copy or create a `.env` file in the root directory:
```env
PORT=3000
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-access-secret-code"
JWT_REFRESH_SECRET="your-refresh-secret-code"
NODE_ENV="development"
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Deploy Database & Seed Data
Generate Prisma Client and push tables to SQLite database:
```bash
npx prisma generate
npx prisma db push
```
*Note: Default sessions (e.g. Kundi sessions, Verbal session, Happy ending) are automatically seeded by the server upon startup if the database is empty.*

### 5. Start Application

#### Development Server (with hot reloading):
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

#### Production Build:
```bash
npm run build
npm start
```

---

## 🧪 Testing

Run integration tests using Jest:
```bash
npm run test
```

---

## 🔒 Authentication Flow & OTP Testing

Because SMTP is simulated for local testing, **all OTP codes are printed to the server console log**.
1. To register a user, submit details in the frontend form or send a POST request.
2. Observe the console output:
   `INFO: [REGISTRATION OTP] User registered: test@domain.com. OTP is: 123456`
3. Enter the 6-digit OTP code to verify and access your account!
4. The same flow is applied during logins.

---

## 📡 API Reference Documentation

All successful responses return a uniform envelope structure:
```json
{
  "success": true,
  "meta": {
    "timestamp": "2026-06-09T14:40:00.000Z",
    "version": "v1"
  },
  "data": { ... }
}
```

All error responses return:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "User friendly message",
    "details": []
  }
}
```

### Authentication Endpoints

#### `POST /api/auth/register`
Creates a new account (inactive status).
- **Body**: `{ "email": "user@domain.com", "password": "securepwd", "name": "User Name" }`
- **Response**: `{ "requiresVerification": true, "email": "user@domain.com" }`

#### `POST /api/auth/verify-registration`
Submits registration OTP code and activates the account. Sets access/refresh token cookies.
- **Body**: `{ "email": "user@domain.com", "code": "123456" }`

#### `POST /api/auth/login`
Validates credentials and requests security login OTP code.
- **Body**: `{ "email": "user@domain.com", "password": "securepwd" }`
- **Response**: `{ "requiresOtp": true, "email": "user@domain.com" }`

#### `POST /api/auth/verify-otp`
Submits login OTP code. Sets access/refresh token cookies on success.
- **Body**: `{ "email": "user@domain.com", "code": "123456" }`

#### `POST /api/auth/refresh`
Rotates the Refresh Token and issues a new short-lived Access Token.
- **Body**: `{ "refreshToken": "..." }` (or via HTTP-only Cookie)

#### `POST /api/auth/logout`
Revokes active refresh tokens and deletes authentication cookies.

#### `GET /api/auth/me`
Gets current logged in user details. Requires active JWT.

---

### Sessions Endpoints

#### `GET /api/sessions`
Fetches a list of all available massage sessions.

#### `GET /api/sessions/:id`
Fetches details of a specific massage session.

---

### Bookings Endpoints (Requires Auth)

#### `GET /api/bookings`
Lists bookings for the authenticated user.

#### `POST /api/bookings`
Schedules an appointment.
- **Body**: `{ "sessionId": "UUID", "bookingTime": "ISO_DATETIME" }`

#### `PATCH /api/bookings/:id/cancel`
Cancels an appointment.

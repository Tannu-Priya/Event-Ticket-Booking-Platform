# EVENTRA — 3D Event Ticket Booking Platform (TDD Kata)

A full-stack, futuristic 3D Event Ticket Booking System built using **Test-Driven Development (Red → Green → Refactor)** with **Node.js, Express, TypeScript, SQLite (`better-sqlite3`), React, Tailwind CSS, Three.js / React Three Fiber, Framer Motion, and GSAP**.

---

## Key Features

- **Authentication & Role-Based Access Control (JWT + bcrypt)**
  - Register and log in with hashed passwords and signed JWT tokens.
  - Supports `user` and `admin` roles; public registration strictly creates `user` accounts to prevent privilege escalation.
- **Events Discovery & Multi-Criteria Search**
  - Chronological listing of upcoming events showing event code, name, venue, category, date & time, ticket price, and live available seats.
  - Filter by keyword (`name` / `eventCode`), `venue`, `category`, date range (`startDate`–`endDate`), and price range (`minPrice`–`maxPrice`).
- **Transactional Ticket Booking & Cancellation**
  - Atomic SQLite transactions ensure seat availability never goes out of sync.
  - Prevents overbooking, non-integer/invalid ticket counts, and booking past events.
  - Snapshots `totalPrice` at the time of booking (`ticketPrice * tickets`).
  - Users can view their booking history (`My Bookings`) and cancel confirmed bookings before the event starts, restoring seats automatically.
  - Enforces strict ownership: users cannot cancel someone else's booking, and bookings cannot be cancelled twice.
- **Admin Event Management**
  - Create, update, and delete events with unique `eventCode` enforcement.
  - Top up seat capacities (`POST /api/events/:id/add-seats`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js, Express 4, TypeScript |
| Database | SQLite (file-based via `better-sqlite3` with WAL mode & foreign keys) |
| Auth | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` |
| Backend Testing | Jest, Supertest, `ts-jest` |
| Frontend | React 18, Vite, React Router, Tailwind CSS, Three.js, React Three Fiber, Framer Motion, GSAP, Lucide Icons |
| Frontend Testing | Vitest, React Testing Library, `@testing-library/user-event` |

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/          # SQLite schema, JWT config, startup seed
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── errors/          # Typed domain HTTP error hierarchy
│   │   ├── middleware/      # JWT authentication, admin guard, error handler
│   │   ├── repositories/    # SQLite data access layer
│   │   ├── routes/          # Express route wiring
│   │   ├── services/        # Business rules & transactions
│   │   └── utils/           # Shared validation helpers
│   └── tests/               # Jest + Supertest integration tests
├── frontend/
│   └── src/
│       ├── __tests__/       # Vitest + React Testing Library tests
│       ├── components/      # Navbar, EventCard, BookingModal
│       ├── context/         # AuthContext (JWT session persistence)
│       ├── pages/           # Login, Register, Events, MyBookings, AdminDashboard
│       └── services/        # Typed fetch API client
├── prompts/                 # Complete exported AI conversation history
├── screenshots/             # Screenshots of the running application
├── TEST_REPORT.md           # Detailed test execution & coverage report
└── README.md
```

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js** v18+ (tested with v22.20.0)
- **npm** v9+

### 1. Backend Setup
```bash
cd backend
npm install
```

Optionally create a `.env` file in `backend/` (see `backend/.env.example`):
```env
PORT=5000
JWT_SECRET=change-this-to-a-secure-random-secret
DB_PATH=./data/events.db
```

Start the backend server (automatically initializes SQLite schema and seeds demo accounts + sample upcoming events if empty):
```bash
npm run dev
```
The API will be available at `http://localhost:5000`.

### 2. Frontend Setup
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
The React SPA will be available at `http://localhost:5173` (or next available port, proxying `/api` requests to `http://localhost:5000`).

### Demo Credentials (Auto-seeded)
| Role | Email | Password |
| --- | --- | --- |
| **User** | `user@eventhub.com` | `User@123` |
| **Admin** | `admin@eventhub.com` | `Admin@123` |

*(Quick-fill buttons for both demo accounts are also available on the Login page.)*

---

## Running Tests

### Backend Tests & Coverage
```bash
cd backend
npm test
npm run test:coverage
```

### Frontend Tests & Build
```bash
cd frontend
npm test
npm run build
```

See [TEST_REPORT.md](./TEST_REPORT.md) for full test results and coverage metrics.

---

## API Endpoints Summary

### Authentication
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`)
- `POST /api/auth/login` — Authenticate and receive JWT token

### Events (JWT Protected)
- `GET /api/events` — List upcoming events chronologically (`?includePast=true` supported for admins)
- `GET /api/events/search` — Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `q`
- `POST /api/events` — Create event *(Admin only)*
- `PUT /api/events/:id` — Update event details *(Admin only)*
- `DELETE /api/events/:id` — Delete event *(Admin only)*

### Bookings & Seats (JWT Protected)
- `POST /api/events/:id/book` — Book tickets (`{ "tickets": number }`)
- `POST /api/events/:id/add-seats` — Add seats (`{ "seats": number }`) *(Admin only)*
- `GET /api/bookings/me` — Get logged-in user's bookings
- `POST /api/bookings/:id/cancel` — Cancel booking (owner only, before event starts)

---

## Screenshots

### 3D Hero Landing Page (EVENTRA)
![EVENTRA 3D Hero Landing Page](./screenshots/hero-landing.png)

### Login Page
![Login Page](./screenshots/login.png)

### Upcoming Events Dashboard & Search Filters
![Events Dashboard](./screenshots/events-dashboard.png)

### My Bookings (Confirmed & Cancelled)
![My Bookings](./screenshots/my-bookings.png)

### Admin Event Management Dashboard
![Admin Dashboard](./screenshots/admin-dashboard.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google Gemini)** — AI coding assistant used inside the workspace for architecture design, TDD Red-Green-Refactor test & feature authoring, refactoring, and end-to-end browser verification.
- **ChatGPT** — Used initially to review the assessment PDF requirements and break down the step-by-step development checklist.

### How I Used AI
1. **Project Planning & Schema Design**: Discussed technology choices (Node.js + Express + TypeScript + file-based `better-sqlite3` + React + Tailwind) and designed the relational schema (`users`, `events`, `bookings`) along with SOLID-aligned separation into repositories, services, controllers, and routes.
2. **Test-Driven Development (Red → Green → Refactor)**:
   - Generated failing Supertest integration tests first for Auth, Events, and Bookings (`Red` commits), verified the failures with Jest, implemented the minimal passing code (`Green` commits), and extracted shared helpers like `getJwtSecret` and `parsePositiveId` (`Refactor` commits).
   - Generated React Testing Library component & page tests in `EventHub.test.tsx` before implementing the UI components.
3. **End-to-End Verification & UI Polish**: Used Antigravity's browser verification agent to test every user & admin workflow live, catching and fixing a responsive navbar overflow issue at ~651px width and missing visible labels on the date range filter inputs.

### Reflection on AI Impact
Using AI accelerated boilerplate setup and helped surface edge cases early—such as snapshotting `ticketPrice` on bookings so later admin price updates do not mutate historical totals, enforcing SQLite transactions around seat adjustments, and guarding public registration against role escalation. Following strict Red-Green-Refactor cycles ensured I verified every AI-generated test and implementation against actual failing and passing runs before committing.

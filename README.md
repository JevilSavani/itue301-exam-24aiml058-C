# MediSlot Clinic Appointment Booking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set B)  
**Roll Number:** 24AIML058 | **Batch:** C  
**Repository:** `itue301-exam-24aiml058-C`

## Project Structure

- `/backend` — Express.js + Mongoose REST API, JWT auth, caching, and EventEmitter reminders
- `/frontend` — React (Vite) single-page application
- `.env.example` — Environment variable template (never commit real `.env` files)
- `README.md` — Setup steps, architecture notes, and measured performance evidence

## MongoDB Atlas Setup

1. Create a free M0 cluster in MongoDB Atlas and create a database user with read/write access.
2. Under **Network Access**, add your IP address (or `0.0.0.0/0` for exam testing).
3. Copy the connection string into `backend/.env` as `MONGO_URI` pointing to the `medislot` database.
4. Seed initial doctors from `/backend`:
   ```bash
   npm run seed
   ```

## How to Run

### Backend
```bash
cd backend
npm install
npm start
```
(Or `node server.js` — runs on `PORT` from `backend/.env`, default `5000`.)

### Frontend
1. Create `frontend/.env` with:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## API Endpoints (`/api/v1`)

- `POST /api/v1/auth/register` — Public patient registration
- `POST /api/v1/auth/login` — Public login returning a 1h JWT
- `GET /api/v1/doctors` — Public list of doctors (cached 60s with `X-Cache: MISS/HIT`)
- `PATCH /api/v1/doctors/:id` — Doctor-only toggle for `isAvailable` (invalidates cache)
- `POST /api/v1/appointments` — Patient-only booking (server-computed fee, 409 clash check, async reminder event)
- `GET /api/v1/appointments/my` — Patient-only list of own appointments
- `GET /api/v1/appointments/doctor` — Doctor-only list of appointments matching the logged-in doctor's name (`patientId` populated with `name` and `phone` only, sorted by `date` and `timeSlot`)
- `PATCH /api/v1/appointments/:id/cancel` — Owner-only cancellation when `booked`
- `PATCH /api/v1/appointments/:id/status` — Doctor-only forward-only status progression (`booked` → `checked-in` → `in-consultation` → `completed`)

## Richardson Maturity Model (Task 3)

**Level Reached: Level 2 (HTTP Verbs + Resource URIs + Status Codes)**  
Our API organizes operations around resource-based URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) using distinct HTTP methods (`GET`, `POST`, `PATCH`) instead of a single RPC endpoint. It also uses standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) to signal outcomes, stopping short of Level 3 because responses do not embed HATEOAS hypermedia links.

## Lazy Loading Bundle Size Comparison (Task 2)

| Build Stage | Main JS Bundle | Gzip Size | Separate `DoctorPanel` Chunk |
| --- | --- | --- | --- |
| Before `React.lazy` | `dist/assets/index-Dp2JruS9.js` — `274.59 kB` | `86.74 kB` | None |
| After `React.lazy` | `dist/assets/index-Deyl6AfX.js` — `276.77 kB` | `87.62 kB` | `dist/assets/DoctorPanel-DuJX9Ggk.js` — `2.83 kB` (`1.25 kB` gzip) |

## Cache Response-Time Evidence (Task 5)

| Run | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | *Pending Postman run* | *Pending Postman run* |
| 2 | *Pending Postman run* | *Pending Postman run* |
| 3 | *Pending Postman run* | *Pending Postman run* |
| **Average** | *Pending* | *Pending* |

*(Will be filled with measured Postman response times in Step 6f.)*

## Scaling Analysis (Task 5)

When running 3 backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent across nodes (invalidating `doctors:all` on one instance leaves stale data on the other two) and should be replaced with a shared external cache like **Redis**. Similarly, the in-process `EventEmitter` only notifies listeners within the emitting instance and loses pending 2-second reminders on crash, so it should be replaced with a durable external message queue such as **BullMQ (Redis)** or **RabbitMQ**. For concurrent bookings of the same slot hitting two instances simultaneously, `findOne` followed by `create` suffers from a race condition; adding a MongoDB **partial unique compound index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`status: { $ne: 'cancelled' }`) enforces atomicity at the database layer. Moving cache, job queues, and concurrency guards out of local process memory into shared infrastructure makes each Express instance truly **stateless**, allowing horizontal scaling behind a load balancer.

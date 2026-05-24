# Full-Stack Engineering Exercise: Submission

A small full-stack application. An authenticated operator submits jobs against
physical assets, the backend drives each job through a state machine
(PENDING -> RUNNING -> COMPLETED or FAILED) on its own timer, and the frontend
re-renders live via Socket.IO.

- Backend: Node.js + TypeScript (strict mode), Express, socket.io v4. Port 8000.
- Frontend: Next.js 14 (App Router) + React 18 + TypeScript (strict mode), socket.io-client v4. Port 3000.
- Persistence: in-memory (seed users and assets loaded from `data/seed.json`).
- Container orchestration: `docker-compose.yml` at the project root.

Note on stack choice: the exercise PDF lists Python 3.10+ as the required
backend stack, but the email accompanying the assignment explicitly allows
Node.js as a fallback. This submission uses Node.js.

## How to run

```bash
# 1. Build images (Docker required)
make setup

# 2. Boot the app. Backend on :8000, frontend on :3000
make run

# 3. Run the shipped Playwright harness against the running app (19 scenarios)
make test

# 4. Stop everything
make stop
```

`make test` is equivalent to:

```bash
cd harness && npm install && npx playwright install --with-deps chromium && npx playwright test
```

Sanity-check the running stack:

```bash
curl http://localhost:8000/health
open http://localhost:3000        # macOS
```

### Own tests

The project ships with two unit-test suites in addition to the Playwright
harness:

```bash
# Backend (vitest): validation + auth middleware + state machine
cd backend && npm install && npm test

# Frontend (vitest + @testing-library/react): JobRow component
cd frontend && npm install && npm test
```

## Architecture

```
fs-exercise-bundle/
  backend/                  Node.js + Express + socket.io
    src/
      server.ts             bootstrap (http, express, socket.io)
      config.ts             env-driven config (port, seed path, transition timers)
      seed.ts               loads data/seed.json + token/user/asset indexes
      auth.ts               Bearer-token middleware that sets req.userId
      store.ts              in-memory job store + per-user newest-first index
      stateMachine.ts       timer-driven PENDING -> RUNNING -> COMPLETED|FAILED
      validation.ts         ISO-8601 + business-rule validation, 400 vs 422
      routes/
        health.ts           GET /health
        jobs.ts             GET/POST /api/jobs, GET /api/jobs/:id
      socket.ts             Socket.IO server, per-user room scoping
      logger.ts             single-line JSON logger
    tests/                  validation, auth, state machine
  frontend/                 Next.js App Router
    app/
      layout.tsx
      login/page.tsx        /login
      page.tsx              / (dashboard)
    components/             CreateJobForm, JobList, JobRow, LogoutButton
    hooks/                  useAuth, useJobsSocket
    lib/                    api (fetch wrapper), storage (token), types
    __tests__/              JobRow component test
```

The backend keeps a strict separation of concerns: routing and middleware
(`server.ts`, `routes/`), validation (`validation.ts`), persistence
(`store.ts`), state machine (`stateMachine.ts`), and transport-layer auth
(`auth.ts`, `socket.ts`). The state machine receives an `emit` callback rather
than a socket.io reference, which keeps it pure and testable with
`vi.useFakeTimers()`.

The frontend dashboard is a single client component that composes three
self-contained sub-components and two hooks. `useAuth` reads the token from
`localStorage` and redirects to `/login` when missing. `useJobsSocket` connects
to the backend's Socket.IO server with the token in the handshake query and
forwards `job_update` events to a callback held in a ref, so re-renders of the
parent do not reconnect the socket.

## State-machine implementation

Transitions are driven by `setTimeout` calls scheduled when a job is created
via `POST /api/jobs`:

1. The handler validates the request, persists the job in `PENDING`, returns
   `201`, and calls `runner.schedule(job)`.
2. `runner.schedule` arms a timer for `TRANSITION_TO_RUNNING_SECONDS` (default
   1s). When it fires, the runner re-reads the job from the store (to guard
   against any later changes), flips it to `RUNNING`, emits a `job_update` to
   the owner's room, and arms a second timer.
3. The second timer fires `TRANSITION_TO_TERMINAL_SECONDS` (default 1s) later
   and transitions the job to `COMPLETED`, or to `FAILED` with
   `error_message = "Simulated failure (asset-fault)"` when `asset_id` is
   `asset-fault`, and emits the corresponding `job_update`.

Terminal states (`COMPLETED`, `FAILED`) never transition further. The runner
guards against double-firing by re-checking the current state before mutating.

On restart: the store is in-memory, so a restart loses all jobs. In-flight
jobs at restart time would never reach a terminal state. The harness assumes a
single fresh boot and does not test for restart resilience, so this is
acceptable per the spec.

## Authentication strategy

- Static Bearer tokens are loaded from `data/seed.json` at boot and indexed by
  token-string for O(1) lookups in both the HTTP middleware (`auth.ts`) and the
  Socket.IO middleware (`socket.ts`).
- HTTP: `requireAuth` parses `Authorization: Bearer <token>`, maps it to a
  `user_id`, and stores it on `req.userId`. Any failure returns
  `401 {"error": "..."}`. Cross-user reads return `404` to avoid leaking
  existence.
- Socket.IO: the client connects with `?token=<bearer>` in the handshake query
  (`/socket.io/?token=...`). The server's `io.use` middleware validates the
  token, rejects the connection otherwise, joins the socket to a per-user room
  (`user:<user_id>`), and emits state-machine events with `io.to(room)`.
- Client-side storage: the token is kept in `localStorage` under
  `fs_exercise_token`. It is attached as `Authorization: Bearer` to every HTTP
  request from the API client and as a query parameter on the Socket.IO
  handshake. Any `401` response clears the token and redirects to `/login`.

## Trade-offs

What I cut to fit the time budget (and why it's safe):

- In-memory store. A single Node process holds all jobs in a `Map`. Restart
  loses state; multi-instance scaling is impossible. Trivially upgradable to
  SQLite + a sequence of state-mutating SQL statements: the `JobStore`
  interface is the only thing that needs to change.
- No idempotency keys, no overlap detection, no per-user job cap. The spec
  explicitly disclaims these.
- No optimistic UI. Rows are only inserted after the `201` response, matching
  the harness's assumption.
- No accessibility audit, no theming. Sane semantic HTML; visual polish is out
  of scope per the spec.
- Socket auth via query string. Spec-mandated, but query strings can leak via
  logs or referer headers. In production I would switch to a one-shot ticket
  exchanged via an authenticated POST.

What I would build next:

- Swap the in-memory store for SQLite (or Postgres) with a small repository
  abstraction; reuse `JobStore` as the interface.
- Move scheduled transitions to a small queue (BullMQ / Redis) so they survive
  restarts and can be retried.
- Add request-id propagation through the JSON logger (currently each line is
  independent).
- Pagination on `GET /api/jobs` once the per-user list grows.
- A `useSocket` reconnect-with-backoff test. socket.io-client already retries,
  but verifying it explicitly is cheap insurance.

## Required `data-testid` reference

Every testid mandated by section 5.4 of the spec is wired up:

| testid                 | location                                        |
| ---------------------- | ----------------------------------------------- |
| `login-token-input`    | `app/login/page.tsx`                            |
| `login-submit`         | `app/login/page.tsx`                            |
| `login-error`          | `app/login/page.tsx` (conditional)              |
| `logout-button`        | `components/LogoutButton.tsx`                   |
| `create-job-asset`     | `components/CreateJobForm.tsx`                  |
| `create-job-operation` | `components/CreateJobForm.tsx`                  |
| `create-job-start`     | `components/CreateJobForm.tsx`                  |
| `create-job-end`       | `components/CreateJobForm.tsx`                  |
| `create-job-submit`    | `components/CreateJobForm.tsx`                  |
| `create-job-error`     | `components/CreateJobForm.tsx`                  |
| `job-list`             | `components/JobList.tsx`                        |
| `job-row`              | `components/JobRow.tsx` (carries `data-job-id`) |
| `job-state`            | `components/JobRow.tsx`                         |
| `job-error`            | `components/JobRow.tsx`                         |

## Environment variables

| Variable                          | Default                 | Owner    | Purpose                                                |
| --------------------------------- | ----------------------- | -------- | ------------------------------------------------------ |
| `PORT`                            | `8000`                  | backend  | HTTP and Socket.IO port                                |
| `SEED_PATH`                       | `../data/seed.json`     | backend  | Absolute path to `seed.json`                           |
| `CORS_ORIGIN`                     | `http://localhost:3000` | backend  | Allowed origin for CORS and the Socket.IO handshake    |
| `TRANSITION_TO_RUNNING_SECONDS`   | `1.0`                   | backend  | PENDING to RUNNING delay                               |
| `TRANSITION_TO_TERMINAL_SECONDS`  | `1.0`                   | backend  | RUNNING to COMPLETED or FAILED delay                   |
| `NEXT_PUBLIC_BACKEND_URL`         | `http://localhost:8000` | frontend | Backend base URL (build arg, baked at `next build`)    |

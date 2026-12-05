# TaskFlow

TaskFlow is a full-stack project and task management application built end-to-end with TypeScript. It supports JWT authentication with refresh-token rotation, project membership, role-aware task management, due-date range filtering, task file attachments, status history tracking, task comments, and a workspace dashboard backed by Express, MongoDB, and React.

## Local Setup (Windows / Fresh Clone)

### Prerequisites

- **Node.js** `20.19+` or `22.12+` (includes `npm`)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection URI

### 1. Install Dependencies

Both `server/` and `client/` manage their own dependencies with committed `package-lock.json` files. From the repository root in PowerShell:

```powershell
cd server
npm install
cd ..\client
npm install
cd ..
```

### 2. Configure Environment Variables

Copy each `.env.example` file to `.env` inside its own directory:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Edit **`server/.env`** (validated at startup by Zod in `server/src/config/env.ts`; `MONGO_URI`, `JWT_SECRET`, and `JWT_REFRESH_SECRET` are required):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=<replace-with-a-strong-random-secret-at-least-32-chars>
JWT_REFRESH_SECRET=<replace-with-a-different-strong-random-secret-at-least-32-chars>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Port for the Express API server |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` (sets `Secure` + `SameSite=None` on refresh cookies in `production`, `SameSite=Lax` otherwise) |
| `MONGO_URI` | Yes | — | Local MongoDB URI (`mongodb://127.0.0.1:27017/taskflow`) or MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | — | Secret used to sign short-lived access tokens |
| `JWT_REFRESH_SECRET` | Yes | — | Distinct secret used to sign refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Refresh token lifetime |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed frontend origin for credentialed CORS requests |

You can generate strong random secrets for `JWT_SECRET` and `JWT_REFRESH_SECRET` in PowerShell with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Review **`client/.env`**:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

If you change `PORT` in `server/.env`, update `VITE_API_BASE_URL` in `client/.env` to match.

### 3. Run Backend and Frontend (Two Terminals)

Open two PowerShell terminals at the repository root:

**Terminal 1 — Backend API (`http://localhost:5000`)**

```powershell
cd server
npm run dev
```

Verify readiness at `http://localhost:5000/api/health` (returns `{ "success": true, "data": { "status": "ready" } }` when connected to MongoDB).

**Terminal 2 — Frontend App (`http://localhost:5173`)**

```powershell
cd client
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite is configured with `strictPort: true` on port `5173` (matching `CLIENT_URL` for CORS). Register a user account to begin—creating a second account lets you test member invitations, task assignment, file attachment permissions, and access boundaries.

### Build & Production Commands

From the repository root in PowerShell, build both packages first:

```powershell
# Backend (compiles TypeScript to server/dist/)
cd server
npm run build

# Frontend (type-checks and bundles to client/dist/)
cd ..\client
npm run build
cd ..
```

Then start the compiled backend and preview the production frontend bundle in **two separate PowerShell terminals** opened at the repository root (set `NODE_ENV=production` in `server/.env` for production runs):

**Terminal 1 — Backend API (`http://localhost:5000`)**

```powershell
cd server
npm start
```

**Terminal 2 — Frontend Preview (`http://localhost:5173`)**

```powershell
cd client
npm run preview
```

`npm run preview` serves the built bundle from `client/dist/` on `http://localhost:5173` (`strictPort: true` in `client/vite.config.ts`).

## Tech Stack

- **Frontend (`client/`)**: React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router 7, Redux Toolkit, TanStack Query v5, Axios, Lucide React
- **Backend (`server/`)**: Node.js, Express 5, TypeScript, MongoDB + Mongoose 9, Zod 4, JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `multer`

## Directory Structure

```text
TaskFlow/
├── client/
│   ├── src/
│   │   ├── components/   # Forms, route guards, pagination, landing/auth previews, confirmations
│   │   ├── layouts/      # AuthLayout and AppLayout (collapsible sidebar, header, account menu)
│   │   ├── lib/          # Axios client (with 401 refresh), QueryClient, dashboard/projects/tasks API helpers
│   │   ├── pages/        # Landing, Login, Register, Dashboard, Projects, ProjectDetail, Tasks, TaskDetail, Profile
│   │   └── store/        # Redux Toolkit store, typed hooks, authSlice, uiSlice
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── config/       # Env validation (env.ts) and MongoDB connection (db.ts)
│   │   ├── controllers/  # auth, dashboard, project, task, comment handlers
│   │   ├── middleware/   # JWT protect guard, Multer upload handler, Zod request validator, error handler
│   │   ├── models/       # User (with refreshTokenHash), Project, Task (with attachments & statusHistory), Comment
│   │   ├── routes/       # /api/auth, /api/dashboard, /api/projects, /api/tasks
│   │   ├── utils/        # ApiError, asyncHandler, access/refresh JWT & cookie helpers
│   │   └── validators/   # Zod schemas for request params, query, and body
│   ├── uploads/          # Gitignored runtime storage for task attachments (created automatically)
│   ├── .env.example
│   └── package.json
└── README.md
```

## Features & State Management

- **Refresh-Token Authentication**:
  - Register, log in, log out, and session bootstrap via `GET /api/auth/me`.
  - Issues a short-lived **15-minute** access token (sent via `Authorization: Bearer <token>`) alongside a **7-day `HttpOnly` refresh cookie** (`refreshToken`, scoped to `Path=/api/auth`, `SameSite=Lax` in development and `Secure` + `SameSite=None` in production).
  - Stores a **SHA-256 `refreshTokenHash`** on the `User` document in MongoDB and rotates both tokens on every `POST /api/auth/refresh`.
  - **Concurrent `401` refresh deduplication**: The Axios response interceptor (`withCredentials: true`) shares a single in-flight refresh promise across simultaneous `401` responses, updates the stored access token, and transparently retries queued requests.
  - **Revocation & cross-tab sync**: `POST /api/auth/logout` revokes `refreshTokenHash` in MongoDB and clears the refresh cookie; a `window.storage` listener synchronizes login, logout, and rotated tokens across browser tabs.
- **Dashboard (`/dashboard`)**: Workspace summary counts (`projects`, `tasks`, `pending`, `inProgress`, `completed`, `overdue`, `assignedToMe`), assigned tasks preview, upcoming deadlines (next 7 days), accessible projects preview, and up to 10 recent activity events (comments and status changes).
- **Projects (`/projects`, `/projects/:id`)**: Create, search by name, filter via status tabs (`active`, `on-hold`, `completed`), paginate, edit, delete (cascades tasks, comments, and stored attachment files), and invite registered users by email.
- **Tasks & Date-Range Filtering (`/tasks`, `/tasks/:id`)**: Create, search by title, filter via status tabs (`pending`, `in-progress`, `completed`), priority (`low`, `medium`, `high`), project, `Assigned to me`, and **due-date range (`dueFrom` / `dueTo` calendar popover)**, paginate, assign to project participants, highlight overdue deadlines, inspect chronological status history, and post comments.
- **Task File Attachments (`/tasks/:id`)**:
  - Powered by `multer` disk storage (`server/uploads/`, gitignored) with a **5 MB maximum file size** and strict MIME-type + extension validation for documents, images, and spreadsheets (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.txt`, `.csv`, `.doc`, `.docx`, `.xls`, `.xlsx`).
  - Supports authenticated attachment downloads preserving original filenames and automatic file cleanup on disk when an attachment, task, or parent project is deleted (or if database persistence fails during upload).
- **Workspace UI**: Cohesive SaaS UI across the public landing page (`/`), split auth views (`/login`, `/register`), responsive collapsible sidebar, profile page, inline validation, and toast notifications.

### Redux Toolkit vs. TanStack Query

- **Redux Toolkit (`client/src/store/`)** owns global **client state**:
  - `authSlice`: session status (`checking`, `authenticated`, `anonymous`, `unavailable`) and authenticated `user` profile.
  - `uiSlice`: UI layout state (`sidebarOpen` for the mobile drawer and `sidebarCollapsed` persisted to `localStorage` for the desktop icon rail).
- **TanStack Query (`client/src/lib/queryClient.ts`, `dashboard.ts`, `projects.ts`, `tasks.ts`)** owns **server state**:
  - Fetches, caches (`staleTime: 60s`, `retry: 1`, `refetchOnWindowFocus: false`), and cancels (`AbortSignal`) requests for the dashboard, projects, tasks, attachments, status history, and comments.
  - Mutations invalidate or update affected query keys, and logout or unrecoverable `401` responses clear the query cache (`queryClient.clear()`).

## Permissions

All `/api/dashboard`, `/api/projects`, `/api/tasks`, and `/api/auth/me` routes require a valid `Authorization: Bearer <token>` header (`protect` middleware). `POST /api/auth/refresh` authenticates via the `HttpOnly` refresh cookie, and `POST /api/auth/logout` revokes via either the Bearer token or the refresh cookie and clears the cookie.

- **Project visibility**: Only the project **owner** and **members** can view a project, its tasks, task status history, task comments, and task attachments. Non-participants receive `404`.
- **Project management**: Only the project **owner** can edit project details, add members (by existing user email; the owner cannot be added as a member), or delete the project (which cascades to its tasks, comments, and attachment files on disk).
- **Task creation & initial assignment**: Any **project participant** (owner or member) can create a task in an accessible project and assign it to the project owner or a project member (or leave it unassigned).
- **Task editing & reassignment**: Only the **project owner** or the **task creator** (`createdBy`) can edit task fields (`title`, `description`, `priority`, `dueDate`, `assignee`) or reassign the task (new assignee must be a project participant or `null`).
- **Task status changes**: The **project owner**, **task creator**, or **current assignee** can update `status`. Other project members have read-only access to task edits (`403`). Status transitions are recorded in `statusHistory`.
- **Task deletion**: Only the **project owner** can delete a task (`403` for non-owners, including members who created the task). Deleting a task cascades to its comments and removes its attachment files from disk.
- **Task attachments**: Any **project participant** can view and download attachments on an accessible task. The **project owner**, **task creator**, or **current assignee** can upload attachments. An attachment can be deleted by the **project owner**, **task creator**, **current assignee**, or the **original uploader** (`uploadedBy`).
- **Task comments**: Any **project participant** (owner or member) with access to the task can read and post comments.

## API Overview

Success responses wrap payloads in `{ "success": true, "data": ... }`; errors return `{ "error": { "code", "message", "details?" } }`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API and MongoDB readiness check |
| `POST` | `/api/auth/register` | Public | Register a user; returns `{ user, token }` and sets `HttpOnly` `refreshToken` cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user; returns `{ user, token }` and sets `HttpOnly` `refreshToken` cookie |
| `POST` | `/api/auth/refresh` | Refresh cookie | Validate & rotate `refreshToken` cookie (`refreshTokenHash`); returns `{ accessToken, user }` |
| `GET` | `/api/auth/me` | Auth | Get current authenticated user |
| `POST` | `/api/auth/logout` | Auth / Cookie | Revoke stored `refreshTokenHash` in MongoDB and clear `refreshToken` cookie |
| `GET` | `/api/dashboard` | Auth | Workspace counts, assigned tasks (top 5), upcoming deadlines, and recent activity (top 10) |
| `POST` | `/api/projects` | Auth | Create a project (caller becomes owner) |
| `GET` | `/api/projects` | Auth | List accessible projects (`search`, `status`, `page`, `limit`) |
| `GET` | `/api/projects/:id` | Participant | Get project details with populated `owner` and `members` |
| `PATCH` | `/api/projects/:id` | Owner | Update project `name`, `description`, or `status` |
| `DELETE` | `/api/projects/:id` | Owner | Delete project and cascade its tasks, comments, and attachment files |
| `POST` | `/api/projects/:id/members` | Owner | Add an existing user to `members` by `email` |
| `POST` | `/api/tasks` | Participant | Create a task in an accessible project |
| `GET` | `/api/tasks` | Auth | List accessible tasks (`search`, `status`, `priority`, `projectId`, `assignedToMe`, `assigneeId`, `dueFrom`, `dueTo`, `page`, `limit`) |
| `GET` | `/api/tasks/:id` | Participant | Get task details with attachments (`statusHistory` is excluded here and served by `/history`) |
| `PATCH` | `/api/tasks/:id` | Owner / Creator / Assignee* | Update task fields (*assignee may update `status` only); records status changes |
| `DELETE` | `/api/tasks/:id` | Owner | Delete task and cascade its comments and attachment files |
| `GET` | `/api/tasks/:id/history` | Participant | Get chronological status change history for a task |
| `GET` | `/api/tasks/:id/comments` | Participant | List comments on a task (oldest first) |
| `POST` | `/api/tasks/:id/comments` | Participant | Post a comment on a task |
| `POST` | `/api/tasks/:id/attachments` | Owner / Creator / Assignee | Upload a task attachment (`multipart/form-data`, `file`, max 5 MB) |
| `GET` | `/api/tasks/:id/attachments/:attachmentId/download` | Participant | Download a task attachment file |
| `DELETE` | `/api/tasks/:id/attachments/:attachmentId` | Owner / Creator / Assignee / Uploader | Delete a task attachment and remove its file from disk |

# TaskFlow

TaskFlow is a full-stack project and task management application built end-to-end with TypeScript. It supports JWT authentication, project membership, role-aware task management, status history tracking, task comments, and a workspace dashboard backed by Express, MongoDB, and React.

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

Edit **`server/.env`** (validated at startup by Zod in `server/src/config/env.ts`; both `MONGO_URI` and `JWT_SECRET` are required):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=<replace-with-a-strong-random-secret-at-least-32-chars>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

- **MongoDB**: Keep `mongodb://127.0.0.1:27017/taskflow` for a local MongoDB instance, or set `MONGO_URI` to your MongoDB Atlas URI.
- **JWT secret**: Replace `JWT_SECRET` with a random string (for example, run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` in PowerShell).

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

Open **`http://localhost:5173`** in your browser. Vite is configured with `strictPort: true` on port `5173` (matching `CLIENT_URL` for CORS). Register a user account to begin—creating a second account lets you test member invitations, task assignment, and permission boundaries.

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

- **Frontend (`client/`)**: React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router 7, Redux Toolkit, TanStack Query v5, Axios
- **Backend (`server/`)**: Node.js, Express 5, TypeScript, MongoDB + Mongoose 9, Zod 4, JWT (`jsonwebtoken`), `bcrypt`

## Directory Structure

```text
TaskFlow/
├── client/
│   ├── src/
│   │   ├── components/   # Forms, route guards, pagination, toast, confirmations
│   │   ├── layouts/      # AuthLayout and AppLayout (collapsible sidebar, header, account menu)
│   │   ├── lib/          # Axios client, QueryClient, dashboard/projects/tasks API helpers
│   │   ├── pages/        # Dashboard, Projects, ProjectDetail, Tasks, TaskDetail, Profile, Auth
│   │   └── store/        # Redux Toolkit store, typed hooks, authSlice, uiSlice
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── config/       # Env validation (env.ts) and MongoDB connection (db.ts)
│   │   ├── controllers/  # auth, dashboard, project, task, comment handlers
│   │   ├── middleware/   # JWT protect guard, Zod request validator, error handler
│   │   ├── models/       # User, Project, Task (with statusHistory), Comment schemas
│   │   ├── routes/       # /api/auth, /api/dashboard, /api/projects, /api/tasks
│   │   ├── utils/        # ApiError, asyncHandler, JWT sign/verify helpers
│   │   └── validators/   # Zod schemas for request params, query, and body
│   ├── .env.example
│   └── package.json
└── README.md
```

## Features & State Management

- **Authentication**: Register, log in, log out, and session bootstrap via `GET /api/auth/me` using a Bearer JWT stored in `localStorage`. Protected and guest route guards handle unauthenticated and server-unavailable states.
- **Dashboard (`/`)**: Workspace summary counts (`projects`, `tasks`, `pending`, `inProgress`, `completed`, `overdue`, `assignedToMe`), up to 5 prioritized assigned tasks, and up to 10 recent activity events (comments and status changes) across accessible projects.
- **Projects (`/projects`, `/projects/:id`)**: Create, search by name, filter by status (`active`, `on-hold`, `completed`), paginate, edit, delete (cascades tasks and comments), and invite registered users by email.
- **Tasks (`/tasks`, `/tasks/:id`)**: Create, search by title, filter by status (`pending`, `in-progress`, `completed`), priority (`low`, `medium`, `high`), project, and `Assigned to me`, paginate, assign to project participants, highlight overdue deadlines, inspect chronological status history, and post comments.
- **Workspace UI**: Responsive navigation sidebar with desktop icon-only rail collapse, profile page, inline validation, and toast notifications.

### Redux Toolkit vs. TanStack Query

- **Redux Toolkit (`client/src/store/`)** owns global **client state**:
  - `authSlice`: session status (`checking`, `authenticated`, `anonymous`, `unavailable`) and authenticated `user` profile.
  - `uiSlice`: UI layout state (`sidebarOpen` for the mobile drawer and `sidebarCollapsed` persisted to `localStorage` for the desktop icon rail).
- **TanStack Query (`client/src/lib/queryClient.ts`, `dashboard.ts`, `projects.ts`, `tasks.ts`)** owns **server state**:
  - Fetches, caches (`staleTime: 60s`, `retry: 1`, `refetchOnWindowFocus: false`), and cancels (`AbortSignal`) requests for the dashboard, projects, tasks, status history, and comments.
  - Mutations invalidate or update affected query keys, and logout or `401` responses clear the query cache (`queryClient.clear()`).

## Permissions

All `/api/dashboard`, `/api/projects`, `/api/tasks`, `/api/auth/me`, and `/api/auth/logout` routes require a valid `Authorization: Bearer <token>` header (`protect` middleware).

- **Project visibility**: Only the project **owner** and **members** can view a project, its tasks, task status history, and task comments. Non-participants receive `404`.
- **Project management**: Only the project **owner** can edit project details, add members (by existing user email; the owner cannot be added as a member), or delete the project (which cascades to its tasks and their comments).
- **Task creation & initial assignment**: Any **project participant** (owner or member) can create a task in an accessible project and assign it to the project owner or a project member (or leave it unassigned).
- **Task editing & reassignment**: Only the **project owner** or the **task creator** (`createdBy`) can edit task fields (`title`, `description`, `priority`, `dueDate`, `assignee`) or reassign the task (new assignee must be a project participant or `null`).
- **Task status changes**: The **project owner**, **task creator**, or **current assignee** can update `status`. Other project members have read-only access to task edits (`403`). Status transitions are recorded in `statusHistory`.
- **Task deletion**: Only the **project owner** can delete a task (`403` for non-owners, including members who created the task). Deleting a task cascades to its comments.
- **Task comments**: Any **project participant** (owner or member) with access to the task can read and post comments.

## API Overview

Success responses wrap payloads in `{ "success": true, "data": ... }`; errors return `{ "error": { "code", "message", "details?" } }`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API and MongoDB readiness check |
| `POST` | `/api/auth/register` | Public | Register a user; returns `{ user, token }` |
| `POST` | `/api/auth/login` | Public | Authenticate user; returns `{ user, token }` |
| `GET` | `/api/auth/me` | Auth | Get current authenticated user |
| `POST` | `/api/auth/logout` | Auth | Stateless logout acknowledgement |
| `GET` | `/api/dashboard` | Auth | Workspace counts, assigned tasks (top 5), recent activity (top 10) |
| `POST` | `/api/projects` | Auth | Create a project (caller becomes owner) |
| `GET` | `/api/projects` | Auth | List accessible projects (`search`, `status`, `page`, `limit`) |
| `GET` | `/api/projects/:id` | Participant | Get project details with populated `owner` and `members` |
| `PATCH` | `/api/projects/:id` | Owner | Update project `name`, `description`, or `status` |
| `DELETE` | `/api/projects/:id` | Owner | Delete project and cascade its tasks and comments |
| `POST` | `/api/projects/:id/members` | Owner | Add an existing user to `members` by `email` |
| `POST` | `/api/tasks` | Participant | Create a task in an accessible project |
| `GET` | `/api/tasks` | Auth | List accessible tasks (`search`, `status`, `priority`, `projectId`, `assignedToMe`, `assigneeId`, `page`, `limit`) |
| `GET` | `/api/tasks/:id` | Participant | Get task details (`statusHistory` is excluded here and served by `/history`) |
| `PATCH` | `/api/tasks/:id` | Owner / Creator / Assignee* | Update task fields (*assignee may update `status` only); records status changes |
| `DELETE` | `/api/tasks/:id` | Owner | Delete task and cascade its comments |
| `GET` | `/api/tasks/:id/history` | Participant | Get chronological status change history for a task |
| `GET` | `/api/tasks/:id/comments` | Participant | List comments on a task (oldest first) |
| `POST` | `/api/tasks/:id/comments` | Participant | Post a comment on a task |

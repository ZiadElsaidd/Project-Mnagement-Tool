# CollabFlow — Collaborative Project Management Tool

CollabFlow is a full-stack project management application built for teams that need a simple way to organize projects, manage tasks, and collaborate in real time.

The application uses Kanban boards with drag-and-drop task management, project-based permissions, WebSockets for live updates, comments, notifications, and basic project analytics. The interface is built with React and Tailwind CSS, while the backend uses Node.js, Express, Prisma, and SQLite.

---

## Features

### Authentication

* User registration and login using JWT.
* Passwords are hashed with `bcryptjs`.
* Demo accounts are available through the login page for quick testing.
* Three demo users are included: Alex, Sarah, and David.

### Kanban Boards

Projects use four default workflow columns:

* `To Do`
* `In Progress`
* `In Review`
* `Done`

Tasks can be moved between columns or reordered using `@hello-pangea/dnd`.

The board uses optimistic updates so changes appear immediately in the interface and are then synchronized with other connected clients through WebSockets.

Moving a task into `Done` also triggers a confetti animation.

### Projects and Tasks

Projects can be created and managed as team workspaces. Each project can have its own color accent.

Project members have one of three roles:

* `OWNER`
* `ADMIN`
* `MEMBER`

Tasks support:

* Priority levels: `LOW`, `MEDIUM`, `HIGH`, `URGENT`
* Due dates
* Automatic overdue indicators
* Task assignees
* User avatars
* Tags and labels such as `#Design` and `#Backend`

### Comments

Each task has a detail modal with a chronological comment thread.

Comments are sent through the API and broadcast through WebSockets, allowing users currently connected to the project to see new comments without refreshing the page.

### Real-Time Updates

WebSockets are used to keep project data synchronized between connected users.

The application broadcasts changes when:

* A task is created
* A task is moved
* A task is updated
* A task is deleted
* A comment is added

Users also receive real-time notifications for events such as task assignments and new comments.

### Dashboard and Analytics

The dashboard provides an overview of workspace activity, including project progress and active tasks.

The application includes three main views:

* **Board View**
* **List View**
* **Analytics View**

The analytics section also includes a visualization of team workload distribution.

---

## Tech Stack

### Frontend

* React with Vite
* Tailwind CSS
* `@hello-pangea/dnd`
* Lucide React
* Socket.io Client
* Axios
* `date-fns`
* `canvas-confetti`

Tailwind CSS is used for the dark interface and glass-style UI elements.

Axios is configured as the REST API client and handles JWT authentication through interceptors.

### Backend

* Node.js
* Express.js
* Prisma ORM
* SQLite
* Socket.io
* JSON Web Tokens (JWT)
* bcryptjs

SQLite is used as the local database, which keeps the project simple to run locally. The Prisma setup can also be migrated to PostgreSQL when needed.

---

## Project Structure

```text
Project Management Tool/
├── server/
│   ├── prisma/
│   │   ├── schema.prisma        # Database models
│   │   └── dev.db               # SQLite database
│   ├── src/
│   │   ├── controllers/         # API controllers
│   │   ├── middleware/          # JWT authentication middleware
│   │   ├── routes/              # Express API routes
│   │   ├── sockets/             # Socket.io event handlers
│   │   ├── seed.js              # Demo data seed script
│   │   ├── prisma.js            # Prisma client
│   │   └── index.js             # Express server entry point
│   ├── .env
│   └── package.json
│
├── client/
│   ├── src/
│   │   ├── components/          # KanbanBoard, TaskCard, TaskModal, etc.
│   │   ├── context/             # AuthContext, SocketContext
│   │   ├── pages/               # Dashboard, ProjectView, Login, Register
│   │   ├── services/            # Axios API instance
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── README.md
└── package.json
```

---

## Getting Started

### Prerequisites

Make sure the following are installed:

* [Node.js](https://nodejs.org/) 18.x or newer
* npm 9.x or newer

### Backend

Open a terminal and move into the server directory:

```bash
cd server
npm install
```

Create the local database and generate the Prisma client:

```bash
npx prisma db push
```

Load the demo users, projects, tasks, and comments:

```bash
npm run seed
```

Start the development server:

```bash
npm run dev
```

The backend will be available at:

```text
http://localhost:5001
```

### Frontend

Open another terminal and move into the client directory:

```bash
cd client
npm install
```

Start the Vite development server:

```bash
npm run dev
```

The frontend will be available at:

```text
http://localhost:5173
```

---

## Demo Accounts

The login page includes one-click buttons for the demo accounts. They can also be used manually with the credentials below.

All three accounts use the password:

```text
password123
```

| Name             | Email               | Password      | Role   |
| ---------------- | ------------------- | ------------- | ------ |
| **Alex Morgan**  | `alex@example.com`  | `password123` | Owner  |
| **Sarah Connor** | `sarah@example.com` | `password123` | Admin  |
| **David Chen**   | `david@example.com` | `password123` | Member |

---

## REST API

### Authentication

Base path: `/api/auth`

| Method | Endpoint             | Description                          |
| ------ | -------------------- | ------------------------------------ |
| `POST` | `/api/auth/register` | Register a new user                  |
| `POST` | `/api/auth/login`    | Authenticate a user and return a JWT |
| `GET`  | `/api/auth/me`       | Get the authenticated user's profile |
| `PUT`  | `/api/auth/profile`  | Update profile information           |
| `GET`  | `/api/auth/users`    | Search registered users              |

### Projects

Base path: `/api/projects`

| Method   | Endpoint                              | Description                                      |
| -------- | ------------------------------------- | ------------------------------------------------ |
| `GET`    | `/api/projects`                       | List projects available to the current user      |
| `GET`    | `/api/projects/:id`                   | Get project details, columns, tasks, and members |
| `POST`   | `/api/projects`                       | Create a project with default columns            |
| `PUT`    | `/api/projects/:id`                   | Update the project name, color, or description   |
| `DELETE` | `/api/projects/:id`                   | Delete a project                                 |
| `POST`   | `/api/projects/:id/members`           | Invite a member by email                         |
| `DELETE` | `/api/projects/:id/members/:memberId` | Remove a project member                          |

### Tasks

Base path: `/api/tasks`

| Method   | Endpoint          | Description                   |
| -------- | ----------------- | ----------------------------- |
| `POST`   | `/api/tasks`      | Create a task in a column     |
| `GET`    | `/api/tasks/:id`  | Get task details and comments |
| `PUT`    | `/api/tasks/:id`  | Update task information       |
| `POST`   | `/api/tasks/move` | Move or reorder a task        |
| `DELETE` | `/api/tasks/:id`  | Delete a task                 |

### Comments and Notifications

| Method   | Endpoint                      | Description                                      |
| -------- | ----------------------------- | ------------------------------------------------ |
| `GET`    | `/api/comments/task/:taskId`  | Get comments for a task                          |
| `POST`   | `/api/comments/task/:taskId`  | Add a comment and broadcast it through WebSocket |
| `DELETE` | `/api/comments/:id`           | Delete a comment                                 |
| `GET`    | `/api/notifications`          | Get notifications and the unread count           |
| `PUT`    | `/api/notifications/all/read` | Mark all notifications as read                   |

---

## WebSocket Events

| Event           | Direction       | Description                                  |
| --------------- | --------------- | -------------------------------------------- |
| `join_user`     | Client → Server | Join the user's private notification channel |
| `join_project`  | Client → Server | Join a project room for board updates        |
| `leave_project` | Client → Server | Leave a project room                         |
| `task_created`  | Server → Client | Notify connected clients about a new task    |
| `task_moved`    | Server → Client | Broadcast task movement and reordering       |
| `task_updated`  | Server → Client | Broadcast task changes                       |
| `task_deleted`  | Server → Client | Broadcast task deletion                      |
| `new_comment`   | Server → Client | Broadcast a new task comment                 |
| `notification`  | Server → Client | Send a notification to a specific user       |

---

## License

This project is open-source and released under the MIT License.

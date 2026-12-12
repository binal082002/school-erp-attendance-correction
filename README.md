
# Schooldesk — Attendance Correction Workflow
**Demo application(deployed) - https://school-erp-attendance-correction.onrender.com/
**
A school-scoped attendance correction workflow. The application supports two fictional schools, teacher-submitted attendance correction requests, principal approval or rejection, school and class-level authorization, and an audit trail.

## Technology Stack

- **Runtime:** Node.js 20+
- **Backend:** Express.js
- **Architecture:** MVC with a dedicated service layer
- **Database:** PostgreSQL hosted on Neon
- **Database access:** node-postgres (`pg`)
- **Views:** EJS and server-rendered HTML
- **Authentication:** Express sessions and bcrypt password hashing
- **Security middleware:** Helmet

The assignment permits an alternative technology stack when the choice is explained. This implementation uses Node.js, Express, and PostgreSQL.

PostgreSQL provides relational constraints and transactional support for the correction workflow, while the MVC architecture separates routing, request handling, database access, and business logic.

## Requirements

- Node.js 20 or later
- npm
- A PostgreSQL database (the project is configured for Neon PostgreSQL)

## Environment Configuration

Create a `.env` file in the project root. You can use `.env.example` as a template.

## Run Locally

Install dependencies:

```bash
npm install
```

Apply database migrations:

```bash
npm run migrate
```

Seed the demo schools, users, classes, students, and attendance records:

```bash
npm run seed
```

Start the application:

```bash
npm start
```

For development with automatic server restart:

```bash
npm run dev
```

Open the application:

http://localhost:3000

The migration command creates the PostgreSQL schema in the configured database. The seed command inserts demo data and is designed to be safe to run again.

## Seeded Demo Accounts

All demo accounts use the password:

`SchoolERP123!`

| School | Role | Email |
|---|---|---|
| Maple Grove School | Teacher | teacher.maple@example.com |
| Maple Grove School | Principal | principal.maple@example.com |
| Riverdale Academy | Teacher | teacher.riverdale@example.com |
| Riverdale Academy | Principal | principal.riverdale@example.com |

Each teacher is assigned Grade 7-A in their own school.

The seed script creates fictional student and attendance records for demonstration.

## Application Workflow

1. A teacher signs in and views attendance records for classes assigned to them.
2. The teacher submits a correction request with a proposed attendance status and reason.
3. The application verifies that the attendance record belongs to the teacher's assigned class and school.
4. A principal signs in and views pending correction requests for their own school.
5. The principal approves or rejects a correction request.
6. When approved, the attendance record is updated.
7. When rejected, the attendance record remains unchanged.
8. The request decision and relevant audit information are stored.

A pending request prevents another pending request from being created for the same attendance record.
A new correction request can be submitted after the previous request has been approved or rejected.

## Project Structure

```text
.
├── database/
│   ├── migrations/       # PostgreSQL schema migrations
│   ├── seeds/             # Demo data seed script
│   └── runMigrations.js   # Migration runner
├── public/                # Static assets
├── src/
│   ├── config/            # PostgreSQL connection pool
│   ├── controllers/       # HTTP request handlers
│   ├── helpers/           # Shared helper functions
│   ├── middlewares/       # Authentication and role checks
│   ├── models/            # PostgreSQL data access
│   ├── routes/            # Express route definitions
│   └── services/          # Attendance correction business logic
├── views/                 # EJS templates
├── server.js              # Application entry point
├── package.json
└── README.md
```

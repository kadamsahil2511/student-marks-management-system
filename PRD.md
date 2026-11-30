# Product Requirements Document

**Product:** Student Marks Management System
**Version:** 2.0
**Date:** 30 November 2026
**Audience:** Student / academic project

## 1. Overview

A full-stack gradebook. A user can store and update individual student marks, then calculate the minimum, maximum, total and average marks for a selected student range.

The frontend is a React app built with Vite. The backend is an Express REST API. Marks are stored in a SQLite database that is created and migrated automatically on first start. The repository is an npm workspaces monorepo (`client/` and `server/`). After `npm install`, `npm run dev` starts both sides. No Docker, cloud hosting, or environment variables are required.

## 2. Problem

Teachers and students often need to keep a simple mark list and quickly answer questions such as “what is the average from roll 104 to 107?” or “who scored the lowest in positions 3 to 6?” This project demonstrates a complete, clone-and-run stack: validated CRUD over HTTP, a persistent database, range statistics, and a small React UI.

## 3. Goals

- Let a user add, edit and delete student records through a REST API and a web UI.
- Keep roll numbers unique and marks inside the range 0–100, with validation on the server.
- Show the roster in a table, ordered by roll number.
- Compute minimum, maximum, total and average for a chosen range, including who holds min and max.
- Persist data in SQLite across restarts, without a manual database setup step.
- Start the whole project from a fresh clone with `npm install` and `npm run dev`.
- Keep calculation logic in a pure module that can be unit tested, and cover the API with HTTP tests.

## 4. Users

- **Primary:** a student submitting this as a programming assignment.
- **Secondary:** a classmate or teacher who clones the repo, starts it, and tries the sample roster.

No login or roles are required.

## 5. Functional requirements

1. **Add a student.** `POST /api/students` accepts `{ roll, name, marks }`. Invalid input returns 400. A duplicate roll number returns 409. A valid record is stored and returned with 201.
2. **Unique roll numbers.** Comparison is case-insensitive, after trimming spaces.
3. **Mark range.** Marks must be a finite number from 0 to 100 inclusive. Decimals are allowed.
4. **Update.** `PUT /api/students/:roll` updates name and/or marks. The roll number is the identifier and cannot be changed. Missing students return 404.
5. **Delete.** `DELETE /api/students/:roll` removes a record after the UI asks for confirmation. Missing students return 404.
6. **Listing.** `GET /api/students` returns all students sorted by roll number (numeric-aware). Each row in the UI also shows a 1-based position index.
7. **Range selection.** `GET /api/stats?from=&to=&mode=position|roll`
   - **position:** 1-based inclusive indexes in the sorted list.
   - **roll:** start and end roll numbers must exist. Every student between them in sort order is included.
8. **Statistics.** A valid range returns minimum, maximum, total, average (rounded to two decimal places), the student(s) who hold min and max, the count, and the students in the range. Invalid ranges return 400 with a clear error message.
9. **Sample data.** `POST /api/seed` replaces the table with a sample roster of 10 students. The UI asks for confirmation if records already exist.
10. **Clear all.** `POST /api/clear` deletes every student. The UI asks for confirmation.
11. **Persistence.** Records are stored in SQLite (`server/data/students.db` by default). The file and schema are created automatically if they are missing. The database file is gitignored.

## 6. Non-functional requirements

- React (Vite) frontend, Express (Node) backend, SQLite via the built-in `node:sqlite` module (no native add-on to compile).
- npm workspaces monorepo. Root scripts: `dev`, `build`, `start`, `test`.
- `npm run dev` starts the API and the Vite dev server together. Vite proxies `/api` to the API.
- No environment variables are required. Optional: `PORT` (default 3001) and `DATABASE_PATH`.
- Node.js 22.5 or later (Node 24 verified). This is required for `node:sqlite` without extra flags.
- Layout should work on a desktop browser and remain usable on a narrow screen.
- Design should be modern, minimal and uncluttered, with a warm neutral palette and a yellow/black accent, not a blue-default look.
- Calculation logic lives in `server/src/marks.js` and stays free of I/O.
- Tests run with `node --test` and `supertest`. No extra test runner is required.
- No Docker and no deployment configuration.

## 7. Data model and schema

A student record:

| Field | Type | Rules |
| --- | --- | --- |
| `roll` | string | Required, trimmed, 1–20 characters, unique (case-insensitive). Primary key. |
| `name` | string | Required, trimmed, 1–80 characters. |
| `marks` | number | Required, finite, 0 ≤ marks ≤ 100. |

SQLite schema (auto-migrated on startup):

```sql
CREATE TABLE IF NOT EXISTS students (
  roll TEXT PRIMARY KEY COLLATE NOCASE,
  name TEXT NOT NULL,
  marks REAL NOT NULL
);
```

The on-screen index is not stored; it is the position in the list after sorting by `roll`.

`computeStats(students, from, to, mode)` returns either `{ ok: false, error }` or `{ ok: true, count, students, min, max, total, average, minStudents, maxStudents }`.

## 8. API specification

Base URL in development: `http://localhost:3001`. The Vite app on `http://localhost:5173` calls `/api/...`, which is proxied to the server.

| Method | Path | Body / query | Success | Error |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | — | 200 `{ ok: true }` | — |
| GET | `/api/students` | — | 200 `{ students }` | — |
| GET | `/api/students/:roll` | — | 200 `{ student }` | 404 |
| POST | `/api/students` | `{ roll, name, marks }` | 201 `{ student }` | 400, 409 |
| PUT | `/api/students/:roll` | `{ name?, marks? }` | 200 `{ student }` | 400, 404 |
| DELETE | `/api/students/:roll` | — | 200 `{ ok: true, student }` | 404 |
| GET | `/api/stats` | `from`, `to`, `mode=position\|roll` | 200 stats object | 400 |
| POST | `/api/seed` | — | 200 `{ ok: true, students }` | — |
| POST | `/api/clear` | — | 200 `{ ok: true, students: [] }` | — |

Error body: `{ "error": "message" }`. Validation errors also include `{ "errors": { "field": "message" } }`.

Successful `/api/stats` body:

```json
{
  "count": 4,
  "min": 54,
  "max": 100,
  "total": 330,
  "average": 82.5,
  "minStudents": [{ "roll": "104", "name": "Arjun Patel", "marks": 54 }],
  "maxStudents": [{ "roll": "106", "name": "Vikram Singh", "marks": 100 }],
  "students": []
}
```

`average` is a number rounded to two decimal places.

After `npm run build`, `npm start` serves the API and the built client from the same origin on port 3001.

## 9. UI flow

1. The user clones the repo, runs `npm install` and `npm run dev`, and opens `http://localhost:5173`.
2. The UI loads the current roster from the API (empty on first run, or previously saved rows).
3. The user adds a student, or loads sample data.
4. The table updates and stays in roll-number order.
5. The user can edit a row, save or cancel, or delete with confirmation.
6. The user chooses “By position” or “By roll number”, types start and end values, and sees live results or an error.
7. Optional: the user clears all records and starts again.

## 10. Edge cases

- Empty roster: statistics return 400 “No students available.”
- Single-student range (from equals to): min, max, total and average all equal that student’s marks.
- Tied min or max: every tied student is listed.
- Marks of 0 and 100 are valid.
- Decimal marks are allowed; the average is rounded to two decimals (for example 31 / 3 = 10.33).
- Roll numbers such as `"2"` and `"10"` sort numerically, not as plain text.
- Leading or trailing spaces are trimmed before validation and storage.
- A start bound after the end bound is rejected, not silently swapped.
- A roll that does not exist is rejected with 400 (stats) or 404 (get/update/delete).
- Positions below 1 or above the list length are rejected.
- Non-integer positions (for example 1.5) are rejected.
- An unknown `mode` is rejected.
- Invalid JSON bodies return 400.
- The database file is created, along with its parent folder, if it does not exist yet.

## 11. Acceptance criteria

- [ ] A fresh clone can start with `npm install` and `npm run dev`.
- [ ] A valid student can be added via the API and the UI, and then appears in the sorted table.
- [ ] Duplicate roll numbers return 409; marks outside 0–100 return 400.
- [ ] A student’s marks (and name) can be updated and survive a server restart.
- [ ] Delete asks for confirmation in the UI and then removes the row.
- [ ] For sample students in positions 3–6, the API returns min 54 (Arjun Patel), max 100 (Vikram Singh), total 330, average 82.5.
- [ ] For roll numbers 104–107, the API returns min 54, max 100, total 309, average 77.25.
- [ ] Invalid ranges return 400 and the UI shows the error without stale statistics.
- [ ] Tied scores name every matching student.
- [ ] `npm test` passes (pure stats tests and API tests) with no extra setup.
- [ ] The SQLite file is not committed to git.

## 12. Out of scope

- User accounts, authentication, or a hosted remote database.
- Subject-wise or exam-wise marks (only one mark per student).
- Charts, PDF export, CSV import/export, or printing layouts.
- Grading letters, pass/fail rules, or class rank beyond the range min/max.
- Docker, CI pipelines, and production deployment.
- Mobile-native apps.

## 13. Future scope

- Multiple subjects or exam terms per student.
- CSV import and export.
- Passing threshold and letter grades.
- Search and filter by name.
- Optional hosted database if the project is deployed later.

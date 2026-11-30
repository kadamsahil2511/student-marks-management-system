# Student Marks Management System

A full-stack gradebook for storing student marks and calculating the **minimum**, **maximum**, **total** and **average** for a selected range of students.

The UI is React (Vite). The API is Express. Data lives in SQLite, created automatically on first start. Clone the repo, install, and run.

![App screenshot](docs/screenshot.png)

## Prerequisites

- **Node.js 22.5 or later** (Node 24 is verified)
- npm, which ships with Node

The API uses Node’s built-in `node:sqlite` module, so nothing native has to be compiled. Node 18 / 20 are not sufficient for this.

## Quick start

```bash
git clone https://github.com/kadamsahil2511/student-marks-management-system.git
cd student-marks-management-system
npm install
npm run dev
```

Then open **http://localhost:5173**. The Vite dev server proxies `/api` to the Express app on **http://localhost:3001**.

To run the production build (API and UI on one port):

```bash
npm run build
npm start
```

Then open **http://localhost:3001**.

No `.env` file is required. Optional values are listed in `.env.example` (`PORT` defaults to 3001).

## Features

- Add a student with roll number, name and marks (0–100).
- Server-side validation: duplicate roll numbers and marks outside the allowed range are rejected.
- Edit name and marks inline; delete a record after confirmation.
- Table of students ordered by roll number, with a position index.
- Range statistics by **position** (1-based) or by **roll number**.
- Shows who holds the minimum and maximum, including ties.
- Average is rounded to two decimal places.
- Load sample data or clear the database.
- Data persists in `server/data/students.db` (gitignored).

## Project structure

```
.
├── package.json          # workspaces + dev/build/start/test
├── client/               # React + Vite frontend
│   ├── src/App.jsx
│   ├── src/api.js
│   └── vite.config.js    # proxies /api → http://localhost:3001
├── server/
│   ├── src/index.js      # starts the HTTP server
│   ├── src/app.js        # Express routes
│   ├── src/db.js         # SQLite open, migrate, CRUD
│   ├── src/marks.js      # pure validation + computeStats()
│   └── test/             # node --test + supertest
├── PRD.md
├── README.md
└── docs/screenshot.png
```

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness check |
| `GET` | `/api/students` | List students, sorted by roll number |
| `GET` | `/api/students/:roll` | Get one student |
| `POST` | `/api/students` | Create a student `{ roll, name, marks }` |
| `PUT` | `/api/students/:roll` | Update `name` and/or `marks` |
| `DELETE` | `/api/students/:roll` | Delete a student |
| `GET` | `/api/stats?from=&to=&mode=position\|roll` | Range min, max, total, average |
| `POST` | `/api/seed` | Replace the table with the sample roster |
| `POST` | `/api/clear` | Delete all students |

Validation errors return **400** with `{ error, errors }`. A duplicate roll number returns **409**. A missing student returns **404**.

Example:

```bash
curl -s http://localhost:3001/api/seed
curl -s "http://localhost:3001/api/stats?from=3&to=6&mode=position"
```

That range returns min **54**, max **100**, total **330**, average **82.5**.

## Tests

```bash
npm test
```

This runs the built-in Node test runner on:

- `server/test/marks.test.js` — pure `computeStats` and validation
- `server/test/api.test.js` — HTTP tests against an in-memory database (`supertest`)

No extra packages need to be configured. Tests do not touch the real `students.db` file.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start API (`--watch`) and Vite together |
| `npm test` | Run server unit and API tests |
| `npm run build` | Build the React app into `client/dist` |
| `npm start` | Serve the API, and the built UI if present |

## License

This is a student project, released for learning use.

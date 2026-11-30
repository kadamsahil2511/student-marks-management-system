# Student Marks Management System

A small browser app for storing student marks and calculating the **minimum**, **maximum**, **total** and **average** for a selected range of students.

Built with plain HTML, CSS and vanilla JavaScript. There is no framework, no build step and no backend. Records are saved in `localStorage`.

![App screenshot](docs/screenshot.png)

## Features

- Add a student with roll number, name and marks (0–100).
- Reject duplicate roll numbers and marks outside the allowed range.
- Edit name and marks inline; delete a record after confirmation.
- Table of students ordered by roll number, with a position index.
- Range statistics by **position** (1-based) or by **roll number**.
- Shows who holds the minimum and maximum, including ties.
- Average is rounded to two decimal places.
- Load sample data or clear the list.

## How to run

Open `index.html` in a modern browser (Chrome, Firefox, Edge or Safari).

If your browser restricts modules on the `file://` protocol, serve the folder instead:

```bash
npx --yes serve .
# or
python3 -m http.server 8080
```

Then visit the local address printed in the terminal.

## Project structure

```
.
├── index.html        # Page markup
├── styles.css        # Layout and theme
├── app.js            # UI and localStorage
├── marks.js          # Pure logic: validation and computeStats()
├── marks.test.js     # Node test runner checks
├── package.json      # "type": "module" so tests can import marks.js
├── PRD.md            # Product requirements
├── README.md
└── docs/screenshot.png
```

## Tests

The calculation helpers are framework-free and run with the built-in Node test runner (Node 18+):

```bash
node --test marks.test.js
# or
npm test
```

No packages need to be installed.

`computeStats(students, from, to, mode)` takes a list of `{ roll, name, marks }` and a range. `mode` is `"position"` (default) or `"roll"`. A successful result includes `min`, `max`, `total`, `average`, `minStudents` and `maxStudents`.

## License

This is a student project, released for learning use.

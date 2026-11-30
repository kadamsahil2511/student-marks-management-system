# Product Requirements Document

**Product:** Student Marks Management System
**Version:** 1.0
**Date:** 30 November 2026
**Audience:** Student / academic project

## 1. Overview

A small, browser-based gradebook. A user can store and update individual student marks, then calculate the minimum, maximum, total and average marks for a selected student range. The app is a static HTML, CSS and JavaScript project with no server and no build step. Data is saved in the browser with localStorage.

## 2. Problem

Teachers and students often need to keep a simple mark list and quickly answer questions such as “what is the average from roll 104 to 107?” or “who scored the lowest in positions 3 to 6?” Spreadsheets can do this, but they are heavier than necessary for a short exercise. This project gives a focused tool that demonstrates input validation, list management and range statistics.

## 3. Goals

- Let a user add, edit and delete student records.
- Keep roll numbers unique and marks inside the range 0–100.
- Show the roster in a clear table, ordered by roll number.
- Compute minimum, maximum, total and average for a chosen range.
- Show which students hold the minimum and maximum.
- Work entirely offline after the files are opened, with no backend.
- Keep calculation logic in a pure module that can be unit tested.

## 4. Users

- **Primary:** a student submitting this as a programming assignment.
- **Secondary:** a teacher or classmate trying the demo roster and running a range calculation.

No login or roles are required.

## 5. Functional requirements

1. **Add a student.** The form collects roll number, name and marks. On submit, the app validates the input and, if valid, appends the student and persists the list.
2. **Unique roll numbers.** A new or edited record cannot reuse a roll number that already exists (comparison is case-insensitive, after trimming spaces).
3. **Mark range.** Marks must be a finite number from 0 to 100 inclusive. Decimals are allowed.
4. **Update marks.** A row can be edited inline. Name and marks are editable; the roll number stays as the identifier. Save applies the same validation. Cancel discards the draft.
5. **Delete.** Deleting a student asks for confirmation and then removes that record.
6. **Listing.** Students are listed in a table sorted by roll number (numeric-aware). Each row shows a 1-based position index, roll number, name, marks and actions.
7. **Range selection.** The user picks a start and an end in one of two modes:
   - **By position:** 1-based inclusive indexes in the sorted list.
   - **By roll number:** start and end roll numbers must exist. Every student between them in sort order is included.
8. **Statistics.** For a valid range the app shows:
   - Minimum marks, and the student(s) who hold it.
   - Maximum marks, and the student(s) who hold it.
   - Total of marks in the range.
   - Average, rounded to two decimal places.
   - How many students are in the range.
9. **Invalid or empty ranges.** Clear error messages are shown when there are no students, a bound is missing, a position is out of range or not a whole number, a roll number is not found, or the start comes after the end. Statistic cards stay hidden until the range is valid.
10. **Sample data.** A button loads a sample roster of 10 students. If records already exist, the user must confirm replacement.
11. **Clear all.** A button removes every record after confirmation.
12. **Persistence.** The current list is stored in `localStorage` under `smms.students.v1` and restored on reload.

## 6. Non-functional requirements

- Plain HTML, CSS and vanilla JavaScript. ES modules are allowed. No framework, bundler, or backend.
- The app must run by opening `index.html` or serving the folder with any static file server.
- Layout should work on a desktop browser and remain usable on a narrow screen.
- Design should be modern, minimal and uncluttered, with a warm neutral palette and a yellow/black accent, not a blue-default look.
- Calculation logic must live in `marks.js` and stay free of DOM code.
- Tests must run with `node --test` and no extra dependencies.
- No personal data should leave the browser.

## 7. Data model

A student record:

| Field | Type | Rules |
| --- | --- | --- |
| `roll` | string | Required, trimmed, 1–20 characters, unique (case-insensitive). |
| `name` | string | Required, trimmed, 1–80 characters. |
| `marks` | number | Required, finite, 0 ≤ marks ≤ 100. |

The persisted value is a JSON array of these objects. The on-screen index is not stored; it is the position in the list after sorting by `roll`.

`computeStats(students, from, to, mode)` returns either `{ ok: false, error }` or `{ ok: true, count, students, min, max, total, average, minStudents, maxStudents }`.

## 8. UI flow

1. The user opens the page and sees a header, an add form, an empty table (or the restored list), and the range panel.
2. The user adds a student, or loads sample data.
3. The table updates and is kept in roll-number order.
4. The user can edit a row, save or cancel, or delete with confirmation.
5. The user chooses “By position” or “By roll number”, types start and end values, and sees live results or an error.
6. Optional: the user clears all records and starts again.

## 9. Edge cases

- Empty roster: statistics report “No students available.”
- Single-student range (from equals to): min, max, total and average all equal that student’s marks.
- Tied min or max: every tied student is listed.
- Marks of 0 and 100 are valid.
- Decimal marks are allowed; the average is rounded to two decimals (for example 31 / 3 = 10.33).
- Roll numbers such as `"2"` and `"10"` sort numerically, not as plain text.
- Leading or trailing spaces are trimmed before validation and storage.
- A start bound after the end bound is rejected, not silently swapped.
- A roll that does not exist is rejected.
- Positions below 1 or above the list length are rejected.
- Non-integer positions (for example 1.5) are rejected.
- Corrupt localStorage is ignored and treated as an empty list.
- Clearing or replacing data always asks for confirmation when records already exist.

## 10. Acceptance criteria

- [ ] A valid student can be added and then appears in the sorted table.
- [ ] Duplicate roll numbers and marks outside 0–100 are rejected with a visible message.
- [ ] A student’s marks (and name) can be updated inline and survive a page reload.
- [ ] Delete asks for confirmation and then removes the row.
- [ ] For sample students in positions 3–6, the app shows min 54 (Arjun Patel), max 100 (Vikram Singh), total 330, average 82.50.
- [ ] For roll numbers 104–107, the app shows min 54, max 100, total 309, average 77.25.
- [ ] Invalid ranges show an error and do not display stale statistics.
- [ ] Tied scores name every matching student.
- [ ] `node --test marks.test.js` passes with no extra packages.
- [ ] Opening `index.html` is enough to use the app.

## 11. Out of scope

- User accounts, authentication, or a remote database.
- Subject-wise or exam-wise marks (only one mark per student).
- Charts, PDF export, CSV import/export, or printing layouts.
- Grading letters, pass/fail rules, or class rank beyond the range min/max.
- Deployment, hosting, or a CI pipeline.
- Mobile-native apps.

## 12. Future scope

- Multiple subjects or exam terms per student.
- CSV import and export.
- Passing threshold and letter grades.
- Search and filter by name.
- Optional cloud sync if the project later gains a backend.

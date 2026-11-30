import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import {
  SAMPLE_STUDENTS,
  rollsEqual,
  sortStudents,
  validateStudent,
} from "./marks.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DEFAULT_DB_PATH = path.join(__dirname, "..", "data", "students.db");

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

function firstError(errors) {
  return Object.values(errors)[0] || "Invalid request.";
}

function statusForErrors(errors) {
  return errors.roll && /already in use/i.test(errors.roll) ? 409 : 400;
}

function toStudent(row) {
  return {
    roll: String(row.roll),
    name: String(row.name),
    marks: Number(row.marks),
  };
}

export function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      roll TEXT PRIMARY KEY COLLATE NOCASE,
      name TEXT NOT NULL,
      marks REAL NOT NULL
    );
  `);
}

/**
 * Open a SQLite database, creating the file and schema on first use.
 * Pass ":memory:" for tests.
 */
export function createDb(filepath = DEFAULT_DB_PATH) {
  if (filepath !== ":memory:") {
    fs.mkdirSync(path.dirname(filepath), { recursive: true });
  }
  const db = new DatabaseSync(filepath);
  migrate(db);
  return db;
}

export function listStudents(db) {
  const rows = db.prepare("SELECT roll, name, marks FROM students").all();
  return sortStudents(rows.map(toStudent));
}

export function getStudent(db, roll) {
  const row = db
    .prepare("SELECT roll, name, marks FROM students WHERE roll = ?")
    .get(String(roll ?? "").trim());
  return row ? toStudent(row) : null;
}

export function createStudent(db, input) {
  const result = validateStudent(input, listStudents(db));
  if (!result.ok) {
    throw new HttpError(statusForErrors(result.errors), firstError(result.errors), result.errors);
  }
  db.prepare("INSERT INTO students (roll, name, marks) VALUES (?, ?, ?)").run(
    result.student.roll,
    result.student.name,
    result.student.marks
  );
  return result.student;
}

export function updateStudent(db, roll, input) {
  const existing = listStudents(db);
  const current = existing.find((s) => rollsEqual(s.roll, roll));
  if (!current) {
    throw new HttpError(404, `Roll number ${String(roll ?? "").trim() || roll} was not found.`);
  }
  if (input?.name === undefined && input?.marks === undefined) {
    throw new HttpError(400, "Provide a name and/or marks to update.");
  }
  const result = validateStudent(
    {
      roll: current.roll,
      name: input.name === undefined ? current.name : input.name,
      marks: input.marks === undefined ? current.marks : input.marks,
    },
    existing,
    { ignoreRoll: current.roll }
  );
  if (!result.ok) {
    throw new HttpError(statusForErrors(result.errors), firstError(result.errors), result.errors);
  }
  db.prepare("UPDATE students SET name = ?, marks = ? WHERE roll = ?").run(
    result.student.name,
    result.student.marks,
    current.roll
  );
  return result.student;
}

export function deleteStudent(db, roll) {
  const current = getStudent(db, roll);
  if (!current) {
    throw new HttpError(404, `Roll number ${String(roll ?? "").trim() || roll} was not found.`);
  }
  db.prepare("DELETE FROM students WHERE roll = ?").run(current.roll);
  return current;
}

export function seedStudents(db) {
  db.exec("DELETE FROM students");
  const insert = db.prepare(
    "INSERT INTO students (roll, name, marks) VALUES (?, ?, ?)"
  );
  for (const student of SAMPLE_STUDENTS) {
    insert.run(student.roll, student.name, student.marks);
  }
  return listStudents(db);
}

export function clearStudents(db) {
  db.exec("DELETE FROM students");
}

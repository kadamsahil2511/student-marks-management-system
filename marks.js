/**
 * Pure marks-and-range logic. No DOM. Safe to unit test with `node --test`.
 */

export function normalizeRoll(roll) {
  return String(roll ?? "").trim();
}

export function normalizeName(name) {
  return String(name ?? "").trim();
}

export function parseMarks(value) {
  if (value === "" || value === null || value === undefined) return NaN;
  const n = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

export function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function compareRolls(a, b) {
  return normalizeRoll(a).localeCompare(normalizeRoll(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export function sortStudents(students) {
  return [...students].sort((a, b) => compareRolls(a.roll, b.roll));
}

export function rollsEqual(a, b) {
  return normalizeRoll(a).toLowerCase() === normalizeRoll(b).toLowerCase();
}

/**
 * Validate a student record.
 * @param {{roll: unknown, name: unknown, marks: unknown}} input
 * @param {Array<{roll: string}>} existing
 * @param {{ignoreRoll?: string}} [options]
 * @returns {{ok: boolean, errors: Record<string, string>, student?: {roll: string, name: string, marks: number}}}
 */
export function validateStudent(input, existing = [], options = {}) {
  const errors = {};
  const roll = normalizeRoll(input?.roll);
  const name = normalizeName(input?.name);
  const marks = parseMarks(input?.marks);

  if (!roll) {
    errors.roll = "Roll number is required.";
  } else if (roll.length > 20) {
    errors.roll = "Roll number must be 20 characters or fewer.";
  } else {
    const taken = existing.some(
      (s) =>
        rollsEqual(s.roll, roll) &&
        !(options.ignoreRoll && rollsEqual(s.roll, options.ignoreRoll))
    );
    if (taken) errors.roll = "This roll number is already in use.";
  }

  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length > 80) {
    errors.name = "Name must be 80 characters or fewer.";
  }

  if (!Number.isFinite(marks)) {
    errors.marks = "Marks must be a number.";
  } else if (marks < 0 || marks > 100) {
    errors.marks = "Marks must be between 0 and 100.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, errors: {}, student: { roll, name, marks } };
}

function parsePosition(value, label) {
  const raw = String(value ?? "").trim();
  if (raw === "") return { error: `${label} position is required.` };
  const n = Number(raw);
  if (!Number.isInteger(n)) {
    return { error: `${label} position must be a whole number.` };
  }
  return { value: n };
}

function findRollIndex(sorted, roll, label) {
  const key = normalizeRoll(roll);
  if (!key) return { error: `${label} roll number is required.` };
  const index = sorted.findIndex((s) => rollsEqual(s.roll, key));
  if (index === -1) {
    return { error: `Roll number ${key} was not found.` };
  }
  return { index };
}

/**
 * Compute minimum, maximum, total and average marks for a selected range.
 *
 * @param {Array<{roll: string, name: string, marks: number}>} students
 * @param {string|number} from start position (1-based) or start roll number
 * @param {string|number} to end position (1-based) or end roll number
 * @param {'position'|'roll'} [mode='position']
 * @returns {{
 *   ok: boolean,
 *   error?: string,
 *   count?: number,
 *   students?: Array,
 *   min?: number,
 *   max?: number,
 *   total?: number,
 *   average?: number,
 *   minStudents?: Array,
 *   maxStudents?: Array
 * }}
 */
export function computeStats(students, from, to, mode = "position") {
  if (!Array.isArray(students) || students.length === 0) {
    return { ok: false, error: "No students available." };
  }

  const sorted = sortStudents(students);
  let startIndex;
  let endIndex;

  if (mode === "roll") {
    const start = findRollIndex(sorted, from, "Start");
    if (start.error) return { ok: false, error: start.error };
    const end = findRollIndex(sorted, to, "End");
    if (end.error) return { ok: false, error: end.error };
    startIndex = start.index;
    endIndex = end.index;
    if (startIndex > endIndex) {
      return {
        ok: false,
        error: "Start roll comes after end roll in the list. Swap them or pick a valid range.",
      };
    }
  } else {
    const start = parsePosition(from, "Start");
    if (start.error) return { ok: false, error: start.error };
    const end = parsePosition(to, "End");
    if (end.error) return { ok: false, error: end.error };
    if (start.value < 1 || end.value > sorted.length) {
      return {
        ok: false,
        error: `Positions must be between 1 and ${sorted.length}.`,
      };
    }
    if (start.value > end.value) {
      return {
        ok: false,
        error: "Start position cannot be after end position.",
      };
    }
    startIndex = start.value - 1;
    endIndex = end.value - 1;
  }

  const range = sorted.slice(startIndex, endIndex + 1);
  if (range.length === 0) {
    return { ok: false, error: "The selected range is empty." };
  }

  const marks = range.map((s) => s.marks);
  const min = Math.min(...marks);
  const max = Math.max(...marks);
  const total = round2(marks.reduce((sum, n) => sum + n, 0));
  const average = round2(total / range.length);

  return {
    ok: true,
    count: range.length,
    students: range,
    min,
    max,
    total,
    average,
    minStudents: range.filter((s) => s.marks === min),
    maxStudents: range.filter((s) => s.marks === max),
  };
}

export const SAMPLE_STUDENTS = [
  { roll: "101", name: "Aisha Khan", marks: 92 },
  { roll: "102", name: "Rohan Mehta", marks: 76 },
  { roll: "103", name: "Priya Nair", marks: 88 },
  { roll: "104", name: "Arjun Patel", marks: 54 },
  { roll: "105", name: "Sarah George", marks: 88 },
  { roll: "106", name: "Vikram Singh", marks: 100 },
  { roll: "107", name: "Meera Joshi", marks: 67 },
  { roll: "108", name: "Kabir Ali", marks: 43 },
  { roll: "109", name: "Ananya Rao", marks: 81 },
  { roll: "110", name: "Dev Sharma", marks: 0 },
];

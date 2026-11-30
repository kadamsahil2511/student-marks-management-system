import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  compareRolls,
  computeStats,
  SAMPLE_STUDENTS,
  sortStudents,
  validateStudent,
  round2,
} from "./marks.js";

const roster = SAMPLE_STUDENTS;

describe("sortStudents", () => {
  it("orders roll numbers numerically even when they are strings", () => {
    const mixed = [
      { roll: "10", name: "Ten", marks: 10 },
      { roll: "2", name: "Two", marks: 20 },
      { roll: "1", name: "One", marks: 30 },
    ];
    assert.deepEqual(
      sortStudents(mixed).map((s) => s.roll),
      ["1", "2", "10"]
    );
  });

  it("does not mutate the original array", () => {
    const original = [
      { roll: "2", name: "B", marks: 1 },
      { roll: "1", name: "A", marks: 2 },
    ];
    const copy = [...original];
    sortStudents(original);
    assert.deepEqual(original, copy);
  });
});

describe("compareRolls", () => {
  it("treats rolls as case-insensitive", () => {
    assert.equal(compareRolls("A1", "a1"), 0);
  });
});

describe("validateStudent", () => {
  it("accepts a valid student", () => {
    const result = validateStudent(
      { roll: " 201 ", name: "  Nisha  ", marks: "85.5" },
      roster
    );
    assert.equal(result.ok, true);
    assert.deepEqual(result.student, {
      roll: "201",
      name: "Nisha",
      marks: 85.5,
    });
  });

  it("rejects a duplicate roll number", () => {
    const result = validateStudent(
      { roll: "101", name: "Someone", marks: 50 },
      roster
    );
    assert.equal(result.ok, false);
    assert.match(result.errors.roll, /already in use/i);
  });

  it("allows the same roll when it is the record being edited", () => {
    const result = validateStudent(
      { roll: "101", name: "Aisha Khan", marks: 95 },
      roster,
      { ignoreRoll: "101" }
    );
    assert.equal(result.ok, true);
  });

  it("rejects marks outside 0-100 and missing fields", () => {
    assert.equal(
      validateStudent({ roll: "", name: "", marks: "" }, []).ok,
      false
    );
    assert.match(
      validateStudent({ roll: "1", name: "A", marks: -1 }, []).errors.marks,
      /0 and 100/
    );
    assert.match(
      validateStudent({ roll: "1", name: "A", marks: 101 }, []).errors.marks,
      /0 and 100/
    );
    assert.equal(
      validateStudent({ roll: "1", name: "A", marks: 0 }, []).ok,
      true
    );
    assert.equal(
      validateStudent({ roll: "1", name: "A", marks: 100 }, []).ok,
      true
    );
  });
});

describe("computeStats (position mode)", () => {
  it("computes min, max, total and average for a mid range", () => {
    // Positions 3-6: Priya 88, Arjun 54, Sarah 88, Vikram 100
    const result = computeStats(roster, 3, 6, "position");
    assert.equal(result.ok, true);
    assert.equal(result.count, 4);
    assert.equal(result.min, 54);
    assert.equal(result.max, 100);
    assert.equal(result.total, 330);
    assert.equal(result.average, 82.5);
    assert.deepEqual(
      result.minStudents.map((s) => s.name),
      ["Arjun Patel"]
    );
    assert.deepEqual(
      result.maxStudents.map((s) => s.name),
      ["Vikram Singh"]
    );
  });

  it("includes tied students for min and max", () => {
    // Positions 3-5: 88, 54, 88
    const result = computeStats(roster, 3, 5, "position");
    assert.equal(result.ok, true);
    assert.equal(result.max, 88);
    assert.deepEqual(
      result.maxStudents.map((s) => s.roll),
      ["103", "105"]
    );
  });

  it("works for a single-student range", () => {
    const result = computeStats(roster, 10, 10, "position");
    assert.equal(result.ok, true);
    assert.equal(result.min, 0);
    assert.equal(result.max, 0);
    assert.equal(result.total, 0);
    assert.equal(result.average, 0);
    assert.equal(result.minStudents[0].name, "Dev Sharma");
  });

  it("rounds the average to two decimal places", () => {
    const students = [
      { roll: "1", name: "A", marks: 10 },
      { roll: "2", name: "B", marks: 10 },
      { roll: "3", name: "C", marks: 11 },
    ];
    const result = computeStats(students, 1, 3, "position");
    assert.equal(result.ok, true);
    assert.equal(result.total, 31);
    assert.equal(result.average, 10.33);
    assert.equal(round2(31 / 3), 10.33);
  });

  it("rejects empty, inverted and out-of-bounds ranges", () => {
    assert.equal(computeStats([], 1, 2, "position").ok, false);
    assert.match(computeStats([], 1, 2).error, /No students/);

    const inverted = computeStats(roster, 5, 2, "position");
    assert.equal(inverted.ok, false);
    assert.match(inverted.error, /cannot be after/);

    const high = computeStats(roster, 1, 99, "position");
    assert.equal(high.ok, false);
    assert.match(high.error, /between 1 and 10/);

    const missing = computeStats(roster, "", 3, "position");
    assert.equal(missing.ok, false);
    assert.match(missing.error, /required/);

    const notInt = computeStats(roster, 1.5, 3, "position");
    assert.equal(notInt.ok, false);
    assert.match(notInt.error, /whole number/);
  });
});

describe("computeStats (roll mode)", () => {
  it("includes every student between two existing roll numbers", () => {
    const result = computeStats(roster, "104", "107", "roll");
    assert.equal(result.ok, true);
    assert.deepEqual(
      result.students.map((s) => s.roll),
      ["104", "105", "106", "107"]
    );
    assert.equal(result.min, 54);
    assert.equal(result.max, 100);
    assert.equal(result.total, 309);
    assert.equal(result.average, 77.25);
  });

  it("finds rolls case-insensitively", () => {
    const students = [
      { roll: "A1", name: "Ada", marks: 40 },
      { roll: "A2", name: "Ben", marks: 60 },
    ];
    const result = computeStats(students, "a1", "a2", "roll");
    assert.equal(result.ok, true);
    assert.equal(result.average, 50);
  });

  it("rejects missing or inverted rolls", () => {
    const missing = computeStats(roster, "999", "107", "roll");
    assert.equal(missing.ok, false);
    assert.match(missing.error, /999 was not found/);

    const inverted = computeStats(roster, "107", "104", "roll");
    assert.equal(inverted.ok, false);
    assert.match(inverted.error, /comes after end roll/);
  });
});

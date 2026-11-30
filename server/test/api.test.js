import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db.js";

let db;
let app;

beforeEach(() => {
  db = createDb(":memory:");
  app = createApp(db);
});

afterEach(() => {
  db.close();
});

describe("students API", () => {
  it("lists students sorted by roll number", async () => {
    await request(app).post("/api/students").send({ roll: "10", name: "Ten", marks: 10 });
    await request(app).post("/api/students").send({ roll: "2", name: "Two", marks: 20 });

    const res = await request(app).get("/api/students").expect(200);
    assert.deepEqual(
      res.body.students.map((s) => s.roll),
      ["2", "10"]
    );
  });

  it("creates a student and rejects duplicates and invalid marks", async () => {
    const created = await request(app)
      .post("/api/students")
      .send({ roll: " 111 ", name: " Nisha ", marks: "85" })
      .expect(201);
    assert.deepEqual(created.body.student, { roll: "111", name: "Nisha", marks: 85 });

    const dup = await request(app)
      .post("/api/students")
      .send({ roll: "111", name: "Other", marks: 50 })
      .expect(409);
    assert.match(dup.body.error, /already in use/i);
    assert.equal(dup.body.errors.roll, dup.body.error);

    const bad = await request(app)
      .post("/api/students")
      .send({ roll: "112", name: "Bad", marks: 140 })
      .expect(400);
    assert.match(bad.body.error, /0 and 100/);
  });

  it("updates and deletes a student, returning 404 when missing", async () => {
    await request(app).post("/api/seed").expect(200);

    const updated = await request(app)
      .put("/api/students/101")
      .send({ name: "Aisha K.", marks: 95 })
      .expect(200);
    assert.equal(updated.body.student.marks, 95);
    assert.equal(updated.body.student.name, "Aisha K.");

    const fetched = await request(app).get("/api/students/101").expect(200);
    assert.equal(fetched.body.student.marks, 95);

    await request(app).delete("/api/students/101").expect(200);
    await request(app).get("/api/students/101").expect(404);
    await request(app).delete("/api/students/101").expect(404);
    await request(app).put("/api/students/101").send({ marks: 10 }).expect(404);
  });
});

describe("stats, seed and clear API", () => {
  it("returns range statistics for position and roll modes", async () => {
    await request(app).post("/api/seed").expect(200);

    const byPos = await request(app)
      .get("/api/stats")
      .query({ from: 3, to: 6, mode: "position" })
      .expect(200);
    assert.equal(byPos.body.min, 54);
    assert.equal(byPos.body.max, 100);
    assert.equal(byPos.body.total, 330);
    assert.equal(byPos.body.average, 82.5);
    assert.equal(byPos.body.count, 4);
    assert.equal(byPos.body.minStudents[0].name, "Arjun Patel");
    assert.equal(byPos.body.maxStudents[0].name, "Vikram Singh");

    const byRoll = await request(app)
      .get("/api/stats")
      .query({ from: "104", to: "107", mode: "roll" })
      .expect(200);
    assert.equal(byRoll.body.total, 309);
    assert.equal(byRoll.body.average, 77.25);
  });

  it("returns 400 for an invalid range", async () => {
    await request(app).post("/api/seed").expect(200);
    const res = await request(app)
      .get("/api/stats")
      .query({ from: 8, to: 2, mode: "position" })
      .expect(400);
    assert.match(res.body.error, /cannot be after/);
  });

  it("seeds sample data and clears the database", async () => {
    const seeded = await request(app).post("/api/seed").expect(200);
    assert.equal(seeded.body.students.length, 10);

    const cleared = await request(app).post("/api/clear").expect(200);
    assert.deepEqual(cleared.body.students, []);

    const list = await request(app).get("/api/students").expect(200);
    assert.deepEqual(list.body.students, []);

    const emptyStats = await request(app)
      .get("/api/stats")
      .query({ from: 1, to: 1, mode: "position" })
      .expect(400);
    assert.match(emptyStats.body.error, /No students/);
  });
});

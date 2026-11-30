import express from "express";
import {
  HttpError,
  clearStudents,
  createStudent,
  deleteStudent,
  getStudent,
  listStudents,
  seedStudents,
  updateStudent,
} from "./db.js";
import { computeStats } from "./marks.js";

export function createApp(db) {
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/students", (_req, res) => {
    res.json({ students: listStudents(db) });
  });

  app.post("/api/students", (req, res, next) => {
    try {
      const student = createStudent(db, req.body ?? {});
      res.status(201).json({ student });
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/students/:roll", (req, res, next) => {
    try {
      const student = getStudent(db, req.params.roll);
      if (!student) {
        throw new HttpError(404, `Roll number ${req.params.roll} was not found.`);
      }
      res.json({ student });
    } catch (err) {
      next(err);
    }
  });

  app.put("/api/students/:roll", (req, res, next) => {
    try {
      const student = updateStudent(db, req.params.roll, req.body ?? {});
      res.json({ student });
    } catch (err) {
      next(err);
    }
  });

  app.delete("/api/students/:roll", (req, res, next) => {
    try {
      const student = deleteStudent(db, req.params.roll);
      res.json({ ok: true, student });
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/stats", (req, res, next) => {
    try {
      const mode = String(req.query.mode ?? "position").trim() || "position";
      const result = computeStats(
        listStudents(db),
        req.query.from,
        req.query.to,
        mode
      );
      if (!result.ok) {
        throw new HttpError(400, result.error);
      }
      res.json({
        count: result.count,
        min: result.min,
        max: result.max,
        total: result.total,
        average: result.average,
        minStudents: result.minStudents,
        maxStudents: result.maxStudents,
        students: result.students,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/seed", (_req, res) => {
    const students = seedStudents(db);
    res.json({ ok: true, students });
  });

  app.post("/api/clear", (_req, res) => {
    clearStudents(db);
    res.json({ ok: true, students: [] });
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) {
      const body = { error: err.message };
      if (err.errors) body.errors = err.errors;
      return res.status(err.status).json(body);
    }
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON body." });
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error." });
  });

  return app;
}

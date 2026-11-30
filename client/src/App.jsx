import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api.js";

function formatMarks(value) {
  return Number.isInteger(value) ? String(value) : Number(value).toFixed(2);
}

function namesList(list = []) {
  return list.map((s) => `${s.name} (${s.roll})`).join(", ");
}

const emptyForm = { roll: "", name: "", marks: "" };

export default function App() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [editingRoll, setEditingRoll] = useState(null);
  const [draft, setDraft] = useState({ name: "", marks: "" });
  const [mode, setMode] = useState("position");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [stats, setStats] = useState(null);
  const [rangeError, setRangeError] = useState("");
  const [banner, setBanner] = useState("");
  const [loading, setLoading] = useState(true);

  const countLabel = useMemo(() => {
    const n = students.length;
    return `${n} record${n === 1 ? "" : "s"}`;
  }, [students.length]);

  const loadStudents = useCallback(async () => {
    const data = await api.list();
    setStudents(data.students);
    return data.students;
  }, []);

  useEffect(() => {
    loadStudents()
      .catch((err) => setBanner(err.message))
      .finally(() => setLoading(false));
  }, [loadStudents]);

  useEffect(() => {
    if (!from && !to) {
      setStats(null);
      setRangeError("");
      return;
    }
    let cancelled = false;
    api
      .stats(from, to, mode)
      .then((data) => {
        if (cancelled) return;
        setStats(data);
        setRangeError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setStats(null);
        setRangeError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [from, to, mode, students]);

  async function handleAdd(event) {
    event.preventDefault();
    setBanner("");
    try {
      const data = await api.create(form);
      setStudents((current) =>
        [...current, data.student].toSorted((a, b) =>
          a.roll.localeCompare(b.roll, undefined, { numeric: true, sensitivity: "base" })
        )
      );
      setForm(emptyForm);
      setFormErrors({});
    } catch (err) {
      if (err.errors) setFormErrors(err.errors);
      else setBanner(err.message);
    }
  }

  async function handleSave(roll) {
    setBanner("");
    try {
      const data = await api.update(roll, draft);
      setStudents((current) =>
        current.map((s) => (s.roll === roll ? data.student : s))
      );
      setEditingRoll(null);
    } catch (err) {
      window.alert(err.message);
    }
  }

  async function handleDelete(student) {
    const ok = window.confirm(
      `Delete ${student.name} (roll ${student.roll})? This cannot be undone.`
    );
    if (!ok) return;
    setBanner("");
    try {
      await api.remove(student.roll);
      setStudents((current) => current.filter((s) => s.roll !== student.roll));
      if (editingRoll === student.roll) setEditingRoll(null);
    } catch (err) {
      setBanner(err.message);
    }
  }

  async function handleSeed() {
    if (students.length > 0) {
      const ok = window.confirm(
        "Replace the current list with the sample roster of 10 students?"
      );
      if (!ok) return;
    }
    setBanner("");
    try {
      const data = await api.seed();
      setStudents(data.students);
      if (!from && !to) {
        setFrom("1");
        setTo(String(data.students.length));
      }
    } catch (err) {
      setBanner(err.message);
    }
  }

  async function handleClear() {
    if (students.length === 0) return;
    const ok = window.confirm("Clear all students from the database?");
    if (!ok) return;
    setBanner("");
    try {
      await api.clear();
      setStudents([]);
      setFrom("");
      setTo("");
      setStats(null);
      setRangeError("");
    } catch (err) {
      setBanner(err.message);
    }
  }

  const fromLabel = mode === "roll" ? "From (roll no.)" : "From (position)";
  const toLabel = mode === "roll" ? "To (roll no.)" : "To (position)";
  const fromPlaceholder = mode === "roll" ? "101" : "1";
  const toPlaceholder = mode === "roll" ? "110" : String(Math.max(students.length, 1));

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Gradebook</p>
          <h1>
            Student Marks <em>Management System</em>
          </h1>
          <p className="lede">
            Store and update individual student marks, then calculate the
            minimum, maximum, total and average within a selected range.
          </p>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-ghost" onClick={handleSeed}>
            Load sample data
          </button>
          <button type="button" className="btn btn-ghost danger" onClick={handleClear}>
            Clear all
          </button>
        </div>
      </header>

      {banner ? <p className="banner">{banner}</p> : null}

      <section className="panel add-panel" aria-labelledby="add-heading">
        <h2 id="add-heading">Add a student</h2>
        <form onSubmit={handleAdd} noValidate>
          <div className="field">
            <label htmlFor="roll-input">Roll number</label>
            <input
              id="roll-input"
              value={form.roll}
              onChange={(e) => setForm({ ...form, roll: e.target.value })}
              className={formErrors.roll ? "invalid" : ""}
              type="text"
              autoComplete="off"
              maxLength={20}
              placeholder="e.g. 111"
              required
            />
            {formErrors.roll ? <p className="field-error">{formErrors.roll}</p> : null}
          </div>
          <div className="field field-grow">
            <label htmlFor="name-input">Name</label>
            <input
              id="name-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={formErrors.name ? "invalid" : ""}
              type="text"
              autoComplete="off"
              maxLength={80}
              placeholder="Student name"
              required
            />
            {formErrors.name ? <p className="field-error">{formErrors.name}</p> : null}
          </div>
          <div className="field field-marks">
            <label htmlFor="marks-input">Marks (0–100)</label>
            <input
              id="marks-input"
              value={form.marks}
              onChange={(e) => setForm({ ...form, marks: e.target.value })}
              className={formErrors.marks ? "invalid" : ""}
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="0–100"
              required
            />
            {formErrors.marks ? <p className="field-error">{formErrors.marks}</p> : null}
          </div>
          <div className="field field-submit">
            <button type="submit" className="btn btn-primary">
              Add student
            </button>
          </div>
        </form>
      </section>

      <div className="layout">
        <section className="panel" aria-labelledby="list-heading">
          <div className="panel-head">
            <h2 id="list-heading">Students</h2>
            <p className="count">{loading ? "Loading…" : countLabel}</p>
          </div>
          <div className="table-wrap">
            <table className="roster">
              <thead>
                <tr>
                  <th scope="col" className="col-index">
                    #
                  </th>
                  <th scope="col">Roll no.</th>
                  <th scope="col">Name</th>
                  <th scope="col" className="col-marks">
                    Marks
                  </th>
                  <th scope="col" className="col-actions">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((student, index) => {
                  const isEditing = editingRoll === student.roll;
                  return (
                    <tr key={student.roll}>
                      <td className="idx">{index + 1}</td>
                      <td className="roll">{student.roll}</td>
                      <td>
                        {isEditing ? (
                          <input
                            className="edit-input name"
                            type="text"
                            maxLength={80}
                            value={draft.name}
                            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                            aria-label="Edit name"
                          />
                        ) : (
                          student.name
                        )}
                      </td>
                      <td className={student.marks < 40 && !isEditing ? "marks low" : "marks"}>
                        {isEditing ? (
                          <input
                            className="edit-input"
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={draft.marks}
                            onChange={(e) => setDraft({ ...draft, marks: e.target.value })}
                            aria-label="Edit marks"
                          />
                        ) : (
                          formatMarks(student.marks)
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                className="btn-tiny"
                                onClick={() => handleSave(student.roll)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn-tiny"
                                onClick={() => setEditingRoll(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="btn-tiny"
                                onClick={() => {
                                  setEditingRoll(student.roll);
                                  setDraft({ name: student.name, marks: student.marks });
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn-tiny danger"
                                onClick={() => handleDelete(student)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!loading && students.length === 0 ? (
              <p className="empty">
                No students yet. Add one above, or load the sample roster.
              </p>
            ) : null}
          </div>
        </section>

        <section className="panel stats-panel" aria-labelledby="stats-heading">
          <h2 id="stats-heading">Range statistics</h2>
          <p className="hint">
            Choose a start and end student, either by position in the sorted
            list or by roll number. Statistics include everyone in between.
          </p>

          <fieldset className="mode-switch">
            <legend className="sr-only">Range mode</legend>
            <label className="chip">
              <input
                type="radio"
                name="mode"
                value="position"
                checked={mode === "position"}
                onChange={() => setMode("position")}
              />
              By position
            </label>
            <label className="chip">
              <input
                type="radio"
                name="mode"
                value="roll"
                checked={mode === "roll"}
                onChange={() => setMode("roll")}
              />
              By roll number
            </label>
          </fieldset>

          <div className="range-form">
            <div className="field">
              <label htmlFor="from-input">{fromLabel}</label>
              <input
                id="from-input"
                type="text"
                inputMode="numeric"
                placeholder={fromPlaceholder}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="to-input">{toLabel}</label>
              <input
                id="to-input"
                type="text"
                inputMode="numeric"
                placeholder={toPlaceholder}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>

          {rangeError ? <p className="range-error">{rangeError}</p> : null}

          {stats ? (
            <div className="stat-grid">
              <article className="stat">
                <p className="stat-label">Minimum</p>
                <p className="stat-value">{formatMarks(stats.min)}</p>
                <p className="stat-who">Held by {namesList(stats.minStudents)}</p>
              </article>
              <article className="stat">
                <p className="stat-label">Maximum</p>
                <p className="stat-value">{formatMarks(stats.max)}</p>
                <p className="stat-who">Held by {namesList(stats.maxStudents)}</p>
              </article>
              <article className="stat">
                <p className="stat-label">Total</p>
                <p className="stat-value">{formatMarks(stats.total)}</p>
                <p className="stat-who">
                  {stats.count} student{stats.count === 1 ? "" : "s"} in range
                </p>
              </article>
              <article className="stat accent">
                <p className="stat-label">Average</p>
                <p className="stat-value">{Number(stats.average).toFixed(2)}</p>
                <p className="stat-who">Rounded to 2 decimals</p>
              </article>
            </div>
          ) : null}
        </section>
      </div>

      <footer className="foot">
        <p>Marks are stored in a local SQLite database through the Express API.</p>
      </footer>
    </div>
  );
}

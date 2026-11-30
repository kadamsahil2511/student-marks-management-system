import {
  SAMPLE_STUDENTS,
  computeStats,
  sortStudents,
  validateStudent,
} from "./marks.js";

const STORAGE_KEY = "smms.students.v1";

const els = {
  addForm: document.querySelector("#add-form"),
  seedBtn: document.querySelector("#seed-btn"),
  clearBtn: document.querySelector("#clear-btn"),
  rows: document.querySelector("#student-rows"),
  empty: document.querySelector("#empty-state"),
  count: document.querySelector("#student-count"),
  fromInput: document.querySelector("#from-input"),
  toInput: document.querySelector("#to-input"),
  fromLabel: document.querySelector("#from-label"),
  toLabel: document.querySelector("#to-label"),
  rangeError: document.querySelector("#range-error"),
  statGrid: document.querySelector("#stat-grid"),
  statMin: document.querySelector("#stat-min"),
  statMax: document.querySelector("#stat-max"),
  statTotal: document.querySelector("#stat-total"),
  statAverage: document.querySelector("#stat-average"),
  statMinWho: document.querySelector("#stat-min-who"),
  statMaxWho: document.querySelector("#stat-max-who"),
  statCount: document.querySelector("#stat-count"),
};

let students = loadStudents();
let editingRoll = null;

function loadStudents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function getMode() {
  return document.querySelector('input[name="mode"]:checked')?.value ?? "position";
}

function formatMarks(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function namesList(list) {
  return list.map((s) => `${s.name} (${s.roll})`).join(", ");
}

function setFieldErrors(form, errors = {}) {
  form.querySelectorAll(".field-error").forEach((el) => {
    const key = el.dataset.errorFor;
    if (errors[key]) {
      el.hidden = false;
      el.textContent = errors[key];
      form.querySelector(`[name="${key}"]`)?.classList.add("invalid");
    } else {
      el.hidden = true;
      el.textContent = "";
      form.querySelector(`[name="${key}"]`)?.classList.remove("invalid");
    }
  });
}

function renderTable() {
  const sorted = sortStudents(students);
  els.count.textContent = `${sorted.length} record${sorted.length === 1 ? "" : "s"}`;
  els.empty.hidden = sorted.length > 0;
  els.rows.innerHTML = "";

  sorted.forEach((student, index) => {
    const tr = document.createElement("tr");
    const isEditing = editingRoll === student.roll;

    if (isEditing) {
      tr.innerHTML = `
        <td class="idx">${index + 1}</td>
        <td class="roll">${escapeHtml(student.roll)}</td>
        <td>
          <input class="edit-input" data-edit="name" type="text" maxlength="80" value="${escapeAttr(student.name)}" aria-label="Edit name" />
        </td>
        <td>
          <input class="edit-input" data-edit="marks" type="number" min="0" max="100" step="0.01" value="${escapeAttr(student.marks)}" aria-label="Edit marks" />
        </td>
        <td>
          <div class="row-actions">
            <button type="button" class="btn-tiny" data-action="save">Save</button>
            <button type="button" class="btn-tiny" data-action="cancel">Cancel</button>
          </div>
        </td>
      `;
    } else {
      const low = student.marks < 40 ? " low" : "";
      tr.innerHTML = `
        <td class="idx">${index + 1}</td>
        <td class="roll">${escapeHtml(student.roll)}</td>
        <td>${escapeHtml(student.name)}</td>
        <td class="marks${low}">${formatMarks(student.marks)}</td>
        <td>
          <div class="row-actions">
            <button type="button" class="btn-tiny" data-action="edit">Edit</button>
            <button type="button" class="btn-tiny danger" data-action="delete">Delete</button>
          </div>
        </td>
      `;
    }

    tr.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => handleRowAction(student, btn.dataset.action, tr));
    });
    els.rows.append(tr);
  });
}

function handleRowAction(student, action, row) {
  if (action === "edit") {
    editingRoll = student.roll;
    renderTable();
    return;
  }
  if (action === "cancel") {
    editingRoll = null;
    renderTable();
    return;
  }
  if (action === "delete") {
    const ok = window.confirm(
      `Delete ${student.name} (roll ${student.roll})? This cannot be undone.`
    );
    if (!ok) return;
    students = students.filter((s) => s.roll !== student.roll);
    if (editingRoll === student.roll) editingRoll = null;
    saveStudents();
    render();
    return;
  }
  if (action === "save") {
    const name = row.querySelector('[data-edit="name"]').value;
    const marks = row.querySelector('[data-edit="marks"]').value;
    const result = validateStudent(
      { roll: student.roll, name, marks },
      students,
      { ignoreRoll: student.roll }
    );
    if (!result.ok) {
      const message = Object.values(result.errors).join(" ");
      window.alert(message);
      return;
    }
    students = students.map((s) =>
      s.roll === student.roll ? { ...s, ...result.student } : s
    );
    editingRoll = null;
    saveStudents();
    render();
  }
}

function updateModeLabels() {
  const mode = getMode();
  if (mode === "roll") {
    els.fromLabel.textContent = "From (roll no.)";
    els.toLabel.textContent = "To (roll no.)";
    els.fromInput.placeholder = "101";
    els.toInput.placeholder = "110";
  } else {
    els.fromLabel.textContent = "From (position)";
    els.toLabel.textContent = "To (position)";
    els.fromInput.placeholder = "1";
    els.toInput.placeholder = String(Math.max(students.length, 1));
  }
}

function renderStats() {
  updateModeLabels();
  const from = els.fromInput.value.trim();
  const to = els.toInput.value.trim();

  if (!from && !to) {
    els.rangeError.hidden = true;
    els.statGrid.hidden = true;
    return;
  }

  const result = computeStats(students, from, to, getMode());
  if (!result.ok) {
    els.statGrid.hidden = true;
    els.rangeError.hidden = false;
    els.rangeError.textContent = result.error;
    return;
  }

  els.rangeError.hidden = true;
  els.statGrid.hidden = false;
  els.statMin.textContent = formatMarks(result.min);
  els.statMax.textContent = formatMarks(result.max);
  els.statTotal.textContent = formatMarks(result.total);
  els.statAverage.textContent = result.average.toFixed(2);
  els.statMinWho.textContent = `Held by ${namesList(result.minStudents)}`;
  els.statMaxWho.textContent = `Held by ${namesList(result.maxStudents)}`;
  els.statCount.textContent = `${result.count} student${result.count === 1 ? "" : "s"} in range`;
}

function render() {
  renderTable();
  renderStats();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

els.addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(els.addForm);
  const result = validateStudent(
    {
      roll: formData.get("roll"),
      name: formData.get("name"),
      marks: formData.get("marks"),
    },
    students
  );
  setFieldErrors(els.addForm, result.errors);
  if (!result.ok) return;
  students = [...students, result.student];
  saveStudents();
  els.addForm.reset();
  setFieldErrors(els.addForm);
  document.querySelector("#roll-input").focus();
  render();
});

els.seedBtn.addEventListener("click", () => {
  if (students.length > 0) {
    const ok = window.confirm(
      "Replace the current list with the sample roster of 10 students?"
    );
    if (!ok) return;
  }
  students = SAMPLE_STUDENTS.map((s) => ({ ...s }));
  editingRoll = null;
  saveStudents();
  if (!els.fromInput.value && !els.toInput.value) {
    els.fromInput.value = "1";
    els.toInput.value = String(students.length);
  }
  render();
});

els.clearBtn.addEventListener("click", () => {
  if (students.length === 0) return;
  const ok = window.confirm("Clear all students from this browser?");
  if (!ok) return;
  students = [];
  editingRoll = null;
  saveStudents();
  els.fromInput.value = "";
  els.toInput.value = "";
  render();
});

document.querySelectorAll('input[name="mode"]').forEach((input) => {
  input.addEventListener("change", renderStats);
});
els.fromInput.addEventListener("input", renderStats);
els.toInput.addEventListener("input", renderStats);

if (new URLSearchParams(location.search).has("seed") && students.length === 0) {
  students = SAMPLE_STUDENTS.map((s) => ({ ...s }));
  saveStudents();
  els.fromInput.value = "1";
  els.toInput.value = String(students.length);
}

render();

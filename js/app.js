// UI: keeps the cases in memory, draws the table and handles user actions.

const $ = (id) => document.getElementById(id);

let api;
let cases = [];
let editingId = null; // null while adding, a case id while editing

const isLate = (c) => c.status !== "Delivered" && c.due < dayFromToday(0);

// ---------- Drawing ----------

function visibleCases() {
  const text = $("search").value.trim().toLowerCase();
  const status = $("status-filter").value;
  const sortKey = $("sort").value;

  return cases
    .filter((c) => !status || c.status === status)
    .filter((c) => `${c.patient} ${c.dentist}`.toLowerCase().includes(text))
    .sort((a, b) => a[sortKey].localeCompare(b[sortKey]));
}

// textContent (not innerHTML) keeps user input from running as HTML.
function addCell(row, label, content) {
  const cell = document.createElement("td");
  cell.dataset.label = label;
  cell.append(content);
  row.append(cell);
  return cell;
}

function makeButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function makeRow(c) {
  const row = document.createElement("tr");
  addCell(row, "Patient", c.patient);
  addCell(row, "Dentist", c.dentist);
  addCell(row, "Type", c.type);

  const due = addCell(row, "Due", isLate(c) ? `${c.due} (overdue)` : c.due);
  due.classList.toggle("late", isLate(c));

  const badge = document.createElement("span");
  badge.className = `badge badge-${c.status.toLowerCase().replace(" ", "-")}`;
  badge.textContent = c.status;
  addCell(row, "Status", badge);

  const actions = document.createElement("div");
  actions.className = "actions";
  const edit = makeButton("Edit", "btn", () => openForm(c));
  const remove = makeButton("Delete", "btn btn-danger", () => deleteCase(c));
  edit.setAttribute("aria-label", `Edit ${c.patient}`);
  remove.setAttribute("aria-label", `Delete ${c.patient}`);
  actions.append(edit, remove);
  addCell(row, "Actions", actions);
  return row;
}

function render() {
  const list = visibleCases();
  $("rows").replaceChildren(...list.map(makeRow));
  $("stat-total").textContent = cases.length;
  $("stat-progress").textContent = cases.filter((c) => c.status === "In progress").length;
  $("stat-late").textContent = cases.filter(isLate).length;
  $("message").textContent = list.length
    ? `Showing ${list.length} of ${cases.length} cases`
    : "No cases match. Change the filters or add a case.";
}

// ---------- Add and edit ----------

function showErrors(errors) {
  document.querySelectorAll("[data-for]").forEach((el) => {
    el.textContent = errors[el.dataset.for] || "";
  });
}

function validate(data) {
  const errors = {};
  if (!/^P-\d{3,6}$/.test(data.patient)) errors.patient = "Use the format P-1042.";
  if (data.dentist.length < 3) errors.dentist = "Enter the dentist's name.";
  if (!data.due) errors.due = "Choose a due date.";
  return errors;
}

function openForm(c) {
  const form = $("form");
  form.reset();
  showErrors({});
  $("form-error").textContent = "";
  editingId = c ? c.id : null;
  $("dialog-title").textContent = c ? `Edit ${c.patient}` : "Add case";
  if (c) {
    for (const key of ["patient", "dentist", "type", "due", "status"]) {
      form.elements[key].value = c[key];
    }
  }
  $("dialog").showModal();
}

async function saveForm(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData($("form")));
  data.patient = data.patient.trim().toUpperCase();
  data.dentist = data.dentist.trim();

  const errors = validate(data);
  showErrors(errors);
  if (Object.keys(errors).length) return;

  const submit = $("form").querySelector("[type=submit]");
  submit.disabled = true; // stops a double click from saving twice
  try {
    if (editingId === null) {
      cases.push(await api.create(data));
    } else {
      const saved = await api.update(editingId, data);
      cases = cases.map((c) => (c.id === saved.id ? saved : c));
    }
    $("dialog").close();
    render();
  } catch (error) {
    $("form-error").textContent = `Could not save. ${error.message}`;
  } finally {
    submit.disabled = false;
  }
}

async function deleteCase(c) {
  if (!confirm(`Delete case ${c.patient}?`)) return;
  try {
    await api.remove(c.id);
    cases = cases.filter((item) => item.id !== c.id);
    render();
  } catch (error) {
    $("message").textContent = `Could not delete. ${error.message}`;
  }
}

// ---------- Start ----------

async function start() {
  const connection = await connect();
  api = connection.api;
  cases = connection.cases;
  $("mode").textContent = connection.mode;

  $("search").addEventListener("input", render);
  $("status-filter").addEventListener("change", render);
  $("sort").addEventListener("change", render);
  $("add-btn").addEventListener("click", () => openForm());
  $("cancel-btn").addEventListener("click", () => $("dialog").close());
  $("form").addEventListener("submit", saveForm);
  render();
}

start();

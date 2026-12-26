// Data layer: the rest of the app only calls api.list / create / update / remove.
//
// - With json-server running, requests go to a real REST API at /cases.
// - Without it (GitHub Pages, or opening the file directly), data is kept
//   in the browser's localStorage so the demo still works.

const API_URL = "/cases";
const STORAGE_KEY = "dental-cases";

// Returns a date as YYYY-MM-DD in local time, some days from today.
function dayFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function sampleCases() {
  return [
    { id: 1, patient: "P-1042", dentist: "Dr. Salma Adel", type: "Crown", due: dayFromToday(-2), status: "In progress" },
    { id: 2, patient: "P-1043", dentist: "Dr. Karim Nabil", type: "Implant guide", due: dayFromToday(3), status: "New" },
    { id: 3, patient: "P-1038", dentist: "Dr. Salma Adel", type: "Aligner", due: dayFromToday(-6), status: "Delivered" },
    { id: 4, patient: "P-1047", dentist: "Dr. Mona Fathy", type: "Bridge", due: dayFromToday(8), status: "In progress" },
  ];
}

async function request(path, options = {}) {
  const response = await fetch(API_URL + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

const restApi = {
  list: () => request(""),
  create: (data) => request("", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => request(`/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id) => request(`/${id}`, { method: "DELETE" }),
};

function readStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || sampleCases();
  } catch {
    return sampleCases();
  }
}

function writeStorage(cases) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
}

const demoApi = {
  async list() {
    return readStorage();
  },
  async create(data) {
    const item = { ...data, id: Date.now() };
    writeStorage([...readStorage(), item]);
    return item;
  },
  async update(id, data) {
    const cases = readStorage().map((c) => (c.id === id ? { ...c, ...data } : c));
    writeStorage(cases);
    return cases.find((c) => c.id === id);
  },
  async remove(id) {
    writeStorage(readStorage().filter((c) => c.id !== id));
  },
};

// Try the REST API first, and fall back to demo mode if it is not there.
async function connect() {
  try {
    const cases = await restApi.list();
    return { api: restApi, cases, mode: "Connected to REST API" };
  } catch {
    return { api: demoApi, cases: await demoApi.list(), mode: "Demo mode: data stays in this browser" };
  }
}

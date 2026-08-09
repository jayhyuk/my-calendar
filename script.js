const STORAGE_KEY = "mobile_calendar_schedule";
const form = document.getElementById("scheduleForm");
const dayInput = document.getElementById("dayInput");
const timeInput = document.getElementById("timeInput");
const nameInput = document.getElementById("nameInput");
const descriptionInput = document.getElementById("descriptionInput");
const monthLabel = document.getElementById("monthLabel");
const calendarGrid = document.getElementById("calendarGrid");
const agendaTitle = document.getElementById("agendaTitle");
const agendaList = document.getElementById("agendaList");
const upcomingList = document.getElementById("upcomingList");
const prevMonthBtn = document.getElementById("prevMonthBtn");
const nextMonthBtn = document.getElementById("nextMonthBtn");
const jsonTransferInput = document.getElementById("jsonTransferInput");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const copyJsonBtn = document.getElementById("copyJsonBtn");
const importJsonBtn = document.getElementById("importJsonBtn");
const transferMessage = document.getElementById("transferMessage");
const transferPanel = document.getElementById("transferPanel");
const toggleTransferPanelBtn = document.getElementById("toggleTransferPanelBtn");
const openCreateModalBtn = document.getElementById("openCreateModalBtn");
const closeCreateModalBtn = document.getElementById("closeCreateModalBtn");
const createModal = document.getElementById("createModal");

const today = new Date();
const todayISO = toISODate(today);
let selectedDate = todayISO;
let displayedMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let activities = loadActivities();

dayInput.value = todayISO;

openCreateModalBtn.addEventListener("click", () => {
  openCreateModal();
});

toggleTransferPanelBtn.addEventListener("click", () => {
  toggleTransferPanel();
});

closeCreateModalBtn.addEventListener("click", () => {
  closeCreateModal();
});

createModal.addEventListener("click", (event) => {
  if (event.target === createModal) {
    closeCreateModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !createModal.classList.contains("hidden")) {
    closeCreateModal();
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const day = dayInput.value;
  const time = timeInput.value;
  const name = nameInput.value.trim();
  const description = descriptionInput.value.trim();

  activities.push({
    id: createId(),
    day,
    time,
    name,
    description,
  });

  saveActivities();
  selectedDate = day;
  displayedMonth = new Date(getYear(day), getMonth(day) - 1, 1);
  form.reset();
  dayInput.value = day;

  renderCalendar();
  renderAgenda();
  renderUpcoming();
  closeCreateModal();
});

prevMonthBtn.addEventListener("click", () => {
  displayedMonth = new Date(
    displayedMonth.getFullYear(),
    displayedMonth.getMonth() - 1,
    1
  );
  renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {
  displayedMonth = new Date(
    displayedMonth.getFullYear(),
    displayedMonth.getMonth() + 1,
    1
  );
  renderCalendar();
});

calendarGrid.addEventListener("click", (event) => {
  const button = event.target.closest("button.day-cell");
  if (!button) {
    return;
  }

  selectedDate = button.dataset.date;
  dayInput.value = selectedDate;
  renderCalendar();
  renderAgenda();
});

agendaList.addEventListener("click", (event) => {
  const button = event.target.closest("button.delete-btn");
  if (!button) {
    return;
  }

  const id = button.dataset.id;
  activities = activities.filter((item) => item.id !== id);
  saveActivities();
  renderCalendar();
  renderAgenda();
  renderUpcoming();
});

exportJsonBtn.addEventListener("click", () => {
  jsonTransferInput.value = JSON.stringify(activities, null, 2);
  setTransferMessage("Exported localStorage data to JSON.", "success");
});

copyJsonBtn.addEventListener("click", async () => {
  const text = jsonTransferInput.value.trim();
  if (!text) {
    setTransferMessage("No JSON to copy. Export first.", "error");
    return;
  }

  try {
    await copyText(text);
    setTransferMessage("JSON copied to clipboard.", "success");
  } catch (error) {
    console.error("Unable to copy JSON to clipboard.", error);
    setTransferMessage("Copy failed. You can still select and copy manually.", "error");
  }
});

importJsonBtn.addEventListener("click", () => {
  const text = jsonTransferInput.value.trim();
  if (!text) {
    setTransferMessage("Paste JSON before importing.", "error");
    return;
  }

  try {
    const parsed = JSON.parse(text);
    const normalizedActivities = normalizeImportedActivities(parsed);
    activities = normalizedActivities;
    saveActivities();

    if (activities.length > 0) {
      selectedDate = activities[0].day;
      displayedMonth = new Date(getYear(selectedDate), getMonth(selectedDate) - 1, 1);
      dayInput.value = selectedDate;
    }

    renderCalendar();
    renderAgenda();
    renderUpcoming();
    setTransferMessage(`Imported ${activities.length} activities.`, "success");
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Import failed due to an unknown error.";
    setTransferMessage(message, "error");
  }
});

renderCalendar();
renderAgenda();
renderUpcoming();

function renderCalendar() {
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEndDay = new Date(year, month + 1, 0).getDate();
  const firstWeekDay = monthStart.getDay();

  monthLabel.textContent = displayedMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  let cellsHTML = "";
  for (let i = 0; i < firstWeekDay; i += 1) {
    cellsHTML += `<div class="blank-cell"></div>`;
  }

  for (let day = 1; day <= monthEndDay; day += 1) {
    const date = new Date(year, month, day);
    const isoDate = toISODate(date);
    const hasEvent = activities.some((item) => item.day === isoDate);
    const selectedClass = isoDate === selectedDate ? "selected" : "";
    const eventClass = hasEvent ? "has-event" : "";

    cellsHTML += `
      <button class="day-cell ${selectedClass} ${eventClass}" type="button" data-date="${isoDate}">
        ${day}
      </button>
    `;
  }

  calendarGrid.innerHTML = cellsHTML;
}

function renderAgenda() {
  const items = activities
    .filter((item) => item.day === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const selectedDateTitle = new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
    undefined,
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  agendaTitle.textContent = `Schedule for ${selectedDateTitle}`;

  if (items.length === 0) {
    agendaList.innerHTML = `<p class="empty">No activity yet for this day.</p>`;
    return;
  }

  agendaList.innerHTML = items
    .map(
      (item) => `
      <article class="agenda-item">
        <div class="agenda-top">
          <span class="agenda-time">${item.time}</span>
          <button class="delete-btn" type="button" data-id="${item.id}">Delete</button>
        </div>
        <h3 class="agenda-name">${escapeHTML(item.name)}</h3>
        <p class="agenda-description">${escapeHTML(item.description)}</p>
      </article>
    `
    )
    .join("");
}

function renderUpcoming() {
  const now = new Date();
  const upcomingItems = activities
    .filter((item) => toEventDate(item.day, item.time) >= now)
    .sort((a, b) => toEventDate(a.day, a.time) - toEventDate(b.day, b.time))
    .slice(0, 5);

  if (upcomingItems.length === 0) {
    upcomingList.innerHTML = `<p class="empty">No upcoming activities.</p>`;
    return;
  }

  upcomingList.innerHTML = upcomingItems
    .map((item) => {
      const dateLabel = new Date(`${item.day}T${item.time}:00`).toLocaleString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      return `
      <article class="agenda-item">
        <div class="agenda-top">
          <span class="agenda-time">${dateLabel}</span>
        </div>
        <h3 class="agenda-name">${escapeHTML(item.name)}</h3>
        <p class="agenda-description">${escapeHTML(item.description)}</p>
      </article>
    `;
    })
    .join("");
}

function loadActivities() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) {
      return [];
    }
    return data.filter(
      (item) =>
        item &&
        item.id &&
        item.day &&
        item.time &&
        item.name &&
        item.description
    );
  } catch (error) {
    console.error("Unable to load saved activities from localStorage.", error);
    return [];
  }
}

function saveActivities() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
}

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getYear(isoDate) {
  return Number(isoDate.split("-")[0]);
}

function getMonth(isoDate) {
  return Number(isoDate.split("-")[1]);
}

function escapeHTML(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function setTransferMessage(message, type) {
  transferMessage.textContent = message;
  transferMessage.classList.remove("success", "error");
  if (type) {
    transferMessage.classList.add(type);
  }
}

function normalizeImportedActivities(parsed) {
  let source = null;
  if (Array.isArray(parsed)) {
    source = parsed;
  } else if (parsed && typeof parsed === "object" && Array.isArray(parsed.activities)) {
    source = parsed.activities;
  }

  if (!source) {
    throw new Error("Invalid JSON format. Use an array or an object with an activities array.");
  }

  return source.map((item, index) => normalizeActivity(item, index + 1));
}

function normalizeActivity(item, itemNumber) {
  if (!item || typeof item !== "object") {
    throw new Error(`Activity ${itemNumber} is not a valid object.`);
  }

  const day = typeof item.day === "string" ? item.day.trim() : "";
  const time = typeof item.time === "string" ? item.time.trim() : "";
  const name = typeof item.name === "string" ? item.name.trim() : "";
  const description =
    typeof item.description === "string" ? item.description.trim() : "";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw new Error(`Activity ${itemNumber} has an invalid day. Use YYYY-MM-DD.`);
  }
  if (!/^\d{2}:\d{2}$/.test(time)) {
    throw new Error(`Activity ${itemNumber} has an invalid time. Use HH:MM.`);
  }
  if (!name) {
    throw new Error(`Activity ${itemNumber} is missing an activity name.`);
  }
  if (!description) {
    throw new Error(`Activity ${itemNumber} is missing a description.`);
  }

  const id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : createId();
  return { id, day, time, name, description };
}

function toEventDate(day, time) {
  return new Date(`${day}T${time}:00`);
}

function openCreateModal() {
  dayInput.value = selectedDate;
  createModal.classList.remove("hidden");
  document.body.classList.add("modal-open");
  nameInput.focus();
}

function closeCreateModal() {
  createModal.classList.add("hidden");
  document.body.classList.remove("modal-open");
}

function toggleTransferPanel() {
  const isHidden = transferPanel.classList.contains("hidden-panel");
  transferPanel.classList.toggle("hidden-panel");
  toggleTransferPanelBtn.textContent = isHidden ? "Hide Data" : "Data";
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  jsonTransferInput.focus();
  jsonTransferInput.select();
  const copied = document.execCommand("copy");
  if (!copied) {
    throw new Error("Clipboard copy command failed.");
  }
}

/* Aurelia Salon — booking logic (no backend; bookings stay in this browser) */

const SERVICES = [
  { id: "cut", name: "Cut & finish", price: 800, mins: 60, blurb: "A full consultation, wash, precision cut and a finish styled for your hair.", meta: "60 min · with any stylist" },
  { id: "colour", name: "Full colour", price: 5000, mins: 150, blurb: "Ammonia-free colour from root to tip, gloss and blow-dry included.", meta: "2.5 hrs · senior stylist" },
  { id: "balayage", name: "Balayage", price: 1900, mins: 180, blurb: "Hand-painted lightening for a soft, sun-grown blend. Toner included.", meta: "3 hrs · colour specialist" },
  { id: "gloss", name: "Gloss & shine", price: 10000, mins: 45, blurb: "A quick tone refresh and shine treatment between colour visits.", meta: "45 min · with any stylist" },
  { id: "treatment", name: "Repair treatment", price: 12000, mins: 30, blurb: "A deep mask and scalp massage for dry or stressed hair.", meta: "30 min · with any stylist" },
  { id: "blowdry", name: "Blow-dry & style", price: 7000, mins: 45, blurb: "Wash, blow-dry and a finish for an event or a good week.", meta: "45 min · with any stylist" },
];

const STYLISTS = [
  { id: "mara", name: "Mara Ellis", role: "Founder · Cuts", initials: "ME", bio: "Curly hair specialist. Mara cuts dry so she can see how your hair falls.", tag: "Curls, short cuts, low-maintenance shapes" },
  { id: "june", name: "June Okafor", role: "Colour director", initials: "JO", bio: "Fifteen years with colour. June builds light, wearable blondes and warm brunettes.", tag: "Balayage, colour correction, gloss" },
  { id: "theo", name: "Theo Lindqvist", role: "Senior stylist", initials: "TL", bio: "Precise bobs and soft layers. Theo is the one to see for a big change.", tag: "Bobs, layers, styling lessons" },
  { id: "ines", name: "Inés Duarte", role: "Stylist · Treatments", initials: "ID", bio: "Scalp health first. Inés pairs every treatment with a plan for home.", tag: "Scalp care, fine hair, blow-dries" },
];

const OPEN_HOUR = 9;      // first slot
const CLOSE_HOUR = 18;    // last slot starts at 17:00
const CLOSED_WEEKDAY = 1; // sunday
const STORAGE_KEY = "aurelia.bookings.v1";

const $ = (sel) => document.querySelector(sel);
const el = {
  serviceGrid: $("#serviceGrid"),
  stylistGrid: $("#stylistGrid"),
  service: $("#service"),
  stylist: $("#stylist"),
  date: $("#date"),
  slots: $("#slots"),
  slotsHint: $("#slotsHint"),
  name: $("#name"),
  phone: $("#phone"),
  email: $("#email"),
  notes: $("#notes"),
  form: $("#bookingForm"),
  formError: $("#formError"),
  summary: $("#summary"),
  confirmation: $("#confirmation"),
  myBookings: $("#myBookings"),
  myBookingsList: $("#myBookingsList"),
  nextSlot: document.querySelector("[data-next-slot]"),
};

let chosenSlot = null;
let state = { serviceId: "", stylistId: "any", date: "", slot: null };

/* ---------- helpers ---------- */

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function parseYmd(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function money(n) {
  return "Rs" + n;
}

function serviceById(id) {
  return SERVICES.find((s) => s.id === id);
}

function stylistName(id) {
  if (id === "any") return "First free chair";
  const s = STYLISTS.find((x) => x.id === id);
  return s ? s.name : "First free chair";
}

function formatDate(value) {
  const d = parseYmd(value);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" });
}

function hoursLabel(mins) {
  if (mins < 60) return mins + " min";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h + (h === 1 ? " hr" : " hrs") + (m ? " " + m + " min" : "");
}

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBookings(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked — the confirmation still shows */
  }
}

/* a stable pseudo-random "already booked" pattern, so the same day
   does not jump around when you reload. */
function seededTaken(dateStr, slot) {
  let h = 0;
  const key = dateStr + "|" + slot;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return Math.abs(h) % 100 < 28; // ~28% of public slots are already gone
}

function slotList() {
  const out = [];
  for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) out.push(`${pad(h)}:00`);
  return out;
}

function bookedSlots(dateStr, stylistId) {
  return loadBookings()
    .filter((b) => b.date === dateStr && (stylistId === "any" || b.stylist === stylistId || b.stylist === "any"))
    .map((b) => b.slot);
}

function availableSlots(dateStr, stylistId) {
  const mine = bookedSlots(dateStr, stylistId);
  return slotList().map((slot) => {
    const taken = mine.includes(slot) || seededTaken(dateStr, slot);
    return { slot, taken };
  });
}

/* next free time from today: scans the next 14 days, 09:00 upward */
function findNextSlot() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    if (d.getDay() === CLOSED_WEEKDAY) continue;
    const key = ymd(d);
    const free = availableSlots(key, "any")
      .filter((s) => !s.taken)
      .find((s) => i > 0 || parseInt(s.slot, 10) > new Date().getHours());
    if (free) {
      const label = i === 0 ? "today" : i === 1 ? "tomorrow" : d.toLocaleDateString("en-GB", { weekday: "long" });
      return `${label}, ${free.slot}`;
    }
  }
  return "call us";
}

/* ---------- render lists ---------- */

function renderServices() {
  el.serviceGrid.innerHTML = SERVICES.map(
    (s) => `
    <article class="service-card" data-service-card="${s.id}">
      <header>
        <h3>${s.name}</h3>
        <span class="price">${money(s.price)}</span>
      </header>
      <p>${s.blurb}</p>
      <span class="meta">${s.meta}</span>
      <button type="button" class="pick" data-pick="${s.id}">Book this →</button>
    </article>`
  ).join("");

  el.service.innerHTML =
    `<option value="">Choose a service…</option>` +
    SERVICES.map((s) => `<option value="${s.id}">${s.name} — ${money(s.price)} · ${hoursLabel(s.mins)}</option>`).join("");
}

function renderStylists() {
  el.stylistGrid.innerHTML = STYLISTS.map(
    (s) => `
    <article class="stylist">
      <div class="avatar">${s.initials}</div>
      <p class="role">${s.role}</p>
      <h3>${s.name}</h3>
      <p>${s.bio}</p>
      <span class="tag">${s.tag}</span>
    </article>`
  ).join("");

  el.stylist.innerHTML =
    `<option value="any">No preference — first free chair</option>` +
    STYLISTS.map((s) => `<option value="${s.id}">${s.name} · ${s.role.split("·").pop().trim()}</option>`).join("");
}

/* ---------- summary ---------- */

function updateSummary() {
  const s = serviceById(state.serviceId);
  $("#sumService").textContent = s ? `${s.name} · ${money(s.price)}` : "—";
  $("#sumStylist").textContent = state.stylistId === "any" && !s ? "—" : stylistName(state.stylistId);
  $("#sumWhen").textContent = state.date ? `${formatDate(state.date)}${state.slot ? ", " + state.slot : ""}` : "—";
  $("#sumLength").textContent = s ? hoursLabel(s.mins) : "—";
  $("#sumPrice").textContent = s ? money(s.price) : "—";

  const filled = (state.serviceId ? 1 : 0) + (state.date && state.slot ? 1 : 0);
  const emptyNote = document.querySelector("#summary > .muted");
  if (emptyNote) emptyNote.hidden = filled > 0;
  document.querySelectorAll(".step").forEach((step) => {
    const n = Number(step.dataset.step);
    step.classList.toggle("is-active", n === Math.min(filled + 1, 3));
    step.classList.toggle("is-done", n <= filled);
  });
}

/* ---------- slots ---------- */

function renderSlots() {
  if (!state.date) {
    el.slots.innerHTML = "";
    el.slotsHint.textContent = "Choose a date to see free times.";
    el.slotsHint.classList.remove("is-error");
    return;
  }

  const day = parseYmd(state.date);
  if (day.getDay() === CLOSED_WEEKDAY) {
    el.slots.innerHTML = "";
    el.slotsHint.textContent = "We are closed on Mondays. Please pick another day.";
    el.slotsHint.classList.add("is-error");
    state.slot = null;
    updateSummary();
    return;
  }

  el.slotsHint.classList.remove("is-error");
  const list = availableSlots(state.date, state.stylistId);
  el.slots.innerHTML = list
    .map(
      (s) =>
        `<button type="button" class="slot${state.slot === s.slot ? " is-selected" : ""}" data-slot="${s.slot}" ${
          s.taken ? "disabled aria-disabled=\"true\"" : ""
        }>${s.slot}</button>`
    )
    .join("");
  el.slotsHint.textContent = "Grey times are taken. All times are 24-hour.";
  updateSummary();
}

/* ---------- booking ---------- */

function showError(message, field) {
  el.formError.textContent = message;
  el.formError.hidden = false;
  if (field) {
    field.classList.add("is-invalid");
    field.focus({ preventScroll: false });
    field.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function clearError() {
  el.formError.hidden = true;
  el.formError.textContent = "";
  [el.service, el.stylist, el.date, el.name, el.phone, el.email].forEach((f) => f.classList.remove("is-invalid"));
}

function validate() {
  const service = serviceById(state.serviceId);
  if (!service) return { ok: false, msg: "Please choose a service.", field: el.service };
  if (!state.date) return { ok: false, msg: "Please choose a date.", field: el.date };

  const day = parseYmd(state.date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (day < today) return { ok: false, msg: "That date has passed. Please pick a day from today onward.", field: el.date };
  if (day.getDay() === CLOSED_WEEKDAY) return { ok: false, msg: "We are closed on Mondays. Please pick another day.", field: el.date };

  if (!state.slot) {
    el.slotsHint.classList.add("is-error");
    el.slotsHint.textContent = "Please choose a time.";
    return { ok: false, msg: "Please choose a time for your appointment." };
  }
  if (!el.name.value.trim() || el.name.value.trim().length < 2)
    return { ok: false, msg: "Please enter your full name.", field: el.name };

  const digits = el.phone.value.replace(/[^\d]/g, "");
  if (digits.length < 7) return { ok: false, msg: "Please enter a phone number we can reach you on.", field: el.phone };

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.email.value.trim()))
    return { ok: false, msg: "Please enter a valid email address.", field: el.email };

  return { ok: true, service };
}

function makeReference() {
  const letters = "AURELIA";
  let ref = "AU-";
  for (let i = 0; i < 4; i++) ref += Math.floor(Math.random() * 10);
  return ref + letters[Math.floor(Math.random() * letters.length)];
}

el.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();

  const check = validate();
  if (!check.ok) {
    showError(check.msg, check.field);
    return;
  }

  const s = check.service;
  const booking = {
    ref: makeReference(),
    service: s.id,
    serviceName: s.name,
    price: s.price,
    mins: s.mins,
    stylist: state.stylistId,
    stylistName: stylistName(state.stylistId),
    date: state.date,
    slot: state.slot,
    name: el.name.value.trim(),
    phone: el.phone.value.trim(),
    email: el.email.value.trim(),
    notes: el.notes.value.trim(),
    createdAt: new Date().toISOString(),
  };

  const all = loadBookings();
  all.push(booking);
  saveBookings(all);
    // SEND BOOKING EMAIL
  try {
    await emailjs.send(
      "service_ajih5pf",
      "template_gnwnpv9",
      {
        ref: booking.ref,
        name: booking.name,
        phone: booking.phone,
        email: booking.email,
        serviceName: booking.serviceName,
        price: money(booking.price),
        stylistName: booking.stylistName,
        date: booking.date,
        slot: booking.slot,
        notes: booking.notes
      }
    );

    console.log("Booking email sent successfully!");

  } catch (error) {
    console.error("Booking email failed:", error);
  }

  // confirmation
  $("#confRef").textContent = booking.ref;
  $("#confName").textContent = booking.name;
  $("#confWhen").textContent = `${formatDate(booking.date)} at ${booking.slot}`;
  $("#confService").textContent = `${booking.serviceName} · ${money(booking.price)}`;
  $("#confText").textContent = `Thank you, ${booking.name.split(" ")[0]}. Your chair is held. The booking is saved on this device — please call us on +44 20 7000 1234 if anything changes.`;

  el.summary.hidden = true;
  el.confirmation.hidden = false;
  el.form.reset();
  state = { serviceId: "", stylistId: "any", date: "", slot: null };
  el.date.min = ymd(new Date());
  renderSlots();
  updateSummary();
  renderMyBookings();
  el.confirmation.scrollIntoView({ behavior: "smooth", block: "center" });
});

$("#anotherBtn").addEventListener("click", () => {
  el.confirmation.hidden = true;
  el.summary.hidden = false;
  updateSummary();
  $("#service").focus({ preventScroll: true });
  el.form.scrollIntoView({ behavior: "smooth", block: "start" });
});

/* ---------- my bookings ---------- */

function renderMyBookings() {
  const all = loadBookings()
    .filter((b) => parseYmd(b.date) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));

  if (!all.length) {
    el.myBookings.hidden = true;
    return;
  }

  el.myBookings.hidden = false;
  el.myBookingsList.innerHTML = all
    .map(
      (b) => `
      <li>
        <strong>${formatDate(b.date)} at ${b.slot}</strong>
        <span>${b.serviceName} · ${b.stylistName}</span>
        <span class="ref">${b.ref}</span>
        <button type="button" class="link-btn" data-cancel="${b.ref}">Cancel</button>
      </li>`
    )
    .join("");
}

el.myBookingsList.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cancel]");
  if (!btn) return;
  const ref = btn.dataset.cancel;
  const booking = loadBookings().find((b) => b.ref === ref);
  if (!booking) return;
  if (!confirm(`Cancel ${booking.serviceName} on ${formatDate(booking.date)} at ${booking.slot}?`)) return;

  saveBookings(loadBookings().filter((b) => b.ref !== ref));
  renderMyBookings();
  renderSlots();
  el.nextSlot.textContent = findNextSlot();
});

/* ---------- wiring ---------- */

el.service.addEventListener("change", () => {
  state.serviceId = el.service.value;
  clearError();
  updateSummary();
});

el.stylist.addEventListener("change", () => {
  state.stylistId = el.stylist.value;
  renderSlots();
  updateSummary();
});

el.date.addEventListener("change", () => {
  state.date = el.date.value;
  state.slot = null;
  clearError();
  renderSlots();
  updateSummary();
});

el.slots.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-slot]");
  if (!btn || btn.disabled) return;
  state.slot = btn.dataset.slot;
  clearError();
  el.slots.querySelectorAll(".slot").forEach((b) => b.classList.toggle("is-selected", b === btn));
  el.slotsHint.classList.remove("is-error");
  el.slotsHint.textContent = `Selected ${state.slot}. Fill in your details below.`;
  updateSummary();
});

el.serviceGrid.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-pick]");
  if (!btn) return;
  state.serviceId = btn.dataset.pick;
  el.service.value = state.serviceId;
  if (!el.confirmation.hidden) {
    el.confirmation.hidden = true;
    el.summary.hidden = false;
  }
  updateSummary();
  $("#booking").scrollIntoView({ behavior: "smooth", block: "start" });
  el.stylist.focus({ preventScroll: true });
});

window.addEventListener("scroll", () => {
  $("#nav").classList.toggle("is-scrolled", window.scrollY > 8);
}, { passive: true });

/* ---------- init ---------- */

renderServices();
renderStylists();
renderSlots();
updateSummary();
renderMyBookings();
el.date.min = ymd(new Date());
el.nextSlot.textContent = findNextSlot();
$("#year").textContent = new Date().getFullYear();

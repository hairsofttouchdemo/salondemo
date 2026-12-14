```javascript
/* ==========================================
   AURELIA SALON - BOOKING SYSTEM
   EmailJS Integration
========================================== */

// EMAILJS SETTINGS
const EMAIL_SERVICE_ID = "service_ajih5pf";
const EMAIL_TEMPLATE_ID = "template_gnwnpv9";

// SERVICES
const SERVICES = [
  { id: "cut", name: "Cut & finish", price: 800, mins: 60, blurb: "A full consultation, wash, precision cut and a finish styled for your hair.", meta: "60 min · with any stylist" },
  { id: "colour", name: "Full colour", price: 5000, mins: 150, blurb: "Ammonia-free colour from root to tip, gloss and blow-dry included.", meta: "2.5 hrs · senior stylist" },
  { id: "balayage", name: "Balayage", price: 1900, mins: 180, blurb: "Hand-painted lightening for a soft, sun-grown blend. Toner included.", meta: "3 hrs · colour specialist" },
  { id: "gloss", name: "Gloss & shine", price: 10000, mins: 45, blurb: "A quick tone refresh and shine treatment between colour visits.", meta: "45 min · with any stylist" },
  { id: "treatment", name: "Repair treatment", price: 12000, mins: 30, blurb: "A deep mask and scalp massage for dry or stressed hair.", meta: "30 min · with any stylist" },
  { id: "blowdry", name: "Blow-dry & style", price: 7000, mins: 45, blurb: "Wash, blow-dry and a finish for an event or a good week.", meta: "45 min · with any stylist" }
];

// STYLISTS
const STYLISTS = [
  { id: "mara", name: "Mara Ellis", role: "Founder · Cuts", initials: "ME", bio: "Curly hair specialist. Mara cuts dry so she can see how your hair falls.", tag: "Curls, short cuts, low-maintenance shapes" },
  { id: "june", name: "June Okafor", role: "Colour director", initials: "JO", bio: "Fifteen years with colour. June builds light, wearable blondes and warm brunettes.", tag: "Balayage, colour correction, gloss" },
  { id: "theo", name: "Theo Lindqvist", role: "Senior stylist", initials: "TL", bio: "Precise bobs and soft layers. Theo is the one to see for a big change.", tag: "Bobs, layers, styling lessons" },
  { id: "ines", name: "Inés Duarte", role: "Stylist · Treatments", initials: "ID", bio: "Scalp health first. Inés pairs every treatment with a plan for home.", tag: "Scalp care, fine hair, blow-dries" }
];

// SETTINGS
const OPEN_HOUR = 9;
const CLOSE_HOUR = 18;
const CLOSED_WEEKDAY = 1;
const STORAGE_KEY = "aurelia.bookings.v1";

// SELECTORS
const $ = (selector) => document.querySelector(selector);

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
  nextSlot: document.querySelector("[data-next-slot]")
};

// STATE
let state = {
  serviceId: "",
  stylistId: "any",
  date: "",
  slot: null
};

// HELPERS
const pad = (n) => String(n).padStart(2, "0");

const ymd = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function parseYmd(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function money(amount) {
  return "Rs " + Number(amount).toLocaleString("en-US");
}

function serviceById(id) {
  return SERVICES.find((service) => service.id === id);
}

function stylistName(id) {
  if (id === "any") return "First free chair";

  const stylist = STYLISTS.find((item) => item.id === id);

  return stylist ? stylist.name : "First free chair";
}

function formatDate(value) {
  const date = parseYmd(value);

  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long"
  });
}

function hoursLabel(minutes) {
  if (minutes < 60) return minutes + " min";

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return (
    hours +
    (hours === 1 ? " hr" : " hrs") +
    (remaining ? " " + remaining + " min" : "")
  );
}

// LOCAL STORAGE
function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("Booking storage error:", error);
    return [];
  }
}

function saveBookings(bookings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch (error) {
    console.error("Unable to save bookings:", error);
  }
}

// SLOT SYSTEM
function seededTaken(dateStr, slot) {
  let hash = 0;
  const key = dateStr + "|" + slot;

  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }

  return Math.abs(hash) % 100 < 28;
}

function slotList() {
  const slots = [];

  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
    slots.push(`${pad(hour)}:00`);
  }

  return slots;
}

function bookedSlots(dateStr, stylistId) {
  return loadBookings()
    .filter((booking) =>
      booking.date === dateStr &&
      (
        stylistId === "any" ||
        booking.stylist === stylistId ||
        booking.stylist === "any"
      )
    )
    .map((booking) => booking.slot);
}

function availableSlots(dateStr, stylistId) {
  const booked = bookedSlots(dateStr, stylistId);

  return slotList().map((slot) => ({
    slot,
    taken: booked.includes(slot) || seededTaken(dateStr, slot)
  }));
}

function findNextSlot() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < 14; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);

    if (date.getDay() === CLOSED_WEEKDAY) continue;

    const key = ymd(date);

    const free = availableSlots(key, "any")
      .filter((slot) => !slot.taken)
      .find((slot) =>
        i > 0 || parseInt(slot.slot, 10) > new Date().getHours()
      );

    if (free) {
      const label =
        i === 0 ? "today" :
        i === 1 ? "tomorrow" :
        date.toLocaleDateString("en-GB", { weekday: "long" });

      return `${label}, ${free.slot}`;
    }
  }

  return "call us";
}

// RENDER SERVICES
function renderServices() {
  if (!el.serviceGrid || !el.service) return;

  el.serviceGrid.innerHTML = SERVICES.map((service) => `
    <article class="service-card" data-service-card="${service.id}">
      <header>
        <h3>${service.name}</h3>
        <span class="price">${money(service.price)}</span>
      </header>
      <p>${service.blurb}</p>
      <span class="meta">${service.meta}</span>
      <button type="button" class="pick" data-pick="${service.id}">
        Book this →
      </button>
    </article>
  `).join("");

  el.service.innerHTML =
    `<option value="">Choose a service…</option>` +
    SERVICES.map((service) => `
      <option value="${service.id}">
        ${service.name} — ${money(service.price)} · ${hoursLabel(service.mins)}
      </option>
    `).join("");
}

// RENDER STYLISTS
function renderStylists() {
  if (!el.stylistGrid || !el.stylist) return;

  el.stylistGrid.innerHTML = STYLISTS.map((stylist) => `
    <article class="stylist">
      <div class="avatar">${stylist.initials}</div>
      <p class="role">${stylist.role}</p>
      <h3>${stylist.name}</h3>
      <p>${stylist.bio}</p>
      <span class="tag">${stylist.tag}</span>
    </article>
  `).join("");

  el.stylist.innerHTML =
    `<option value="any">No preference — first free chair</option>` +
    STYLISTS.map((stylist) => `
      <option value="${stylist.id}">
        ${stylist.name} · ${stylist.role.split("·").pop().trim()}
      </option>
    `).join("");
}

// SUMMARY
function updateSummary() {
  const service = serviceById(state.serviceId);

  $("#sumService").textContent =
    service ? `${service.name} · ${money(service.price)}` : "—";

  $("#sumStylist").textContent =
    state.stylistId === "any" && !service
      ? "—"
      : stylistName(state.stylistId);

  $("#sumWhen").textContent =
    state.date
      ? `${formatDate(state.date)}${state.slot ? ", " + state.slot : ""}`
      : "—";

  $("#sumLength").textContent =
    service ? hoursLabel(service.mins) : "—";

  $("#sumPrice").textContent =
    service ? money(service.price) : "—";

  const filled =
    (state.serviceId ? 1 : 0) +
    (state.date && state.slot ? 1 : 0);

  const emptyNote = document.querySelector("#summary > .muted");

  if (emptyNote) {
    emptyNote.hidden = filled > 0;
  }

  document.querySelectorAll(".step").forEach((step) => {
    const number = Number(step.dataset.step);

    step.classList.toggle(
      "is-active",
      number === Math.min(filled + 1, 3)
    );

    step.classList.toggle("is-done", number <= filled);
  });
}

// RENDER SLOTS
function renderSlots() {
  if (!el.date || !el.slots || !el.slotsHint) return;

  if (!state.date) {
    el.slots.innerHTML = "";
    el.slotsHint.textContent = "Choose a date to see free times.";
    el.slotsHint.classList.remove("is-error");
    return;
  }

  const day = parseYmd(state.date);

  if (day.getDay() === CLOSED_WEEKDAY) {
    el.slots.innerHTML = "";
    el.slotsHint.textContent =
      "We are closed on Mondays. Please pick another day.";

    el.slotsHint.classList.add("is-error");
    state.slot = null;

    updateSummary();
    return;
  }

  el.slotsHint.classList.remove("is-error");

  const slots = availableSlots(state.date, state.stylistId);

  el.slots.innerHTML = slots.map((item) => `
    <button
      type="button"
      class="slot${state.slot === item.slot ? " is-selected" : ""}"
      data-slot="${item.slot}"
      ${item.taken ? "disabled aria-disabled=\"true\"" : ""}
    >
      ${item.slot}
    </button>
  `).join("");

  el.slotsHint.textContent =
    "Grey times are taken. All times are 24-hour.";

  updateSummary();
}

// ERROR HANDLING
function showError(message, field) {
  el.formError.textContent = message;
  el.formError.hidden = false;

  if (field) {
    field.classList.add("is-invalid");
    field.focus({ preventScroll: false });

    field.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
}

function clearError() {
  el.formError.hidden = true;
  el.formError.textContent = "";

  [
    el.service,
    el.stylist,
    el.date,
    el.name,
    el.phone,
    el.email
  ].forEach((field) => {
    if (field) field.classList.remove("is-invalid");
  });
}

// VALIDATION
function validate() {
  const service = serviceById(state.serviceId);

  if (!service) {
    return {
      ok: false,
      msg: "Please choose a service.",
      field: el.service
    };
  }

  if (!state.date) {
    return {
      ok: false,
      msg: "Please choose a date.",
      field: el.date
    };
  }

  const day = parseYmd(state.date);
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  if (day < today) {
    return {
      ok: false,
      msg: "That date has passed. Please pick another day.",
      field: el.date
    };
  }

  if (day.getDay() === CLOSED_WEEKDAY) {
    return {
      ok: false,
      msg: "We are closed on Mondays. Please pick another day.",
      field: el.date
    };
  }

  if (!state.slot) {
    el.slotsHint.classList.add("is-error");
    el.slotsHint.textContent = "Please choose a time.";

    return {
      ok: false,
      msg: "Please choose a time for your appointment."
    };
  }

  if (!el.name.value.trim() || el.name.value.trim().length < 2) {
    return {
      ok: false,
      msg: "Please enter your full name.",
      field: el.name
    };
  }

  const digits = el.phone.value.replace(/[^\d]/g, "");

  if (digits.length < 7) {
    return {
      ok: false,
      msg: "Please enter a valid phone number.",
      field: el.phone
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.email.value.trim())) {
    return {
      ok: false,
      msg: "Please enter a valid email address.",
      field: el.email
    };
  }

  return {
    ok: true,
    service
  };
}

// BOOKING REFERENCE
function makeReference() {
  const letters = "AURELIA";
  let ref = "AU-";

  for (let i = 0; i < 4; i++) {
    ref += Math.floor(Math.random() * 10);
  }

  return ref + letters[Math.floor(Math.random() * letters.length)];
}

// SEND EMAIL
async function sendBookingEmail(booking) {
  if (typeof emailjs === "undefined") {
    throw new Error("EmailJS SDK is not loaded. Check index.html.");
  }

  const templateParams = {
    ref: booking.ref,
    name: booking.name,
    phone: booking.phone,
    email: booking.email,
    serviceName: booking.serviceName,
    price: money(booking.price),
    stylistName: booking.stylistName,
    date: booking.date,
    slot: booking.slot,
    notes: booking.notes || "No additional notes"
  };

  const response = await emailjs.send(
    EMAIL_SERVICE_ID,
    EMAIL_TEMPLATE_ID,
    templateParams
  );

  console.log("Email sent successfully:", response.status);

  return response;
}

// CONFIRMATION
function showConfirmation(booking, emailSent) {
  $("#confRef").textContent = booking.ref;
  $("#confName").textContent = booking.name;

  $("#confWhen").textContent =
    `${formatDate(booking.date)} at ${booking.slot}`;

  $("#confService").textContent =
    `${booking.serviceName} · ${money(booking.price)}`;

  $("#confText").textContent = emailSent
    ? `Thank you, ${booking.name.split(" ")[0]}. Your booking has been saved and an email notification has been sent.`
    : `Thank you, ${booking.name.split(" ")[0]}. Your booking has been saved, but the email notification could not be sent. Please contact the salon to confirm.`;

  el.summary.hidden = true;
  el.confirmation.hidden = false;

  el.form.reset();

  state = {
    serviceId: "",
    stylistId: "any",
    date: "",
    slot: null
  };

  el.date.min = ymd(new Date());

  renderSlots();
  updateSummary();
  renderMyBookings();

  if (el.nextSlot) {
    el.nextSlot.textContent = findNextSlot();
  }

  el.confirmation.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

// SUBMIT BOOKING
if (el.form) {
  el.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();

    const check = validate();

    if (!check.ok) {
      showError(check.msg, check.field);
      return;
    }

    const service = check.service;

    const booking = {
      ref: makeReference(),
      service: service.id,
      serviceName: service.name,
      price: service.price,
      mins: service.mins,
      stylist: state.stylistId,
      stylistName: stylistName(state.stylistId),
      date: state.date,
      slot: state.slot,
      name: el.name.value.trim(),
      phone: el.phone.value.trim(),
      email: el.email.value.trim(),
      notes: el.notes.value.trim(),
      createdAt: new Date().toISOString()
    };

    // SAVE BOOKING
    const all = loadBookings();

    all.push(booking);

    saveBookings(all);

    // SEND EMAIL
    let emailSent = false;

    try {
      await sendBookingEmail(booking);
      emailSent = true;
    } catch (error) {
      console.error("Booking email failed:", error);
      console.error("EmailJS error details:", error.text || error.message || error);
    }

    // SHOW RESULT
    showConfirmation(booking, emailSent);
  });
}

// ANOTHER BOOKING
const anotherBtn = $("#anotherBtn");

if (anotherBtn) {
  anotherBtn.addEventListener("click", () => {
    el.confirmation.hidden = true;
    el.summary.hidden = false;

    updateSummary();

    $("#service").focus({ preventScroll: true });

    el.form.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
}

// MY BOOKINGS
function renderMyBookings() {
  if (!el.myBookings || !el.myBookingsList) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const all = loadBookings()
    .filter((booking) => parseYmd(booking.date) >= today)
    .sort((a, b) =>
      (a.date + a.slot).localeCompare(b.date + b.slot)
    );

  if (!all.length) {
    el.myBookings.hidden = true;
    return;
  }

  el.myBookings.hidden = false;

  el.myBookingsList.innerHTML = all.map((booking) => `
    <li>
      <strong>
        ${formatDate(booking.date)} at ${booking.slot}
      </strong>

      <span>
        ${booking.serviceName} · ${booking.stylistName}
      </span>

      <span class="ref">${booking.ref}</span>

      <button
        type="button"
        class="link-btn"
        data-cancel="${booking.ref}"
      >
        Cancel
      </button>
    </li>
  `).join("");
}

// CANCEL BOOKING
if (el.myBookingsList) {
  el.myBookingsList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-cancel]");

    if (!button) return;

    const ref = button.dataset.cancel;

    const booking = loadBookings().find(
      (item) => item.ref === ref
    );

    if (!booking) return;

    const confirmed = confirm(
      `Cancel ${booking.serviceName} on ${formatDate(booking.date)} at ${booking.slot}?`
    );

    if (!confirmed) return;

    saveBookings(
      loadBookings().filter((item) => item.ref !== ref)
    );

    renderMyBookings();
    renderSlots();

    if (el.nextSlot) {
      el.nextSlot.textContent = findNextSlot();
    }
  });
}

// SERVICE CHANGE
if (el.service) {
  el.service.addEventListener("change", () => {
    state.serviceId = el.service.value;

    clearError();
    updateSummary();
  });
}

// STYLIST CHANGE
if (el.stylist) {
  el.stylist.addEventListener("change", () => {
    state.stylistId = el.stylist.value;

    renderSlots();
    updateSummary();
  });
}

// DATE CHANGE
if (el.date) {
  el.date.addEventListener("change", () => {
    state.date = el.date.value;
    state.slot = null;

    clearError();
    renderSlots();
    updateSummary();
  });
}

// SLOT SELECTION
if (el.slots) {
  el.slots.addEventListener("click", (event) => {
    const button = event.target.closest("[data-slot]");

    if (!button || button.disabled) return;

    state.slot = button.dataset.slot;

    clearError();

    el.slots.querySelectorAll(".slot").forEach((item) => {
      item.classList.toggle("is-selected", item === button);
    });

    el.slotsHint.classList.remove("is-error");

    el.slotsHint.textContent =
      `Selected ${state.slot}. Fill in your details below.`;

    updateSummary();
  });
}

// SERVICE CARD CLICK
if (el.serviceGrid) {
  el.serviceGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-pick]");

    if (!button) return;

    state.serviceId = button.dataset.pick;

    el.service.value = state.serviceId;

    if (!el.confirmation.hidden) {
      el.confirmation.hidden = true;
      el.summary.hidden = false;
    }

    updateSummary();

    $("#booking").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    el.stylist.focus({ preventScroll: true });
  });
}

// NAVIGATION SCROLL
window.addEventListener("scroll", () => {
  const nav = $("#nav");

  if (nav) {
    nav.classList.toggle("is-scrolled", window.scrollY > 8);
  }
}, { passive: true });

// INITIALIZE
function initializeBookingSystem() {
  renderServices();
  renderStylists();
  renderSlots();
  updateSummary();
  renderMyBookings();

  if (el.date) {
    el.date.min = ymd(new Date());
  }

  if (el.nextSlot) {
    el.nextSlot.textContent = findNextSlot();
  }

  const year = $("#year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  console.log("--------------------------------");
  console.log("AURELIA SALON BOOKING SYSTEM");
  console.log("Booking System Successfully Loaded");
  console.log("EmailJS:", typeof emailjs !== "undefined" ? "Loaded" : "Not Loaded");
  console.log("--------------------------------");
}

initializeBookingSystem();
```

// ============================================
// HAIR SOFT-TOUCH SALON BOOKING SYSTEM
// ============================================


// 01. CONFIGURATION

const EMAIL_SERVICE_ID = "service_ajih5pf";
const EMAIL_TEMPLATE_ID = "template_gnwnpv9";

const STORAGE_KEY = "aurelia.bookings.v1";

const OPEN_HOUR = 9;
const CLOSE_HOUR = 18;
const SATURDAY_OPEN = 10;
const SATURDAY_CLOSE = 17;


// 02. SERVICES

const services = [
    {
        id: "cut",
        name: "Cut & Finish",
        price: 800,
        duration: 60,
        description: "A personalised haircut and professional finish."
    },
    {
        id: "colour",
        name: "Full Colour",
        price: 5000,
        duration: 150,
        description: "Beautiful, professional all-over colour."
    },
    {
        id: "balayage",
        name: "Balayage",
        price: 1900,
        duration: 180,
        description: "Natural-looking colour with soft dimension."
    },
    {
        id: "gloss",
        name: "Gloss & Shine",
        price: 10000,
        duration: 45,
        description: "Refresh your hair with a beautiful shine."
    },
    {
        id: "repair",
        name: "Repair Treatment",
        price: 12000,
        duration: 30,
        description: "A nourishing treatment for your hair."
    },
    {
        id: "blowdry",
        name: "Blow-dry & Style",
        price: 7000,
        duration: 45,
        description: "Professional styling for your special day."
    }
];


// 03. STYLISTS

const stylists = [
    {
        id: "mara",
        name: "Mara Ellis",
        role: "Senior Stylist"
    },
    {
        id: "june",
        name: "June Okafor",
        role: "Colour Specialist"
    },
    {
        id: "theo",
        name: "Theo Lindqvist",
        role: "Hair Stylist"
    },
    {
        id: "ines",
        name: "Inés Duarte",
        role: "Creative Stylist"
    }
];


// 04. HTML ELEMENTS

const $ = (selector) => document.querySelector(selector);

const serviceGrid = $("#serviceGrid");
const stylistGrid = $("#stylistGrid");

const serviceSelect = $("#service");
const stylistSelect = $("#stylist");
const dateInput = $("#date");

const slotsContainer = $("#slots");
const slotsHint = $("#slotsHint");

const bookingForm = $("#bookingForm");
const formError = $("#formError");

const confirmation = $("#confirmation");
const summary = $("#summary");

const myBookings = $("#myBookings");
const myBookingsList = $("#myBookingsList");


// 05. HELPERS

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

}


function money(value) {

    return "Rs. " + Number(value).toLocaleString("en-US");

}


function getService(id) {

    return services.find(service => service.id === id);

}


function getStylist(id) {

    return stylists.find(stylist => stylist.id === id);

}


function formatDate(dateString) {

    if (!dateString) return "—";

    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-GB", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric"
    });

}


function getToday() {

    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


function timeToMinutes(time) {

    const [hours, minutes] = time.split(":").map(Number);

    return hours * 60 + minutes;

}


// 06. LOCAL STORAGE

function loadBookings() {

    try {

        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        return Array.isArray(saved) ? saved : [];

    } catch (error) {

        console.error("Could not load bookings:", error);

        return [];

    }

}


function saveBookings(bookings) {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(bookings)
    );

}


let bookings = loadBookings();


// 07. RENDER SERVICES

function renderServices() {

    serviceGrid.innerHTML = services.map(service => `

        <article class="service-card">

            <h3>${escapeHTML(service.name)}</h3>

            <p>${escapeHTML(service.description)}</p>

            <div class="service-meta">

                <strong>${money(service.price)}</strong>

                <span>${service.duration} min</span>

            </div>

            <button
                type="button"
                class="btn btn-ghost"
                data-select-service="${service.id}"
            >
                Choose service
            </button>

        </article>

    `).join("");


    serviceSelect.innerHTML = `
        <option value="">Choose a service…</option>

        ${services.map(service => `

            <option value="${service.id}">
                ${escapeHTML(service.name)} — ${money(service.price)}
            </option>

        `).join("")}
    `;

}


// 08. RENDER STYLISTS

function renderStylists() {

    stylistGrid.innerHTML = stylists.map(stylist => `

        <article class="stylist-card">

            <h3>${escapeHTML(stylist.name)}</h3>

            <p>${escapeHTML(stylist.role)}</p>

            <button
                type="button"
                class="btn btn-ghost"
                data-select-stylist="${stylist.id}"
            >
                Choose stylist
            </button>

        </article>

    `).join("");


    stylistSelect.innerHTML = `

        <option value="any">
            No preference — first free chair
        </option>

        ${stylists.map(stylist => `

            <option value="${stylist.id}">
                ${escapeHTML(stylist.name)}
            </option>

        `).join("")}

    `;

}


// 09. BOOKING SUMMARY

function updateSummary() {

    const service = getService(serviceSelect.value);

    const stylist = getStylist(stylistSelect.value);

    const date = dateInput.value;

    const selectedSlot = document.querySelector(".slot.is-selected");

    $("#sumService").textContent =
        service ? service.name : "—";

    $("#sumStylist").textContent =
        stylist ? stylist.name : "First available";

    $("#sumWhen").textContent =
        date && selectedSlot
            ? formatDate(date) + " · " + selectedSlot.dataset.time
            : "—";

    $("#sumLength").textContent =
        service ? service.duration + " minutes" : "—";

    $("#sumPrice").textContent =
        service ? money(service.price) : "—";

}


// 10. OPENING HOURS

function getOpeningHours(dateString) {

    const date = new Date(dateString + "T00:00:00");

    const weekday = date.getDay();

    if (weekday === 0) {

        return null;

    }

    if (weekday === 6) {

        return {
            open: SATURDAY_OPEN,
            close: SATURDAY_CLOSE
        };

    }

    return {
        open: OPEN_HOUR,
        close: CLOSE_HOUR
    };

}


// 11. CHECK BOOKING CONFLICTS

function hasConflict(date, time, duration, stylistId) {

    const newStart = timeToMinutes(time);
    const newEnd = newStart + duration;

    return bookings.some(booking => {

        if (booking.date !== date) return false;

        if (booking.status === "Cancelled") return false;

        const oldStart = timeToMinutes(booking.time);

        const oldEnd = oldStart + Number(booking.duration || 60);

        const overlaps =
            newStart < oldEnd &&
            newEnd > oldStart;

        if (!overlaps) return false;

        // A booking without a specific stylist blocks all chairs.
        if (stylistId === "any" || booking.stylistId === "any") {
            return true;
        }

        return booking.stylistId === stylistId;

    });

}


// 12. AVAILABLE TIME SLOTS

function getAvailableSlots(dateString) {

    const hours = getOpeningHours(dateString);

    if (!hours) return [];

    const selectedService = getService(serviceSelect.value);

    const duration = selectedService
        ? selectedService.duration
        : 60;

    const selectedStylist = stylistSelect.value || "any";

    const slots = [];

    const today = getToday();

    const currentTime = new Date();

    for (
        let hour = hours.open;
        hour < hours.close;
        hour++
    ) {

        const time = `${String(hour).padStart(2, "0")}:00`;

        const endMinutes = timeToMinutes(time) + duration;

        if (endMinutes > hours.close * 60) continue;

        if (dateString === today) {

            const slotDate = new Date();

            slotDate.setHours(hour, 0, 0, 0);

            if (slotDate <= currentTime) continue;

        }

        const unavailable = hasConflict(
            dateString,
            time,
            duration,
            selectedStylist
        );

        slots.push({
            time,
            unavailable
        });

    }

    return slots;

}


// 13. RENDER TIME SLOTS

function renderSlots() {

    slotsContainer.innerHTML = "";

    const date = dateInput.value;

    if (!date) {

        slotsHint.textContent = "Choose a date to see free times.";

        updateSummary();

        return;

    }

    if (date < getToday()) {

        slotsHint.textContent = "Please choose a future date.";

        updateSummary();

        return;

    }

    const hours = getOpeningHours(date);

    if (!hours) {

        slotsHint.textContent = "We are closed on Sundays.";

        updateSummary();

        return;

    }

    const slots = getAvailableSlots(date);

    if (!slots.length) {

        slotsHint.textContent = "No available appointments for this date.";

        updateSummary();

        return;

    }

    slots.forEach(slot => {

        const button = document.createElement("button");

        button.type = "button";

        button.className = "slot";

        button.textContent = slot.time;

        button.dataset.time = slot.time;

        if (slot.unavailable) {

            button.disabled = true;

            button.classList.add("is-taken");

            button.title = "This time is unavailable.";

        }

        slotsContainer.appendChild(button);

    });


    slotsHint.textContent =
        "Select an available appointment time.";

    updateSummary();

}


// 14. SELECT TIME SLOT

slotsContainer.addEventListener("click", event => {

    const button = event.target.closest(".slot");

    if (!button || button.disabled) return;

    document.querySelectorAll(".slot").forEach(slot => {

        slot.classList.remove("is-selected");

    });

    button.classList.add("is-selected");

    updateSummary();

});


// 15. SERVICE SELECTION

serviceSelect.addEventListener("change", () => {

    renderSlots();

    updateSummary();

});


serviceGrid.addEventListener("click", event => {

    const button = event.target.closest("[data-select-service]");

    if (!button) return;

    serviceSelect.value = button.dataset.selectService;

    renderSlots();

    updateSummary();

    $("#booking").scrollIntoView({
        behavior: "smooth"
    });

});


// 16. STYLIST SELECTION

stylistSelect.addEventListener("change", () => {

    renderSlots();

    updateSummary();

});


stylistGrid.addEventListener("click", event => {

    const button = event.target.closest("[data-select-stylist]");

    if (!button) return;

    stylistSelect.value = button.dataset.selectStylist;

    renderSlots();

    updateSummary();

    $("#booking").scrollIntoView({
        behavior: "smooth"
    });

});


// 17. DATE SELECTION

dateInput.min = getToday();

dateInput.addEventListener("change", () => {

    renderSlots();

    updateSummary();

});


// 18. BOOKING REFERENCE

function makeReference() {

    const random = Math.floor(1000 + Math.random() * 9000);

    return "HS-" + random;

}


// 19. SEND EMAIL

async function sendBookingEmail(booking) {

    if (!window.emailjs) {

        throw new Error("EmailJS SDK is not loaded.");

    }

    const templateParams = {

        ref: booking.reference,

        name: booking.name,

        phone: booking.phone,

        email: booking.email,

        serviceName: booking.serviceName,

        price: money(booking.price),

        stylistName: booking.stylistName,

        date: formatDate(booking.date),

        slot: booking.time,

        notes: booking.notes || "No additional notes"

    };


    return emailjs.send(
        EMAIL_SERVICE_ID,
        EMAIL_TEMPLATE_ID,
        templateParams
    );

}


// 20. FORM VALIDATION

function validateBooking() {

    const service = getService(serviceSelect.value);

    const date = dateInput.value;

    const selectedSlot = document.querySelector(".slot.is-selected");

    const name = $("#name").value.trim();

    const phone = $("#phone").value.trim();

    const email = $("#email").value.trim();


    if (!service) {

        return "Please select a service.";

    }

    if (!date) {

        return "Please select an appointment date.";

    }

    if (date < getToday()) {

        return "Please select a valid future date.";

    }

    if (!getOpeningHours(date)) {

        return "The salon is closed on Sundays.";

    }

    if (!selectedSlot) {

        return "Please select an available time.";

    }

    if (!name) {

        return "Please enter your full name.";

    }

    if (!phone) {

        return "Please enter your phone number.";

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

        return "Please enter a valid email address.";

    }

    if (!window.emailjs) {

        return "Email service is not ready. Please refresh the page.";

    }

    return null;

}


// 21. SHOW CONFIRMATION

function showConfirmation(booking, emailSent) {

    summary.hidden = true;

    confirmation.hidden = false;

    $("#confRef").textContent = booking.reference;

    $("#confName").textContent = booking.name;

    $("#confWhen").textContent =
        formatDate(booking.date) + " · " + booking.time;

    $("#confService").textContent = booking.serviceName;


    $("#confText").textContent = emailSent
        ? "Your appointment has been booked successfully. A confirmation email has been sent."
        : "Your appointment has been saved, but the confirmation email could not be sent. Please contact the salon to confirm.";

    myBookings.hidden = false;

    renderMyBookings();

    confirmation.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


// 22. SUBMIT BOOKING

bookingForm.addEventListener("submit", async event => {

    event.preventDefault();

    formError.hidden = true;

    const error = validateBooking();

    if (error) {

        formError.textContent = error;

        formError.hidden = false;

        return;

    }


    const service = getService(serviceSelect.value);

    const stylist = getStylist(stylistSelect.value);

    const selectedSlot = document.querySelector(".slot.is-selected");

    const booking = {

        id: Date.now(),

        reference: makeReference(),

        name: $("#name").value.trim(),

        phone: $("#phone").value.trim(),

        email: $("#email").value.trim(),

        serviceId: service.id,

        serviceName: service.name,

        price: service.price,

        duration: service.duration,

        stylistId: stylist ? stylist.id : "any",

        stylistName: stylist
            ? stylist.name
            : "First available chair",

        date: dateInput.value,

        time: selectedSlot.dataset.time,

        notes: $("#notes").value.trim(),

        status: "Confirmed",

        createdAt: new Date().toISOString()

    };


    // Check availability again before saving.

    if (hasConflict(
        booking.date,
        booking.time,
        booking.duration,
        booking.stylistId
    )) {

        formError.textContent =
            "Sorry, this appointment time is no longer available. Please choose another time.";

        formError.hidden = false;

        renderSlots();

        return;

    }


    const submitButton = bookingForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;

    submitButton.textContent = "Processing...";


    // Save booking locally first.

    bookings.push(booking);

    saveBookings(bookings);


    // Send notification email.

    let emailSent = false;

    try {

        await sendBookingEmail(booking);

        emailSent = true;

        console.log("Booking email sent successfully.");

    } catch (error) {

        console.error("Email sending failed:", error);

    }


    submitButton.disabled = false;

    submitButton.textContent = "Confirm booking";


    showConfirmation(booking, emailSent);

    renderSlots();

});


// 23. DISPLAY MY BOOKINGS

function renderMyBookings() {

    const activeBookings = bookings
        .filter(booking => booking.status !== "Cancelled")
        .sort((a, b) => {

            return (
                (a.date + a.time).localeCompare(
                    b.date + b.time
                )
            );

        });


    if (!activeBookings.length) {

        myBookings.hidden = true;

        myBookingsList.innerHTML = "";

        return;

    }

    myBookings.hidden = false;

    myBookingsList.innerHTML = activeBookings.map(booking => `

        <li>

            <div>

                <strong>${escapeHTML(booking.serviceName)}</strong>

                <p>
                    ${escapeHTML(booking.reference)}
                    · ${escapeHTML(formatDate(booking.date))}
                    · ${escapeHTML(booking.time)}
                </p>

                <small>${escapeHTML(booking.status)}</small>

            </div>

            <button
                type="button"
                class="btn btn-ghost"
                data-cancel-booking="${booking.id}"
            >
                Cancel
            </button>

        </li>

    `).join("");

}


// 24. CANCEL BOOKING

myBookingsList.addEventListener("click", event => {

    const button = event.target.closest("[data-cancel-booking]");

    if (!button) return;

    const bookingId = Number(button.dataset.cancelBooking);

    const confirmed = window.confirm(
        "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    bookings = bookings.map(booking => {

        if (booking.id === bookingId) {

            return {
                ...booking,
                status: "Cancelled"
            };

        }

        return booking;

    });


    saveBookings(bookings);

    renderMyBookings();

    renderSlots();

});


// 25. BOOK ANOTHER APPOINTMENT

$("#anotherBtn").addEventListener("click", () => {

    confirmation.hidden = true;

    summary.hidden = false;

    bookingForm.reset();

    dateInput.min = getToday();

    slotsContainer.innerHTML = "";

    slotsHint.textContent = "Choose a date to see free times.";

    formError.hidden = true;

    updateSummary();

    $("#booking").scrollIntoView({
        behavior: "smooth"
    });

});


// 26. NEXT AVAILABLE SLOT

function updateNextSlot() {

    const element = $("[data-next-slot]");

    if (!element) return;

    const today = getToday();

    const selectedService = services[0];

    for (let day = 0; day < 30; day++) {

        const date = new Date();

        date.setDate(date.getDate() + day);

        const year = date.getFullYear();

        const month = String(date.getMonth() + 1).padStart(2, "0");

        const dayNumber = String(date.getDate()).padStart(2, "0");

        const dateString = `${year}-${month}-${dayNumber}`;

        if (dateString < today) continue;

        const hours = getOpeningHours(dateString);

        if (!hours) continue;

        for (
            let hour = hours.open;
            hour < hours.close;
            hour++
        ) {

            const time = `${String(hour).padStart(2, "0")}:00`;

            const end = timeToMinutes(time) + selectedService.duration;

            if (end > hours.close * 60) continue;

            if (hasConflict(
                dateString,
                time,
                selectedService.duration,
                "any"
            )) continue;

            if (dateString === today) {

                const slotDate = new Date();

                slotDate.setHours(hour, 0, 0, 0);

                if (slotDate <= new Date()) continue;

            }

            const label = dateString === today
                ? "Today"
                : formatDate(dateString);

            element.textContent = `${label}, ${time}`;

            return;

        }

    }

    element.textContent = "Check availability";

}


// 27. FOOTER YEAR

$("#year").textContent = new Date().getFullYear();


// 28. NAVIGATION EFFECT

const nav = $("#nav");

window.addEventListener("scroll", () => {

    if (!nav) return;

    nav.classList.toggle(
        "is-scrolled",
        window.scrollY > 30
    );

});


// 29. INITIALIZE WEBSITE

function init() {

    console.log("--------------------------------");

    console.log("HAIR SOFT-TOUCH BOOKING SYSTEM");

    console.log("Website Successfully Loaded!");

    console.log("--------------------------------");


    renderServices();

    renderStylists();

    renderMyBookings();

    updateSummary();

    updateNextSlot();

}


init();

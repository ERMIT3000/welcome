const weddingDate = new Date("2027-09-25T00:00:00+04:00");
const countdownParts = {
  days: document.querySelector('[data-count="days"]'),
  hours: document.querySelector('[data-count="hours"]'),
  minutes: document.querySelector('[data-count="minutes"]'),
  seconds: document.querySelector('[data-count="seconds"]'),
};

const galleryTrack = document.querySelector("#gallery-track");
const galleryViewport = document.querySelector("#gallery-viewport");
const gallerySlides = Array.from(document.querySelectorAll(".gallery-slide"));
const galleryDots = Array.from(document.querySelectorAll("[data-gallery-slide]"));
const galleryCurrent = document.querySelector("#gallery-current");
const galleryCaption = document.querySelector("#gallery-caption");
let activeGallerySlide = 0;
let galleryCaptionTimer;

function showGallerySlide(index) {
  if (!galleryTrack || gallerySlides.length === 0) return;
  const nextSlide = (index + gallerySlides.length) % gallerySlides.length;
  if (nextSlide === activeGallerySlide) return;
  activeGallerySlide = nextSlide;
  galleryTrack.style.transform = "translateX(-" + (activeGallerySlide * 100) + "%)";
  gallerySlides.forEach((slide, slideIndex) => {
    slide.setAttribute("aria-hidden", String(slideIndex !== activeGallerySlide));
  });
  galleryDots.forEach((dot, dotIndex) => {
    if (dotIndex === activeGallerySlide) dot.setAttribute("aria-current", "true");
    else dot.removeAttribute("aria-current");
  });
  if (galleryCurrent) galleryCurrent.textContent = String(activeGallerySlide + 1).padStart(2, "0");
  if (galleryCaption) {
    window.clearTimeout(galleryCaptionTimer);
    galleryCaption.classList.add("is-fading");
    const fadeDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160;
    galleryCaptionTimer = window.setTimeout(() => {
      galleryCaption.textContent = gallerySlides[activeGallerySlide].dataset.caption || "";
      galleryCaption.classList.remove("is-fading");
    }, fadeDuration);
  }
}

document.querySelector("#gallery-prev")?.addEventListener("click", () => showGallerySlide(activeGallerySlide - 1));
document.querySelector("#gallery-next")?.addEventListener("click", () => showGallerySlide(activeGallerySlide + 1));
galleryDots.forEach((dot, index) => {
  dot.addEventListener("click", () => showGallerySlide(index));
});

galleryViewport?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showGallerySlide(activeGallerySlide - 1);
  if (event.key === "ArrowRight") showGallerySlide(activeGallerySlide + 1);
});

let touchStartX = null;
galleryViewport?.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") touchStartX = event.clientX;
});
galleryViewport?.addEventListener("pointerup", (event) => {
  if (touchStartX === null) return;
  const swipeDistance = event.clientX - touchStartX;
  if (Math.abs(swipeDistance) > 45) {
    showGallerySlide(activeGallerySlide + (swipeDistance < 0 ? 1 : -1));
  }
  touchStartX = null;
});
galleryViewport?.addEventListener("pointercancel", () => {
  touchStartX = null;
});

function updateCountdown() {
  const remaining = Math.max(0, weddingDate.getTime() - Date.now());
  const values = {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor((remaining / 3600000) % 24),
    minutes: Math.floor((remaining / 60000) % 60),
    seconds: Math.floor((remaining / 1000) % 60),
  };

  for (const [part, element] of Object.entries(countdownParts)) {
    if (element) element.textContent = String(values[part]).padStart(2, "0");
  }
}

updateCountdown();
window.setInterval(updateCountdown, 1000);

const rsvpForm = document.querySelector("#rsvp-form");
const rsvpFeedback = document.querySelector("#rsvp-feedback");
const transferField = document.querySelector("#transfer-field");
const transferSelect = rsvpForm?.elements.namedItem("transfer");
const attendanceOptions = Array.from(rsvpForm?.querySelectorAll('[name="attendance"]') || []);

function updateTransferQuestion() {
  const attendance = rsvpForm?.querySelector('[name="attendance"]:checked')?.value;
  const attending = attendance !== "К сожалению, не получится";
  if (transferField) transferField.hidden = !attending;
  if (transferSelect) {
    transferSelect.required = attending;
    if (!attending) transferSelect.value = "";
  }
}

attendanceOptions.forEach((option) => option.addEventListener("change", updateTransferQuestion));

function copyRsvpMessage(message) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(message);
  return Promise.reject(new Error("Clipboard API unavailable"));
}

function copyRsvpFallback(message) {
  const temporaryField = document.createElement("textarea");
  temporaryField.value = message;
  temporaryField.setAttribute("readonly", "");
  temporaryField.style.position = "fixed";
  temporaryField.style.opacity = "0";
  document.body.append(temporaryField);
  temporaryField.select();
  const copied = document.execCommand("copy");
  temporaryField.remove();
  if (!copied) throw new Error("Copy failed");
}

rsvpForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const answers = new FormData(rsvpForm);
  const attendance = String(answers.get("attendance") || "");
  const lines = [
    "Ответ на приглашение Александра и Аниты",
    "Имя: " + String(answers.get("guestName") || "").trim(),
    "Участие: " + attendance,
  ];
  if (attendance !== "К сожалению, не получится") {
    lines.push("Трансфер из Тбилиси: " + String(answers.get("transfer") || ""));
  }
  const food = String(answers.get("food") || "").trim();
  const note = String(answers.get("note") || "").trim();
  if (food) lines.push("Пищевые ограничения: " + food);
  if (note) lines.push("Комментарий: " + note);
  const message = lines.join("\n");

  try {
    await copyRsvpMessage(message);
  } catch {
    try {
      copyRsvpFallback(message);
    } catch {
      if (rsvpFeedback) rsvpFeedback.textContent = "Не удалось скопировать ответ. Выделите и скопируйте данные вручную или напишите нам в чате.";
      return;
    }
  }
  if (rsvpFeedback) rsvpFeedback.textContent = "Ответ скопирован. Откройте чат гостей ниже и вставьте сообщение — оно ещё не отправлено.";
});

const saveCalendarButton = document.querySelector("#save-calendar");
const calendarFeedback = document.querySelector("#calendar-feedback");
saveCalendarButton?.addEventListener("click", () => {
  const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const calendarEvent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Alexander and Anita//Wedding Invitation//RU",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:alexander-anita-wedding-2027@invite.local",
    "DTSTAMP:" + timestamp,
    "DTSTART;VALUE=DATE:20270925",
    "DTEND;VALUE=DATE:20270926",
    "SUMMARY:Alexander & Anita — Wedding Day",
    "LOCATION:Chateau Artwine, Artana, Kakheti, Georgia",
    "DESCRIPTION:Wedding celebration of Alexander and Anita.",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const file = new Blob([calendarEvent], { type: "text/calendar;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "Alexander-and-Anita-Wedding.ics";
  link.click();
  URL.revokeObjectURL(downloadUrl);
  if (calendarFeedback) calendarFeedback.textContent = "Файл с датами готов — откройте его, чтобы добавить событие в календарь.";
});

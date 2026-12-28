// Bookings open WhatsApp with this number: full international form, digits only.
const WHATSAPP_NUMBER = "233593827862";
const CLINIC_ADDRESS = "27 Oxford Street, Osu, Accra, Ghana";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const all = (selector, root = document) => [...root.querySelectorAll(selector)];

// Private browsing can refuse storage; the site works without it.
const keep = {
  get(store, key) {
    try { return window[store].getItem(key); } catch { return null; }
  },
  set(store, key, value) {
    try { window[store].setItem(key, value); } catch { /* not kept */ }
  },
  drop(store, key) {
    try { window[store].removeItem(key); } catch { /* nothing kept */ }
  },
};

/* ---------- Light and dark ---------- */

// Every launch opens light. A choice of dark lasts until the app or tab is closed.
const root = document.documentElement;
const themeToggle = document.querySelector(".theme-toggle");

function setTheme(theme) {
  root.dataset.theme = theme;
  document.querySelector("meta[name='theme-color']").content = theme === "dark" ? "#0b1524" : "#ffffff";
  themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  keep.set("sessionStorage", "theme", theme);
}

setTheme(root.dataset.theme || "light");

themeToggle.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  if (!document.startViewTransition || calm) {
    setTheme(next);
    return;
  }
  const box = themeToggle.getBoundingClientRect();
  root.style.setProperty("--from-x", `${box.left + box.width / 2}px`);
  root.style.setProperty("--from-y", `${box.top + box.height / 2}px`);
  root.classList.add("is-changing-theme");
  document.startViewTransition(() => setTheme(next)).finished.finally(() => {
    root.classList.remove("is-changing-theme");
  });
});

/* ---------- No pinch zoom on small screens ---------- */

// iPhones ignore user-scalable=no in the browser, so the gesture is stopped here too.
document.addEventListener("gesturestart", (event) => {
  if (matchMedia("(max-width: 1080px)").matches) event.preventDefault();
});

/* ---------- Header and menu ---------- */

const header = document.querySelector(".site-header");
const toggle = document.querySelector(".menu-toggle");

function setMenu(open) {
  document.body.classList.toggle("menu-open", open);
  document.body.style.overflow = open ? "hidden" : "";
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

toggle.addEventListener("click", () => {
  setMenu(!document.body.classList.contains("menu-open"));
});

all(".site-nav a").forEach((link) => link.addEventListener("click", () => setMenu(false)));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.body.classList.contains("menu-open")) {
    setMenu(false);
    toggle.focus();
  }
});

/* ---------- Things that arrive as you scroll ---------- */

const BRUSH = `<span class="brush" aria-hidden="true"><svg viewBox="0 0 200 60">
  <path d="M8 26h7v24H9q-3 0-3-4zM18 26h7v26h-7zM28 26h7v26h-7zM38 26h7v26h-7zM48 26h7v24q0 0-7 0z" fill="#fff" stroke="#b9dfe6" stroke-width="1.5"/>
  <path d="M10 12h46c14 0 18 7 34 7h92c9 0 14 3 14 8s-5 8-14 8H92c-20 0-26-7-38-7H10c-6 0-8-3-8-8s2-8 8-8z" fill="#0aa5b8"/>
  <path d="M112 24h62" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>
</svg></span>`;

// The opening screen shows once per launch. Everything else waits for it to leave.
const loader = document.querySelector(".loader");
const opened = new Promise((resolve) => {
  if (!root.classList.contains("show-loader") || calm) {
    root.classList.remove("show-loader");
    loader.remove();
    resolve();
    return;
  }
  const name = loader.querySelector(".loader-name");
  const percent = loader.querySelector(".loader-percent");
  name.insertAdjacentHTML("beforeend", BRUSH);
  let ready = document.readyState === "complete";
  addEventListener("load", () => { ready = true; });
  const start = performance.now();

  const step = (now) => {
    const time = now - start;
    // Two seconds at least; on a slow connection it waits near the end, up to six
    const goal = Math.min(1, time / 2000);
    const done = ready || time > 6000 ? goal : Math.min(goal, 0.9);
    const eased = done < 0.5 ? 2 * done * done : 1 - (-2 * done + 2) ** 2 / 2;
    name.style.setProperty("--loaded", eased.toFixed(4));
    percent.textContent = `${Math.round(eased * 100)}%`;
    if (done < 1) {
      requestAnimationFrame(step);
      return;
    }
    setTimeout(() => {
      loader.classList.add("is-leaving");
      root.classList.remove("show-loader");
      setTimeout(() => loader.remove(), 950);
      setTimeout(resolve, 350);
    }, 180);
  };
  requestAnimationFrame(step);
});

all("[data-brush]").forEach((heading) => {
  heading.innerHTML = `<span class="brush-text">${heading.innerHTML}</span>${BRUSH}`;
});

const arrivals = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in");
      arrivals.unobserve(entry.target);
      if (entry.target.dataset.count) countUp(entry.target);
    }
  },
  { threshold: 0.12, rootMargin: "0px 0px -40px" }
);

opened.then(() => {
  all("[data-reveal], [data-brush], [data-photo], [data-count]").forEach((element) => arrivals.observe(element));
});

function countUp(element) {
  const goal = Number(element.dataset.count);
  if (calm) return;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / 1600);
    element.textContent = `${Math.round(goal * (1 - (1 - progress) ** 4))}+`;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Home: the line-up of people ---------- */

const hero = document.querySelector(".hero");

if (hero) {
  const line = hero.querySelector(".people");
  const people = all("img", line);
  const captions = all(".dock-text > div", hero);
  const book = hero.querySelector(".dock .button");
  const half = Math.floor(people.length / 2);
  let current = 0;
  let timer;

  const show = (index) => {
    current = (index + people.length) % people.length;
    people.forEach((person, i) => {
      // Wrap round so the line never runs out on either side
      const at = ((i - current + half + people.length) % people.length) - half;
      person.style.setProperty("--at", at);
    });
    captions.forEach((caption, i) => caption.classList.toggle("is-shown", i === current));
    hero.style.setProperty("--glow", people[current].dataset.glow);
    book.href = `contact.html?treatment=${encodeURIComponent(people[current].dataset.treatment)}`;
  };

  const play = () => {
    clearInterval(timer);
    if (!calm) timer = setInterval(() => show(current + 1), 4500);
  };
  const stop = () => clearInterval(timer);
  // Once someone chooses for themselves, the line stops moving on its own
  const choose = (index) => {
    stop();
    hero.removeEventListener("pointerleave", play);
    show(index);
  };

  show(0);
  people.forEach((person, i) => {
    const arrive = () => setTimeout(() => person.classList.add("has-arrived"), calm ? 0 : 350 + 110 * i);
    opened.then(() => {
      if (person.complete) arrive();
      else person.addEventListener("load", arrive);
    });
    person.addEventListener("click", () => choose(i));
  });

  hero.querySelector("[data-step='-1']").addEventListener("click", () => choose(current - 1));
  hero.querySelector("[data-step='1']").addEventListener("click", () => choose(current + 1));

  let startX = null;
  line.addEventListener("touchstart", (event) => { startX = event.touches[0].clientX; }, { passive: true });
  line.addEventListener("touchend", (event) => {
    const moved = event.changedTouches[0].clientX - startX;
    if (Math.abs(moved) > 40) choose(current - Math.sign(moved));
  }, { passive: true });

  hero.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") stop(); });
  hero.addEventListener("pointerleave", play);
  play();
}

/* ---------- Home: treatment names change the photo ---------- */

all(".picker").forEach((picker) => {
  const links = all("li a", picker);
  const photos = all(".picker-photos img", picker);
  const show = (index) => {
    links.forEach((link, i) => link.classList.toggle("is-shown", i === index));
    photos.forEach((photo, i) => photo.classList.toggle("is-shown", i === index));
  };
  links.forEach((link, i) => {
    link.addEventListener("pointerenter", () => show(i));
    link.addEventListener("focus", () => show(i));
  });

  // Touch screens have no hover, so the photos take turns while in view
  if (matchMedia("(hover: none)").matches && !calm) {
    let index = 0;
    let timer;
    new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) {
        timer = setInterval(() => show((index = (index + 1) % photos.length)), 2800);
      }
    }, { threshold: 0.3 }).observe(picker);
  }
});

/* ---------- Scrolling: header frost and the growing clinic photo ---------- */

const stage = document.querySelector(".clinic-stage");
const pin = document.querySelector(".clinic-pin");
let waiting = false;

function onScroll() {
  waiting = false;
  header.classList.toggle("is-scrolled", scrollY > 20);
  if (stage && !calm) {
    const { top } = stage.getBoundingClientRect();
    // innerHeight jumps when a phone's address bar hides; the pinned screen doesn't
    const screen = pin.clientHeight;
    const travelled = (screen * 0.55 - top) / (screen * 0.95);
    const grow = Math.min(1, Math.max(0, travelled));
    stage.style.setProperty("--grow", (grow * grow * (3 - 2 * grow)).toFixed(4));
  }
}

addEventListener("scroll", () => {
  if (!waiting) requestAnimationFrame(onScroll);
  waiting = true;
}, { passive: true });
addEventListener("resize", onScroll);
onScroll();

/* ---------- Bubbles drifting up behind the headings ---------- */

all(".bubbles").forEach((canvas) => {
  const context = canvas.getContext("2d");
  const pointer = { x: -999, y: -999 };
  let width;
  let height;
  let bubbles = [];
  let running = false;

  const fresh = (anywhere) => ({
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : height + 30,
    r: 3 + Math.random() ** 3 * 26,
    speed: 0.18 + Math.random() * 0.4,
    sway: Math.random() * 6.28,
    push: 0,
  });

  const resize = () => {
    if (canvas.clientWidth === width) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * density;
    canvas.height = height * density;
    context.setTransform(density, 0, 0, density, 0, 0);
    bubbles = Array.from({ length: Math.min(46, Math.round((width * height) / 22000)) }, () => fresh(true));
  };

  const draw = () => {
    context.clearRect(0, 0, width, height);
    bubbles.forEach((bubble, i) => {
      bubble.y -= bubble.speed;
      bubble.sway += 0.008;
      const gap = Math.hypot(bubble.x - pointer.x, bubble.y - pointer.y);
      if (gap < 130) bubble.push += (Math.sign(bubble.x - pointer.x) * (130 - gap)) / 900;
      bubble.push *= 0.95;
      bubble.x += Math.sin(bubble.sway) * 0.22 + bubble.push;
      if (bubble.y < -40) bubbles[i] = fresh(false);

      context.beginPath();
      context.arc(bubble.x, bubble.y, bubble.r, 0, 6.29);
      context.fillStyle = "rgba(10, 165, 184, 0.07)";
      context.strokeStyle = "rgba(10, 165, 184, 0.3)";
      context.fill();
      context.stroke();
      context.beginPath();
      context.arc(bubble.x, bubble.y, bubble.r * 0.66, 3.5, 4.5);
      context.strokeStyle = "rgba(255, 255, 255, 0.95)";
      context.stroke();
    });
    if (running) requestAnimationFrame(draw);
  };

  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) resize();
    const go = entry.isIntersecting && !calm;
    if (go && !running) requestAnimationFrame(draw);
    running = go;
    if (calm && entry.isIntersecting) draw();
  }).observe(canvas);

  addEventListener("resize", resize);
  canvas.parentElement.addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
  }, { passive: true });
});

/* ---------- Contact: demo booking ---------- */

// Demo: the days and times are generated here, not read from a real diary. The
// details are never stored, so the next person on a shared device can't see them;
// the clinic hears about the visit only when the visitor sends the WhatsApp message.
const booking = document.querySelector(".booking");

if (booking) {
  const form = booking.querySelector("form");
  const booked = booking.querySelector(".booked");
  const days = form.querySelector(".days");
  const times = form.querySelector(".times");
  const OPENS = 8;
  const LAST_SLOT = 16;

  const dayKey = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0")).join("-");
  const clock = (hour) => `${hour % 12 || 12}:00 ${hour < 12 ? "AM" : "PM"}`;
  const startOf = ({ day, hour }) => new Date(`${day}T${String(hour).padStart(2, "0")}:00:00`);
  const longDay = (visit) => startOf(visit).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  const choice = (name, value, label) =>
    `<label class="choice"><input type="radio" name="${name}" value="${value}" required><span>${label}</span></label>`;

  const drawTimes = () => {
    const now = new Date();
    const chosen = form.elements.hour?.value;
    const today = form.elements.day.value === dayKey(now);
    const hours = [];
    for (let hour = OPENS; hour <= LAST_SLOT; hour++) {
      if (!today || hour > now.getHours()) hours.push(hour);
    }
    times.innerHTML = hours.map((hour) => choice("hour", hour, clock(hour))).join("");
    const same = times.querySelector(`[value="${chosen}"]`);
    if (same) same.checked = true;
  };

  const drawDays = () => {
    const date = new Date();
    if (date.getHours() >= LAST_SLOT) date.setDate(date.getDate() + 1);
    const cards = [];
    while (cards.length < 12) {
      const holiday = ["12-25", "12-26", "01-01"].includes(dayKey(date).slice(5));
      if (date.getDay() % 6 && !holiday) {
        const part = (options) => date.toLocaleDateString("en-GB", options);
        cards.push(choice("day", dayKey(date), `${part({ weekday: "short" })}<b>${date.getDate()}</b>${part({ month: "short" })}`));
      }
      date.setDate(date.getDate() + 1);
    }
    days.innerHTML = cards.join("");
    days.querySelector("input").checked = true;
    drawTimes();
  };

  const message = (visit) => [
    "Hello Eniola Dental Care, I'd like to book an appointment.",
    `Name: ${visit.name}`,
    `Phone: ${visit.phone}`,
    `Treatment: ${visit.treatment || "Not sure yet"}`,
    `When: ${longDay(visit)}, ${clock(visit.hour)}`,
    visit.message && `Note: ${visit.message}`,
  ].filter(Boolean).join("\n");

  const calendarLink = (visit) => {
    // Ghana keeps UTC all year, so clinic time is UTC
    const stamp = (hour) => `${visit.day.replaceAll("-", "")}T${String(hour).padStart(2, "0")}0000Z`;
    return `https://calendar.google.com/calendar/render?${new URLSearchParams({
      action: "TEMPLATE",
      text: `Dentist: ${visit.treatment || "appointment"}`,
      dates: `${stamp(visit.hour)}/${stamp(visit.hour + 1)}`,
      location: `Eniola Dental Care, ${CLINIC_ADDRESS}`,
    })}`;
  };

  const showBooked = (visit) => {
    const put = (name, text) => { booked.querySelector(`[data-put="${name}"]`).textContent = text; };
    put("name", visit.name.split(" ")[0]);
    put("treatment", visit.treatment || "Not sure yet");
    put("day", longDay(visit));
    put("time", clock(visit.hour));
    booked.querySelector(".send").href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message(visit))}`;
    booked.querySelector(".calendar").href = calendarLink(visit);
    form.hidden = true;
    booked.hidden = false;
    booked.focus({ preventScroll: true });
    booking.scrollIntoView({ block: "start" });
  };

  const showForm = () => {
    booked.hidden = true;
    form.hidden = false;
    booking.scrollIntoView({ block: "start" });
  };

  drawDays();
  days.addEventListener("change", drawTimes);

  const wanted = new URLSearchParams(location.search).get("treatment");
  const match = [...form.elements.treatment.options].find((option) => option.value === wanted);
  if (match) match.selected = true;

  let visit = null;
  // Earlier versions saved the booking on the device; clear any that is left
  keep.drop("localStorage", "visit");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = (name) => form.elements[name].value.trim();
    visit = {
      name: value("name"),
      phone: value("phone"),
      treatment: value("treatment"),
      day: value("day"),
      hour: Number(value("hour")),
      message: value("message"),
    };
    showBooked(visit);
  });
  // The button starts disabled: without this handler the browser would put the details in the page address
  form.querySelector("[type='submit']").disabled = false;

  booked.querySelector(".change").addEventListener("click", () => {
    for (const name of ["name", "phone", "treatment", "message"]) form.elements[name].value = visit[name];
    const day = days.querySelector(`[value="${visit.day}"]`);
    if (day) day.checked = true;
    drawTimes();
    const hour = times.querySelector(`[value="${visit.hour}"]`);
    if (hour) hour.checked = true;
    showForm();
  });

  booked.querySelector(".cancel").addEventListener("click", () => {
    visit = null;
    form.reset();
    drawDays();
    showForm();
  });
}

/* ---------- Installing as an app ---------- */

const sheet = document.querySelector(".sheet");
let installPrompt = null;

if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) root.classList.add("is-installed");
addEventListener("appinstalled", () => root.classList.add("is-installed"));
addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});

document.querySelector(".install").addEventListener("click", () => {
  if (installPrompt) {
    installPrompt.prompt();
    installPrompt = null;
    return;
  }
  const apple = /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  sheet.querySelector("ol").innerHTML = (apple
    ? ["Open this site in Safari.", "Tap the Share button.", "Choose Add to Home Screen, then Add."]
    : ["Open your browser's menu.", "Choose Install app or Add to Home screen.", "Confirm, and it appears with your other apps."]
  ).map((step) => `<li>${step}</li>`).join("");
  sheet.showModal();
});

sheet.addEventListener("click", (event) => {
  if (event.target === sheet || event.target.closest(".button")) sheet.close();
});

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

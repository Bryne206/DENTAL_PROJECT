// Where bookings go. Put the clinic's WhatsApp number here in full international
// form, digits only (for example 233200000000), and the form opens WhatsApp with
// the message filled in. While it is empty the form says it is not connected.
const WHATSAPP_NUMBER = "";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const all = (selector, root = document) => [...root.querySelectorAll(selector)];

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

all("[data-reveal], [data-brush], [data-photo], [data-count]").forEach((element) => arrivals.observe(element));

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
    if (person.complete) arrive();
    else person.addEventListener("load", arrive);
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
let waiting = false;

function onScroll() {
  waiting = false;
  header.classList.toggle("is-scrolled", scrollY > 20);
  if (stage && !calm) {
    const { top } = stage.getBoundingClientRect();
    const travelled = (innerHeight * 0.55 - top) / (innerHeight * 0.95);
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

/* ---------- Contact: booking form ---------- */

const form = document.querySelector(".booking form");

if (form) {
  const treatment = form.elements.treatment;
  const wanted = new URLSearchParams(location.search).get("treatment");
  const match = [...treatment.options].find((option) => option.value === wanted);
  if (match) match.selected = true;

  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  form.elements.date.min = now.toISOString().slice(0, 10);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const note = form.querySelector(".form-note");
    if (!WHATSAPP_NUMBER) {
      note.textContent = "Online booking isn't connected yet, so this wasn't sent. Please call or email us.";
      return;
    }
    const lines = [
      ["Name", "name"],
      ["Email", "email"],
      ["Phone", "phone"],
      ["Treatment", "treatment"],
      ["Preferred date", "date"],
      ["Message", "message"],
    ]
      .map(([label, name]) => [label, form.elements[name].value.trim()])
      .filter(([, value]) => value)
      .map(([label, value]) => `${label}: ${value}`);
    note.textContent = "Opening WhatsApp. Press send there to finish.";
    location.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  });
}

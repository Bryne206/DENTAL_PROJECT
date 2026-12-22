// Menu button on small screens.
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
}

toggle.addEventListener("click", () => {
  setMenu(!nav.classList.contains("is-open"));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    setMenu(false);
    toggle.focus();
  }
});

// Home: the arrows change the person, the colour and the treatment together.
const hero = document.querySelector(".hero");

if (hero) {
  const people = [...hero.querySelectorAll(".hero-people img")];
  const treatments = [...hero.querySelectorAll(".hero-treatment")];
  const book = hero.querySelector(".hero-bar .button");
  let current = 0;

  const move = (step) => {
    current = (current + step + people.length) % people.length;
    hero.dataset.slide = current;
    people.forEach((person, index) => {
      const shown = index === current;
      person.style.setProperty("--from", `${step * 80}px`);
      person.classList.toggle("is-shown", shown);
      person.classList.toggle("is-arriving", shown);
    });
    treatments.forEach((treatment, index) => {
      treatment.hidden = index !== current;
    });
    const name = treatments[current].querySelector("h2").textContent;
    book.href = `contact.html?treatment=${encodeURIComponent(name)}`;
  };

  hero.querySelector("[data-step='-1']").addEventListener("click", () => move(-1));
  hero.querySelector("[data-step='1']").addEventListener("click", () => move(1));
}

// Contact: preselect the treatment the visitor came from, and rule out past dates.
const treatmentField = document.querySelector("#treatment");

if (treatmentField) {
  const wanted = new URLSearchParams(location.search).get("treatment");
  const match = [...treatmentField.options].find((option) => option.value === wanted);
  if (match) match.selected = true;

  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  document.querySelector("#date").min = now.toISOString().slice(0, 10);
}

// Keeps a copy of the site on the device so the installed app opens without a connection.
// Change the version when files are renamed or removed.
const CACHE = "eniola-1";
const FILES = [
  "./",
  "about.html",
  "clinics.html",
  "contact.html",
  "index.html",
  "treatments.html",
  "dental.css",
  "site.js",
  "manifest.webmanifest",
  "fonts/geist-latin-wght-normal.woff2",
  "icons/icon-192.png",
  "Dentalcare.jpeg",
  "dentlogo-small.png",
  "images/aligners.webp",
  "images/bright-smile.webp",
  "images/clinic-chair.webp",
  "images/clinic-garden.webp",
  "images/clinic-room.webp",
  "images/dentist-at-work.webp",
  "images/dentist-laughing.webp",
  "images/examination.webp",
  "images/person-checkup.webp",
  "images/person-hygiene.webp",
  "images/person-implants.webp",
  "images/person-smile.webp",
  "images/person-whitening.webp",
  "images/x-rays.webp",
  "olderpatients.jpeg",
  "patient%20smiling.jpeg",
  "teethalign.jpeg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith("eniola-") && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

// Fresh from the network when there is one, the saved copy when there isn't.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request.url.split("?")[0], copy)));
        }
        return response;
      })
      .catch(async () => (await caches.match(request, { ignoreSearch: true })) || Response.error())
  );
});

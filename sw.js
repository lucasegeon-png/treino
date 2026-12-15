"use strict";
// Rede primeiro (sempre a versão mais nova) com cache para funcionar offline.
const VERSION = "fittrack-v12";
const GIFS = "fittrack-gifs";   // GIFs do gifdotreino.com guardados no aparelho conforme você usa
const ASSETS = [
"./",
"index.html",
"styles.css?v=12",
"app.js?v=12",
"data.js?v=12",
"icons.js?v=12",
"catalog.js?v=12",
"manifest.webmanifest",
"art/gym.webp",
"art/strength.webp",
"fonts/nunitosans.woff2",
"fonts/literata.woff2",
"icons/apple-touch-icon.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"ex/bicep-curl-1.webp",
"ex/bicep-curl-2.webp",
"ex/bicep-curl-3.webp",
"ex/bird-dog-1.webp",
"ex/bird-dog-2.webp",
"ex/bird-dog-3.webp",
"ex/bulgarian-split-squat-1.webp",
"ex/bulgarian-split-squat-2.webp",
"ex/bulgarian-split-squat-3.webp",
"ex/cable-lateral-raise-1.webp",
"ex/cable-lateral-raise-2.webp",
"ex/cable-lateral-raise-3.webp",
"ex/cat-cow-stretch-1.webp",
"ex/cat-cow-stretch-2.webp",
"ex/cat-cow-stretch-3.webp",
"ex/chest-supported-row-1.webp",
"ex/chest-supported-row-2.webp",
"ex/chest-supported-row-3.webp",
"ex/close-grip-lat-pulldown-1.webp",
"ex/close-grip-lat-pulldown-2.webp",
"ex/close-grip-lat-pulldown-3.webp",
"ex/dead-bug-1.webp",
"ex/dead-bug-2.webp",
"ex/dead-bug-3.webp",
"ex/face-pull-1.webp",
"ex/face-pull-2.webp",
"ex/face-pull-3.webp",
"ex/farmer-carry-1.webp",
"ex/farmer-carry-2.webp",
"ex/farmer-carry-3.webp",
"ex/glute-focused-back-extension-1.webp",
"ex/glute-focused-back-extension-2.webp",
"ex/glute-focused-back-extension-3.webp",
"ex/hammer-curl-1.webp",
"ex/hammer-curl-2.webp",
"ex/hammer-curl-3.webp",
"ex/hip-abduction-machine-1.webp",
"ex/hip-abduction-machine-2.webp",
"ex/hip-abduction-machine-3.webp",
"ex/hip-adduction-machine-1.webp",
"ex/hip-adduction-machine-2.webp",
"ex/hip-adduction-machine-3.webp",
"ex/hip-thrust-1.webp",
"ex/hip-thrust-2.webp",
"ex/hip-thrust-3.webp",
"ex/incline-bench-press-1.webp",
"ex/incline-bench-press-2.webp",
"ex/incline-bench-press-3.webp",
"ex/incline-dumbbell-press-1.webp",
"ex/incline-dumbbell-press-2.webp",
"ex/incline-dumbbell-press-3.webp",
"ex/kneeling-hip-flexor-stretch-1.webp",
"ex/kneeling-hip-flexor-stretch-2.webp",
"ex/kneeling-hip-flexor-stretch-3.webp",
"ex/lat-pulldown-1.webp",
"ex/lat-pulldown-2.webp",
"ex/lat-pulldown-3.webp",
"ex/lateral-raise-1.webp",
"ex/lateral-raise-2.webp",
"ex/lateral-raise-3.webp",
"ex/leg-extension-1.webp",
"ex/leg-extension-2.webp",
"ex/leg-extension-3.webp",
"ex/leg-press-1.webp",
"ex/leg-press-2.webp",
"ex/leg-press-3.webp",
"ex/leg-press-calf-raise-1.webp",
"ex/leg-press-calf-raise-2.webp",
"ex/leg-press-calf-raise-3.webp",
"ex/lying-leg-curl-1.webp",
"ex/lying-leg-curl-2.webp",
"ex/lying-leg-curl-3.webp",
"ex/machine-chest-press-1.webp",
"ex/machine-chest-press-2.webp",
"ex/machine-chest-press-3.webp",
"ex/machine-shoulder-press-1.webp",
"ex/machine-shoulder-press-2.webp",
"ex/machine-shoulder-press-3.webp",
"ex/one-arm-dumbbell-row-1.webp",
"ex/one-arm-dumbbell-row-2.webp",
"ex/one-arm-dumbbell-row-3.webp",
"ex/pallof-press-1.webp",
"ex/pallof-press-2.webp",
"ex/pallof-press-3.webp",
"ex/rope-tricep-pushdown-1.webp",
"ex/rope-tricep-pushdown-2.webp",
"ex/rope-tricep-pushdown-3.webp",
"ex/seated-calf-raise-1.webp",
"ex/seated-calf-raise-2.webp",
"ex/seated-calf-raise-3.webp",
"ex/seated-leg-curl-1.webp",
"ex/seated-leg-curl-2.webp",
"ex/seated-leg-curl-3.webp",
"ex/seated-row-1.webp",
"ex/seated-row-2.webp",
"ex/seated-row-3.webp",
"ex/side-plank-1.webp",
"ex/side-plank-2.webp",
"ex/side-plank-3.webp",
"ex/treadmill-incline-walk-1.webp",
"ex/treadmill-incline-walk-2.webp",
"ex/treadmill-incline-walk-3.webp"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== GIFS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms));
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (/gifdotreino\.com$/.test(url.hostname)) {   // GIFs e miniaturas: cache primeiro
    e.respondWith(caches.open(GIFS).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  if (/\/(ex|icons|fonts)\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; })));
    return;
  }
  const key = req.mode === "navigate" ? "./" : req;
  e.respondWith(
    Promise.race([fetch(req, {cache: "no-cache"}), timeout(4000)])
      .then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(key, c)); } return r; })
      .catch(() => caches.match(key).then(hit => hit || caches.match(req)))
  );
});

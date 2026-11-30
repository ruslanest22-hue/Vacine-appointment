// Service worker: เก็บไฟล์ไว้ในเครื่องเพื่อใช้งานออฟไลน์
// เมื่อแก้ไขหน้าเว็บหรือตารางวัคซีน ให้เปลี่ยนเลข VERSION เพื่อให้เครื่องผู้ใช้ดึงไฟล์ใหม่
const VERSION = 'epi-vaccine-v2';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// หน้าเว็บ: ลองดึงจากเน็ตก่อน (ได้ฉบับใหม่เสมอ) ถ้าไม่มีเน็ตใช้ฉบับในเครื่อง
// ไฟล์อื่น: ใช้ในเครื่องก่อน
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    }))
  );
});

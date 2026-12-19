/**
 * Engi - PWA Service Worker (v3)
 * Precaches active app pages, self-hosted CSS, and static assets while keeping /api/* network-only.
 */

const CACHE_NAME = 'engi-pwa-v3';
const OFFLINE_URL = '/offline.html';

const PRECACHE_ASSETS = [
  '/',
  OFFLINE_URL,
  '/engi-theme.css',
  '/practice-centre.html',
  '/practice-centre.js',
  '/exam.html',
  '/exam.js',
  '/writing-lab.html',
  '/writing-lab.js',
  '/zero-foundation.html',
  '/zero-foundation.js',
  '/free-resources.html',
  '/free-resources.js',
  '/dashboard.html',
  '/dashboard.js',
  '/shared-utils.js',
  '/progress-engine.js',
  '/api-handler.js',
  '/ecs-data.js',
  '/tts-engine.js',
  '/onboarding-modal.js',
  '/theme-toggle.js',
  '/manifest.json',
  '/favicon.svg',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/banner-image.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  // Never cache API proxy routes
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          const offlineFallback = await caches.match(OFFLINE_URL);
          if (offlineFallback) return offlineFallback;
        }
        return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
      })
  );
});

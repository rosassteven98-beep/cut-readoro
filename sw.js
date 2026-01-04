const CACHE_NAME = 'readoro-v1';
const ASSETS = [
    './',
    './index.html',
    './css/variables.css',
    './css/styles.css',
    './js/app.js',
    './js/packer.js',
    './js/ui.js',
    'https://unpkg.com/lucide@latest'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
});

self.addEventListener('fetch', (e) => {
    e.respondWith(
        caches.match(e.request).then((response) => response || fetch(e.request))
    );
});

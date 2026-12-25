// Lets the three small apps open without a connection. Each page fills its own cache (src/apps/shared.tsx).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return
  const saved = () => caches.match(request, { ignoreSearch: request.mode === 'navigate' })
  // A page comes from the network first, so a new release shows up at once. Its files have fixed names.
  event.respondWith(request.mode === 'navigate'
    ? fetch(request).catch(async () => (await saved()) ?? Response.error())
    : saved().then((response) => response ?? fetch(request)))
})

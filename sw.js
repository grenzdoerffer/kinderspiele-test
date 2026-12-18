// Selbstlöschender Service Worker.
// Diese Datei bleibt nur liegen, damit Geräte, die noch eine alte Offline-Version
// gespeichert haben, sauber davon befreit werden. Sie meldet sich ab, leert den
// Speicher und lädt die Seite neu.
// Sobald alle Geräte aktualisiert sind, kann diese Datei (sw.js) gelöscht werden.
self.addEventListener('install', function() {
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys()
      .then(function(names) {
        return Promise.all(names.map(function(name) { return caches.delete(name); }));
      })
      .then(function() { return self.registration.unregister(); })
      .then(function() { return self.clients.matchAll({ type: 'window' }); })
      .then(function(clients) {
        clients.forEach(function(client) {
          try { client.navigate(client.url); } catch (e) {}
        });
      })
  );
});

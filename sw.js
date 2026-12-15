self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  var title = data.title || 'Astrospin Universe';
  var options = {
    body: data.body || 'È il tuo turno!',
    tag: data.tag || 'turno',
    icon: 'assets/icona-192.png',
    data: { url: data.url || 'https://danittm.github.io/sfida-supreme-blader/' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Tocco sulla notifica: l'indirizzo porta ?apri=… (vedi notify-turn). Se il
// gioco è già aperto gli si manda l'indirizzo con un messaggio (apriDaNotifica
// in index.html) e lo si porta in primo piano; altrimenti si apre l'indirizzo.
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || 'https://danittm.github.io/sfida-supreme-blader/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf('sfida-supreme-blader') !== -1 && 'focus' in list[i]) {
          try { list[i].postMessage({ tipo: 'apri', url: url }); } catch (e) {}
          return list[i].focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

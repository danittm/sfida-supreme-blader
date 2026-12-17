// Indirizzo del gioco = cartella di questo file (github.io oggi, astrospin.it dopo il
// trasloco del 30/12). Dalle notifiche si prende solo la parte «?apri=…» e la si
// attacca qui: così il tocco apre sempre il gioco installato, qualunque sia l'indirizzo
// scritto dal server.
function suQuestoSito(url) {
  var base = self.registration.scope;
  var q = '';
  try { q = new URL(url || base, base).search; } catch (e) {}
  return base + q;
}

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  var title = data.title || 'Astrospin Universe';
  var options = {
    body: data.body || 'È il tuo turno!',
    tag: data.tag || 'turno',
    icon: 'assets/icona-192.png',
    data: { url: suQuestoSito(data.url) }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Tocco sulla notifica: l'indirizzo porta ?apri=… (vedi notify-turn). Se il
// gioco è già aperto gli si manda l'indirizzo con un messaggio (apriDaNotifica
// in index.html) e lo si porta in primo piano; altrimenti si apre l'indirizzo.
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = suQuestoSito(event.notification.data && event.notification.data.url);
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf(self.registration.scope) === 0 && 'focus' in list[i]) {
          try { list[i].postMessage({ tipo: 'apri', url: url }); } catch (e) {}
          return list[i].focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

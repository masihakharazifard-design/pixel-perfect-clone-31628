// Alleen voor meldingen (herinnering dagfoto). Bewaart niets en onderschept geen verzoeken,
// zodat een nieuwe versie van de app altijd meteen zichtbaar is.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((lijst) => {
      const open = lijst.find((c) => "focus" in c);
      return open ? open.focus() : self.clients.openWindow("/");
    }),
  );
});

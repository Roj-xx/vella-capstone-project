importScripts("https://www.gstatic.com/firebasejs/12.17.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/12.17.1/firebase-messaging-compat.js");

const config = JSON.parse(
  decodeURIComponent(new URL(self.location.href).searchParams.get("config"))
);

firebase.initializeApp(config);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification || {};
  self.registration.showNotification(title || "Vella", {
    body: body || "New notification",
    icon: "/favicon.svg",
    data: payload.data || {},
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes("/system-user/notifications") && "focus" in client) {
          return client.focus();
        }
      }
      return clients.openWindow?.("/system-user/notifications");
    })
  );
});
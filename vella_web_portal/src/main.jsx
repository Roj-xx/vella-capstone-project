import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { onAuthStateChanged } from "firebase/auth";

import { router } from "./routes";
import { AuthProvider } from "./context/AuthContext";
import firebaseApp from "./config/firebase";
import { auth } from "./config/firebase";
import { notificationStore } from "./services/notificationStore";

import "./index.css";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let fcmUserId = null;

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;

  const config = encodeURIComponent(JSON.stringify(firebaseConfig));
  const registration = await navigator.serviceWorker.register(
    `/firebase-messaging-sw.js?config=${config}`,
    { scope: "/" }
  );
  await navigator.serviceWorker.ready;
  return registration;
}

async function initFcm(user) {
  if (!user || fcmUserId === user.uid) return;
  fcmUserId = user.uid;

  try {
    if (!(await isSupported())) return;

    const messaging = getMessaging(firebaseApp);
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      console.warn("VITE_FIREBASE_VAPID_KEY not set — web push disabled");
      return;
    }

    const registration = await registerServiceWorker();
    if (!registration) return;

    if (typeof Notification === "undefined") return;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return;

    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
    if (token) {
      await notificationStore.registerDeviceToken(token);
    }

    onMessage(messaging, () => {
      notificationStore.refresh();
    });
  } catch (error) {
    console.error("FCM init failed:", error);
    fcmUserId = null;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
      <FcmInitializer />
    </AuthProvider>
  </React.StrictMode>
);

export function FcmInitializer() {
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        fcmUserId = null;
        return;
      }
      initFcm(user);
    });

    return unsubscribe;
  }, []);
  return null;
}
if ("serviceWorker" in navigator && "PushManager" in window) {
  window.addEventListener("load", async () => {
    try {
      // Gunakan path absolut agar scope SW di root
      const reg = await navigator.serviceWorker.register("/sw.js");
      console.log("✅ Service Worker registered:", reg);

      // Tunggu SW siap sebelum subscribe
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
          const vapidPublicKey =
            "BEmQ_e9LbPpoX8oUAg3A0ZcdRGpo0h0Z6evZ1UUM3-s1sNPEO5XshHzS5jh93HZAwTZ7rMZV2Vb3R5RXQBlK_Ec";
          const convertedKey = urlBase64ToUint8Array(vapidPublicKey);
          await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: convertedKey,
          });
          console.log("🔔 Push Notification Subscribed!");
        } else {
          console.warn("Push permission denied");
        }
      }
    } catch (err) {
      console.error("❌ SW registration failed:", err);
    }
  });
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i)
    outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

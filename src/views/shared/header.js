// src/views/shared/header.js
import { el } from "../../utilities.js";

export default class Header {
  constructor(presenter) {
    this.presenter = presenter;
  }

  render() {
    const header = el("header", { className: "header" });
    header.appendChild(el("h1", { className: "logo" }, "Story App"));

    const nav = el("nav", { className: "nav" });
    const currentHash = window.location.hash;

    // === NAVIGATION LINKS ===
    const links = [];

    const homeLink = el(
      "a",
      {
        href: "#/home",
        className: this._isActive(currentHash, "#/home")
          ? "btn-alt active"
          : "btn-alt",
      },
      "Home"
    );
    links.push(homeLink);

    if (this.presenter && this.presenter.token) {
      const addLink = el(
        "a",
        {
          href: "#/add",
          className: this._isActive(currentHash, "#/add")
            ? "btn-alt active"
            : "btn-alt",
        },
        "Add Story"
      );
      links.push(addLink);

      const archiveLink = el(
        "a",
        {
          href: "#/archive",
          className: this._isActive(currentHash, "#/archive")
            ? "btn-alt active"
            : "btn-alt",
        },
        "Archive"
      );
      links.push(archiveLink);
    }

    // tambahkan hover effect ke setiap link
    const hoverStyle = document.getElementById("header-hover-style");
    if (!hoverStyle) {
      const style = document.createElement("style");
      style.id = "header-hover-style";
      style.textContent = `
        .nav .btn-alt {
          color: #333;
          text-decoration: none;
          padding: 8px 14px;
          border-radius: 8px;
          transition: all 0.2s ease-in-out;
          font-weight: 500;
        }
        .nav .btn-alt:hover {
          background: rgba(0,0,0,0.05);
        }
        .nav .btn-alt.active {
          background: #2ecc71;
          color: #fff;
          box-shadow: 0 2px 6px rgba(0,0,0,0.15);
        }
      `;
      document.head.appendChild(style);
    }

    links.forEach((l) => nav.appendChild(l));

    // === PUSH NOTIFICATION TOGGLE ===
    const isEnabled = localStorage.getItem("pushEnabled") === "true";
    const toggleBtn = el(
      "button",
      {
        className: isEnabled ? "btn-alt active" : "btn-alt",
        onclick: async () => {
          const newStatus = !isEnabled;
          localStorage.setItem("pushEnabled", newStatus);
          const reg = await navigator.serviceWorker.ready;

          if (newStatus) {
            const permission = await Notification.requestPermission();
            if (permission !== "granted") {
              alert("Izin notifikasi ditolak!");
              localStorage.setItem("pushEnabled", false);
              return this.update();
            }

            const vapidKey =
              "BEmQ_e9LbPpoX8oUAg3A0ZcdRGpo0h0Z6evZ1UUM3-s1sNPEO5XshHzS5jh93HZAwTZ7rMZV2Vb3R5RXQBlK_Ec";
            const convertedKey = urlBase64ToUint8Array(vapidKey);
            await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: convertedKey,
            });
            alert("Push Notification diaktifkan!");
          } else {
            const sub = await reg.pushManager.getSubscription();
            if (sub) await sub.unsubscribe();
            alert("Push Notification dimatikan.");
          }

          this.update();
        },
      },
      isEnabled ? "🔔 Notifikasi ON" : "🔕 Notifikasi OFF"
    );
    nav.appendChild(toggleBtn);

    // === ONLINE/OFFLINE STATUS INDICATOR ===
    const statusBox = el(
      "span",
      {
        id: "network-status",
        style: `
          font-size: 13px;
          margin-left: 10px;
          padding: 3px 8px;
          border-radius: 6px;
          background: ${navigator.onLine ? "#2ecc71" : "#e74c3c"};
          color: white;
          transition: background .3s ease;
        `,
      },
      navigator.onLine ? "Online" : "Offline Mode"
    );
    nav.appendChild(statusBox);

    window.addEventListener("online", () => this.updateStatus());
    window.addEventListener("offline", () => this.updateStatus());

    // === AUTH BUTTONS ===
    if (this.presenter && this.presenter.token) {
      const logoutBtn = el(
        "button",
        {
          className: "btn",
          onclick: () => {
            this.presenter.clearSession();
            window.location.hash = "#/login";
          },
        },
        "Logout"
      );
      nav.appendChild(logoutBtn);
    } else {
      const loginLink = el(
        "a",
        {
          href: "#/login",
          className: this._isActive(currentHash, "#/login")
            ? "btn-alt active"
            : "btn-alt",
        },
        "Login"
      );
      const registerLink = el(
        "a",
        {
          href: "#/register",
          className: this._isActive(currentHash, "#/register")
            ? "btn active"
            : "btn",
        },
        "Register"
      );
      nav.append(loginLink, registerLink);
    }

    header.appendChild(nav);
    return header;
  }

  _isActive(currentHash, target) {
    return (
      currentHash === target ||
      (target === "#/home" && (currentHash === "" || currentHash === "#/"))
    );
  }

  update() {
    const oldHeader = document.querySelector("header");
    if (!oldHeader || !oldHeader.parentNode) return;
    const newHeader = this.render();
    oldHeader.parentNode.replaceChild(newHeader, oldHeader);
  }

  updateStatus() {
    const elStatus = document.getElementById("network-status");
    if (!elStatus) return;
    if (navigator.onLine) {
      elStatus.textContent = "Online";
      elStatus.style.background = "#2ecc71";
    } else {
      elStatus.textContent = "Offline Mode";
      elStatus.style.background = "#e74c3c";
    }
  }
}

// helper konversi key
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, "+")
    .replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i)
    outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

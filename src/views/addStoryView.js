// src/views/addStoryView.js
import { el } from "../utilities.js";
import { createMap, addMarker, clearMarkers } from "../components/map.js";
import { addStory, addGuestStory } from "../api.js";
import { addToOutbox } from "../idb/story-db.js";
import Loading from "../components/loading.js";
import Toast from "../components/toast.js";

function createGreenPinIcon() {
  const svg = encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 24 24" fill="none">
      <path d="M12 2C8.686 2 6 4.686 6 8c0 4.418 6 12 6 12s6-7.582 6-12c0-3.314-2.686-6-6-6z" fill="#2ecc71"/>
      <circle cx="12" cy="8" r="2.5" fill="#fff"/>
    </svg>
  `);
  return L.icon({
    iconUrl: `data:image/svg+xml;charset=UTF-8,${svg}`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -32],
  });
}

export default class AddStoryView {
  constructor(presenter) {
    this.presenter = presenter;
    this.map = null;
    this.marker = null;
    this.chosen = { lat: null, lon: null };
    this.form = null;
    this.stream = null;
  }

  render() {
    const wrapper = el("div", { className: "add-story-wrapper" });
    wrapper.appendChild(el("h1", {}, "Tambah Story"));

    const form = el("form", { className: "form", id: "addStoryForm" });
    form.appendChild(el("label", { for: "description" }, "Deskripsi"));
    const textarea = el("textarea", {
      id: "description",
      name: "description",
      required: true,
      placeholder: "Ceritakan sesuatu...",
    });
    form.appendChild(textarea);

    form.appendChild(el("label", {}, "Foto (maks 1MB)"));
    const fileInput = el("input", {
      id: "photo",
      name: "photo",
      type: "file",
      accept: "image/*",
    });
    form.appendChild(fileInput);

    const camBtn = el(
      "button",
      { type: "button", className: "btn-alt" },
      "Ambil dari Kamera"
    );
    camBtn.addEventListener("click", () => this.openCamera(fileInput));
    form.appendChild(camBtn);

    form.appendChild(el("label", {}, "Pilih lokasi pada peta (opsional)"));
    const mapDiv = el("div", {
      id: "map-add",
      style:
        "width:100%;height:350px;margin-top:12px;border-radius:8px;overflow:hidden;",
    });
    form.appendChild(mapDiv);

    this.coordsBox = el("div", { className: "small" }, "Belum memilih titik.");
    form.appendChild(this.coordsBox);

    const submitBtn = el(
      "button",
      { className: "btn", type: "submit" },
      "Kirim Story"
    );
    form.appendChild(submitBtn);

    const guestBtn = el(
      "button",
      { type: "button", className: "btn-alt" },
      "Kirim sebagai Guest"
    );
    guestBtn.addEventListener("click", () => this.submitGuest(form));
    form.appendChild(guestBtn);

    form.addEventListener("submit", (e) => this.onSubmit(e));
    wrapper.appendChild(form);
    this.form = form;

    return wrapper;
  }

  async afterRender() {
    await new Promise((r) => requestAnimationFrame(r));
    const mapDiv = document.getElementById("map-add");
    if (!mapDiv) return;

    this.map = createMap({
      elementId: "map-add",
      center: [-2.5, 118],
      zoom: 5,
    });

    if (this.map) {
      this.map.on("click", (e) => {
        const lat = e.latlng.lat;
        const lng = e.latlng.lng;
        clearMarkers();
        const marker = addMarker({
          lat,
          lng,
          popupHtml: `Lokasi Story<br>Lat: ${lat.toFixed(
            4
          )}, Lon: ${lng.toFixed(4)}`,
        });
        const icon = createGreenPinIcon();
        if (marker && icon) marker.setIcon(icon);
        this.marker = marker;
        this.chosen.lat = lat;
        this.chosen.lon = lng;
        this.coordsBox.textContent = `📍 Lat: ${lat.toFixed(
          6
        )}, Lon: ${lng.toFixed(6)}`;
      });
    }
  }

  async onSubmit(e) {
    e.preventDefault();
    if (!this.presenter.token)
      return Toast.show("Harus login untuk kirim story", "error");

    try {
      Loading.show();

      const form = this.form;
      const file = form.photo.files[0];
      if (file && file.size > 1024 * 1024)
        throw new Error("File terlalu besar (maks 1MB).");

      const description = form.description.value.trim();
      if (!description) throw new Error("Deskripsi tidak boleh kosong.");

      if (!navigator.onLine) {
        await addToOutbox({
          description,
          file,
          lat: this.chosen.lat,
          lon: this.chosen.lon,
          createdAt: new Date().toISOString(),
          token: this.presenter.token,
        });
        Toast.show("Story disimpan offline, dikirim saat online 🌐");
        const reg = await navigator.serviceWorker.ready;
        await reg.sync.register("sync-new-story");
        return (location.hash = "#/home");
      }

      const payload = { token: this.presenter.token, description, file };
      if (
        typeof this.chosen.lat === "number" &&
        typeof this.chosen.lon === "number"
      ) {
        payload.lat = this.chosen.lat;
        payload.lon = this.chosen.lon;
      }

      const res = await addStory(payload);
      if (!res.error) {
        Toast.show("Story berhasil dikirim ✅");
        if (Notification.permission === "granted") {
          new Notification("Story berhasil dikirim!", {
            body: "Ceritamu berhasil dipublikasikan.",
            icon: "/icons/book.png",
          });
        }
        location.hash = "#/home";
      } else {
        Toast.show("Gagal mengirim story ❌", "error");
      }
    } catch (err) {
      console.error(err);
      Toast.show("Terjadi kesalahan saat mengirim story", "error");
    } finally {
      Loading.hide();
      this.closeCamera();
    }
  }

  async submitGuest(form) {
    try {
      Loading.show();

      const file = form.photo.files[0];
      if (file && file.size > 1024 * 1024)
        throw new Error("File terlalu besar.");

      const description = form.description.value.trim();
      if (!description) throw new Error("Deskripsi tidak boleh kosong.");

      const payload = { description, file };
      if (
        typeof this.chosen.lat === "number" &&
        typeof this.chosen.lon === "number"
      ) {
        payload.lat = this.chosen.lat;
        payload.lon = this.chosen.lon;
      }

      const res = await addGuestStory(payload);
      if (!res.error) {
        Toast.show("Guest story berhasil dikirim ✅");
        if (Notification.permission === "granted") {
          new Notification("Guest story terkirim", {
            body: "Terima kasih telah berbagi cerita.",
            icon: "/icons/book.png",
          });
        }
        location.hash = "#/home";
      } else {
        Toast.show("Gagal kirim guest story ❌", "error");
      }
    } catch (err) {
      console.error(err);
      Toast.show("Error kirim story guest", "error");
    } finally {
      Loading.hide();
      this.closeCamera();
    }
  }

  async openCamera(fileInput) {
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        return Toast.show("Kamera tidak didukung", "error");

      this.stream = await navigator.mediaDevices.getUserMedia({ video: true });

      const video = document.createElement("video");
      video.autoplay = true;
      video.srcObject = this.stream;
      video.style.maxWidth = "100%";

      const captureBtn = document.createElement("button");
      captureBtn.className = "btn";
      captureBtn.textContent = "Ambil Foto";

      const cancelBtn = document.createElement("button");
      cancelBtn.className = "btn-alt";
      cancelBtn.textContent = "Tutup Kamera";
      cancelBtn.style.marginLeft = "10px";

      const container = document.createElement("div");
      container.className = "card";
      container.style.padding = "10px";
      container.append(video, captureBtn, cancelBtn);
      document.getElementById("main").prepend(container);

      cancelBtn.addEventListener("click", () => {
        container.remove();
        this.closeCamera();
      });

      captureBtn.addEventListener("click", () => {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0);
        canvas.toBlob(
          (blob) => {
            const file = new File([blob], "camera-photo.png", {
              type: "image/png",
            });
            const dt = new DataTransfer();
            dt.items.add(file);
            fileInput.files = dt.files;
            Toast.show("Foto berhasil ditambahkan 📸");
            container.remove();
            this.closeCamera();
          },
          "image/png",
          0.95
        );
      });
    } catch (e) {
      console.error(e);
      Toast.show("Tidak dapat akses kamera", "error");
    }
  }

  closeCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }
}

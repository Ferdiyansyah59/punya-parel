import { el } from "../utilities.js";
import {
  createMap,
  addMarker,
  clearMarkers,
  fitMapToMarkers,
  destroyMap,
} from "../components/map.js";

// PERBAIKAN DI BARIS INI:
// 'getDetail' diubah menjadi 'getStoryDetail'
// 'addStory' dihapus karena tidak dipakai di file ini
import { getStoryDetail } from "../api.js";

import {
  getCachedStoryById,
  updateCachedStory,
  deleteCachedStory,
  archiveCachedStory,
  addFavorite,
  removeFavorite,
  isFavorite,
} from "../idb/story-db.js";
import Loading from "../components/loading.js";
import Toast from "../components/toast.js";

export default class DetailView {
  constructor(presenter, id) {
    this.presenter = presenter;
    this.id = id;
    this.map = null;
    this.story = null;
    this.isEditing = false;
  }

  render() {
    const wrapper = el("main", { className: "detail-view", role: "main" });
    wrapper.innerHTML = `
      <div class"spinner-container" style="display:flex; justify-content:center; padding: 40px;">
        <div class="spinner" style="width:40px;height:40px;border:4px solid #ccc;border-top:4px solid #333;border-radius:50%;animation:spin 1s linear infinite;"></div>
      </div>
      <style>@keyframes spin { from{transform:rotate(0)}to{transform:rotate(360deg)} }</style>
    `;
    return wrapper;
  }

  async afterRender() {
    Loading.show();
    const wrapper = document.querySelector(".detail-view");
    wrapper.innerHTML = ""; // Hapus spinner

    try {
      let story;
      if (navigator.onLine) {
        // PERBAIKAN DI BARIS INI:
        // 'getDetail' diubah menjadi 'getStoryDetail'
        const res = await getStoryDetail(this.id, this.presenter?.token);
        if (res.error) throw new Error(res.message);
        story = res.story;
      } else {
        story = await getCachedStoryById(this.id);
        if (!story) throw new Error("Story not found in cache");
      }
      this.story = story;

      // Cek status favorit
      const isFav = await isFavorite(story.id);

      // Render konten
      const createdAtText = story.createdAt
        ? new Date(story.createdAt).toLocaleString("id-ID")
        : "";

      const content = el("article", { className: "card" });
      content.innerHTML = `
        <img src="${
          story.photoUrl
        }" alt="Story image" style="width:100%; max-height: 400px; object-fit: cover; border-radius: 8px;">
        <h2>${story.name}</h2>
        <p class="small">Dibuat pada: ${createdAtText}</p>
        
        <label for="desc-edit">Deskripsi:</label>
        <textarea id="desc-edit" class="input" readonly style="background:#f9f9f9; min-height: 100px;">${
          story.description || ""
        }</textarea>
        
        <div id="map-detail" style="width:100%; height:250px; border-radius:8px; margin-top: 15px;"></div>
        
        <div class"actions" style="margin-top: 15px; display:flex; flex-wrap:wrap; gap:10px;">
          <button id="favBtn" class="btn-alt">${
            isFav ? "♥ Hapus Favorit" : "♡ Tambah Favorit"
          }</button>
          <button id="editBtn" class="btn-alt">✏️ Edit Deskripsi</button>
          <button id="archiveBtn" class="btn-alt">📁 Arsipkan</button>
          <button id="deleteBtn" class="btn" style="background:#e74c3c;">🗑️ Hapus Lokal</button>
        </div>
      `;
      wrapper.appendChild(content);

      // Inisialisasi Peta
      this.initMap(story.lat, story.lon);

      // Tambah Event Listeners
      this.addEventListeners();
    } catch (err) {
      console.error(err);
      Toast.show(err.message || "Gagal memuat detail story", "error");
      wrapper.innerHTML = `<p>Error: ${err.message}. <a href="#/home">Kembali ke Home</a></p>`;
    } finally {
      Loading.hide();
    }
  }

  initMap(lat, lon) {
    destroyMap();
    if (lat === undefined || lon === undefined) {
      document.getElementById("map-detail").innerHTML =
        '<p class="small">Lokasi tidak tersedia untuk story ini.</p>';
      return;
    }

    this.map = createMap({
      elementId: "map-detail",
      center: [lat, lon],
      zoom: 13,
    });
    addMarker({ lat, lng: lon, title: this.story.name });
    setTimeout(() => this.map?.invalidateSize(), 200);
  }

  addEventListeners() {
    const editBtn = document.getElementById("editBtn");
    const favBtn = document.getElementById("favBtn");
    const archiveBtn = document.getElementById("archiveBtn");
    const deleteBtn = document.getElementById("deleteBtn");
    const descText = document.getElementById("desc-edit");

    // Toggle Edit
    editBtn.addEventListener("click", () => {
      this.isEditing = !this.isEditing;
      if (this.isEditing) {
        descText.readOnly = false;
        descText.style.background = "#fff";
        descText.focus();
        editBtn.textContent = "💾 Simpan Perubahan";
        editBtn.classList.add("active"); // Asumsikan 'active' ada di CSS
      } else {
        descText.readOnly = true;
        descText.style.background = "#f9f9f9";
        editBtn.textContent = "✏️ Edit Deskripsi";
        editBtn.classList.remove("active");
        // Simpan perubahan ke IDB
        this.story.description = descText.value;
        updateCachedStory(this.story)
          .then(() => Toast.show("Deskripsi diperbarui di cache"))
          .catch((err) => Toast.show("Gagal simpan cache", "error"));
      }
    });

    // Toggle Favorite
    favBtn.addEventListener("click", async () => {
      const isFav = await isFavorite(this.id);
      if (isFav) {
        await removeFavorite(this.id);
        favBtn.textContent = "♡ Tambah Favorit";
        Toast.show("Dihapus dari Favorit");
      } else {
        await addFavorite(this.story);
        favBtn.textContent = "♥ Hapus Favorit";
        Toast.show("Ditambahkan ke Favorit");
      }
    });

    // Archive
    archiveBtn.addEventListener("click", async () => {
      if (
        confirm(
          "Anda yakin ingin mengarsipkan story ini? Story akan hilang dari Home."
        )
      ) {
        await archiveCachedStory(this.id);
        Toast.show("Story diarsipkan");
        location.hash = "#/home";
      }
    });

    // Delete (Local Only)
    deleteBtn.addEventListener("click", async () => {
      if (confirm("Anda yakin ingin menghapus story ini dari cache lokal?")) {
        await deleteCachedStory(this.id);
        Toast.show("Story dihapus dari cache");
        location.hash = "#/home";
      }
    });
  }
}

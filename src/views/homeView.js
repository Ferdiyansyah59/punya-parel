// src/views/homeView.js
import { el } from "../utilities.js";
import {
  createMap,
  addMarker,
  clearMarkers,
  fitMapToMarkers,
  destroyMap,
} from "../components/map.js";
import { getAllStories } from "../api.js";
import { storyCard } from "./shared/storyCard.js";
import {
  cacheStories as cacheStoriesIdb,
  getCachedStories,
  addFavorite,
  removeFavorite,
  isFavorite,
} from "../idb/story-db.js";
import Loading from "../components/loading.js";
import Toast from "../components/toast.js";

export default class HomeView {
  constructor(presenter) {
    this.presenter = presenter;
    this.map = null;
    this.storyContainer = null;
    this.mapContainer = null;
    this.loadingText = null;
  }

  render() {
    const wrapper = el("main", { className: "home", role: "main" });
    wrapper.appendChild(el("h1", {}, "Berbagi Cerita di Sekitar Kamu"));

    const mapSection = el("section", { "aria-labelledby": "map-heading" });
    mapSection.appendChild(
      el("h2", { id: "map-heading" }, "Peta Lokasi Cerita")
    );
    this.mapContainer = el("div", {
      id: "map",
      style: `
        width:100%;
        height:360px;
        border-radius:8px;
        overflow:hidden;
        margin:10px 0;
      `,
    });
    mapSection.appendChild(this.mapContainer);
    wrapper.appendChild(mapSection);

    const storySection = el("section", {
      "aria-labelledby": "stories-heading",
    });
    storySection.appendChild(
      el("h2", { id: "stories-heading" }, "Daftar Cerita Terbaru")
    );
    this.storyContainer = el("div", {
      className: "stories-grid",
      style: `
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(240px,1fr));
        gap:14px;
      `,
    });
    storySection.appendChild(this.storyContainer);
    wrapper.appendChild(storySection);

    return wrapper;
  }

  async afterRender() {
    try {
      Loading.show();
      await new Promise((resolve) => setTimeout(resolve, 150));

      destroyMap();
      this.map = createMap({ elementId: "map", center: [-2.5, 118], zoom: 5 });
      setTimeout(() => this.map?.invalidateSize(), 300);

      let stories = [];
      if (navigator.onLine) {
        const res = await getAllStories({
          token: this.presenter?.token,
          location: 1,
        });
        stories = res.list || res.stories || res.listStory || [];
        if (stories.length) await cacheStoriesIdb(stories);
      } else {
        stories = await getCachedStories();
      }

      // Pastikan hanya tampilkan story yang belum diarsipkan
      stories = stories.filter((s) => !s.archived);

      clearMarkers();
      this.storyContainer.innerHTML = "";

      if (!stories.length) {
        this.storyContainer.innerHTML = `<p style="color:#777;">Tidak ada story untuk ditampilkan.</p>`;
        Toast.show("Tidak ada data story ditemukan.", "error");
        return;
      }

      const favChecks = await Promise.all(stories.map((s) => isFavorite(s.id)));
      const favMap = {};
      stories.forEach((s, i) => (favMap[s.id] = !!favChecks[i]));

      for (const story of stories) {
        const createdAtText = story.createdAt
          ? new Date(story.createdAt).toLocaleString("id-ID")
          : "";

        const card = storyCard(
          {
            name: story.name,
            description: story.description,
            photoUrl: story.photoUrl,
            createdAtText,
          },
          () => (window.location.hash = `#/detail/${story.id}`),
          { imgFallback: "https://placehold.co/300x180?text=No+Image" }
        );

        const likeBtn = el(
          "button",
          {
            className: "btn-alt",
            style:
              "position:absolute;right:8px;bottom:8px;font-size:20px;border:none;background:none;cursor:pointer;",
            "aria-label": "Tambahkan ke favorit",
          },
          favMap[story.id] ? "♥" : "♡"
        );

        likeBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          try {
            const fav = await isFavorite(story.id);
            if (!fav) {
              await addFavorite(story);
              likeBtn.textContent = "♥";
              Toast.show("Ditambahkan ke Favorit ❤️");
            } else {
              await removeFavorite(story.id);
              likeBtn.textContent = "♡";
              Toast.show("Dihapus dari Favorit 🤍");
            }
          } catch (err) {
            console.error("fav toggle error", err);
            Toast.show("Gagal memperbarui favorit", "error");
          }
        });

        card.style.position = "relative";
        card.appendChild(likeBtn);
        this.storyContainer.appendChild(card);

        const lat = parseFloat(story.lat);
        const lon = parseFloat(story.lon);
        if (!isNaN(lat) && !isNaN(lon)) {
          addMarker({
            lat,
            lng: lon,
            title: story.name,
            popupHtml: `<b>${story.name}</b><br>${story.description || ""}`,
          });
        }
      }

      fitMapToMarkers();
      setTimeout(() => fitMapToMarkers(), 700);
      Toast.show("Cerita berhasil dimuat ✅");
    } catch (err) {
      console.error("Error loading stories:", err);
      Toast.show("Gagal memuat cerita ❌", "error");
    } finally {
      Loading.hide();
    }
  }
}

// src/views/archiveView.js
import { el } from "../utilities.js";
import { storyCard } from "./shared/storyCard.js";
import { getArchivedStories, unarchiveStory } from "../idb/story-db.js";
import Toast from "../components/toast.js";

export default class ArchiveView {
  constructor(presenter) {
    this.presenter = presenter;
    this.storyContainer = null;
    this.loadingText = null;
  }

  render() {
    const wrapper = el("main", { className: "archive", role: "main" });
    wrapper.appendChild(el("h1", {}, "📁 Arsip Cerita Kamu"));
    wrapper.appendChild(el("h2", {}, "Daftar Story yang Diarsipkan"));

    this.loadingText = el(
      "div",
      {
        style: `
          display:flex;align-items:center;justify-content:center;
          gap:8px;color:#555;
        `,
      },
      [
        el("div", {
          className: "spinner",
          style: `
            width:20px;height:20px;border:3px solid #ccc;
            border-top:3px solid #333;border-radius:50%;
            animation:spin 1s linear infinite;
          `,
        }),
        el("span", {}, "Memuat story yang diarsipkan..."),
      ]
    );
    wrapper.appendChild(this.loadingText);

    this.storyContainer = el("div", {
      className: "stories-grid",
      style: `
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(240px,1fr));
        gap:14px;margin-top:16px;
      `,
    });
    wrapper.appendChild(this.storyContainer);

    if (!document.getElementById("spin-style")) {
      const style = document.createElement("style");
      style.id = "spin-style";
      style.textContent = `@keyframes spin { from{transform:rotate(0)}to{transform:rotate(360deg)} }`;
      document.head.appendChild(style);
    }

    return wrapper;
  }

  async afterRender() {
    try {
      const archivedStories = await getArchivedStories();
      if (!archivedStories || !archivedStories.length) {
        this.loadingText.textContent = "Tidak ada story diarsipkan.";
        return;
      }

      this.loadingText.remove();
      this.storyContainer.innerHTML = "";

      for (const story of archivedStories) {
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

        const unarchiveBtn = el(
          "button",
          {
            className: "btn-alt",
            style: "margin-top:8px;",
            onclick: async (e) => {
              e.stopPropagation();
              try {
                await unarchiveStory(story.id);
                Toast.show("✅ Story dikembalikan ke Home");
                card.remove();
              } catch (err) {
                console.error(err);
                Toast.show("❌ Gagal mengembalikan story", "error");
              }
            },
          },
          "Kembalikan ke Home"
        );

        card.appendChild(unarchiveBtn);
        this.storyContainer.appendChild(card);
      }
    } catch (err) {
      console.error("Error loading archived stories:", err);
      this.loadingText.textContent = "Gagal memuat arsip.";
    }
  }
}

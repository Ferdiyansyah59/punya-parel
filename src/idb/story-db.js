// src/idb/story-db.js
import { openDB } from "idb";

const DB_NAME = "story-app-db";
const DB_VERSION = 4;
const STORE_STORIES = "stories";
const STORE_OUTBOX = "outbox";
const STORE_FAVS = "favorites";
const STORE_ARCHIVE = "archive";

async function initDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_STORIES))
        db.createObjectStore(STORE_STORIES, { keyPath: "id" });
      if (!db.objectStoreNames.contains(STORE_OUTBOX))
        db.createObjectStore(STORE_OUTBOX, {
          keyPath: "tempId",
          autoIncrement: true,
        });
      if (!db.objectStoreNames.contains(STORE_FAVS))
        db.createObjectStore(STORE_FAVS, { keyPath: "id" });
      if (!db.objectStoreNames.contains(STORE_ARCHIVE))
        db.createObjectStore(STORE_ARCHIVE, { keyPath: "id" });
    },
  });
}

// === STORIES ===
export async function cacheStories(stories = []) {
  const db = await initDB();
  const tx = db.transaction(STORE_STORIES, "readwrite");
  for (const s of stories) {
    // jika sudah diarsipkan di STORE_ARCHIVE, jangan overwrite ke STORE_STORIES
    const archived = await db.get(STORE_ARCHIVE, s.id);
    if (!archived) await tx.store.put({ ...s, archived: false });
  }
  await tx.done;
}

export async function getCachedStories() {
  const db = await initDB();
  const all = await db.getAll(STORE_STORIES);
  // Pastikan hanya ambil yang belum diarsipkan
  return all.filter((s) => !s.archived);
}

export async function getCachedStoryById(id) {
  const db = await initDB();
  return db.get(STORE_STORIES, id);
}

export async function updateCachedStory(story) {
  const db = await initDB();
  const tx = db.transaction(STORE_STORIES, "readwrite");
  await tx.store.put(story);
  await tx.done;
}

export async function deleteCachedStory(id) {
  const db = await initDB();
  const tx = db.transaction(STORE_STORIES, "readwrite");
  await tx.store.delete(id);
  await tx.done;
}

// === ARCHIVE ===
export async function archiveCachedStory(id) {
  const db = await initDB();
  const story = await db.get(STORE_STORIES, id);
  if (!story) return;

  story.archived = true;

  // simpan ke STORE_ARCHIVE
  const txArchive = db.transaction(STORE_ARCHIVE, "readwrite");
  await txArchive.store.put(story);
  await txArchive.done;

  // hapus dari STORE_STORIES
  const txStories = db.transaction(STORE_STORIES, "readwrite");
  await txStories.store.delete(id);
  await txStories.done;

  return story;
}

export async function getArchivedStories() {
  const db = await initDB();
  return db.getAll(STORE_ARCHIVE);
}

export async function unarchiveStory(id) {
  const db = await initDB();
  const story = await db.get(STORE_ARCHIVE, id);
  if (!story) return;
  story.archived = false;

  // pindahkan kembali ke STORE_STORIES
  const txStories = db.transaction(STORE_STORIES, "readwrite");
  await txStories.store.put(story);
  await txStories.done;

  // hapus dari STORE_ARCHIVE
  const txArchive = db.transaction(STORE_ARCHIVE, "readwrite");
  await txArchive.store.delete(id);
  await txArchive.done;
}

// === OUTBOX ===
export async function addToOutbox(storyData) {
  const db = await initDB();
  const tx = db.transaction(STORE_OUTBOX, "readwrite");
  await tx.store.add(storyData);
  await tx.done;
}

export async function getOutboxStories() {
  const db = await initDB();
  return db.getAll(STORE_OUTBOX);
}

// === FAVORITES ===
export async function addFavorite(story) {
  const db = await initDB();
  const tx = db.transaction(STORE_FAVS, "readwrite");
  await tx.store.put(story);
  await tx.done;
}

export async function removeFavorite(id) {
  const db = await initDB();
  const tx = db.transaction(STORE_FAVS, "readwrite");
  await tx.store.delete(id);
  await tx.done;
}

export async function getFavorites() {
  const db = await initDB();
  return db.getAll(STORE_FAVS);
}

export async function isFavorite(id) {
  const db = await initDB();
  return !!(await db.get(STORE_FAVS, id));
}

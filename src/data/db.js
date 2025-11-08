// src/data/db.js
import { openDB } from 'idb';

const DB_NAME = 'story-db';
const STORE_NAME = 'stories';

export const dbPromise = openDB(DB_NAME, 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      db.createObjectStore(STORE_NAME, { keyPath: 'id' });
    }
  },
});

export async function saveStory(story) {
  const db = await dbPromise;
  await db.put(STORE_NAME, story);
}

export async function getAllStories() {
  const db = await dbPromise;
  return db.getAll(STORE_NAME);
}

export async function deleteStory(id) {
  const db = await dbPromise;
  await db.delete(STORE_NAME, id);
}

export async function clearStories() {
  const db = await dbPromise;
  const tx = db.transaction(STORE_NAME, 'readwrite');
  await tx.store.clear();
  await tx.done;
}

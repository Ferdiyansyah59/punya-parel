import { el } from '../utilities.js';
import { createMap, addMarker, destroyMap } from '../components/map.js';
import { getDetail } from '../api.js';
import {
  getCachedStoryById,
  updateCachedStory,
  deleteCachedStory,
  archiveCachedStory,
  unarchiveStory,
  addFavorite,
  removeFavorite,
  isFavorite
} from '../idb/story-db.js';

function formatIndonesiaDatetime(isoString) {
  try {
    const d = new Date(isoString);
    if (isNaN(d)) return '-';
    const datePart = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const timePart = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    return `${datePart}, ${timePart}`;
  } catch {
    return '-';
  }
}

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
    popupAnchor: [0, -32]
  });
}

export default class DetailView {
  constructor(presenter, id) {
    this.presenter = presenter;
    this.id = id;
    this.icon = createGreenPinIcon();
    this.descriptionEl = null;
  }

  async render() {
    const section = el('main', { className: 'detail', role: 'main' });
    section.appendChild(el('h1', {}, 'Detail Story'));
    const loading = el('p', {}, 'Loading story...');
    section.appendChild(loading);

    try {
      let data = await getDetail({ id: this.id, token: this.presenter?.token });
      if (!data || data.error || !data.story) {
        const cached = await getCachedStoryById(this.id);
        if (!cached) throw new Error('Story tidak ditemukan');
        data = { story: cached };
      }

      const story = data.story;
      section.innerHTML = '';

      const createdAtText = formatIndonesiaDatetime(story.createdAt);

      const img = el('img', {
        src: story.photoUrl || '',
        alt: story.name || 'Story image',
        style: 'width:100%;max-height:400px;object-fit:cover;border-radius:8px;'
      });
      section.appendChild(img);

      const infoWrap = el('section', { 'aria-labelledby': 'info-heading', style: 'padding:12px 0;' });
      infoWrap.appendChild(el('h2', { id: 'info-heading' }, story.name || 'Detail Cerita'));
      this.descriptionEl = el('p', { style: 'margin:4px 0 8px;font-size:16px;' }, story.description || '-');
      infoWrap.appendChild(this.descriptionEl);
      infoWrap.appendChild(el('p', { style: 'margin:4px 0;color:#555;' }, `👤 Oleh: ${story.name || 'Anonim'}`));
      infoWrap.appendChild(el('p', { style: 'margin:4px 0;color:#666;font-size:14px;' }, `🕒 ${createdAtText}`));
      section.appendChild(infoWrap);

      const actions = el('div', { style: 'display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;' });

      const loveBtn = el('button', { className: 'btn-alt' }, (await isFavorite(story.id)) ? '♥ Liked' : '♡ Like');
      loveBtn.addEventListener('click', async () => this.toggleLike(story, loveBtn));

      const editBtn = el('button', { className: 'btn-alt' }, 'Edit');
      editBtn.addEventListener('click', () => this.openEditForm(story));

      const isArchived = story.archived === true;
      const archiveBtn = el('button', { className: 'btn-alt' }, isArchived ? 'Unarchive' : 'Archive');

      archiveBtn.addEventListener('click', async () => {
        try {
          if (isArchived) {
            await unarchiveStory(story.id);
            alert('Story dikembalikan ke Home.');
          } else {
            await archiveCachedStory(story.id);
            alert('Story diarsipkan.');
          }
          window.location.hash = isArchived ? '#/home' : '#/archive';
        } catch (e) {
          console.error(e);
          alert('Gagal memperbarui status arsip.');
        }
      });

      const deleteBtn = el('button', { className: 'btn' }, 'Delete');
      deleteBtn.addEventListener('click', async () => {
        if (!confirm('Hapus story ini dari cache lokal?')) return;
        try {
          await deleteCachedStory(story.id);
          alert('Story dihapus.');
          window.location.hash = '#/home';
        } catch (e) {
          console.error(e);
          alert('Gagal menghapus story.');
        }
      });

      actions.append(loveBtn, editBtn, archiveBtn, deleteBtn);
      section.appendChild(actions);

      const mapDiv = el('div', {
        id: 'detail-map',
        style: 'width:100%;height:300px;margin-top:16px;border-radius:8px;overflow:hidden;'
      });
      section.appendChild(mapDiv);

      const backBtn = el('button', {
        className: 'btn',
        style: 'margin-top:16px;',
        onclick: () => { window.location.hash = '#/home'; }
      }, '← Back to Home');
      section.appendChild(backBtn);

      setTimeout(() => this.initMap(story), 250);
    } catch (e) {
      console.error(e);
      section.innerHTML = '';
      section.appendChild(el('p', {}, 'Story tidak ditemukan atau terjadi kesalahan.'));
    }

    return section;
  }

  async toggleLike(story, btnEl) {
    try {
      const fav = await isFavorite(story.id);
      if (!fav) {
        await addFavorite(story);
        btnEl.textContent = '♥ Liked';
        if (Notification.permission === 'granted') {
          new Notification('Story ditandai favorit', { body: 'Ditambahkan ke favorit', icon: '/icons/book.png' });
        }
      } else {
        await removeFavorite(story.id);
        btnEl.textContent = '♡ Like';
      }
    } catch (e) {
      console.error('toggleLike error', e);
    }
  }

  openEditForm(story) {
    const parent = this.descriptionEl.parentNode;
    if (!parent) return;
    const textarea = el('textarea', { style: 'width:100%;min-height:80px;' }, story.description || '');
    const saveBtn = el('button', { className: 'btn' }, 'Save');
    const cancelBtn = el('button', { className: 'btn-alt' }, 'Cancel');

    parent.replaceChild(textarea, this.descriptionEl);

    saveBtn.addEventListener('click', async () => {
      const newDesc = textarea.value.trim();
      if (!newDesc) return alert('Deskripsi tidak boleh kosong.');
      try {
        const current = await getCachedStoryById(story.id);
        if (current) {
          current.description = newDesc;
          current.updatedAt = new Date().toISOString();
          await updateCachedStory(current);
        }
        this.descriptionEl.textContent = newDesc;
        parent.replaceChild(this.descriptionEl, textarea);
        if (Notification.permission === 'granted') {
          new Notification('Story diperbarui', { body: 'Perubahan tersimpan secara lokal', icon: '/icons/book.png' });
        }
        alert('Perubahan disimpan (lokal).');
      } catch (e) {
        console.error(e);
        alert('Gagal menyimpan perubahan.');
      }
    });

    cancelBtn.addEventListener('click', () => {
      parent.replaceChild(this.descriptionEl, textarea);
    });

    const btnWrap = el('div', { style: 'margin-top:8px;display:flex;gap:8px;' }, [saveBtn, cancelBtn]);
    parent.appendChild(btnWrap);
  }

  initMap(story) {
    destroyMap();

    const lat = Number(story.lat);
    const lng = Number(story.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const map = createMap({
      elementId: 'detail-map',
      center: [lat, lng],
      zoom: 12
    });
    if (!map) return;

    const marker = addMarker({
      lat,
      lng,
      popupHtml: `<strong>${story.name || 'Story'}</strong>`
    });
    if (marker && this.icon && typeof marker.setIcon === 'function') {
      marker.setIcon(this.icon);
    }

    setTimeout(() => {
      try { map.invalidateSize(); } catch {}
    }, 400);
  }
}

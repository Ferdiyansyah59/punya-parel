import { el } from '../../utilities.js';

/**
 * Komponen reusable untuk menampilkan story card
 * @param {object} data - Data story (name, description, photoUrl, createdAtText, archived)
 * @param {function} onClick - Callback ketika card diklik
 * @param {object} [options] - Opsi tambahan (imgFallback)
 * @returns {HTMLElement}
 */
export function storyCard(data, onClick, options = {}) {
  const card = el('div', {
    className: 'story-card',
    style: `
      position: relative;
      background: #fff;
      border-radius: 10px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    `,
    onclick: onClick,
  });

  const img = el('img', {
    src: data.photoUrl || options.imgFallback || 'https://placehold.co/300x180?text=No+Image',
    alt: data.name || 'Story image',
    style: `
      width: 100%;
      height: 180px;
      object-fit: cover;
      display: block;
    `,
  });

  const content = el('div', {
    style: `
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    `,
  });

  const nameEl = el('h3', {
    style: `
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #333;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `,
  }, data.name || 'Anonim');

  const descEl = el('p', {
    style: `
      margin: 0;
      font-size: 14px;
      color: #666;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    `,
  }, data.description || '-');

  const timeEl = el('span', {
    style: `
      font-size: 12px;
      color: #999;
      margin-top: 4px;
    `,
  }, data.createdAtText || '');

  // === Tambahan: Label kecil untuk status Archived ===
  if (data.archived) {
    const archivedLabel = el('div', {
      style: `
        position: absolute;
        top: 8px;
        left: 8px;
        background: rgba(0,0,0,0.7);
        color: #fff;
        padding: 2px 6px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 500;
      `,
    }, '📦 Archived');
    card.appendChild(archivedLabel);
  }

  // Hover effect
  card.addEventListener('mouseenter', () => {
    card.style.transform = 'translateY(-3px)';
    card.style.boxShadow = '0 4px 10px rgba(0,0,0,0.15)';
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = 'none';
    card.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
  });

  content.append(nameEl, descEl, timeEl);
  card.append(img, content);

  return card;
}

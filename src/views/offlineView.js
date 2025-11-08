// src/views/offlineView.js
import { el } from '../utilities.js';

export default class OfflineView {
  render() {
    const section = el('section', {
      className: 'offline-view',
      style: `
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        min-height:80vh;
        text-align:center;
        padding:20px;
      `,
    });

    const icon = el('img', {
      src: '/icons/bell.png',
      alt: 'Offline Icon',
      width: '96',
      height: '96',
      style: 'opacity:0.8;margin-bottom:16px;',
    });

    const title = el('h1', {}, 'Kamu Sedang Offline');
    const desc = el(
      'p',
      {
        style:
          'max-width:400px;color:#555;font-size:15px;line-height:1.5;margin-top:8px;',
      },
      'Beberapa fitur mungkin tidak tersedia. Silakan periksa koneksi internetmu dan coba lagi.'
    );

    const btn = el(
      'button',
      {
        className: 'btn',
        onclick: () => (window.location.hash = '#/home'),
        style: 'margin-top:16px;',
      },
      'Kembali ke Beranda'
    );

    section.append(icon, title, desc, btn);
    return section;
  }

  afterRender() {
    console.log('OfflineView loaded');
  }
}

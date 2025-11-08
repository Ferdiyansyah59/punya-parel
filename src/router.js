// src/router.js
import HomeView from './views/homeView.js';
import LoginView from './views/loginView.js';
import RegisterView from './views/registerView.js';
import AddStoryView from './views/addStoryView.js';
import DetailView from './views/detailView.js';
import ArchiveView from './views/archiveView.js';
import OfflineView from './views/offlineView.js';

const routes = {
  '/': HomeView,
  '/home': HomeView,
  '/login': LoginView,
  '/register': RegisterView,
  '/add': AddStoryView,
  '/archive': ArchiveView,
  '/detail': DetailView,
  '/offline': OfflineView, 
};

const Router = {
  /**
   * Parse hash URL (#/path/subpath)
   * Normalize output ke format "/path"
   */
  parseActiveUrl() {
    const hash = window.location.hash.trim().slice(1).toLowerCase();
    if (!hash) return '/';
    return hash.startsWith('/') ? hash : `/${hash}`;
  },

  /**
   * Render halaman sesuai route
   * @param {HTMLElement} contentElement - elemen target untuk isi konten
   * @param {AppPresenter} presenter - instance presenter global
   */
  async renderPage(contentElement, presenter) {
    try {
      const url = this.parseActiveUrl();
      let viewClass = routes[url];
      let viewInstance;

      // --- handle dynamic route: /detail/:id ---
      if (!viewClass && url.startsWith('/detail/')) {
        const id = url.split('/detail/')[1];
        if (id) {
          viewClass = routes['/detail'];
          viewInstance = new viewClass(presenter, id);
        }
      }

      // --- handle static routes ---
      if (!viewInstance && viewClass) {
        viewInstance = new viewClass(presenter);
      }

      // fallback ke HomeView jika tidak ditemukan
      if (!viewInstance) {
        console.warn(`Route tidak dikenali: ${url}, fallback ke /home`);
        viewInstance = new HomeView(presenter);
      }

      // --- render view ---
      const content = viewInstance.render();
      contentElement.innerHTML = ''; // clear lama
      if (typeof content === 'string') {
        contentElement.innerHTML = content;
      } else if (content instanceof HTMLElement) {
        contentElement.appendChild(content);
      }

      // --- afterRender (jika ada) ---
      if (typeof viewInstance.afterRender === 'function') {
        await viewInstance.afterRender();
      }

    } catch (err) {
      console.error('Router renderPage error:', err);
      contentElement.innerHTML = `
        <p style="color:red;text-align:center;">
          Terjadi kesalahan saat memuat halaman.<br>${err.message || ''}
        </p>`;
    }
  },
};

export default Router;

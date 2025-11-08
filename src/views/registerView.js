import { register } from '../api.js';
import Loading from '../components/loading.js';
import Toast from '../components/toast.js';

export default class RegisterView {
  constructor(presenter) {
    this.presenter = presenter;
  }

  async render() {
    return `
      <main class="auth-page register-page" role="main" aria-labelledby="register-heading">
        <h1 id="register-heading">Register</h1>
        <h2 style="font-size:1.2rem;">Buat Akun Baru</h2>

        <form id="registerForm" class="form" novalidate>
          <label class="label" for="name">Nama</label>
          <input id="name" name="name" class="input" type="text" required aria-required="true">

          <label class="label" for="email">Email</label>
          <input id="email" name="email" class="input" type="email" required aria-required="true">

          <label class="label" for="password">Password</label>
          <input id="password" name="password" class="input" type="password" minlength="8" required aria-required="true">

          <button class="btn" type="submit" id="regBtn">Register</button>
          <p>Sudah punya akun? <a href="#/login">Login di sini</a></p>
        </form>
      </main>
    `;
  }

  async afterRender() {
    const form = document.querySelector('#registerForm');
    const btn = form?.querySelector('#regBtn');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      try {
        if (btn) btn.disabled = true;

        const name = form.name.value.trim();
        const email = form.email.value.trim();
        const password = form.password.value.trim();

        if (!name || !email || !password)
          return Toast.show('Semua field wajib diisi ⚠️', 'error');

        if (password.length < 8)
          return Toast.show('Password minimal 8 karakter 🔒', 'error');

        Loading.show();
        const res = await register({ name, email, password });

        if (!res.error) {
          Toast.show('Registrasi berhasil 🎉 Silakan login');
          location.hash = '#/login';
        } else {
          Toast.show(res.message || 'Gagal register ❌', 'error');
        }
      } catch (err) {
        console.error('Register error:', err);
        Toast.show('Terjadi kesalahan jaringan/server ❌', 'error');
      } finally {
        Loading.hide();
        if (btn) {
          btn.disabled = false;
          btn.innerText = 'Register';
        }
      }
    });
  }
}

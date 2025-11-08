// src/views/loginView.js
import { login } from '../api.js';
import Loading from '../components/loading.js';
import Toast from '../components/toast.js';

class LoginView {
  constructor(presenter) {
    this.presenter = presenter;
  }

  async render() {
    return `
  <section class="auth-page login-page" tabindex="-1" role="main">
    <h1>Login</h1>
    <h2 style="font-size:1.2rem;">Masuk untuk Melanjutkan</h2>
      <form id="loginForm" class="form" novalidate>
        <label class="label" for="email">Email</label>
        <input id="email" name="email" class="input" type="email" required>

        <label class="label" for="password">Password</label>
        <input id="password" name="password" class="input" type="password" minlength="8" required>

        <button class="btn" type="submit" id="loginBtn">Login</button>
        <p>Belum punya akun? <a href="#/register">Daftar di sini</a></p>
      </form>
    </section>
    `;
  }

  async afterRender() {
    await new Promise((resolve) => requestAnimationFrame(resolve));

    const form = document.querySelector('#loginForm');
    const button = form?.querySelector('#loginBtn');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        if (button) button.disabled = true;

        const email = form.email.value.trim();
        const password = form.password.value.trim();
        if (!email || !password) return Toast.show('Email & password wajib diisi ⚠️', 'error');

        Loading.show();
        const res = await login({ email, password });

        if (!res || res.error) {
          Toast.show(res?.message || 'Login gagal ❌', 'error');
          return;
        }

        this.presenter.setSession({
          token: res.loginResult.token,
          userId: res.loginResult.userId,
          name: res.loginResult.name,
        });

        Toast.show(`Selamat datang, ${res.loginResult.name}! 🎉`);
        location.hash = '#/home';
      } catch (err) {
        console.error('Login error:', err);
        Toast.show('Kesalahan jaringan/server ❌', 'error');
      } finally {
        Loading.hide();
        if (button) {
          button.disabled = false;
          button.innerText = 'Login';
        }
      }
    });
  }
}

export default LoginView;

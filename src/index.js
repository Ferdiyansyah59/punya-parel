import "./app.css";
import "./sw-register.js";
import AppPresenter from "./presenter/appPresenter.js";
// Hapus import router.js karena sudah tidak dipakai

/**
 * PERBAIKAN:
 * Hapus semua logika 'initRouter', 'handleRoute', dan 'addEventListener' dari sini.
 * Cukup buat satu instance AppPresenter.
 * Constructor di AppPresenter akan otomatis memanggil init()
 * yang sudah meng-handle routing dan listener.
 */
document.addEventListener("DOMContentLoaded", () => {
  new AppPresenter(document.getElementById("app"));
});

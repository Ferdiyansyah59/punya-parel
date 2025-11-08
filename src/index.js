// src/index.js
import "./app.css";
import "./sw-register.js";
import AppPresenter from "./presenter/appPresenter.js";

document.addEventListener("DOMContentLoaded", () => {
  new AppPresenter(document.getElementById("app"));
});

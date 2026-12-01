/*
 * 卡片 3D 傾斜（作品卡片與能力方向卡片）
 * ------------------------------------------------------------
 * - 滑鼠移到卡片上，卡片會朝滑鼠的方向微微傾斜、稍微放大，
 *   並有一道跟著滑鼠的白色光澤；滑鼠離開後平滑回正。
 * - 只在「有滑鼠」的裝置啟用；手機、平板，以及開啟「減少動態效果」時不啟用。
 * - 卡片是由 app.js 動態產生的，所以這裡用事件代理，不需要等卡片畫出來。
 * 調整角度、放大倍率、光澤亮度請改下方 CONFIG（CSS 在 style.css 最下方「卡片 3D 傾斜」）。
 */
(function () {
  "use strict";

  var CONFIG = {
    maxTilt: 8,       // 最大傾斜角度（度），左右、上下各自最多這麼多
    scale: 1.04,      // 傾斜時放大的倍率
    glare: 0.3        // 光澤強度（0 = 沒有光澤，1 = 原本的亮度；2026-11-30 調淡為 0.3）
  };

  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!fine.matches || reduce.matches) return;

  var active = null, raf = 0, last = null;

  function apply() {
    raf = 0;
    if (!active || !last) return;
    var r = active.getBoundingClientRect();
    var x = Math.min(1, Math.max(0, (last.x - r.left) / r.width));
    var y = Math.min(1, Math.max(0, (last.y - r.top) / r.height));
    var s = active.style;
    s.setProperty("--ry", ((x - 0.5) * 2 * CONFIG.maxTilt).toFixed(2) + "deg");
    s.setProperty("--rx", ((0.5 - y) * 2 * CONFIG.maxTilt).toFixed(2) + "deg");
    s.setProperty("--tilt-scale", String(CONFIG.scale));
    s.setProperty("--gx", (x * 100).toFixed(1) + "%");
    s.setProperty("--gy", (y * 100).toFixed(1) + "%");
    s.setProperty("--go", String(CONFIG.glare));
  }

  function reset(el) {
    if (!el) return;
    el.classList.remove("tilting");
    var s = el.style;
    s.removeProperty("--ry"); s.removeProperty("--rx"); s.removeProperty("--tilt-scale");
    s.removeProperty("--gx"); s.removeProperty("--gy"); s.removeProperty("--go");
  }

  document.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    var card = e.target && e.target.closest ? e.target.closest(".card, .skill") : null;
    if (card !== active) {
      reset(active);
      active = card;
      if (active) active.classList.add("tilting");
    }
    if (!active) return;
    last = { x: e.clientX, y: e.clientY };
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });

  // 滑鼠離開視窗、或捲動時，把卡片放回正位
  document.documentElement.addEventListener("mouseleave", function () { reset(active); active = null; });
  window.addEventListener("scroll", function () {
    if (!active) return;
    // 捲動時卡片位置會變，下一次滑鼠移動才會重新計算；先讓它平順回正避免卡在傾斜狀態
    reset(active); active = null;
  }, { passive: true });
})();

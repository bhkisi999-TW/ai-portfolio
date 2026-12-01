/*
 * 自我介紹卡的閃電邊框：兩道閃電在對角沿著邊框跑（金→青、靛藍→電光紫）。
 * 畫在一張透明 canvas 上，不影響卡片內容與點擊。
 * 卡片離開畫面、切換分頁、打開作品詳情時暫停；系統設定「減少動態效果」時不顯示。
 * 想調整：LAP＝跑一圈的秒數、JITTER＝每秒抖動次數、COLORS＝尾巴→中段→前端的顏色。
 */
(function () {
  "use strict";
  var card = document.querySelector(".about");
  if (!card || !window.ResizeObserver || !window.IntersectionObserver) return;

  var LAP = 12, JITTER = 10, PAD = 34, R = 6, FRAME = 1000 / 40;
  var COLORS = [
    [[214, 150, 60], [255, 220, 140], [60, 235, 225]],
    [[35, 60, 200], [70, 110, 255], [140, 80, 255]]
  ];
  var LAYERS = [[14, .05], [6, .12], [1.4, .7]];

  var host = card.parentElement;
  var cv = document.createElement("canvas");
  var g = cv.getContext("2d");
  if (!g) return;
  cv.className = "about-bolt";
  cv.setAttribute("aria-hidden", "true");
  host.appendChild(cv);

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var modal = document.getElementById("modal");
  var w = 0, h = 0, dpr = 1, per = 1, len = 0;
  var arc = Math.PI * R / 2, visible = false, raf = 0, last = 0, clock = 0;

  function measure() {
    var nw = card.offsetWidth, nh = card.offsetHeight, nd = Math.min(2, window.devicePixelRatio || 1);
    cv.style.left = (card.offsetLeft - PAD) + "px";
    cv.style.top = (card.offsetTop - PAD) + "px";
    if (nw === w && nh === h && nd === dpr) return;
    w = nw; h = nh; dpr = nd;
    cv.width = Math.round((w + 2 * PAD) * dpr);
    cv.height = Math.round((h + 2 * PAD) * dpr);
    cv.style.width = (w + 2 * PAD) + "px";
    cv.style.height = (h + 2 * PAD) + "px";
    per = 2 * (w - 2 * R + h - 2 * R) + 4 * arc;
    len = (w < 500 ? 360 : 520) * .85;
  }

  // 邊框上距離 s 的點；o 是往外（＋）或往內（－）的偏移
  function point(s, o) {
    var aw = w - 2 * R, ah = h - 2 * R, x, y, nx, ny, t;
    s = ((s % per) + per) % per;
    function corner(cx, cy, from) { t = from + s / R; nx = Math.cos(t); ny = Math.sin(t); x = cx + R * nx; y = cy + R * ny; }
    if (s < aw) { x = R + s; y = 0; nx = 0; ny = -1; }
    else if ((s -= aw) < arc) corner(w - R, R, -Math.PI / 2);
    else if ((s -= arc) < ah) { x = w; y = R + s; nx = 1; ny = 0; }
    else if ((s -= ah) < arc) corner(w - R, h - R, 0);
    else if ((s -= arc) < aw) { x = w - R - s; y = h; nx = 0; ny = 1; }
    else if ((s -= aw) < arc) corner(R, h - R, Math.PI / 2);
    else if ((s -= arc) < ah) { x = 0; y = h - R - s; nx = -1; ny = 0; }
    else { s -= ah; corner(R, R, Math.PI); }
    return [x + PAD + nx * o, y + PAD + ny * o];
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function color(c, t) { return t < .5 ? mix(c[0], c[1], t / .5) : t < .66 ? mix(c[1], c[2], (t - .5) / .16) : c[2]; }
  function stroke(c, alpha, width) {
    g.strokeStyle = "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + Math.max(0, alpha).toFixed(3) + ")";
    g.lineWidth = width; g.stroke();
  }
  function rand(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function bolt(c, k, head, time) {
    var N = 44, n, i, j, t, p, q;
    // 貼著邊框的柔光
    for (n = 0; n < N; n++) {
      t = (n + .5) / N;
      var s0 = head - len + len * n / N, s1 = s0 + len / N + .4;
      for (j = 0; j < LAYERS.length; j++) {
        var lw = LAYERS[j][0], end = lw > 3 ? Math.min(1, (1 - t) * len / (lw * 1.4)) : 1;
        g.beginPath();
        for (i = 0; i <= 3; i++) { p = point(s0 + (s1 - s0) * i / 3, 0); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
        stroke(color(c, t), LAYERS[j][1] * Math.pow(t, 1.2) * end, lw);
      }
    }
    // 三股閃電：形狀在兩次抖動之間平滑過渡，不會整條忽明忽暗
    var f = time * JITTER, f0 = Math.floor(f), e = f - f0; e = e * e * (3 - 2 * e);
    for (var b = 0; b < 3; b++) {
      var L = len * (.88 - .17 * b), steps = Math.ceil(L / 11), prev = null;
      for (i = 0; i <= steps; i++) {
        t = i / steps;
        var seed = i * 14.3 + b * 91 + k * 7;
        var r = rand(seed + f0 * 17) * (1 - e) + rand(seed + (f0 + 1) * 17) * e;
        q = point(head - L + L * t, (r - .5) * 2 * (b ? 9 : 6) * Math.sin(Math.PI * t));
        if (prev) {
          var cc = color(c, .35 + t * .65), fade = Math.min(1, t * 2);
          g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(q[0], q[1]);
          stroke(cc, .16 * fade, 5);
          stroke(cc, (b ? .55 : 1) * fade, b ? .9 : 1.5);
        }
        prev = q;
      }
    }
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w + 2 * PAD, h + 2 * PAD);
    g.globalCompositeOperation = "lighter";
    for (var k = 0; k < COLORS.length; k++) bolt(COLORS[k], k, (clock / LAP + k / COLORS.length) * per, clock);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var dt = now - last;
    if (dt < FRAME - 4) return;
    last = now;
    clock += Math.min(dt, 100) / 1000;
    draw();
  }
  function update() {
    var run = visible && !reduce.matches && !document.hidden && !(modal && modal.open);
    cv.hidden = reduce.matches;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  var ro = new ResizeObserver(function () { measure(); if (!reduce.matches) draw(); });
  ro.observe(card); ro.observe(host);
  new IntersectionObserver(function (list) { visible = list[list.length - 1].isIntersecting; update(); }).observe(card);
  document.addEventListener("visibilitychange", update);
  if (reduce.addEventListener) reduce.addEventListener("change", update);
  if (modal) new MutationObserver(update).observe(modal, { attributes: true, attributeFilter: ["open"] });
  measure();
})();

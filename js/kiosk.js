/* ORENTARA · mode pameran (dipakai kedua tab)
   - tombol #kioskBtn menyalakan gulir otomatis; sentuhan/scroll/tombol menghentikannya
   - selama mode pameran aktif, gulir otomatis berlanjut sendiri setelah layar didiamkan
   - di akhir halaman: jeda, lalu kembali ke atas dan mengulang
   - buka dengan ?pameran untuk langsung aktif
   Atur kecepatan lewat data-speed (piksel/detik) dan jeda lanjut lewat data-resume (detik) pada tombol. */
(function () {
  "use strict";
  const btn = document.getElementById("kioskBtn");
  if (!btn) return;
  const SPEED = Number(btn.dataset.speed || 45);
  const RESUME = Number(btn.dataset.resume || 25) * 1000;
  const KEY = "orentara-pameran";
  const label = btn.querySelector(".kiosk-label");

  let on = false, scrolling = false, raf = 0, last = 0, pauseUntil = 0, idleTimer = 0, startedAt = 0, acc = 0;

  function step(t) {
    if (!scrolling) return;
    const dt = last ? Math.min((t - last) / 1000, 0.1) : 0; last = t;
    if (t > pauseUntil) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= max - 2) {
        pauseUntil = t + 6000;
        setTimeout(() => { if (scrolling) { window.scrollTo(0, 0); document.dispatchEvent(new CustomEvent("kiosk:loop")); } }, 5000);
      } else {
        acc += SPEED * dt;            // kumpulkan sisa pecahan piksel agar gerak tetap halus
        const px = Math.floor(acc);
        if (px >= 1) { window.scrollBy(0, px); acc -= px; }
      }
    }
    raf = requestAnimationFrame(step);
  }
  function startScroll() {
    if (scrolling) return;
    scrolling = true; last = 0; acc = 0; startedAt = performance.now();
    document.documentElement.classList.add("kiosk-scrolling");
    raf = requestAnimationFrame(step);
  }
  function stopScroll() {
    scrolling = false; cancelAnimationFrame(raf);
    document.documentElement.classList.remove("kiosk-scrolling");
  }
  function set(v) {
    on = v;
    btn.setAttribute("aria-pressed", v);
    if (label) label.textContent = v ? "Pameran aktif" : "Mode pameran";
    document.documentElement.classList.toggle("kiosk", v);
    try { v ? sessionStorage.setItem(KEY, "1") : sessionStorage.removeItem(KEY); } catch (e) { /* abaikan */ }
    clearTimeout(idleTimer);
    v ? startScroll() : stopScroll();
  }
  btn.addEventListener("click", (e) => { e.stopPropagation(); set(!on); });

  // interaksi pengunjung menghentikan gulir; jika mode pameran masih aktif, lanjut lagi setelah diam
  function interrupt(e) {
    if (!on || performance.now() - startedAt < 500) return;
    if (e.target && e.target.closest && e.target.closest("#kioskBtn")) return;
    stopScroll();
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (on) startScroll(); }, RESUME);
  }
  ["pointerdown", "wheel", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, interrupt, { passive: true }));

  let stored = false;
  try { stored = sessionStorage.getItem(KEY) === "1"; } catch (e) { /* abaikan */ }
  if (new URLSearchParams(location.search).has("pameran") || stored) set(true);
  window.orentaraKiosk = { set, isOn: () => on };
})();

/* ORENTARA · mengisi halaman dari data/orentara-data.js */
(function () {
  "use strict";
  const D = window.ORENTARA;
  if (!D) { document.body.insertAdjacentHTML("afterbegin", "<p style='padding:90px 20px;color:#f0b85a'>File data/orentara-data.js tidak ditemukan.</p>"); return; }

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, html = "") => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v);
    }
    if (html) n.innerHTML = html;
    return n;
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), D);
  const spec = Object.fromEntries(D.spesifikasi.map((s) => [s.id, s]));
  const statHTML = (nilai, satuan) => `${esc(nilai)}${satuan ? `<small>${esc(satuan)}</small>` : ""}`;

  /* ---------- teks sederhana ---------- */
  document.querySelectorAll("[data-bind]").forEach((n) => { const v = get(n.dataset.bind); if (v != null) n.textContent = v; });
  document.querySelectorAll("[data-src-bind]").forEach((n) => { const v = get(n.dataset.srcBind); if (v) n.src = v; });

  /* ---------- hero ---------- */
  $("#heroEyebrow").textContent = `${D.kapal.jenis} · ${D.kapal.rute}`;
  const hs = $("#heroStats");
  D.statHero.forEach((id) => {
    const s = spec[id]; if (!s) return;
    hs.append(el("div", {}, `<dd>${statHTML(s.nilai, s.satuan)}</dd><dt>${esc(s.label)}</dt>`));
  });
  $("#filmCta").textContent = `Tonton film ${D.film.durasi}`;

  /* ---------- perjalanan ---------- */
  const jl = $("#journeyList");
  D.perjalanan.forEach((c) => {
    const a = el("article", { class: "chapter reveal" });
    a.innerHTML = `
      <div class="chapter-media">${c.video
        ? `<video data-lazy-video src="${esc(c.video)}" poster="${esc(c.gambar)}" muted loop playsinline preload="none" aria-label="${esc(c.alt)}"></video>`
        : `<img src="${esc(c.gambar)}" alt="${esc(c.alt)}" loading="lazy" class="zoomable">`}</div>
      <div>
        <span class="chapter-bab">${esc(c.bab)}</span>
        <h3>${esc(c.judul)}</h3>
        <p>${esc(c.isi)}</p>
        <dl class="mini-stats">${c.angka.map(([v, l]) => `<div><dd>${esc(v)}</dd><dt>${esc(l)}</dt></div>`).join("")}</dl>
      </div>`;
    jl.append(a);
  });

  /* Video perjalanan baru dimuat dan diputar saat mendekati viewport. */
  const journeyVideos = [...jl.querySelectorAll("video[data-lazy-video]")];
  if ("IntersectionObserver" in window) {
    const videoIO = new IntersectionObserver((entries) => entries.forEach((entry) => {
      const video = entry.target;
      if (entry.isIntersecting && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        video.preload = "metadata";
        const play = video.play();
        if (play && typeof play.catch === "function") play.catch(() => {});
      } else {
        video.pause();
      }
    }), { rootMargin: "180px 0px" });
    journeyVideos.forEach((video) => videoIO.observe(video));
  }

  /* ---------- gambar teknik ---------- */
  const tabs = $("#drawTabs");
  const showDrawing = (i) => {
    const g = D.gambarTeknik[i];
    $("#drawImg").src = g.gambar; $("#drawImg").alt = g.judul;
    $("#drawLink").href = g.gambar;
    $("#drawTitle").textContent = g.judul; $("#drawSheet").textContent = g.lembar;
    tabs.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-selected", i === j));
  };
  D.gambarTeknik.forEach((g, i) => {
    const b = el("button", { type: "button", role: "tab", text: g.judul });
    b.addEventListener("click", () => showDrawing(i)); tabs.append(b);
  });
  showDrawing(0);

  /* ---------- hatch ---------- */
  const al = $("#anatomyList");
  D.hatch.anatomi.forEach((a) => al.append(el("li", {}, `<div><strong>${esc(a.nama)}</strong><span>${esc(a.isi)}</span></div>`)));
  const fmt = (n) => n.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const tb = $("#holdTable tbody");
  D.hatch.hold.forEach((h) => {
    tb.append(el("tr", {}, `<td>${esc(h.nama)}</td><td class="num">${fmt(h.xAwal_m)} m</td><td class="num">${fmt(h.xAkhir_m)} m</td><td class="num">${fmt(h.xAkhir_m - h.xAwal_m)} m</td>`));
  });

  /* ---------- bongkar muat ---------- */
  const cs = $("#craneStats");
  [["crane", "Crane dek"], ["hold", "Ruang muat"], ["dwt", "Bobot mati"]].forEach(([id, lbl]) => {
    const s = spec[id]; if (!s) return;
    cs.append(el("div", {}, `<dd>${statHTML(s.nilai, s.satuan)}</dd><dt>${esc(lbl)}${s.catatan ? `<span class="desc">${esc(s.catatan)}</span>` : ""}</dt>`));
  });
  const cf = $("#cargoFlow");
  D.bongkarMuat.alur.forEach((f) => cf.append(el("li", {}, `<strong>${esc(f.judul)}</strong><span>${esc(f.isi)}</span>`)));
  const ci = $("#cargoImgs");
  D.bongkarMuat.gambar.forEach((g) => ci.append(el("figure", { class: "media" }, `<img src="${esc(g.src)}" alt="${esc(g.teks)}" loading="lazy" class="zoomable"><figcaption>${esc(g.teks)}</figcaption>`)));

  /* ---------- ruang & dek ---------- */
  const dt = $("#deckTabs");
  const showDeck = (i) => {
    const d = D.dek[i];
    $("#deckImg").src = d.gambar; $("#deckImg").alt = `Denah ${d.nama} dari GA`;
    $("#deckCap").textContent = `${d.nama} · denah dari General Arrangement`;
    dt.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-selected", i === j));
  };
  D.dek.forEach((d, i) => { const b = el("button", { type: "button", role: "tab", text: d.nama }); b.addEventListener("click", () => showDeck(i)); dt.append(b); });
  showDeck(0);
  const rg = $("#roomGrid");
  D.ruang.forEach((r) => {
    rg.append(el("article", { class: "room reveal" }, `
      <div class="room-img"><img src="${esc(r.gambar)}" alt="${esc(r.judul)}" loading="lazy" class="zoomable" data-caption="${esc(r.judul)}${r.konseptual ? " · Conceptual visualization" : ""}">
      ${r.konseptual ? '<span class="tag-concept">Conceptual visualization</span>' : ""}</div>
      <div class="room-body"><h3>${esc(r.judul)}</h3><p>${esc(r.isi)}</p>${r.asumsi ? `<p class="asumsi">Asumsi: ${esc(r.asumsi)}</p>` : ""}</div>`));
  });

  /* ---------- stabilitas & keselamatan ---------- */
  const ss = $("#stabStats");
  D.stabilitas.nilai.forEach((s) => ss.append(el("div", {}, `<dd>${statHTML(s.nilai, s.satuan)}</dd><dt>${esc(s.label)}<span class="desc">${esc(s.keterangan)}</span></dt>`)));
  const sg = $("#safetyGrid");
  D.keselamatan.forEach((k) => sg.append(el("div", { class: "safety-card reveal" }, `<div class="t">${esc(k.judul)}</div><div class="v">${esc(k.nilai)}</div><div class="d">${esc(k.detail)}</div>`)));

  /* ---------- spesifikasi ---------- */
  const groups = {};
  D.spesifikasi.forEach((s) => (groups[s.grup] = groups[s.grup] || []).push(s));
  const sgEl = $("#specGroups");
  Object.entries(groups).forEach(([g, rows]) => {
    const box = el("div", { class: "spec-group" });
    box.innerHTML = `<h3>${esc(g)}</h3><table><tbody>${rows.map((s) => `
      <tr><td>${esc(s.label)}${s.catatan ? `<span class="cat">${esc(s.catatan)}</span>` : ""}</td>
      <td>${esc(s.nilai)}${s.satuan ? " " + esc(s.satuan) : ""}${s.final === false ? '<span class="flag">belum final</span>' : ""}</td></tr>`).join("")}
    </tbody></table>`;
    sgEl.append(box);
  });

  /* ---------- galeri ---------- */
  const gt = $("#galleryTrack");
  D.galeri.forEach((g, i) => gt.append(el("figure", {}, `<img src="${esc(g.src)}" alt="${esc(g.teks)}" loading="lazy" class="zoomable"><figcaption><span>${String(i + 1).padStart(2, "0")}</span>${esc(g.teks)}</figcaption>`)));

  /* ---------- film ---------- */
  const v = $("#promo");
  v.src = D.film.src; v.poster = D.film.poster;
  $("#filmNote").textContent = `${D.film.durasi} · ${D.film.catatan}`;

  /* ---------- tim ---------- */
  const tg = $("#teamGrid");
  if (D.tim.anggota.length) {
    D.tim.anggota.forEach((a) => tg.append(el("li", {}, `<div class="nm">${esc(a.nama)}</div>${a.npm ? `<div class="npm">${esc(a.npm)}</div>` : ""}${a.peran ? `<div class="peran">${esc(a.peran)}</div>` : ""}`)));
  } else {
    tg.append(el("li", { class: "empty", text: D.tim.catatanKosong }));
  }
  if (D.tim.pembimbing) {
    const adv = $("#advisor");
    adv.innerHTML = `<span class="advisor-k">Dosen pembimbing</span><span class="advisor-nm">${esc(D.tim.pembimbing)}</span>`;
    adv.hidden = false;
  }

  /* ---------- lightbox ---------- */
  const lb = $("#lightbox"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
  const closeLb = () => { lb.hidden = true; lbImg.src = ""; };
  document.addEventListener("click", (e) => {
    const t = e.target.closest("img.zoomable"); if (!t) return;
    lbImg.src = t.currentSrc || t.src; lbImg.alt = t.alt; lbCap.textContent = t.dataset.caption || t.alt; lb.hidden = false;
  });
  $("#lbClose").addEventListener("click", closeLb);
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lb.hidden) closeLb(); });

  /* ---------- reveal saat digulir ---------- */
  const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((n) => io.observe(n));

  /* ---------- topbar & menu ---------- */
  const bar = $("#topbar"), nav = $("#nav"), mBtn = $("#menuBtn");
  const onScroll = () => bar.classList.toggle("solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  mBtn.addEventListener("click", () => { const o = nav.classList.toggle("open"); mBtn.setAttribute("aria-expanded", o); });
  nav.addEventListener("click", (e) => { if (e.target.tagName === "A") { nav.classList.remove("open"); mBtn.setAttribute("aria-expanded", false); } });
  const links = [...nav.querySelectorAll("a")];
  const secIO = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) secIO.observe(s); });

})();

/* ORENTARA · deferred 3D viewer bootstrap
   Load the heavier interactive scene only when its section approaches the viewport. */
const target = document.getElementById("viewer3d");
const loading = document.getElementById("v3dLoading");
let requested = false;

function showFailure(error) {
  console.error("ORENTARA 3D viewer failed to initialize:", error);
  if (!loading) return;
  loading.classList.remove("done");
  loading.innerHTML = '<span class="v3d-load-title">Model 3D belum dapat dibuka</span><span class="v3d-pct">Periksa koneksi internet dan muat ulang halaman.</span>';
}

function loadViewer() {
  if (requested || !target) return;
  requested = true;
  import("./viewer3d.js?v=25").catch(showFailure);
}

if ("IntersectionObserver" in window && target) {
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      loadViewer();
    }
  }, { rootMargin: "500px 0px" });
  observer.observe(target);
} else {
  loadViewer();
}

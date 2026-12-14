// public/js/globe.js
// Hero'daki dönen dünya. Sadece #globeViz varsa çalışır.
(function() {
  var mount = document.getElementById('globeViz');
  var placeholder = document.getElementById('globe-placeholder');
  var container = document.getElementById('globe-container');
  if (!mount || !container) return;

  // prefers-reduced-motion → placeholder kalsın, dünya yükleme
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Sadece hero görünürken yükle (bandwidth tasarrufu)
  var io = new IntersectionObserver(function(entries, obs) {
    if (entries[0].isIntersecting) {
      obs.disconnect();
      init();
    }
  }, { rootMargin: '200px' });
  io.observe(container);

  function init() {
    if (typeof Globe === 'undefined' || typeof THREE === 'undefined') {
      // Kütüphaneler henüz gelmedi, tekrar dene
      setTimeout(init, 150);
      return;
    }

    // Texture'ı ön-yükle (görsel akışı için)
    var img = new Image();
    img.onload = buildGlobe;
    img.onerror = function() { console.warn('[globe] earth.jpg yüklenemedi'); };
    img.src = '/vendor/earth.jpg';
  }

  function buildGlobe() {
    var globe = Globe()(mount)
      .globeImageUrl('/vendor/earth.jpg')
      .backgroundColor('rgba(0,0,0,0)')
      .showAtmosphere(true)
      .atmosphereColor('#10B981')
      .atmosphereAltitude(0.18)
      .width(container.clientWidth)
      .height(container.clientHeight)
      .enablePointerInteraction(false);

    // 23.5° eksen eğikliği — gerçek dünya gibi
    var TILT = 23.5 * Math.PI / 180;
    globe.camera().up.set(Math.sin(-TILT), Math.cos(-TILT), 0);
    globe.camera().lookAt(0, 0, 0);

    // Auto-rotate
    var controls = globe.controls();
    if (controls) {
      controls.autoRotate = true;
      controls.autoRotateSpeed = 1.4;
      controls.enableZoom = false;
      controls.object.up.copy(globe.camera().up);
      controls.update();
    }

    // Placeholder fade-out
    setTimeout(function() {
      mount.classList.add('ready');
      if (placeholder) placeholder.classList.add('hidden');
    }, 500);

    // Görünmezken dönmesin (batarya)
    var visIO = new IntersectionObserver(function(entries) {
      if (controls) controls.autoRotate = entries[0].isIntersecting;
    });
    visIO.observe(container);

    // Responsive
    var resizeTimer;
    window.addEventListener('resize', function() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function() {
        globe.width(container.clientWidth);
        globe.height(container.clientHeight);
      }, 150);
    });
  }
})();

// public/js/admin.js
// Admin paneli icin ortak JS: slug auto-generate + SweetAlert silme onayi

// ------------------------------------------------------------
// Turkce karakter destekli slugify
// ------------------------------------------------------------
function slugify(text) {
  const trMap = {
    'ı': 'i', 'İ': 'i',
    'ğ': 'g', 'Ğ': 'g',
    'ü': 'u', 'Ü': 'u',
    'ş': 's', 'Ş': 's',
    'ö': 'o', 'Ö': 'o',
    'ç': 'c', 'Ç': 'c'
  };
  return text
    .replace(/[ıİğĞüÜşŞöÖçÇ]/g, ch => trMap[ch] || ch)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')   // harf/rakam/bosluk/tire disini sil
    .replace(/\s+/g, '-')            // boslugu tireye cevir
    .replace(/-+/g, '-');            // birden fazla tireyi tek tireye
}

// ------------------------------------------------------------
// Sayfa yuklendiginde calis
// ------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {

  // ==========================================================
  // 1) Baslik -> Slug otomatik doldurma
  // ==========================================================
  const titleInput = document.querySelector('input[name="title"]');
  const slugInput  = document.querySelector('input[name="slug"]');

  if (titleInput && slugInput) {
    // Edit modunda mi? Slug'ta zaten deger varsa kullanici otomatik olarak
    // "manuel duzenlemis" sayilir, uzerine yazma
    let userEdited = slugInput.value.trim() !== '';

    titleInput.addEventListener('input', () => {
      if (!userEdited) {
        slugInput.value = slugify(titleInput.value);
      }
    });

    // Kullanici slug'a manuel dokundu mu — bir daha ustune yazma
    slugInput.addEventListener('input', () => {
      userEdited = true;
    });
  }

  // ==========================================================
  // 2) Silme formlarina SweetAlert onay
  //    HTML: <form class="js-delete-form" ...>
  // ==========================================================
  document.querySelectorAll('form.js-delete-form').forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();  // formun hemen gonderilmesini engelle
      Swal.fire({
        title: 'Emin misin?',
        text: 'Bu islem geri alinamaz.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Evet, sil',
        cancelButtonText: 'Iptal'
      }).then((result) => {
        if (result.isConfirmed) {
          form.submit();   // onaylandi -> formu gonder
        }
      });
    });
  });

});

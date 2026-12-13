// Académie Duo Numérique — comportements partagés (menu mobile, formulaires)

document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', function () {

  // ---- Apparition douce au défilement ----
  var revealSel = '.section-head, .card, .program-card, .step-card, .price-card, .testi-card, .schedule-card, .founder-block, .cta-band, .video-frame, .mini-price, .duo-visual, .prog-media';
  var items = document.querySelectorAll(revealSel);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = ((i % 4) * 90) + 'ms';
      io.observe(el);
    });
  }

  // Sécurité : si l'observateur ne se déclenche pas, tout devient visible après 3 s.
  setTimeout(function () {
    document.querySelectorAll('.reveal:not(.in)').forEach(function (el) { el.classList.add('in'); });
  }, 3000);

  // Mobile menu
  var openBtn = document.querySelector('[data-open-menu]');
  var closeBtn = document.querySelector('[data-close-menu]');
  var menu = document.querySelector('.mobile-menu');
  if (openBtn && menu) {
    openBtn.addEventListener('click', function () { menu.classList.add('open'); });
  }
  if (closeBtn && menu) {
    closeBtn.addEventListener('click', function () { menu.classList.remove('open'); });
  }

  // Formulaire de préinscription : champs adaptés au mode choisi.
  // Sans JavaScript, tous les champs restent visibles (amélioration progressive).
  var modeSel = document.getElementById('mode');
  if (modeSel) {
    var apply = function () {
      var v = modeSel.value;
      var inperson = (v === 'À domicile' || v === 'Atelier collectif');
      var online = (v === 'En ligne');
      document.querySelectorAll('[data-when]').forEach(function (el) {
        var show = el.getAttribute('data-when') === 'inperson' ? inperson : online;
        el.hidden = !show;
        el.querySelectorAll('input,select,textarea').forEach(function (i) { i.disabled = !show; });
      });
      var city = document.getElementById('city');
      if (city) city.required = inperson;
    };
    modeSel.addEventListener('change', apply);
    modeSel.form.addEventListener('reset', function () { setTimeout(apply, 0); });
    apply();
  }

  // AJAX submit for any Formspree-backed form (progressive enhancement:
  // works as a normal POST + redirect even if JS fails)
  document.querySelectorAll('form[data-ajax-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var successEl = form.querySelector('.form-success');
      var errorEl = form.querySelector('.form-error');
      var submitBtn = form.querySelector('button[type="submit"]');
      if (successEl) successEl.style.display = 'none';
      if (errorEl) errorEl.style.display = 'none';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.originalText = submitBtn.textContent; submitBtn.textContent = 'Envoi en cours…'; }

      var formData = new FormData(form);

      fetch(form.action, {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' },
      }).then(function (response) {
        if (response.ok) {
          if (form.hasAttribute('data-student-confirm')) {
            sendStudentConfirmation(formData);
          }
          form.reset();
          if (successEl) { successEl.style.display = 'block'; try { successEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
        } else {
          if (errorEl) { errorEl.style.display = 'block'; try { errorEl.scrollIntoView({ block: 'center' }); } catch (e) {} }
        }
      }).catch(function () {
        if (errorEl) errorEl.style.display = 'block';
      }).finally(function () {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.originalText; }
      });
    });
  });
});

// ------------------------------------------------------------------
// Courriel de confirmation automatique envoyé à l'élève / au parent
// (via EmailJS — voir DEPLOIEMENT.md). Ne bloque jamais le formulaire
// principal : si EmailJS n'est pas configuré ou échoue, on continue
// silencieusement — Fadi reçoit quand même la demande via Formspree.
// ------------------------------------------------------------------
function sendStudentConfirmation(formData) {
  if (typeof emailjs === 'undefined' || !window.EMAILJS_CONFIG) return;
  var cfg = window.EMAILJS_CONFIG;
  if (!cfg.serviceId || cfg.serviceId.indexOf('YOUR_') === 0) return; // pas encore configuré

  var studentEmail = formData.get('email');
  if (!studentEmail) return;

  emailjs.send(cfg.serviceId, cfg.templateId, {
    to_email: studentEmail,
    to_name: formData.get('name') || '',
    program: formData.get('program') || 'À déterminer',
  }).catch(function (err) {
    console.error('Courriel de confirmation à l\'élève non envoyé :', err);
  });
}

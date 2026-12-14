// Académie Duo Numérique — comportements partagés (menu mobile, formulaires)

document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', function () {

  // ---- Apparition au défilement : titre, puis texte, puis le reste, section par section ----
  // L'état caché n'existe que dans @media (prefers-reduced-motion: no-preference) (voir style.css).
  var partsSel = '.section-title, .section-sub, .page-hero h1, .page-hero .lead, h2, h3, p, li, dl > div, .card, .univers-card, .btn, .pre-form, .module-row';
  var sections = document.querySelectorAll('main section');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    sections.forEach(function (sec) {
      var n = 0;
      sec.querySelectorAll(partsSel).forEach(function (el) {
        // un élément déjà pris dans un parent animé ne bouge pas une seconde fois
        if (el.parentElement.closest('.rise')) return;
        if (el.closest('form, .dropdown, details')) return;
        el.classList.add('rise');
        el.style.transitionDelay = Math.min(n, 6) * 75 + 'ms';
        n++;
        io.observe(el);
      });
    });
  }


  // ---- Bannière de l'accueil : pause / reprise du défilement ----
  // Le survol et le focus clavier mettent aussi en pause (voir style.css).
  var promo = document.querySelector('[data-promo]');
  var promoBtn = promo && promo.querySelector('[data-promo-toggle]');
  if (promoBtn) {
    promoBtn.addEventListener('click', function () {
      var paused = promo.classList.toggle('paused');
      promoBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      promoBtn.setAttribute('aria-label', paused ? 'Reprendre le défilement' : 'Mettre le défilement en pause');
    });
  }

  // ---- Choisir ma trousse : présélection depuis ?trousse=…&choix=…, résumé de la trousse choisie ----
  var chooseForm = document.querySelector('[data-choose]');
  if (chooseForm) {
    var kitSelect = chooseForm.querySelector('select[name="trousse"]');
    var showKit = function () {
      var opt = kitSelect.options[kitSelect.selectedIndex];
      var id = (opt && opt.getAttribute('data-id')) || '';
      document.querySelectorAll('[data-kit]').forEach(function (el) { el.hidden = el.getAttribute('data-kit') !== id; });
    };
    var params = new URLSearchParams(location.search);
    var wanted = params.get('trousse');
    if (wanted) {
      Array.prototype.forEach.call(kitSelect.options, function (o) { if (o.getAttribute('data-id') === wanted) kitSelect.value = o.value; });
    }
    var choix = { possede: 'J\'ai déjà le matériel', achat: 'Je souhaite acheter la trousse', pret: 'Je souhaite emprunter ou louer le matériel' }[params.get('choix')];
    if (choix) chooseForm.querySelectorAll('input[name="choix"]').forEach(function (r) { if (r.value === choix) r.checked = true; });
    kitSelect.addEventListener('change', showKit);
    chooseForm.addEventListener('reset', function () { setTimeout(showKit, 0); });
    showKit();
  }

  // ---- Accueil : « Trouver ma formation » ----
  // Les intérêts proposés suivent le choix « Pour qui ? » ; le bouton mène à la page de la formation.
  var finder = document.querySelector('[data-finder]');
  if (finder) {
    var interet = finder.querySelector('select');
    var all = Array.prototype.slice.call(interet.options);
    var filter = function () {
      var who = finder.querySelector('input[name="pour"]:checked').value;
      interet.innerHTML = '';
      all.forEach(function (o) { if (o.getAttribute('data-pour') === who) interet.appendChild(o); });
    };
    finder.querySelectorAll('input[name="pour"]').forEach(function (r) { r.addEventListener('change', filter); });
    finder.addEventListener('submit', function (e) { e.preventDefault(); location.href = interet.value; });
    filter();
  }

  // Mobile menu
  var openBtn = document.querySelector('[data-open-menu]');
  var closeBtn = document.querySelector('[data-close-menu]');
  var menu = document.querySelector('.mobile-menu');
  // Au clavier : le focus entre dans le menu à l'ouverture, Échap le ferme et le rend au bouton ☰.
  var closeMenu = function () {
    menu.classList.remove('open');
    if (openBtn) { openBtn.setAttribute('aria-expanded', 'false'); openBtn.focus(); }
  };
  if (openBtn && menu) {
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.addEventListener('click', function () {
      menu.classList.add('open');
      openBtn.setAttribute('aria-expanded', 'true');
      if (closeBtn) closeBtn.focus();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu();
    });
  }
  if (closeBtn && menu) {
    closeBtn.addEventListener('click', closeMenu);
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

  // ---- Formulaire de demande : présélection depuis ?demande=information|interet&formation=…, objet du courriel ----
  // Écouteur posé avant l'envoi AJAX : l'objet est à jour quand FormData est lu.
  document.querySelectorAll('form[data-demande-form]').forEach(function (form) {
    var subject = form.querySelector('input[name="_subject"]');
    var select = form.querySelector('select[name="formation"]');
    var params = new URLSearchParams(location.search);
    // seul le formulaire visé par le lien (#formulaire) suit les paramètres
    if (form.closest('#formulaire') || !document.getElementById('formulaire')) {
      choisir(form, params.get('demande'), params.get('formation'));
    }
    var submitBtn = form.querySelector('[data-submit-label]');
    var ageField = form.querySelector('[data-age-field]');
    var ageSel = ageField && ageField.querySelector('select');
    var ageNote = ageField && ageField.querySelector('[data-age-optionnel]');
    var update = function () {
      var t = form.querySelector('input[name="type_demande"]:checked');
      subject.value = (t ? t.value : 'Demande') + (select && select.value ? ' — ' + select.value : '') + ' — Académie Duo Numérique';
      // bouton adapté à la demande (5 novembre 2026)
      if (submitBtn && !submitBtn.disabled) submitBtn.textContent = t && t.value === 'Demande d\'inscription' ? 'Envoyer ma demande d\'inscription' : t && t.value === 'Liste prioritaire' ? 'Rejoindre la liste prioritaire' : 'Recevoir les détails';
      // demande d'inscription (groupe pilote Coding Kids, 9 novembre 2026) : prénom de l'enfant et accord sur les conditions
      var blocInscription = form.querySelector('[data-inscription-champs]');
      if (blocInscription) {
        var inscrire = !!(t && t.value === 'Demande d\'inscription');
        blocInscription.hidden = !inscrire;
        blocInscription.querySelectorAll('input').forEach(function (i) { i.disabled = !inscrire; i.required = inscrire; });
        if (inscrire && select && !/groupe pilote/i.test(select.value)) {
          Array.prototype.forEach.call(select.options, function (o) { if (o.getAttribute('data-id') === 'coding-kids-pilote') select.value = o.value; });
        }
      }
      // tranche d'âge : demandée seulement pour une formation jeunesse
      if (ageField) {
        var opt = select && select.options[select.selectedIndex];
        var jeunesse = !!(opt && opt.hasAttribute('data-jeunesse'));
        ageField.hidden = !jeunesse;
        ageSel.disabled = !jeunesse;
        ageSel.required = jeunesse;
        if (ageNote) ageNote.textContent = '*';
      }
    };
    form.addEventListener('change', update);
    form.addEventListener('submit', update);
    form.addEventListener('reset', function () { setTimeout(update, 0); });
    form._majDemande = update;
    update();

    // messages d'erreur compréhensibles, à la place de ceux du navigateur
    var messages = {
      prenom: 'Indiquez votre prénom pour que nous puissions vous répondre.',
      email: 'Indiquez une adresse courriel valide, par exemple nom@exemple.com.',
      formation: 'Choisissez une formation, ou « Je ne sais pas encore » pour le public concerné.',
      tranche_age: 'Indiquez la tranche d\'âge de l\'enfant.',
      enfant_prenom: 'Indiquez le prénom de l\'enfant.',
      conditions_acceptees: 'Cochez cette case après avoir lu les conditions d\'inscription et d\'annulation.',
      type_demande: 'Choisissez le type de demande.'
    };
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      el.addEventListener('invalid', function () {
        if (el.validity.valid) return;
        el.setCustomValidity(messages[el.name] || 'Ce champ est nécessaire.');
      });
      var effacer = function () { el.setCustomValidity(''); };
      el.addEventListener('input', effacer);
      el.addEventListener('change', effacer);
    });
  });

  // Liens « Demander des informations » / « Rejoindre la liste prioritaire » vers le formulaire de la page :
  // le type de demande (et la formation, si indiquée) sont présélectionnés.
  document.querySelectorAll('[data-demande-lien]').forEach(function (a) {
    a.addEventListener('click', function () {
      var cible = document.querySelector((a.getAttribute('href') || '') + ' form[data-demande-form]');
      if (cible) choisir(cible, a.getAttribute('data-demande-lien'), a.getAttribute('data-formation'));
    });
  });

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

// Présélection du formulaire de demande : type (information | interet) et formation (data-id).
function choisir(form, demande, formation) {
  var type = { information: 'Demande d\'information', interet: 'Liste prioritaire', inscription: 'Demande d\'inscription' }[demande];
  if (type) form.querySelectorAll('input[name="type_demande"]').forEach(function (r) { r.checked = r.value === type; });
  var select = form.querySelector('select[name="formation"]');
  if (formation && select) Array.prototype.forEach.call(select.options, function (o) { if (o.getAttribute('data-id') === formation) select.value = o.value; });
  if (form._majDemande) form._majDemande();
}

// ------------------------------------------------------------------
// Courriel de confirmation automatique envoyé à l'élève / au parent
// (via EmailJS — voir DEPLOIEMENT.md). Ne bloque jamais le formulaire
// principal : si EmailJS n'est pas configuré ou échoue, on continue
// silencieusement — l'Académie reçoit quand même la demande via Formspree.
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

// ------------------------------------------------------------------
// Grilles de cartes : une carte seule sur la dernière ligne s'élargit
// pour compléter la ligne, au lieu de laisser un grand vide à droite
// (demande du 4 novembre 2026). Recalculé quand la largeur change.
// ------------------------------------------------------------------
(function () {
  var SELECTEUR = '.cat-grid, .mg-progs, .duo-grid, .grid-4, .grid-3, .parcours-steps, .org-grid, .trousse-grid, .espace-list, .mat-kits';
  function completer() {
    document.querySelectorAll(SELECTEUR).forEach(function (grille) {
      var cs = getComputedStyle(grille);
      var enfants = Array.prototype.filter.call(grille.children, function (k) {
        k.style.gridColumn = ''; k.classList.remove('carte-large');
        return k.offsetParent !== null && getComputedStyle(k).position !== 'absolute';
      });
      if (cs.display !== 'grid' || enfants.length < 2) return;
      var colonnes = cs.gridTemplateColumns.split(' ').length;
      if (colonnes < 2) return;
      var reste = enfants.length % colonnes;
      if (reste === 0) return;
      // la dernière carte prend les colonnes restantes de sa ligne
      var derniere = enfants[enfants.length - 1];
      derniere.style.gridColumn = 'span ' + (colonnes - reste + 1);
      // carte élargie : image à gauche, contenu à droite (voir style.css, .carte-large)
      if (colonnes - reste + 1 >= 2) derniere.classList.add('carte-large');
    });
  }
  var minuteur;
  window.addEventListener('resize', function () { clearTimeout(minuteur); minuteur = setTimeout(completer, 120); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', completer); else completer();
})();

// ------------------------------------------------------------------
// Onglets accessibles (fiche Code en Duo : « Votre création »).
// Sans JavaScript, tous les aperçus restent visibles les uns sous les autres.
// Clic ou flèches gauche/droite, Début, Fin pour changer d'exemple.
// ------------------------------------------------------------------
(function () {
  document.querySelectorAll('[data-onglets]').forEach(function (bloc) {
    var tabs = Array.prototype.slice.call(bloc.querySelectorAll('[role="tab"]'));
    var montrer = function (t, focus) {
      tabs.forEach(function (x) {
        var actif = x === t;
        x.setAttribute('aria-selected', actif ? 'true' : 'false');
        x.tabIndex = actif ? 0 : -1;
        var p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) p.classList.toggle('fv2-cache', !actif);
      });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { montrer(t, false); });
      t.addEventListener('keydown', function (ev) {
        var j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[ev.key];
        if (j === undefined) return;
        ev.preventDefault();
        montrer(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
    bloc.classList.add('onglets-actifs');
  });
})();


// ------------------------------------------------------------------
// Accueil : diaporama des photos (fondu et léger zoom, une photo toutes les 5 secondes).
// Bouton pause ; pause aussi quand l'onglet est caché.
// Si l'ordinateur demande moins d'animations : simple fondu, sans zoom (classe diapo-doux).
// ------------------------------------------------------------------
(function () {
  var bloc = document.querySelector('[data-diapo]');
  if (!bloc) return;
  // moins d'animations demandé : les photos changent quand même, par un simple fondu, sans zoom (5 novembre 2026)
  var doux = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var imgs = Array.prototype.slice.call(bloc.querySelectorAll('img'));
  var btn = bloc.querySelector('[data-diapo-pause]');
  var libelle = btn.querySelector('.visually-hidden');
  var k = 0, minuteur = null, pauseVoulue = false, survol = false;
  bloc.classList.add('diapo');
  if (doux) bloc.classList.add('diapo-doux');
  imgs[0].classList.add('actif');
  btn.hidden = false;
  var suivante = function () {
    imgs[k].classList.remove('actif');
    k = (k + 1) % imgs.length;
    void imgs[k].offsetWidth; // relance le zoom
    imgs[k].classList.add('actif');
  };
  var maj = function () {
    var arret = pauseVoulue || survol || document.hidden;
    bloc.classList.toggle('en-pause', arret);
    if (arret && minuteur) { clearInterval(minuteur); minuteur = null; }
    if (!arret && !minuteur) minuteur = setInterval(suivante, 5000);
  };
  btn.addEventListener('click', function () {
    pauseVoulue = !pauseVoulue;
    btn.setAttribute('aria-pressed', pauseVoulue ? 'true' : 'false');
    libelle.textContent = pauseVoulue ? 'Reprendre le diaporama' : 'Mettre le diaporama en pause';
    maj();
  });
  // 13 décembre 2026 : plus de pause au survol ni au toucher. Sur tablette et téléphone, un simple
  // toucher la bloquait sur une photo. Seul le bouton pause (et l'onglet caché) l'arrête.
  document.addEventListener('visibilitychange', maj);
  maj();
})();

// ------------------------------------------------------------------
// Lien « Espace élève » ajouté au menu de toutes les pages (13 décembre 2026).
(function () {
  var lien = '/espace-eleve.html';
  var ici = /^\/espace-eleve/.test(location.pathname);
  var ajouter = function (ul, classe) {
    if (!ul || ul.querySelector('a[href="' + lien + '"]')) return;
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = lien; a.textContent = 'Espace élève';
    if (classe) a.className = classe;
    if (ici) a.setAttribute('aria-current', 'page');
    li.appendChild(a); ul.appendChild(li);
  };
  ajouter(document.querySelector('.main-nav > ul'), 'nav-link');
  ajouter(document.querySelector('.mobile-menu > ul'), '');
})();

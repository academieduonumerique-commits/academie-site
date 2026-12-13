/* Académie Duo Numérique — guide gratuit : démonstrations, progression et diplôme */
{
  const I = 'assets-guide/images/';
  const $ = (root, sel) => root.querySelector(sel);
  const $$ = (root, sel) => Array.from(root.querySelectorAll(sel));

  /* ---------- Son (Web Audio, synthétisé, aucun fichier à charger) ---------- */
  let ctx = null;
  const sons = new Set();
  function audio() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  function note(freq, debut, duree, type) {
    const c = audio(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + debut;
    o.type = type || 'triangle'; o.frequency.value = freq;
    o.connect(g); g.connect(c.destination);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.start(t); o.stop(t + duree + 0.05);
    sons.add(o); o.onended = () => sons.delete(o);
  }
  function couperSons() { sons.forEach(o => { try { o.stop(); } catch (e) {} }); sons.clear(); }
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  /* ---------- Outils communs aux démonstrations ---------- */
  function minuteurs(stage) {
    (stage._t || []).forEach(clearTimeout); stage._t = [];
    return (fn, ms) => stage._t.push(setTimeout(fn, ms));
  }
  function guide(stage, texte) { $(stage.parentElement, '[data-g]').textContent = texte; }
  function clignote(stage, el) { $$(stage, '.pulse').forEach(e => e.classList.remove('pulse')); if (el) el.classList.add('pulse'); }
  function effet(img, cls) { ['parle','joie','saut'].forEach(c => img.classList.remove(c)); if (cls) { void img.offsetWidth; img.classList.add(cls); } }
  function bulle(el, texte) { if (texte === null) { el.hidden = true; return; } el.textContent = texte; el.hidden = false; }

  /* ---------- Mission 1 : boucle + condition ---------- */
  {
    const s = document.getElementById('s1'), p = $(s, '[data-p]');
    const bD = $(s, '[data-r]'), bG = $(s, '[data-l]'), defi = document.querySelector('#mission-1 [data-defi]');
    const blocDefi = document.querySelector('#mission-1 [data-defi1]');
    let boucle = null, x = 16, droite = false, gauche = false, pas = 0, img = 'content';
    const placer = () => { const max = s.clientWidth - p.offsetWidth - 8; x = Math.max(8, Math.min(x, max)); p.style.left = x + 'px'; };
    const pose = n => { if (n !== img) { img = n; p.src = I + 'rafi-' + n + '.webp'; p.classList.toggle('saut', n === 'saute'); } };
    function tick() {
      const echelle = s.clientWidth / 480;               /* la scène Scratch fait 480 pas de large */
      let bouge = false;
      if (droite) { x += 10 * echelle; bouge = true; pas++; }
      if (gauche && defi.checked) { x -= 10 * echelle; bouge = true; }
      placer(); pose(bouge ? 'saute' : 'content');
      if (pas === 25) { guide(s, defi.checked ? '③ Essaie aussi la flèche ← pour reculer' : '✓ C’est ça, un jeu ! Maintenant, la partie B →'); clignote(s, defi.checked ? bG : null); }
    }
    function demarrer() {
      clearInterval(boucle); x = 16; pas = 0; placer();
      boucle = setInterval(tick, 1000 / 30);              /* Scratch exécute la boucle 30 fois par seconde */
      guide(s, '② Garde la flèche → enfoncée (bouton ou clavier)'); clignote(s, bD);
    }
    function arreter() { clearInterval(boucle); boucle = null; droite = gauche = false; pose('content'); bD.classList.remove('appui'); bG.classList.remove('appui'); guide(s, 'Programme arrêté. Clique sur le drapeau vert pour recommencer.'); clignote(s, $(s, '[data-go]')); }
    $(s, '[data-go]').addEventListener('click', demarrer);
    $(s, '[data-stop]').addEventListener('click', arreter);
    function maintien(btn, set) {
      let debut = 0, attente = null;
      const on = e => { e.preventDefault(); clearTimeout(attente); debut = Date.now(); set(true); btn.classList.add('appui'); if (!boucle) guide(s, '① D’abord le drapeau vert : sans lui, le programme ne tourne pas !'); };
      const off = () => { const reste = 300 - (Date.now() - debut); const fin = () => { set(false); btn.classList.remove('appui'); }; if (reste > 0) attente = setTimeout(fin, reste); else fin(); };
      btn.addEventListener('pointerdown', on);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => btn.addEventListener(t, off));
      btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') on(e); });
      btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') off(); });
      btn.addEventListener('contextmenu', e => e.preventDefault());
    }
    maintien(bD, v => { droite = v; });
    maintien(bG, v => { gauche = v; });
    document.addEventListener('keydown', e => {
      if (!boucle) return;
      if (e.key === 'ArrowRight') { droite = true; bD.classList.add('appui'); e.preventDefault(); }
      if (e.key === 'ArrowLeft' && defi.checked) { gauche = true; bG.classList.add('appui'); e.preventDefault(); }
    });
    document.addEventListener('keyup', e => {
      if (e.key === 'ArrowRight') { droite = false; bD.classList.remove('appui'); }
      if (e.key === 'ArrowLeft') { gauche = false; bG.classList.remove('appui'); }
    });
    defi.addEventListener('change', () => { bG.hidden = !defi.checked; blocDefi.hidden = !defi.checked; });
    window.addEventListener('resize', placer);
  }

  /* ---------- Mission 2 : séquence et attente ---------- */
  {
    const s = document.getElementById('s2');
    const r = $(s, '[data-r]'), c = $(s, '[data-c]'), b1 = $(s, '[data-b1]'), b2 = $(s, '[data-b2]');
    function reset() { bulle(b1, null); bulle(b2, null); r.src = I + 'rafi-content.webp'; c.src = I + 'coco-content.webp'; effet(r); effet(c); }
    $(s, '[data-go]').addEventListener('click', () => {
      const plus = minuteurs(s); reset(); clignote(s, null);
      bulle(b1, 'Bonjour !'); r.src = I + 'rafi-parle.webp'; effet(r, 'parle');
      guide(s, '② Rafi dit « Bonjour ! » pendant 2 secondes. Coco attend…');
      plus(() => { bulle(b1, null); r.src = I + 'rafi-content.webp'; effet(r); }, 2000);
      plus(() => { bulle(b2, 'Salut ! On va où ?'); c.src = I + 'coco-parle.webp'; effet(c, 'parle'); guide(s, '③ …puis Coco répond pendant 2 secondes'); }, 2000);
      plus(() => { bulle(b2, null); c.src = I + 'coco-content.webp'; effet(c); guide(s, '✓ Voilà l’histoire ! Maintenant, la partie B →'); }, 4000);
    });
    $(s, '[data-stop]').addEventListener('click', () => { minuteurs(s); reset(); guide(s, 'Programme arrêté. Clique sur le drapeau vert pour recommencer.'); clignote(s, $(s, '[data-go]')); });
  }

  /* ---------- Mission 3 : clic, son, boucle « répéter 10 fois » ---------- */
  {
    const s = document.getElementById('s3'), cadeau = $(s, '[data-go]'), b = $(s, '[data-b1]'), c = $(s, '[data-c]');
    let teinte = 0;
    cadeau.addEventListener('click', () => {
      const plus = minuteurs(s); clignote(s, null);
      guide(s, '② Le son joue jusqu’au bout…');
      [[76, 0], [79, 0.15], [83, 0.3], [88, 0.45]].forEach(([n, d]) => note(midi(n), d, 0.45, 'sine'));
      const finSon = 950;
      for (let i = 1; i <= 10; i++) plus(() => {
        teinte += 45;                                    /* effet couleur 25 sur 200 = 45° de teinte */
        cadeau.style.filter = 'hue-rotate(' + teinte + 'deg)';
        guide(s, '③ La couleur change : ' + i + ' / 10');
      }, finSon + (i - 1) * 100);
      plus(() => { bulle(b, 'Joyeuses Fêtes !'); c.src = I + 'coco-saute.webp'; effet(c, 'joie'); guide(s, '✓ Une carte magique ! Maintenant, la partie B →'); }, finSon + 1000);
    });
  }

  /* ---------- Mission 4 : demander, si… sinon ---------- */
  {
    const s = document.getElementById('s4'), c = $(s, '[data-c]'), b = $(s, '[data-b1]'), f = $(s, '[data-ask]'), champ = $(f, 'input');
    function reset() { bulle(b, null); f.hidden = true; c.src = I + 'coco-content.webp'; effet(c); }
    $(s, '[data-go]').addEventListener('click', () => {
      reset(); clignote(s, null);
      bulle(b, 'Quelle est la capitale du Québec ?'); c.src = I + 'coco-parle.webp'; effet(c, 'parle');
      f.hidden = false; champ.value = ''; champ.focus({ preventScroll: true });
      guide(s, '② Écris ta réponse en bas, puis appuie sur ✓ ou Entrée');
    });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const ok = champ.value.toLowerCase() === 'québec';   /* Scratch ignore les majuscules, pas les accents */
      f.hidden = true;
      bulle(b, ok ? 'Bravo !' : 'Essaie encore !');
      c.src = I + (ok ? 'coco-saute.webp' : 'coco-content.webp'); effet(c, ok ? 'joie' : null);
      guide(s, ok ? '✓ Bonne réponse ! Maintenant, la partie B →' : '③ Le programme est fini. Clique encore sur le drapeau pour réessayer');
      if (!ok) clignote(s, $(s, '[data-go]'));
    });
    $(s, '[data-stop]').addEventListener('click', () => { reset(); guide(s, 'Programme arrêté. Clique sur le drapeau vert pour recommencer.'); clignote(s, $(s, '[data-go]')); });
  }

  /* ---------- Mission 5 : extension Musique ---------- */
  {
    const s = document.getElementById('s5'), r = $(s, '[data-r]'), barres = $$(s, '.barre');
    const notes = [60, 64, 67], temps = 500;            /* tempo par défaut 60 : 0.5 temps = 0,5 seconde */
    function fin(msg) { barres.forEach(x => x.classList.remove('on')); r.src = I + 'rafi-content.webp'; effet(r); guide(s, msg); }
    $(s, '[data-go]').addEventListener('click', () => {
      const plus = minuteurs(s); couperSons(); clignote(s, null); effet(r, 'saut');
      guide(s, '② Do, Mi, Sol… répété 4 fois');
      for (let tour = 0; tour < 4; tour++) notes.forEach((n, i) => {
        const k = tour * 3 + i;
        note(midi(n), k * temps / 1000, 0.45);
        plus(() => { barres.forEach((x, j) => x.classList.toggle('on', j === i)); r.src = I + (k % 2 ? 'rafi-content.webp' : 'rafi-saute.webp'); guide(s, '② Tour ' + (tour + 1) + ' sur 4'); }, k * temps);
      });
      plus(() => fin('✓ Ta musique ! Maintenant, la partie B →'), 12 * temps);
    });
    $(s, '[data-stop]').addEventListener('click', () => { minuteurs(s); couperSons(); fin('Programme arrêté. Clique sur le drapeau vert pour recommencer.'); clignote(s, $(s, '[data-go]')); });
  }

  /* ---------- Progression ---------- */
  const CLE = 'adn-guide-missions-v1';
  let faites = new Set();
  try { faites = new Set(JSON.parse(localStorage.getItem(CLE) || '[]')); } catch (e) {}
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify([...faites])); } catch (e) {} };
  function majProgression() {
    const n = faites.size;
    $(document, '#prog-texte').textContent = 'Missions réussies : ' + n + ' / 5';
    $$(document, '.piste').forEach((p, i) => p.classList.toggle('ok', i < n));
    $$(document, '.mission').forEach(m => {
      const id = m.dataset.m, ok = faites.has(id);
      m.classList.toggle('fini', ok);
      $(m, '.m-etat').hidden = !ok;
      const btn = $(m, '[data-done]');
      btn.setAttribute('aria-pressed', ok ? 'true' : 'false');
      btn.textContent = ok ? '✓ Mission réussie ! (cliquer pour annuler)' : '✓ On l’a réussi dans Scratch !';
      $(m, '.bravo').hidden = !ok;
    });
    const reste = 5 - n;
    $(document, '#verrou').textContent = reste > 0 ? 'Encore ' + reste + (reste > 1 ? ' missions' : ' mission') + ' à réussir.' : 'Bravo ! Ton diplôme est débloqué.';
    majBouton(); dessiner();
  }
  $$(document, '.mission').forEach(m => {
    $(m, '[data-done]').addEventListener('click', () => {
      const id = m.dataset.m;
      if (faites.has(id)) faites.delete(id); else faites.add(id);
      sauver(); majProgression();
    });
  });

  /* ---------- Diplôme ---------- */
  const cv = document.getElementById('cv-diplome'), champ = document.getElementById('prenom'), btn = document.getElementById('dl-diplome');
  const charger = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  let imgs = null;
  function majBouton() { btn.disabled = !(faites.size === 5 && champ.value.trim()); }
  function dessiner() {
    if (!imgs) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5B21B6'; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 26, W, 26);
    g.strokeStyle = '#C026D3'; g.lineWidth = 8; g.strokeRect(40, 56, W - 80, H - 112);
    if (imgs.logo) g.drawImage(imgs.logo, W / 2 - 110, 80, 220, 220);
    g.textAlign = 'center'; g.fillStyle = '#3B0F7A';
    g.font = '900 86px Nunito, sans-serif'; g.fillText('Diplôme de découverte', W / 2, 390);
    g.font = '800 40px Nunito, sans-serif'; g.fillStyle = '#4A4560'; g.fillText('Programmation Scratch avec Rafi et Coco', W / 2, 450);
    g.font = '800 36px Nunito, sans-serif'; g.fillText('est décerné à', W / 2, 545);
    const nom = champ.value.trim() || 'Ton prénom';
    g.fillStyle = champ.value.trim() ? '#C026D3' : '#D8B4FE';
    let taille = 110; g.font = '900 ' + taille + 'px Nunito, sans-serif';
    while (g.measureText(nom).width > 760 && taille > 50) { taille -= 6; g.font = '900 ' + taille + 'px Nunito, sans-serif'; }
    g.fillText(nom, W / 2, 680);
    g.fillStyle = '#4A4560'; g.font = '800 34px Nunito, sans-serif';
    g.fillText('pour avoir réussi les 5 missions du guide gratuit', W / 2, 765);
    const d = new Date().toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' });
    g.font = '800 30px Nunito, sans-serif'; g.fillText('Le ' + d, W / 2, 830);
    const hm = 280;
    if (imgs.rafi) g.drawImage(imgs.rafi, 80, H - 70 - hm, imgs.rafi.width * hm / imgs.rafi.height, hm);
    if (imgs.coco) { const w = imgs.coco.width * hm / imgs.coco.height; g.drawImage(imgs.coco, W - 80 - w, H - 70 - hm, w, hm); }
    g.fillStyle = '#3B0F7A'; g.font = '900 30px Nunito, sans-serif';
    g.fillText('Académie Duo Numérique · academieduonumerique.com', W / 2, H - 110);
  }
  champ.addEventListener('input', () => { majBouton(); dessiner(); });
  btn.addEventListener('click', () => {
    dessiner();
    cv.toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'diplome-decouverte-scratch.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  });
  Promise.all([charger(I + 'logo.webp'), charger(I + 'rafi-saute.webp'), charger(I + 'coco-saute.webp'), (document.fonts ? Promise.all([document.fonts.load('900 40px Nunito'), document.fonts.load('800 40px Nunito')]) : Promise.resolve())])
    .then(([logo, rafi, coco]) => { imgs = { logo, rafi, coco }; dessiner(); });

  majProgression();
}

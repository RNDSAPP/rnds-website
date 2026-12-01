/* rnds.app, page d'accueil : manifeste mot à mot, onglets, accordéon, carrousel. Aucun suivi. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const en = document.documentElement.lang === 'en';
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Affiche un écran parmi ceux d'un même téléphone */
  const montrer = (tel, id) => $$('img[data-ecran]', tel).forEach(img => img.classList.toggle('est-visible', img.dataset.ecran === id));

  /* Manifeste : chaque mot se noircit au défilement */
  const manifeste = $('[data-mots]');
  if (manifeste && !calme) {
    const mots = [];
    const couper = noeud => {
      [...noeud.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(bout => {
            if (!bout) return;
            if (/^\s+$/.test(bout)) { frag.append(bout); return; }
            const s = document.createElement('span');
            s.className = 'mot'; s.textContent = bout;
            mots.push(s); frag.append(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) couper(n);
      });
    };
    couper(manifeste);
    manifeste.classList.add('est-pret');
    let attente = false;
    const lire = () => {
      attente = false;
      const r = manifeste.getBoundingClientRect();
      const h = innerHeight;
      const t = Math.min(1, Math.max(0, (h * .82 - r.top) / (r.height + h * .3)));
      const n = Math.round(t * mots.length);
      mots.forEach((m, i) => m.classList.toggle('est-lu', i < n));
    };
    addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(lire); } }, { passive: true });
    lire();
  }

  /* Bande de photos : on double la liste pour une boucle sans à-coup */
  const bande = $('.bande');
  if (bande && !calme) {
    const piste = $('.bande__piste', bande);
    [...piste.children].forEach(li => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      $$('img', c).forEach(i => { i.alt = ''; });
      piste.append(c);
    });
    bande.classList.add('est-pret');
  }

  /* Onglets : Ta séance, Le round, Le bilan */
  const barre = $('.onglets__barre');
  if (barre) {
    const tabs = $$('[role="tab"]', barre);
    const tel = $('.tel--onglets');
    const choisir = (tab, focus) => {
      tabs.forEach(t => {
        const actif = t === tab;
        t.setAttribute('aria-selected', actif);
        t.tabIndex = actif ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !actif;
      });
      montrer(tel, tab.getAttribute('aria-controls'));
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => choisir(t));
      t.addEventListener('keydown', e => {
        const pas = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (e.key === 'Home') { e.preventDefault(); choisir(tabs[0], true); }
        else if (e.key === 'End') { e.preventDefault(); choisir(tabs[tabs.length - 1], true); }
        else if (pas) { e.preventDefault(); choisir(tabs[(i + pas + tabs.length) % tabs.length], true); }
      });
    });
  }

  /* Accordéon du camp : un seul ouvert, le téléphone suit */
  const acc = $('[data-accordeon]');
  if (acc) {
    const tel = $('.tel--autour');
    const boutons = $$('button[aria-controls]', acc);
    boutons.forEach(b => b.addEventListener('click', () => {
      boutons.forEach(o => {
        const ouvert = o === b;
        o.setAttribute('aria-expanded', ouvert);
        $('#' + o.getAttribute('aria-controls')).hidden = !ouvert;
        o.closest('.accordeon__item').classList.toggle('est-ouvert', ouvert);
      });
      montrer(tel, b.dataset.ecran);
    }));
  }

  /* Une semaine : les flèches font défiler d'un jour */
  $$('[data-defiler]').forEach(b => b.addEventListener('click', () => {
    const piste = $('#' + b.getAttribute('aria-controls'));
    const jour = piste.firstElementChild;
    const pas = jour ? jour.getBoundingClientRect().width + 16 : 300;
    piste.scrollBy({ left: pas * Number(b.dataset.defiler), behavior: calme ? 'auto' : 'smooth' });
  }));

  /* Carrousel de téléphones */
  const car = $('[data-carrousel]');
  if (car) {
    const items = $$('.carrousel__piste > li', car);
    const legende = $('.carrousel__legende', car);
    let i = 0, proche = false;
    const placer = () => {
      items.forEach((li, k) => {
        const o = k - i;
        li.style.setProperty('--o', o);
        li.classList.toggle('est-centre', o === 0);
        li.classList.toggle('est-loin', Math.abs(o) > 2);
        li.setAttribute('aria-hidden', o !== 0);
        $$('img', li).forEach(img => { img.loading = proche && Math.abs(o) <= 2 ? 'eager' : 'lazy'; });
      });
      legende.innerHTML = items[i].dataset.legende + ` <span class="sr-only">(${i + 1} / ${items.length})</span>`;
    };
    const aller = n => { i = Math.max(0, Math.min(items.length - 1, n)); placer(); };
    $$('[data-carrousel-pas]', car).forEach(b => b.addEventListener('click', () => aller(i + Number(b.dataset.carrouselPas))));
    items.forEach((li, k) => li.addEventListener('click', () => aller(k)));
    car.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') aller(i + 1);
      if (e.key === 'ArrowLeft') aller(i - 1);
    });
    let x0 = null;
    car.addEventListener('pointerdown', e => { x0 = e.clientX; });
    car.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const d = e.clientX - x0; x0 = null;
      if (Math.abs(d) > 40) aller(i + (d < 0 ? 1 : -1));
    });
    car.classList.add('est-pret');
    aller(1);
    /* Les captures voisines se chargent à l'approche du carrousel, pas avec la page */
    if ('IntersectionObserver' in window) {
      const vue = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { proche = true; placer(); vue.disconnect(); } }, { rootMargin: '600px 0px' });
      vue.observe(car);
    } else { proche = true; placer(); }
  }

  /* Copier l'adresse */
  $$('[data-copier]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copier); } catch { return; }
    const avant = b.textContent;
    b.textContent = en ? 'Copied' : 'Copié';
    b.classList.add('est-ok');
    setTimeout(() => { b.textContent = avant; b.classList.remove('est-ok'); }, 1800);
  }));

  /* Heure de Lyon dans le pied de page */
  const heures = $$('.heure');
  if (heures.length) {
    const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
    const maj = () => {
      const [h, m] = fmt.format(new Date()).split(':');
      heures.forEach(heure => { heure.innerHTML = `${h}<i>:</i>${m}`; });
    };
    maj();
    setInterval(maj, 20000);
  }
})();

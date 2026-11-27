/* Pages rnds.app/u/pseudo (invitation), rnds.app/s/id (séance partagée) et rnds.app/c/… (séance de coach), servies par 404.html.
   Avec l'app installée, iOS ouvre directement l'app (fichier .well-known/apple-app-site-association). */
(() => {
  const m = location.pathname.match(/^\/u\/([a-z0-9._]{3,20})\/?$/i);
  const seance = /^\/s\/[0-9a-f-]{36}\/?$/i.test(location.pathname);
  /* Séance envoyée par un coach : rnds.app/c/workout?d=… Le jeton est le JSON de la séance en
     base64url, le même que l'app lit. Tout se décode ici, rien n'est demandé à un serveur. */
  const coach = location.pathname.match(/^\/c\/([a-z]+)\/?$/i);
  const jeton = coach ? new URLSearchParams(location.search).get('d') : null;
  const sceance = jeton && jeton.length <= 22000 ? lire(jeton) : null;
  if (!m && !seance && !sceance) { document.title = 'Page not found · RNDS'; return; }
  const pseudo = m ? '@' + m[1].toLowerCase() : (sceance ? String(sceance.coach || '').slice(0, 40) : '');
  /* Anglais par défaut, comme le reste du site : le français seulement pour un téléphone en français */
  const langue = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  const en = !/^fr\b/i.test(langue);
  const s = seance ? (en ? {
    label: 'Shared session', titre: 'A session on RNDS.', lede: 'Install RNDS to see it and follow your friend’s training.',
    aide: 'Once the app is installed, open this link again: the session opens in Social.'
  } : {
    label: 'Séance partagée', titre: 'Une séance sur RNDS.', lede: 'Installe RNDS pour la voir et suivre l’entraînement de ton ami.',
    aide: 'Une fois l’app installée, rouvre ce lien : la séance s’ouvre dans le Social.'
  }) : {};
  const t0 = en ? {
    label: 'Invitation', titre: 'invites you to RNDS.', lede: 'A round timer and training journal for combat sports, where you can follow their sessions.',
    appareils: 'On iPhone and Apple Watch.', decouvrir: 'See the app', bientot: 'Free on the App Store',
    aide: `Once the app is installed, search for ${pseudo} in Social › Friends to follow them.`,
    badge: '/img/badges/app-store-en-us.svg', badgeAlt: 'Download on the App Store', badgeW: 144, accueil: '/', page: 'Invitation · RNDS'
  } : {
    label: 'Invitation', titre: 't’invite sur RNDS.', lede: 'Un timer de rounds et un journal d’entraînement pour les sports de combat, où tu pourras suivre ses séances.',
    appareils: 'Sur iPhone et Apple Watch.', decouvrir: 'Voir l’app', bientot: 'Gratuit sur l’App Store',
    aide: `Une fois l’app installée, cherche ${pseudo} dans Social › Amis pour le suivre.`,
    badge: '/img/badges/app-store-fr-fr.svg', badgeAlt: 'Télécharger dans l’App Store', badgeW: 152, accueil: '/fr/', page: 'Invitation · RNDS'
  };
  const c0 = sceance ? (en ? {
    label: 'Coach session', titre: 'sent you a session.', lede: resume(sceance, true),
    aide: 'Once the app is installed, open this link again: the session loads straight into RNDS.',
    page: 'Coach session · RNDS'
  } : {
    label: 'Séance de ton coach', titre: 't’envoie une séance.', lede: resume(sceance, false),
    aide: 'Une fois l’app installée, rouvre ce lien : la séance se charge toute seule dans RNDS.',
    page: 'Séance de coach · RNDS'
  }) : {};
  const t = Object.assign(t0, s, c0);
  const vue = document.getElementById('invitation').content.cloneNode(true);
  vue.querySelectorAll('[data-t]').forEach(n => { n.textContent = t[n.dataset.t]; });
  /* Titre en chasse fixe : point et apostrophe resserrés, comme dans le reste du site */
  vue.querySelectorAll('.titre [data-t]').forEach(n => {
    n.replaceChildren(...n.textContent.split(/([.,’])/).filter(Boolean).map(x => {
      if (!/^[.,’]$/.test(x)) return x;
      const sp = document.createElement('span');
      sp.className = x === '’' ? 'ap' : 'pt';
      sp.textContent = x;
      return sp;
    }));
  });
  vue.querySelector('.pseudo').textContent = pseudo;
  const img = vue.querySelector('.badge-store img');
  Object.assign(img, { src: t.badge, alt: t.badgeAlt, width: t.badgeW, height: 48 });
  vue.querySelector('[data-t="decouvrir"]').href = t.accueil;
  document.querySelector('main').replaceChildren(vue);
  document.documentElement.lang = en ? 'en' : 'fr';
  document.title = seance ? `${t.label} · RNDS` : `${pseudo} · ${t.page}`;
})();

/* Décode le jeton du lien : base64url -> JSON. Renvoie null si quoi que ce soit cloche. */
function lire(jeton) {
  try {
    let b = jeton.replace(/-/g, '+').replace(/_/g, '/');
    b += '='.repeat((4 - b.length % 4) % 4);
    const octets = Uint8Array.from(atob(b), ch => ch.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(octets));
    return o && typeof o === 'object' && typeof o.title === 'string' ? o : null;
  } catch { return null; }
}

/* « Sac du soir » — 6 × 3:00, 1:00 de repos. Tout est posé en texte, jamais en HTML :
   un nom de séance ou de coach ne peut donc pas glisser de script dans la page. */
function resume(s, en) {
  const horloge = n => {
    const v = Math.max(0, Math.min(5999, parseInt(n, 10) || 0));
    return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0');
  };
  const titre = String(s.title || '').slice(0, 60);
  const rounds = Math.max(1, Math.min(30, parseInt(s.rounds, 10) || 0));
  const détail = (s.kind && s.kind !== 'combat')
    ? ''
    : ` — ${rounds} × ${horloge(s.roundSeconds)}, ${horloge(s.restSeconds)}${en ? ' rest' : ' de repos'}`;
  if (en) return titre ? `“${titre}”${détail}.` : 'A session is waiting for you.';
  return titre ? `« ${titre} »${détail}.` : 'Une séance t’attend.';
}

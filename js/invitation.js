/* Pages rnds.app/u/pseudo (invitation), rnds.app/s/id (séance partagée) et rnds.app/c/… (séance de coach), servies par 404.html.
   Avec l'app installée, iOS ouvre directement l'app (fichier .well-known/apple-app-site-association).
   N'importe qui peut fabriquer ces liens, sans compte : rien de ce qu'ils contiennent ne doit se lire comme un texte de RNDS. */
(() => {
  const m = location.pathname.match(/^\/u\/([a-z0-9._]{3,20})\/?$/i);
  /* Invitation seulement pour un pseudo que l'app aurait pu donner : rnds.app/u/support affiche « page introuvable » */
  const pseudo = m && pseudoPlausible(m[1].toLowerCase()) ? '@' + m[1].toLowerCase() : '';
  const seance = /^\/s\/[0-9a-f-]{36}\/?$/i.test(location.pathname);
  /* Séance envoyée par un coach : rnds.app/c/workout?d=… Le jeton est le JSON de la séance en
     base64url, le même que l'app lit. Tout se décode ici, rien n'est demandé à un serveur. */
  const coach = location.pathname.match(/^\/c\/([a-z]+)\/?$/i);
  const jeton = coach ? new URLSearchParams(location.search).get('d') : null;
  const sceance = jeton && jeton.length <= 22000 ? lire(jeton) : null;
  if (!pseudo && !seance && !sceance) { document.title = 'Page not found · RNDS'; return; }
  /* Anglais par défaut, comme le reste du site : le français seulement pour un téléphone en français */
  const langue = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  const en = !/^fr\b/i.test(langue);
  const s = seance ? (en ? {
    titre: 'A session on RNDS.', lede: 'Install RNDS to see it and follow your friend’s training.',
    aide: 'Once the app is installed, open this link again: the session opens in Social.', page: 'Shared session · RNDS'
  } : {
    titre: 'Une séance sur RNDS.', lede: 'Installe RNDS pour la voir et suivre l’entraînement de ton ami.',
    aide: 'Une fois l’app installée, rouvre ce lien : la séance s’ouvre dans le Social.', page: 'Séance partagée · RNDS'
  }) : {};
  const t0 = en ? {
    tete: pseudo, titre: 'invites you to RNDS.', lede: 'A round timer and training journal for combat sports, where you can follow their sessions.',
    appareils: 'On iPhone and Apple Watch.', decouvrir: 'See the app', bientot: 'Free on the App Store',
    aide: `Once the app is installed, search for ${pseudo} in Social › Friends to follow them.`,
    badge: '/img/badges/app-store-en-us.svg', badgeAlt: 'Download on the App Store', badgeW: 144, accueil: '/', page: `${pseudo} · Invitation · RNDS`
  } : {
    tete: pseudo, titre: 't’invite sur RNDS.', lede: 'Un timer de rounds et un journal d’entraînement pour les sports de combat, où tu pourras suivre ses séances.',
    appareils: 'Sur iPhone et Apple Watch.', decouvrir: 'Voir l’app', bientot: 'Gratuit sur l’App Store',
    aide: `Une fois l’app installée, cherche ${pseudo} dans Social › Amis pour le suivre.`,
    badge: '/img/badges/app-store-fr-fr.svg', badgeAlt: 'Télécharger dans l’App Store', badgeW: 152, accueil: '/fr/', page: `${pseudo} · Invitation · RNDS`
  };
  /* Séance de coach : un titre neutre. Le lien n'est signé par personne, donc le titre de la séance et le nom
     du coach ne vont que dans la ligne « écrit par l'expéditeur », jamais dans le titre de la page ni dans l'onglet. */
  const c0 = sceance ? (en ? {
    tete: 'Session sent', titre: 'from RNDS.', lede: resume(sceance, true), expediteur: expediteur(sceance, true),
    aide: 'Once the app is installed, open this link again: the session loads straight into RNDS.', page: 'Session sent · RNDS'
  } : {
    tete: 'Séance envoyée', titre: 'depuis RNDS.', lede: resume(sceance, false), expediteur: expediteur(sceance, false),
    aide: 'Une fois l’app installée, rouvre ce lien\u00a0: la séance se charge toute seule dans RNDS.', page: 'Séance envoyée · RNDS'
  }) : {};
  const t = Object.assign(t0, s, c0);
  const vue = document.getElementById('invitation').content.cloneNode(true);
  /* Une ligne sans texte est retirée (la ligne de l'expéditeur n'existe que pour une séance de coach) */
  vue.querySelectorAll('[data-t]').forEach(n => { n.textContent = t[n.dataset.t] || ''; n.hidden = !n.textContent; });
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
  /* Première ligne du titre, en noir : le pseudo de l'invitation, ou « Séance envoyée » pour un coach */
  vue.querySelector('.pseudo').textContent = t.tete || '';
  const img = vue.querySelector('.badge-store img');
  Object.assign(img, { src: t.badge, alt: t.badgeAlt, width: t.badgeW, height: 48 });
  vue.querySelector('[data-t="decouvrir"]').href = t.accueil;
  document.querySelector('main').replaceChildren(vue);
  document.documentElement.lang = en ? 'en' : 'fr';
  document.title = t.page;
})();

/* Pseudo plausible, avec les règles de l'app (Usernames.problem) : 3 à 20 caractères parmi a-z 0-9 . _,
   ni point ni tiret bas au début ou à la fin, jamais deux points d'affilée, aucun mot réservé ni interdit.
   Le site est un peu plus strict que l'app : un mot réservé reste refusé avec des chiffres ou « rnds »
   collés autour (« support.rnds », « admin2 »), et tout ce qui commence par « rnds » est refusé. */
function pseudoPlausible(p) {
  if (!/^[a-z0-9._]{3,20}$/.test(p) || /^[._]|[._]$|\.\./.test(p)) return false;
  /* Exceptions : un vrai compte déjà créé dont le pseudo serait refusé plus bas (par exemple un pseudo
     qui commence par « rnds », que l'app laisse garder). Vide pour l'instant : à remplir seulement après
     vérification sur le serveur. */
  const exceptions = new Set([]);
  if (exceptions.has(p)) return true;
  /* Les mots réservés de l'app (Usernames.reserved) et du serveur (username_is_reserved, usernames_reserved), réunis */
  const reserves = new Set(['admin', 'administrateur', 'aide', 'api', 'app', 'apple', 'coach', 'contact', 'equipe', 'help',
    'moderateur', 'moderation', 'modo', 'moi', 'null', 'official', 'officiel', 'reglages', 'root', 'salle', 'settings',
    'staff', 'support', 'system', 'team', 'toi', 'www']);
  /* Sans points, tirets bas, chiffres ni « rnds » : « s.u.p.p.o.r.t », « team_rnds » ou « admin2 » se lisent comme le mot */
  const squelette = p.replace(/[._0-9]/g, '');
  if (squelette.startsWith('rnds') || reserves.has(squelette.replace(/rnds/g, ''))) return false;
  /* Mots interdits des pseudos, comme dans l'app : mots entiers, puis suites refusées même collées */
  const interdits = new Set(['nazi', 'nazis', 'pedo', 'pedos', 'porn', 'porno', 'rape', 'sex', 'sexe', 'viol']);
  const racines = ['daech', 'hitler', 'kkk', 'nazisme', 'pedophil', 'terroris', 'violeur', 'xxx'];
  return !p.split(/[^a-z]+/).some(mot => interdits.has(mot)) && !racines.some(r => squelette.includes(r));
}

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

/* Résumé neutre de la séance, fait de ses seuls nombres (6 × 3:00 avec 1:00 de repos) : aucun texte du lien.
   Tout est posé en texte, jamais en HTML : rien ne peut glisser de script dans la page. */
function resume(s, en) {
  const secondes = n => Math.max(0, Math.min(5999, parseInt(n, 10) || 0));
  const horloge = n => Math.floor(secondes(n) / 60) + ':' + String(secondes(n) % 60).padStart(2, '0');
  const rounds = Math.max(1, Math.min(30, parseInt(s.rounds, 10) || 0));
  if ((s.kind && s.kind !== 'combat') || !secondes(s.roundSeconds)) {
    return en ? 'A session is waiting for you in RNDS.' : 'Une séance t’attend dans RNDS.';
  }
  const repos = rounds > 1 && secondes(s.restSeconds) ? horloge(s.restSeconds) : '';
  return en
    ? `${rounds} × ${horloge(s.roundSeconds)}${repos ? ` with ${repos} rest` : ''}, to run in the RNDS timer.`
    : `${rounds} × ${horloge(s.roundSeconds)}${repos ? ` avec ${repos} de repos` : ''}, à lancer dans le timer de RNDS.`;
}

/* Ce que l'expéditeur a écrit lui-même (titre de la séance, nom du coach), entre guillemets et présenté comme tel */
function expediteur(s, en) {
  const titre = texteLibre(s.title, 60);
  const nom = texteLibre(s.coach, 40);
  const champs = [];
  if (titre) champs.push(en ? `session “${titre}”` : `séance «\u00a0${titre}\u00a0»`);
  if (nom) champs.push(en ? `coach “${nom}”` : `coach «\u00a0${nom}\u00a0»`);
  if (!champs.length) return '';
  return (en ? 'Written by the sender, not verified by RNDS: ' : 'Écrit par l’expéditeur, non vérifié par RNDS\u00a0: ')
    + champs.join(', ') + '.';
}

/* Texte libre du lien, nettoyé : sans caractères de contrôle, sans les caractères qui inversent le sens
   d'écriture (ils pourraient retourner la phrase autour) ni les espaces sans largeur, sans guillemets ni
   signes qui leur ressemblent (″ ʺ ˝ 〃), pour ne pas faire croire qu'on est sorti des nôtres,
   espaces resserrés, coupé à n caractères. */
function texteLibre(x, n) {
  if (typeof x !== 'string') return '';
  const net = x.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '')
    .replace(/["«»‹›“”„‟＂〝〞〟\u02ba\u02dd\u2033\u2036\u3003]/g, '')
    .replace(/\s+/g, ' ').trim();
  return Array.from(net).slice(0, n).join('').trim();
}

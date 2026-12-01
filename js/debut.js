document.documentElement.classList.add('js');

/* rnds.app s'ouvre en anglais. Un navigateur réglé en français (téléphone ou ordinateur) arrive sur /fr/,
   sauf si on vient d'une autre page du site ou si l'anglais est demandé (?lang=en). */
(() => {
  const p = location.pathname;
  if (p !== '/' && p !== '/index.html') return;
  try {
    if (new URLSearchParams(location.search).get('lang') === 'en') return;
    const r = document.referrer;
    if (r && new URL(r).origin === location.origin) return;
    const l = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    if (/^fr\b/i.test(l)) location.replace('/fr/' + location.hash);
  } catch (e) { /* sans langue lisible, on reste en anglais */ }
})();

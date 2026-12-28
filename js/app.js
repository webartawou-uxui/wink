// ------------------------------------------------------------ start: a link with ?t= opens the test, without it the researcher's page
const person = params.get('t');
let here = location.hash;
const go = h => { if (location.hash === h) route(); else location.hash = h; };
function route() {
  const [, p, id] = location.hash.split('/'); here = location.hash; scrollTo(0, 0);
  if (p !== 'edit') D = null;
  if (p === 'test') { view = 'q'; showTest(decodeURIComponent(id)); } else if (p === 'edit' && id) showEdit(decodeURIComponent(id)); else if (p === 'edit' && D) drawEdit(); else if (p === 'new' || p === 'edit') showNew(); else if (p === 'connect') showConnect(); else showList();
}
addEventListener('hashchange', () => {
  if (person || location.hash === here) return;
  // unsaved changes: stay on the page until the person agrees to lose them
  if (dirty() && /^#\/edit/.test(here)) { const to = location.hash; if (to === '#/edit' && D.isNew) return route(); history.replaceState(null, '', here || '#/'); return sure('Вийти без збереження?', 'Зміни в тесті зникнуть.', 'Вийти', () => { D = null; location.hash = to; }); }
  route();
});
addEventListener('beforeunload', e => { if (!person && dirty()) e.preventDefault(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const f = (person ? DO_PERSON : DO_DESK)[b.dataset.act]; if (f) f(b.dataset.id); });
document.addEventListener('input', e => { if (e.target.dataset.in) typePerson(e.target); else if (e.target.dataset.ed) typeEdit(e.target); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.form === 'connect') connect(e.target); });
if (person) openPerson(person); else route();

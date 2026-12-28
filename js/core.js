// ------------------------------------------------------------ the rules of the store, the same in the browser and in the Google script
// db: tests(), putTest(t), dropTest(id), answers(id), putAnswer(id, a), dropAnswer(id, uid)
function core(db, q, admin) {
  const str = (v, n) => String(v == null ? '' : v).slice(0, n), find = id => db.tests().find(t => t.id === id);
  // an answer is rebuilt field by field: nothing the test does not ask for gets in
  const tidy = (t, a) => {
    const items = {}, from = a && a.items || {};
    t.items.forEach(i => {
      const x = from[i.id]; if (!x) return;
      items[i.id] = { text: str(x.text, 1000), note: str(x.note, 1000), done: ['yes', 'part', 'no'].includes(x.done) ? x.done : '', ease: Math.min(5, Math.max(0, Math.round(+x.ease) || 0)), sec: Math.min(86400, Math.max(0, Math.round(+x.sec) || 0)), pick: (Array.isArray(x.pick) ? x.pick : []).filter(o => (i.options || []).includes(o)) };
    });
    return { uid: str(a.uid, 40), at: new Date().toISOString(), who: str(a.who, 60), device: str(a.device, 20), final: str(a.final, 1000), items };
  };
  if (q.act === 'get') {
    const t = find(q.id); if (!t) return { error: 'none' }; if (t.closed) return { error: 'closed' };
    // people do not see the right answers
    return { test: { ...t, items: t.items.map(({ right, ...i }) => i) } };
  }
  if (q.act === 'send') {
    const t = find(q.id); if (!t) return { error: 'none' }; if (t.closed) return { error: 'closed' };
    const a = tidy(t, q.answer || {}), l = db.answers(t.id); if (!a.uid) return { error: 'bad' };
    // the same answer sent twice is kept once
    if (l.some(x => x.uid === a.uid)) return { ok: true };
    if (l.length >= 1000) return { error: 'full' };
    if (JSON.stringify(a).length > 49000) return { error: 'big' };
    db.putAnswer(t.id, a); return { ok: true };
  }
  if (!admin) return { error: 'key' };
  if (q.act === 'list') return { tests: db.tests().map(t => ({ ...t, n: db.answers(t.id).length })) };
  if (q.act === 'save') { db.putTest(q.test); return { ok: true }; }
  if (q.act === 'drop') { db.dropTest(q.id); return { ok: true }; }
  if (q.act === 'results') { const t = find(q.id); return t ? { test: t, answers: db.answers(t.id) } : { error: 'none' }; }
  if (q.act === 'forget') { db.dropAnswer(q.id, q.uid); return { ok: true }; }
  // answers moved from the browser when the table is connected
  if (q.act === 'import') { const l = db.answers(q.id); q.answers.forEach(a => { if (!l.some(x => x.uid === a.uid)) db.putAnswer(q.id, a); }); return { ok: true }; }
  return { error: 'bad' };
}

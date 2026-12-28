// ------------------------------------------------------------ small helpers
const $ = (s, el = document) => el.querySelector(s), esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const icon = (n, fill) => `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${PH[n][fill ? 1 : 0]}</svg>`;
const btn = (kind, text, act, id = '', ic = '') => `<button class="btn ${kind}" data-act="${act}" data-id="${esc(id)}">${ic ? icon(ic) : ''}${text}</button>`;
const letters = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'bcdfghjkmnpqrstvwxz'[b % 19]).join('');
const many = (n, one, few, lot) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : lot); };
// only ordinary web addresses may become a link
const web = v => { try { const u = new URL(/^[a-z]+:/i.test(v) ? v : 'https://' + v); return /^https?:$/.test(u.protocol) && (u.hostname.includes('.') || u.hostname === 'localhost') ? u.href : ''; } catch (e) { return ''; } };
const keep = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('doslidy-' + k)) || d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('doslidy-' + k, JSON.stringify(v)); } catch (e) { } }, drop(k) { try { localStorage.removeItem('doslidy-' + k); } catch (e) { } } };
let toastT; function toast(text, bad) { clearTimeout(toastT); $('#toast').innerHTML = `<span class="${bad ? 'err' : 'ok'}">${icon(bad ? 'warning-circle' : 'check-circle', 1)}</span><span>${esc(text)}</span>`; toastT = setTimeout(() => $('#toast').textContent = '', 4000); }
async function copy(text, said) {
  try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  toast(said);
}

// ------------------------------------------------------------ where tests and answers live: this browser, or the Google sheet once it is connected
const SEED = {
  id: 'wink-start', name: 'Wink', title: 'Тест зручності кабінету агенції', link: '', at: '2026-12-28', closed: false, askName: false, final: 'Що ще сподобалося або заважало?',
  intro: 'Wink веде проєкти, задачі й виплати невеликої агенції. Уявіть, що ви її директор. Перевіряємо сайт, а не вас, тому неправильних дій немає.',
  items: [
    { id: 'a', kind: 'task', title: 'Знайдіть, кому з команди ви винні найбільше і скільки', asks: true, right: 'Дмитро, 14 500 ₴' },
    { id: 'b', kind: 'task', title: 'Знайдіть задачу, яка запізнюється найдовше. Напишіть її назву', asks: true, right: '«Аудит креативів», 4 дні' },
    { id: 'c', kind: 'task', title: 'Поставте Аліні нову задачу за 5 000 ₴', asks: false, right: 'Задача чекає згоди Аліни' },
    { id: 'd', kind: 'task', title: 'Дмитро здав анімації. Прийміть роботу й позначте, що заплатили', asks: false, right: 'Задача «Оплачено»' }
  ]
};
const localDb = {
  tests: () => keep.get('tests', [SEED]), answers: id => keep.get('answers-' + id, []),
  putTest(t) { const l = this.tests(), i = l.findIndex(x => x.id === t.id); if (i < 0) l.push(t); else l[i] = t; keep.set('tests', l); },
  dropTest(id) { keep.set('tests', this.tests().filter(t => t.id !== id)); keep.drop('answers-' + id); },
  putAnswer(id, a) { keep.set('answers-' + id, [...this.answers(id), a]); }, dropAnswer(id, uid) { keep.set('answers-' + id, this.answers(id).filter(a => a.uid !== uid)); }
};
const GOOGLE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/([\w-]+)\/exec$/;
const params = new URLSearchParams(location.search), fromLink = /^[\w-]{20,}$/.test(params.get('s') || '') ? `https://script.google.com/macros/s/${params.get('s')}/exec` : '';
let conn = keep.get('conn', null);
const address = () => fromLink || (conn ? conn.url : SCRIPT_URL);
async function post(url, q) {
  // plain text, so that the browser sends the request to Google straight away
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 40000);
  try { const r = await fetch(url, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(q), signal: stop.signal }); return JSON.parse(await r.text()); }
  catch (e) { return { error: 'net' }; } finally { clearTimeout(t); }
}
// the researcher's requests carry the key, a participant's never do
const api = q => conn ? post(conn.url, { ...q, key: conn.key }) : Promise.resolve(core(localDb, q, true));
const ask = q => address() ? post(address(), q) : Promise.resolve(core(localDb, q, false));
const ERR = { net: 'Немає зв’язку з таблицею. Перевір інтернет і адресу скрипту', key: 'Ключ не збігається з ключем у скрипті', none: 'Такого тесту немає', server: 'Скрипт у таблиці видав помилку', closed: 'Тест закрито', big: 'Забагато тексту', full: 'Забагато відповідей' };
const errText = r => ERR[r.error] || 'Не вдалося. Спробуй ще раз';
const linkTo = t => { const u = new URL(location.pathname, location.href), s = conn && conn.url !== SCRIPT_URL ? conn.url.match(GOOGLE) : null; u.searchParams.set('t', t.id); if (s) u.searchParams.set('s', s[1]); return u.href; };

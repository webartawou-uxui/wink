// ------------------------------------------------------------ researcher: tests, results, editor, connection
const KIND = { task: ['Завдання', 'flask'], text: ['Питання', 'textbox'], choice: ['Вибір', 'radio-button'], scale: ['Оцінка 1–5', 'star'] };
const STARTERS = [
  ['Перевірка зручності', 'Люди виконують завдання у вашому проєкті', { title: 'Тест зручності', intro: 'Уявіть, що ви відкрили цей проєкт уперше. Перевіряємо сайт, а не вас, тому неправильних дій немає.', final: 'Що ще сподобалося або заважало?', items: [['task', ''], ['task', ''], ['task', '']] }],
  ['Перше враження', 'Що люди зрозуміли й запам’ятали', { title: 'Перше враження', intro: 'Роздивіться проєкт хвилину і дайте відповідь на кілька питань.', final: 'Що б ви змінили насамперед?', items: [['task', 'Відкрийте проєкт і роздивіться його. Для кого він і що пропонує?'], ['text', 'Що запам’яталося найбільше?'], ['scale', 'Наскільки це викликає довіру?', 'Зовсім ні', 'Дуже'], ['scale', 'Наскільки зрозуміло, що робити далі?', 'Незрозуміло', 'Цілком зрозуміло']] }],
  ['Опитування', 'Питання без завдань, до початку дизайну', { title: 'Коротке опитування', intro: 'Кілька питань про ваш досвід. Правильних відповідей немає.', final: 'Чого ми не спитали, а варто було?', items: [['text', ''], ['choice', ''], ['scale', '']] }]
];
let L = [], R = null, D = null, view = 'q', netErr = null;
const newItem = (kind, title = '', low = '', high = '') => ({ id: 'q' + letters(6), kind, title, ...(kind === 'choice' ? { options: [], multi: false } : kind === 'scale' ? { low, high } : {}) });
const newId = name => { const m = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia' }; return ([...name.toLowerCase()].map(c => m[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'test') + '-' + letters(5); };
const header = () => `<header class="bar"><a class="logo" href="#/">${icon('flask')}Досліди</a><a class="btn ghost" href="#/connect">${icon(conn ? 'check-circle' : 'link', conn)}${conn ? 'Таблицю підключено' : 'Підключити таблицю'}</a></header>`;
const page = (body, narrow) => $('#app').innerHTML = `${header()}<main class="page ${narrow ? 'narrow' : ''}">${body}</main>`;
const back = (href, text) => `<a class="btn ghost" style="margin-left:-16px;align-self:flex-start" href="${href}">${icon('arrow-left')}${text}</a>`;
const failed = r => page(`<div class="empty col g16"><h1 class="h2">${esc(errText(r))}</h1>${r.error === 'none' ? '<a class="btn primary" href="#/">До всіх тестів</a>' : `<div class="row g8">${btn('primary', 'Спробувати ще раз', 'reload')}<a class="btn secondary" href="#/connect">Підключення</a></div>`}</div>`);
const wait = () => page('<p class="t2">Завантажуємо…</p>');
const day = s => new Date(s).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
const when = s => new Date(s).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const local = () => conn ? '' : `<div class="note"><span class="t2">${icon('warning-circle')}</span><p class="f">Поки таблицю не підключено, тести бачить лише цей браузер. Друзі за посиланням їх не відкриють.</p><a class="btn secondary" href="#/connect">Підключити</a></div>`;
const stateOf = t => t.closed ? `<span class="badge t2">${icon('lock-simple')}Закрито</span>` : `<span class="badge ${conn ? 'ok' : 't2'}">${icon(conn ? 'check-circle' : 'eye', conn)}${conn ? 'Збирає відповіді' : 'Лише в цьому браузері'}</span>`;

async function showList() {
  wait(); const r = await api({ act: 'list' }); if (r.error) return failed(r); L = r.tests.reverse(); document.title = 'Досліди';
  page(`<div class="row between g16 wrap"><h1 class="h0">Тести</h1><a class="btn primary" href="#/new">${icon('plus-circle')}Новий тест</a></div>${local()}
    ${L.length ? `<div class="tests">${L.map(t => `<article class="card test"><a href="#/test/${esc(t.id)}"><div class="col g4"><p class="t2">${esc(t.name)}</p><h2 class="h2">${esc(t.title)}</h2></div><p class="count row g8" style="align-items:baseline;margin-top:auto"><b class="num">${t.n}</b><span class="t2">${many(t.n, 'відповідь', 'відповіді', 'відповідей').replace(/^\d+ /, '')} · ${many(t.items.length, 'крок', 'кроки', 'кроків')}</span></p></a><div class="row between">${stateOf(t)}<span class="row"><a class="icon" href="#/edit/${esc(t.id)}" aria-label="Редагувати" title="Редагувати">${icon('pencil-simple')}</a><button class="icon" data-act="link" data-id="${esc(t.id)}" aria-label="Скопіювати посилання" title="Скопіювати посилання">${icon('link')}</button></span></div></article>`).join('')}</div>` : `<div class="empty col g16"><h2 class="h2">Тестів ще немає</h2><p class="t2">Створи перший і надішли посилання людям.</p></div>`}`);
}

// ------------------------------------------------------------ results
const mid = l => { const s = l.filter(Boolean).sort((a, b) => a - b), k = s.length; return k ? k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2 : 0; };
const avg = l => { const s = l.filter(Boolean); return s.length ? (s.reduce((a, b) => a + b, 0) / s.length).toFixed(1).replace('.', ',') : '–'; };
const time = s => !s ? '–' : s < 60 ? Math.round(s) + ' с' : Math.floor(s / 60) + ' хв ' + Math.round(s % 60) + ' с';
const TONE = { yes: ['ok', 'check-circle'], part: ['warn', 'circle-half'], no: ['err', 'x-circle'] };
const doneBadge = d => { const x = DONE.find(y => y[0] === d); return x ? `<span class="badge ${TONE[d][0]}">${icon(TONE[d][1], 1)}${{ yes: 'Вийшло', part: 'Частково', no: 'Не вийшло' }[d]}</span>` : ''; };
// the first line of a note may hold the reasons the person picked
const REASONS = [...new Set([...WHY.bad, ...WHY.good])];
const parted = n => { const [first, ...rest] = String(n || '').split('\n'), l = first.split(' · '); return l.every(w => REASONS.includes(w)) ? [l, rest.join('\n')] : [[], n || '']; };
const noteHtml = n => { const [l, text] = parted(n); return (l.length ? `<span class="t2">${l.map(esc).join(' · ')}</span>` : '') + (text ? `<span class="text">${esc(text)}</span>` : ''); };
const nameOf = (a, l) => a.who || 'Людина ' + (l.indexOf(a) + 1);
async function showTest(id) {
  wait(); const r = await api({ act: 'results', id }); if (r.error) return failed(r); R = r; drawTest();
}
function drawTest() {
  const { test: t, answers: l } = R, tasks = t.items.filter(i => i.kind === 'task'), of = (i, k) => l.map(a => (a.items[i.id] || {})[k]).filter(Boolean); document.title = t.title + ' · Досліди';
  const all = tasks.flatMap(i => of(i, 'done')), whole = l.map(a => tasks.reduce((s, i) => s + ((a.items[i.id] || {}).sec || 0), 0));
  const stat = (n, v) => `<div class="card stat"><span class="t2">${n}</span><b class="num">${v}</b></div>`;
  const said = rows => rows.length ? `<ul class="said">${rows.join('')}</ul>` : '';
  // the most frequent reasons of a task, so that a repeated problem is seen at once
  const reasons = i => [['bad', 'Заважало'], ['good', 'Допомагало']].map(([m, w]) => { const c = {}; l.forEach(a => { const x = a.items[i.id]; if (x && mood(x) === m) parted(x.note)[0].forEach(t => c[t] = (c[t] || 0) + 1); }); const k = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4); return k.length ? `<p><span class="t2">${w}:</span> ${k.map(([t, n]) => `${esc(t.toLowerCase())} <b class="num">${n}</b>`).join(', ')}</p>` : ''; }).join('');
  const byQ = () => t.items.map((i, n) => {
    const head = `<div class="col g4"><p class="t2">${n + 1}. ${KIND[i.kind][0]}</p><h2 class="h3 text">${esc(i.title)}</h2>${i.right ? `<p class="t2">Правильно: ${esc(i.right)}</p>` : ''}</div>`, d = of(i, 'done');
    if (i.kind === 'task') return `<section class="card col g16">${head}${d.length ? `<div class="col g8"><div class="split" aria-hidden="true">${DONE.map(([k]) => { const c = d.filter(x => x === k).length; return c ? `<i class="${k}" style="flex:${c}"></i>` : ''; }).join('')}</div><div class="row wrap between g8"><span class="row wrap g16 num">${[['yes', 'Вийшло'], ['part', 'Частково'], ['no', 'Не вийшло']].map(([k, w]) => `<span class="badge ${TONE[k][0]}">${icon(TONE[k][1], 1)}${w} ${d.filter(x => x === k).length}</span>`).join('')}</span><span class="row wrap g16 t2 num"><span>Легкість ${avg(of(i, 'ease'))}</span><span>Час ${time(mid(of(i, 'sec')))}</span></span></div></div>` : ''}
      ${reasons(i) && `<div class="col g4">${reasons(i)}</div>`}${said(l.filter(a => (a.items[i.id] || {}).done).map(a => { const x = a.items[i.id]; return `<li><span class="col g4"><b>${esc(nameOf(a, l))}</b>${doneBadge(x.done)}</span><span class="col g4">${x.text ? `<b class="text">${esc(x.text)}</b>` : ''}${noteHtml(x.note)}<span class="t2 small num">Легкість ${x.ease} з 5, ${time(x.sec)}</span></span></li>`; }))}</section>`;
    const bars = (opts, c) => { const max = Math.max(1, ...opts.map(c)); return `<div class="col g12">${opts.map(o => `<div class="line"><span class="text">${esc(o)}</span><i><u style="width:${c(o) / max * 100}%"></u></i><b class="num">${c(o)}</b></div>`).join('')}</div>`; };
    if (i.kind === 'choice') return `<section class="card col g16">${head}${bars(i.options, o => l.filter(a => ((a.items[i.id] || {}).pick || []).includes(o)).length)}</section>`;
    if (i.kind === 'scale') return `<section class="card col g16">${head}<p><b class="h2 num">${avg(of(i, 'ease'))}</b> <span class="t2">з 5 у середньому</span></p>${bars([5, 4, 3, 2, 1], o => of(i, 'ease').filter(e => e === o).length)}</section>`;
    return `<section class="card col g16">${head}${said(l.filter(a => (a.items[i.id] || {}).text).map(a => `<li><b>${esc(nameOf(a, l))}</b><span class="text">${esc(a.items[i.id].text)}</span></li>`))}</section>`;
  }).join('') + (l.some(a => a.final) ? `<section class="card col g16"><div class="col g4"><p class="t2">Наостанок</p><h2 class="h3">${esc(t.final)}</h2></div>${said(l.filter(a => a.final).map(a => `<li><b>${esc(nameOf(a, l))}</b><span class="text">${esc(a.final)}</span></li>`))}</section>` : '');
  const byP = () => l.map(a => `<section class="card col g16"><div class="row between g16"><div class="col g4"><h2 class="h3">${esc(nameOf(a, l))}</h2><p class="t2">${when(a.at)}, ${esc((a.device || '').toLowerCase())}</p></div><button class="icon" data-act="forget" data-id="${esc(a.uid)}" aria-label="Видалити відповідь" title="Видалити відповідь">${icon('trash')}</button></div>
    ${said(t.items.map((i, n) => { const x = a.items[i.id] || { pick: [] }, v = i.kind === 'choice' ? x.pick.join(', ') : i.kind === 'scale' ? x.ease ? x.ease + ' з 5' : '' : x.text; return `<li><span class="col g4">${i.kind === 'task' ? doneBadge(x.done) + `<span class="t2 small num">Легкість ${x.ease || '–'}, ${time(x.sec)}</span>` : `<span class="t2">${KIND[i.kind][0]}</span>`}</span><span class="col g4"><span class="t2 text">${n + 1}. ${esc(i.title)}</span>${v || !x.note ? `<b class="text">${esc(v || '–')}</b>` : ''}${noteHtml(x.note)}</span></li>`; }).concat(a.final ? [`<li><span class="t2">Наостанок</span><span class="text">${esc(a.final)}</span></li>`] : []))}</section>`).join('');
  page(`<div class="col g16">${back('#/', 'Усі тести')}<div class="row between top g16 wrap"><div class="col g4 f" style="min-width:min(100%,280px)"><p class="t2">${esc(t.name)}</p><h1 class="h0">${esc(t.title)}</h1></div><div class="row g8 acts"><a class="icon" href="?t=${encodeURIComponent(t.id)}&try=1" target="_blank" aria-label="Переглянути як учасник" title="Переглянути як учасник">${icon('eye')}</a><a class="icon" href="#/edit/${esc(t.id)}" aria-label="Редагувати" title="Редагувати">${icon('pencil-simple')}</a><button class="btn primary grow" data-act="link" data-id="${esc(t.id)}">${icon('link')}Скопіювати посилання</button></div></div><div class="row wrap g8 between">${stateOf(t)}<span class="row wrap"><button class="btn ghost" data-act="close">${icon('lock-simple')}${t.closed ? 'Відкрити знову' : 'Закрити тест'}</button>${btn('ghost', 'Зробити копію', 'twin', '', 'copy')}</span></div></div>${local()}
    ${t.items.some(i => i.kind === 'task') && !web(t.link) ? `<div class="note"><span class="warn">${icon('warning-circle')}</span><p class="f">Немає посилання на проєкт. Додай його, щоб люди могли виконати завдання.</p><a class="btn secondary" href="#/edit/${esc(t.id)}">Додати</a></div>` : ''}
    ${l.length ? `<div class="stats">${stat('Відповідей', l.length)}${tasks.length ? stat('Вийшло', all.length ? Math.round(all.filter(d => d === 'yes').length / all.length * 100) + '%' : '–') + stat('Легкість', avg(tasks.flatMap(i => of(i, 'ease')))) + stat('Час на всі завдання', time(mid(whole))) : stat('Остання', day(l[l.length - 1].at))}</div>
    <div class="row between g8 wrap"><div class="switch" role="tablist">${[['q', 'За питаннями'], ['p', 'За людьми']].map(([k, n]) => `<button role="tab" aria-selected="${view === k}" data-act="view" data-id="${k}">${n}</button>`).join('')}</div>${btn('secondary', 'Завантажити CSV', 'csv', '', 'download-simple')}</div><div class="col g16">${view === 'q' ? byQ() : byP()}</div>` : `<div class="empty col g16"><h2 class="h2">Відповідей ще немає</h2><p class="t2">Надішли посилання людям. Для початку вистачить п’яти.</p></div>`}`);
}

// ------------------------------------------------------------ editor
async function showEdit(id) {
  wait(); const r = await api({ act: 'results', id }); if (r.error) return failed(r);
  D = { t: JSON.parse(JSON.stringify(r.test)), n: r.answers.length, was: JSON.stringify(r.test) }; drawEdit();
}
const showNew = () => page(`<div class="col g16">${back('#/', 'Усі тести')}<h1 class="h0">Новий тест</h1></div><div class="opts">${STARTERS.map(([n, d], i) => `<button class="opt" style="padding:20px 24px;border-radius:16px" data-act="start" data-id="${i}"><span class="col g4 f"><span class="h3">${n}</span><span class="t2" style="font-weight:500">${d}</span></span><span class="t2">${icon('arrow-right')}</span></button>`).join('')}</div>`, 1);
const field = (k, name, v, o = {}) => `<label class="field"><span>${name}${o.opt ? ' <i>Необов’язково</i>' : ''}</span>${o.area ? `<textarea class="input" data-ed="${k}" maxlength="${o.max || 600}" placeholder="${esc(o.ph || '')}" ${o.area === 1 ? 'style="min-height:72px"' : ''}>${esc(v)}</textarea>` : `<input class="input" data-ed="${k}" maxlength="${o.max || 100}" value="${esc(v)}" placeholder="${esc(o.ph || '')}" ${o.type || ''}>`}</label>`;
const check = (k, on, text) => `<button class="opt many" role="checkbox" aria-checked="${!!on}" data-act="flip" data-id="${k}"><i>${icon('check')}</i>${text}</button>`;
function drawEdit() {
  const { t, n } = D; document.title = (t.title || 'Новий тест') + ' · Досліди';
  page(`<div class="col g16">${back(D.isNew ? '#/new' : '#/test/' + esc(t.id), D.isNew ? 'Назад' : 'До результатів')}<h1 class="h0">${D.isNew ? 'Новий тест' : 'Редагування'}</h1></div>
    ${n ? `<div class="note"><span class="t2">${icon('warning-circle')}</span><p class="f">У тесті вже ${many(n, 'відповідь', 'відповіді', 'відповідей')}. Якщо міняти питання посеред тесту, відповіді буде важко порівняти. Краще зробити копію.</p>${btn('secondary', 'Зробити копію', 'twin')}</div>` : ''}
    <section class="card col g24">${field('name', 'Проєкт', t.name, { ph: 'Наприклад, Wink', max: 60 })}${field('title', 'Назва тесту', t.title, { max: 120 })}${field('link', 'Посилання на проєкт або прототип', t.link, { opt: 1, ph: 'https://', max: 500, type: 'inputmode="url"' })}${field('intro', 'Вступ для людей', t.intro, { area: 2, max: 1000 })}</section>
    <div class="col g16">${t.items.map((i, k) => `<section class="card col g16" data-item="${k}"><div class="row between g8"><p class="row g8 t2">${icon(KIND[i.kind][1])}${k + 1}. ${KIND[i.kind][0]}</p><span class="row"><button class="icon" data-act="up" data-id="${k}" aria-label="Вище" title="Вище" ${k ? '' : 'disabled'}>${icon('caret-up')}</button><button class="icon" data-act="down" data-id="${k}" aria-label="Нижче" title="Нижче" ${k < t.items.length - 1 ? '' : 'disabled'}>${icon('caret-down')}</button><button class="icon" data-act="cut" data-id="${k}" aria-label="Прибрати" title="Прибрати">${icon('trash')}</button></span></div>
      ${field('title', i.kind === 'task' ? 'Що зробити' : 'Питання', i.title, { area: 1, max: 300, ph: i.kind === 'task' ? 'Наприклад: знайдіть, скільки коштує доставка' : '' })}
      ${i.kind === 'task' ? check('asks:' + k, asks(i), 'Людина має написати, що знайшла') + field('right', 'Правильна відповідь, її бачиш лише ти', i.right || '', { opt: 1, max: 200 }) : i.kind === 'choice' ? field('options', 'Варіанти, кожен з нового рядка', (i.options || []).join('\n'), { area: 2, max: 1000 }) + check('multi:' + k, i.multi, 'Можна вибрати кілька') : i.kind === 'scale' ? `<div class="trio" style="grid-template-columns:1fr 1fr">${field('low', 'Що означає 1', i.low || '', { ph: 'Зовсім ні', max: 40 })}${field('high', 'Що означає 5', i.high || '', { ph: 'Дуже', max: 40 })}</div>` : ''}</section>`).join('')}
      ${t.items.length < 20 ? `<div class="kinds">${Object.entries(KIND).map(([k, [w]]) => btn('secondary', w, 'add', k, 'plus-circle')).join('')}</div>` : ''}</div>
    <section class="card col g24">${field('final', 'Питання наостанок', t.final, { opt: 1, max: 200 })}${check('askName', t.askName, 'Запитати ім’я на початку')}</section>
    <div class="row between g8 wrap"><span>${D.isNew ? '' : btn('ghost', 'Видалити тест', 'drop', '', 'trash')}</span>${btn('primary big', D.isNew ? 'Створити тест' : 'Зберегти', 'save')}</div>`, 1);
}
function typeEdit(el) {
  const k = el.dataset.ed, box = el.closest('[data-item]'), o = box ? D.t.items[+box.dataset.item] : D.t; el.classList.remove('bad');
  o[k] = k === 'options' ? [...new Set(el.value.split('\n').map(s => s.trim()).filter(Boolean))].slice(0, 12) : el.value;
}
const dirty = () => D && JSON.stringify(D.t) !== D.was;
async function save() {
  const t = D.t, bad = []; for (const k of ['name', 'title', 'link', 'intro', 'final']) t[k] = (t[k] || '').trim();
  const miss = (sel, why) => { const el = $(sel); if (el) el.classList.add('bad'); bad.push([el, why]); };
  if (!t.name) miss('[data-ed=name]', 'Впиши назву проєкту'); if (!t.title) miss('main > .card [data-ed=title]', 'Впиши назву тесту'); if (t.link && !web(t.link)) miss('[data-ed=link]', 'Посилання не схоже на адресу сайту');
  t.items.forEach((i, k) => { i.title = i.title.trim(); if (!i.title) miss(`[data-item="${k}"] [data-ed=title]`, 'Заповни питання або прибери зайве'); if (i.kind === 'choice' && i.options.length < 2) miss(`[data-item="${k}"] [data-ed=options]`, 'Для вибору потрібно хоча б два варіанти'); });
  if (!t.items.length) bad.push([null, 'Додай хоча б одне завдання або питання']);
  if (bad.length) { toast(bad[0][1], 1); if (bad[0][0]) bad[0][0].focus(); return; }
  if (t.link) t.link = web(t.link); if (D.isNew) { t.id = newId(t.name); t.at = new Date().toISOString(); }
  const b = $('[data-act=save]'); b.disabled = true; b.textContent = 'Зберігаємо…'; const r = await api({ act: 'save', test: t });
  if (r.error) { b.disabled = false; b.textContent = 'Зберегти'; if (D.isNew) t.id = ''; return toast(errText(r), 1); }
  D = null; toast('Тест збережено'); go('#/test/' + t.id);
}

// ------------------------------------------------------------ connection to the Google sheet
let key = keep.get('key', '');
function showConnect() {
  document.title = 'Підключення · Досліди'; if (!key) { key = conn ? conn.key : letters(28); keep.set('key', key); }
  const step = (n, h, b = '') => `<li><b class="num">${n}</b><div class="col g12"><h2 class="h3">${h}</h2>${b}</div></li>`;
  page(`<div class="col g16">${back('#/', 'Усі тести')}<h1 class="h0">Google Таблиця</h1><p class="lead t2">Відповіді приходитимуть у твою таблицю безкоштовно. Налаштувати треба один раз для всіх тестів.</p></div>
    ${conn ? `<section class="card col g16"><p class="badge ok">${icon('check-circle', 1)}Підключено</p><p class="t2">Щоб бачити результати на іншому пристрої, відкрий там цю сторінку і встав адресу та ключ.</p><div class="row wrap g8">${btn('secondary', 'Скопіювати адресу', 'cp-url', '', 'copy')}${btn('secondary', 'Скопіювати ключ', 'cp-key', '', 'copy')}${btn('ghost', 'Відключити', 'cut-off')}</div></section>` : `
    <section class="card"><ol class="steps" style="gap:32px">
      ${step(1, 'Створи порожню таблицю', `<p class="t2">Краще зі звичайного акаунта Gmail. Навчальні й робочі акаунти часто забороняють відповіді від сторонніх людей.</p><div><a class="btn secondary" href="https://sheets.new" target="_blank" rel="noopener">${icon('arrow-square-out')}Створити таблицю</a></div>`)}
      ${step(2, 'Відкрий «Розширення», потім Apps Script', '<p class="t2">Видали там увесь текст і встав цей. Потім збережи: Ctrl + S.</p><pre class="code" tabindex="0">' + esc(serverCode(key)) + '</pre><div>' + btn('primary', 'Скопіювати скрипт', 'cp-code', '', 'copy') + '</div>')}
      ${step(3, 'Опублікуй скрипт', '<ul class="col g4 t2"><li>Натисни Deploy, потім New deployment.</li><li>Тип: Web app.</li><li>Execute as: Me. Who has access: Anyone.</li><li>Натисни Deploy і дозволь доступ до таблиці.</li></ul><p class="t2">Google попередить, що застосунок не перевірено, бо це твій власний скрипт. Він працює лише з цією таблицею. Натисни Advanced, потім Go to… внизу.</p>')}
      ${step(4, 'Встав адресу Web app', `<form class="col g16" data-form="connect"><label class="field"><span>Адреса</span><input class="input" name="url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></label><details class="more"><summary>Скрипт уже налаштовано на іншому пристрої</summary><label class="field"><span>Ключ сайту <i>Рядок const KEY у скрипті, без лапок</i></span><input class="input" name="key" value="${esc(key)}" autocomplete="off" spellcheck="false"></label></details><div><button class="btn primary">Перевірити й підключити</button></div></form>`)}
    </ol></section>`}`, 1);
}
async function connect(form) {
  const url = form.url.value.trim(), k = form.key.value.trim(), b = $('button', form);
  if (!GOOGLE.test(url)) { form.url.classList.add('bad'); form.url.focus(); return toast(/\/dev$/.test(url) ? 'Це тестова адреса. Потрібна та, що закінчується на /exec' : 'Адреса має починатися з script.google.com і закінчуватися на /exec', 1); }
  if (/^AKfy/.test(k)) { $('details', form).open = true; form.key.classList.add('bad'); return toast('Це код із Google, а потрібен ключ із рядка const KEY у скрипті', 1); }
  b.disabled = true; b.textContent = 'Перевіряємо…'; const r = await post(url, { act: 'list', key: k });
  if (r.error) { b.disabled = false; b.textContent = 'Перевірити й підключити'; if (r.error === 'key') $('details', form).open = true; return toast(r.error === 'net' ? 'Скрипт не відповів. Перевір, чи вибрано Anyone у Who has access' : errText(r), 1); }
  // tests made in this browser move to the sheet; the first example goes only into an empty one
  const there = r.tests.map(t => t.id); conn = { url, key: k }; let lost = 0;
  for (const t of localDb.tests()) {
    if (there.includes(t.id) || JSON.stringify(t) === JSON.stringify(SEED) && there.length) continue;
    const s = await api({ act: 'save', test: t }), l = localDb.answers(t.id), a = s.error ? s : l.length ? await api({ act: 'import', id: t.id, answers: l }) : {}; if (a.error) lost++;
  }
  key = k; keep.set('key', k); keep.set('conn', conn); toast(lost ? 'Підключено, але не всі тести перенеслися' : 'Таблицю підключено', lost); go('#/');
}

// ------------------------------------------------------------ what the buttons do
const sure = (title, text, yes, act) => { $('#ask').innerHTML = `<div class="col g24"><div class="col g8"><h2 class="h2">${title}</h2><p class="t2">${text}</p></div><div class="row g8" style="justify-content:flex-end">${btn('ghost', 'Скасувати', 'no')}${btn('primary', yes, 'yes')}</div></div>`; $('#ask').onact = act; $('#ask').showModal(); };
const DO_DESK = {
  reload: () => route(), no: () => $('#ask').close(), yes: () => { $('#ask').close(); $('#ask').onact(); },
  link(id) { const t = L.find(x => x.id === id) || R && R.test; copy(linkTo(t.id === id ? t : { id }), conn ? 'Посилання скопійовано' : 'Скопійовано, але без таблиці воно працює лише тут'); },
  view(id) { view = id; drawTest(); },
  async close() { const t = { ...R.test, closed: !R.test.closed }, r = await api({ act: 'save', test: t }); if (r.error) return toast(errText(r), 1); R.test = t; drawTest(); toast(t.closed ? 'Тест закрито, нові відповіді не приймаються' : 'Тест знову відкрито'); },
  twin() { const t = JSON.parse(JSON.stringify(D ? D.t : R.test)); D = { t: { ...t, id: '', closed: false, title: t.title + ', копія' }, n: 0, was: '', isNew: true }; if (location.hash === '#/edit') drawEdit(); else location.hash = '#/edit'; scrollTo(0, 0); },
  forget(uid) { sure('Видалити цю відповідь?', 'Вона зникне і з таблиці. Повернути її не можна.', 'Видалити', async () => { const r = await api({ act: 'forget', id: R.test.id, uid }); if (r.error) return toast(errText(r), 1); R.answers = R.answers.filter(a => a.uid !== uid); drawTest(); toast('Відповідь видалено'); }); },
  csv() { const q = v => { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + sheetRows(R.test, R.answers).map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = R.test.id + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
  start(i) { const s = STARTERS[i][2]; D = { t: { id: '', name: '', link: '', closed: false, askName: false, title: s.title, intro: s.intro, final: s.final, items: s.items.map(x => newItem(...x)) }, n: 0, was: '', isNew: true }; D.was = JSON.stringify(D.t); location.hash = '#/edit'; },
  add(kind) { D.t.items.push(newItem(kind)); drawEdit(); $(`[data-item="${D.t.items.length - 1}"] textarea`).focus(); },
  cut(k) { const gone = D.t.items.splice(k, 1)[0]; drawEdit(); if (gone.title) toast('Прибрано. Зміни діятимуть після збереження'); },
  up: k => swap(+k, +k - 1), down: k => swap(+k, +k + 1),
  flip(k) { const m = k.split(':'); if (m[0] === 'asks') { const i = D.t.items[m[1]]; i.asks = !asks(i); } else if (m[1]) D.t.items[m[1]].multi = !D.t.items[m[1]].multi; else D.t[k] = !D.t[k]; drawEdit(); },
  save, drop() { const { t, n } = D; sure('Видалити тест?', (n ? `Разом із ним зникнуть ${many(n, 'відповідь', 'відповіді', 'відповідей')}, також із таблиці. ` : '') + 'Повернути його не можна.', 'Видалити', async () => { const r = await api({ act: 'drop', id: t.id }); if (r.error) return toast(errText(r), 1); D = null; toast('Тест видалено'); go('#/'); }); },
  'cp-code': () => copy(serverCode(key), 'Скрипт скопійовано'), 'cp-url': () => copy(conn.url, 'Адресу скопійовано'), 'cp-key': () => copy(conn.key, 'Ключ скопійовано'),
  'cut-off': () => sure('Відключити таблицю?', 'Тести й відповіді залишаться в ній. Щоб повернути їх сюди, встав ту саму адресу і ключ.', 'Відключити', () => { conn = null; keep.drop('conn'); toast('Таблицю відключено'); showConnect(); })
};
const swap = (a, b) => { const l = D.t.items; [l[a], l[b]] = [l[b], l[a]]; drawEdit(); };

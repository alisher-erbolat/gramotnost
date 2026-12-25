// Логика без интерфейса: разбор заданий, повторение, серия дней.
const Core = (() => {
  const GAPS = [1, 3, 7], SIZE = 12, DONE = 3;
  const today = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const BORN = today(new Date(2026, 11, 24));
  const bank = topics => {
    const m = new Map();
    topics.forEach(t => t.q.forEach((q, i) => m.set(t.k + '-' + (i + 1), { ...q, id: t.k + '-' + (i + 1), k: t.k })));
    return m;
  };
  const fresh = () => ({ v: 1, items: {}, streak: 0, last: null, cur: null, day: null, log: {} });
  const load = (raw, b) => {
    const st = fresh();
    let d; try { d = JSON.parse(raw); } catch { return st; }
    if (!d || typeof d !== 'object' || d.v !== 1) return st;
    const int = x => Number.isInteger(x) && x >= 0;
    for (const [id, x] of Object.entries(d.items || {}))
      if (b.has(id) && x && int(x.n) && int(x.e) && int(x.s) && x.s <= DONE && (x.s === DONE || int(x.due)))
        st.items[id] = { n: x.n, e: x.e, s: x.s, due: x.s === DONE ? null : x.due };
    if (int(d.streak) && int(d.last)) { st.streak = d.streak; st.last = d.last; }
    for (const [k, x] of Object.entries(d.log || {}))
      if (/^\d+$/.test(k) && Array.isArray(x) && int(x[0]) && int(x[1])) st.log[k] = [x[0], x[1]];
    // Первая версия не вела журнал по дням, но считала ответы. Недостающие относим ко дню создания сайта.
    const sum = f => Object.values(st.items).reduce((x, i) => x + f(i), 0), logged = k => Object.values(st.log).reduce((x, l) => x + l[k], 0);
    const bad = Math.max(0, sum(i => i.e) - logged(1)), ok = Math.max(0, sum(i => i.n - i.e) - logged(0));
    if (ok + bad) { const x = st.log[BORN] || [0, 0]; st.log[BORN] = [x[0] + ok, x[1] + bad]; }
    if (d.day && int(d.day.i) && int(d.day.d)) st.day = { i: d.day.i, d: d.day.d };
    const c = d.cur;
    if (c && Array.isArray(c.ids) && c.ids.length && c.ids.every(i => b.has(i)) && int(c.i) && c.i <= c.ids.length && Array.isArray(c.miss))
      st.cur = { ids: c.ids, i: c.i, miss: c.miss.filter(i => b.has(i)), name: String(c.name || 'Занятие') };
    return st;
  };
  // Код для переноса прогресса на другое устройство. Незаконченное занятие не переносим.
  const PRE = 'GRAM1.';
  const pack = st => PRE + btoa(JSON.stringify({ ...st, cur: null }));
  const unpack = (text, b) => {
    const t = String(text).replace(/\s+/g, '');
    if (!t.startsWith(PRE)) return null;
    let raw, d; try { raw = atob(t.slice(PRE.length)); d = JSON.parse(raw); } catch { return null; }
    return d && d.v === 1 && d.items && typeof d.items === 'object' ? load(raw, b) : null;
  };
  // Ошибка: завтра. Верно в срок: +3 дня, +7 дней, выучено. Верно раньше срока ничего не меняет.
  const grade = (st, id, ok, day) => {
    const x = st.items[id] || (st.items[id] = { n: 0, e: 0, s: null, due: null });
    x.n++;
    (st.log[day] || (st.log[day] = [0, 0]))[ok ? 0 : 1]++;
    if (!ok) { x.e++; x.s = 0; x.due = day + GAPS[0]; }
    else if (x.s === null) { x.s = DONE; x.due = null; }
    else if (x.s < DONE && day >= x.due) { x.s++; x.due = x.s === DONE ? null : day + GAPS[x.s]; }
  };
  // Тема дня: каждый новый день, когда сайт открыт, даёт следующую тему. Пропущенные дни тем не съедают.
  const open = (st, day) => {
    if (st.day && day <= st.day.d) return false;
    st.day = { i: st.day ? st.day.i + 1 : 0, d: day }; return true;
  };
  // Ответы по дням, от старого к сегодняшнему. Дни без занятий остаются нулями.
  const history = (st, day, len) => Array.from({ length: len }, (_, i) => { const d = day - len + 1 + i, [ok, bad] = st.log[d] || [0, 0]; return { d, ok, bad, all: ok + bad }; });
  const due = (st, day) => Object.keys(st.items).filter(i => st.items[i].s < DONE && st.items[i].due <= day)
    .sort((a, b) => st.items[a].due - st.items[b].due);
  const daily = (st, topics, day) => {
    const ids = due(st, day).slice(0, SIZE), max = Math.max(...topics.map(t => t.q.length));
    for (let i = 1; i <= max; i++) for (const t of topics) {
      const id = t.k + '-' + i;
      if (ids.length < SIZE && i <= t.q.length && !st.items[id]) ids.push(id);
    }
    return ids;
  };
  const finish = (st, day) => {
    if (st.last === day) return;
    st.streak = st.last === day - 1 ? st.streak + 1 : 1; st.last = day;
  };
  const streak = (st, day) => st.last !== null && st.last >= day - 1 ? st.streak : 0;
  const stats = (st, t) => {
    let n = 0, e = 0, done = 0;
    t.q.forEach((_, i) => { const x = st.items[t.k + '-' + (i + 1)]; if (x) { n += x.n; e += x.e; if (x.s === DONE) done++; } });
    return { n, e, done, total: t.q.length };
  };
  const weak = (st, topics) => topics.map(t => ({ t, ...stats(st, t) })).filter(x => x.e).sort((a, b) => b.e / b.n - a.e / a.n || b.e - a.e).slice(0, 3);
  const commas = q => { const w = q.split(' '); return { words: w.map(x => x.replace(/,$/, '')), gaps: w.flatMap((x, i) => x.endsWith(',') ? [i] : []) }; };
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const errs = q => { const [, pre, bad, good, post] = q.match(/^(.*)\[(.+)\|(.+)\](.*)$/);
    const words = (pre + '\u0001' + post).split(' '), at = words.findIndex(w => w.includes('\u0001'));
    words[at] = words[at].replace('\u0001', bad); return { words, at, bad, good }; };
  const stress = q => ({ word: q.replace("'", ''), at: q.indexOf("'") });
  const right = q => q.t === 'pick' ? q.q.replace(/_+/, q.o[0]) : q.t === 'commas' ? q.q
    : q.t === 'err' ? q.q.replace(/\[.+\|(.+)\]/, '$1') : stress(q.q).word.replace(/./g, (c, i) => i === stress(q.q).at ? c + '\u0301' : c);
  return { today, bank, fresh, load, pack, unpack, history, open, grade, due, daily, finish, streak, stats, weak, commas, same, errs, stress, right, SIZE };
})();
if (typeof module !== 'undefined') module.exports = Core;

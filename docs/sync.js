// Автосохранение в секретный gist. Ключ и состояние связи лежат отдельно от прогресса и в код переноса не попадают.
const Sync = ({ store, fetch, bank, get, apply, status, api = 'https://api.github.com' }) => {
  const FILE = 'gramotnost-progress.json';
  const read = () => { try { const m = JSON.parse(store.getItem('gramotnost-sync')); return m && m.token ? m : null; } catch { return null; } };
  const write = m => m ? store.setItem('gramotnost-sync', JSON.stringify(m)) : store.removeItem('gramotnost-sync');
  const fail = kind => Object.assign(new Error(kind), { kind });
  const call = async (token, method, path, body) => {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    let r, text;
    try {
      r = await fetch(api + path, { method, cache: 'no-store', signal: ctl.signal, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
      text = await r.text();
    } catch { throw fail('net'); } finally { clearTimeout(t); }
    if (r.ok) try { return JSON.parse(text); } catch { throw fail('net'); }
    throw fail(r.status === 401 ? 'key' : r.status === 404 ? 'none' : r.status === 403 && r.headers.get('x-ratelimit-remaining') !== '0' && !/rate limit/i.test(text) ? 'right' : 'net');
  };
  const files = text => ({ files: { [FILE]: { content: text } } });
  const parse = text => { let d; try { d = JSON.parse(text); } catch { throw fail('bad'); } if (!d || d.v !== 1 || !d.items) throw fail('bad'); return { st: Core.load(text, bank), w: d.w && typeof d.w === 'object' ? d.w : {} }; };
  // w: номер последней дошедшей записи каждого устройства.
  const full = (data, w) => data.slice(0, -1) + ',"w":' + JSON.stringify(w) + '}';
  const locate = async token => {
    const found = [];
    for (let p = 1; p < 31; p++) { const l = await call(token, 'GET', '/gists?per_page=100&page=' + p); found.push(...l.filter(g => g.files && g.files[FILE])); if (l.length < 100) break; }
    return found.sort((a, b) => a.created_at < b.created_at ? -1 : 1)[0]?.id || null;
  };
  const create = async (token, text) => {
    try { return (await call(token, 'POST', '/gists', { description: 'Прогресс тренажёра грамотности', public: false, ...files(text) })).id; }
    catch (e) { throw e.kind === 'none' ? fail('right') : e; }
  };
  const round = async () => {
    let m = read(); if (!m) return;
    const mine = () => { const x = read(); return x && x.token === m.token; };
    const sent = Core.load(Core.data(get()), bank);
    if (!m.id) m.id = await locate(m.token);
    // Новый ключ взамен старого для той же заметки: помним, что уже сведено.
    if (m.prev && m.prev.id && m.prev.id === m.id) { const { dev, seq, base, pend, at } = m.prev; Object.assign(m, { dev, seq, base, pend, at }); }
    delete m.prev;
    let text = null;
    if (m.id) try { const f = (await call(m.token, 'GET', '/gists/' + m.id)).files[FILE]; if (f) text = f.content; }
      catch (e) { if (e.kind !== 'none') throw e; m.id = null; m.base = null; m.pend = null; }
    let out = Core.data(sent), was = null, w = {};
    if (text !== null) {
      const r = parse(text), base = m.pend && r.w[m.dev] === m.seq ? m.pend : m.base;
      w = r.w; was = Core.data(r.st);
      out = Core.data(Core.merge(sent, r.st, base ? Core.load(base, bank) : null));
    }
    if (!mine()) return;
    if (out !== was) {
      // Ответ сервера может потеряться. Тогда по номеру записи поймём, что она дошла, и не прибавим ответы второй раз.
      if (m.pend && w[m.dev] === m.seq) m.base = m.pend;
      m.pend = Core.data(sent); m.seq = (m.seq || 0) + 1; write(m);
      const body = full(out, { ...w, [m.dev]: m.seq });
      if (m.id) await call(m.token, 'PATCH', '/gists/' + m.id, files(body)); else m.id = await create(m.token, body);
    }
    if (!mine()) return;
    apply(Core.merge(get(), Core.load(out, bank), sent));
    write({ token: m.token, dev: m.dev, seq: m.seq, id: m.id, base: out, pend: null, at: Date.now() });
  };
  let busy = null, again = false, timer;
  const lock = f => globalThis.navigator?.locks ? navigator.locks.request('gramotnost-sync', { signal: AbortSignal.timeout(20000) }, f) : f();
  const now = () => {
    clearTimeout(timer);
    if (!read()) return Promise.resolve(null);
    if (busy) { again = true; return busy; }
    status('busy');
    return busy = lock(round).then(() => null, e => e.kind || 'net').then(k => {
      busy = null;
      if (again) { again = false; return now(); }
      status(k || (read() ? 'ok' : 'off')); return k;
    });
  };
  return {
    now, info: read,
    soon: () => { if (read()) { clearTimeout(timer); timer = setTimeout(now, 3000); } },
    connect: async token => { const { prev: _, ...old } = read() || {}, prev = old.token ? old : null; write({ prev, token, dev: Math.random().toString(36).slice(2, 10), seq: 0, id: null, base: null, pend: null, at: null }); const k = await now(); if (k && k !== 'net') { write(prev); status(prev ? k : 'off'); } return k; },
    off: () => { clearTimeout(timer); write(null); status('off'); }
  };
};
if (typeof module !== 'undefined') module.exports = Sync;

/* Regression: RLS-hidden rows must NEVER delete the device copy.
 * node source/e2e/cloud_unseen_keep_test.mjs
 *
 * Incident 2026-09-11 (۱۴۰۵/۰۹/۱۱): with supabase/ga_store_lockdown.sql the rows
 * ga_players / ga_avatars / ga_subscriptions are invisible to anon (count = 0) and to
 * authenticated users without ga_is_member(). cloud.js used to treat "missing from the
 * server listing" as "deleted" and removed the local copy — wipes happen every pull.
 *
 * All data, storage, timers and HTTP are mocked. NEVER contacts Supabase.
 */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source = fs.readFileSync(new URL('../js/cloud.js', import.meta.url), 'utf8');
const KEY = 'test-publishable-0123456789-abcdefghijkl';
const CFG = JSON.stringify({ url: 'https://fake.supabase.co', key: KEY, on: true });
const json = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body), json: async () => body });

let passed = 0;
async function test(name, fn) { await fn(); passed++; console.log('PASS ' + name); }

function server(visibleRows) {
  return {
    rows: new Map(visibleRows.map(r => [r.k, r])), calls: [],
    async fetch(url, init) {
      const u = new URL(url);
      assert.equal(u.origin, 'https://fake.supabase.co', 'no real network in tests');
      this.calls.push({ method: init.method, path: u.pathname });
      if (u.pathname === '/rest/v1/ga_store') {
        assert.equal(init.method, 'GET');
        /* the query always uses limit=500 */
        return json([...this.rows.values()]);
      }
      assert.equal(u.pathname, '/functions/v1/ga-sync');
      const body = JSON.parse(init.body);
      body.rows.forEach(row => this.rows.set(row.k, row));
      return json({ ok: true, put: body.rows.length, del: 0 });
    },
  };
}

async function device(api, seed = {}) {
  const values = new Map(Object.entries({ ga_cloud_cfg: CFG, ...seed }));
  const proto = {
    getItem(k) { return values.has(k) ? values.get(k) : null; },
    setItem(k, v) { values.set(k, String(v)); },
    removeItem(k) { values.delete(k); },
    key(n) { return [...values.keys()][n]; },
  };
  Object.defineProperty(proto, 'length', { get() { return values.size; } });
  const storage = Object.create(proto), handlers = {}, timers = new Map();
  let tid = 0;
  const element = () => ({ style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, appendChild() {}, addEventListener() {}, textContent: '', innerHTML: '', disabled: false });
  const elements = new Map();
  const document = {
    readyState: 'complete', visibilityState: 'visible', body: element(), createElement: element,
    getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
    addEventListener() {},
  };
  const sandbox = {
    console, document, navigator: { onLine: true }, location: { reload() {} },
    TextEncoder, AbortController, URL,
    setTimeout(fn) { const id = ++tid; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval() {}, clearInterval() {},
    fetch: (url, init) => api.fetch(url, init),
    window: { localStorage: storage, addEventListener(k, fn) { handlers[k] = fn; }, dispatchEvent() {} },
    localStorage: storage,
    CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d; } },
  };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'cloud.js' });
  return { GA: sandbox.window.GA_CLOUD, storage, values };
}
const set = (d, k, v) => d.storage.setItem(k, JSON.stringify(v));
const get = (d, k) => { const s = d.storage.getItem(k); return s === null ? null : JSON.parse(s); };

const PLAYERS = { 1: { name: 'بابک', photo: 'data:image/jpeg;base64,AAA' }, 2: { name: 'مهشید', photo: 'data:image/jpeg;base64,BBB' } };
const AVATARS = { p1: { v6: 1, sel: { hat: 'ht_ti' } } };

/* ── 1) the incident: server returns 15 public keys, device holds ga_players + ga_avatars ── */
await test('RLS-hidden ga_players survives a full pull (was deleted before the fix)', async () => {
  const api = server([
    { k: 'ga_tournaments', v: [1, 2], updated_at: '2026-11-29T10:40:02.075+00:00' },
    { k: 'ga_results', v: {}, updated_at: '2026-12-02T06:28:22.000+00:00' },
  ]);
  const d = await device(api, {
    ga_players: JSON.stringify(PLAYERS),
    ga_avatars: JSON.stringify(AVATARS),
    /* the device was synced before → these stamps exist, which is what triggered the wipe */
    ga_cloud_ts: JSON.stringify({
      ga_players: '2026-11-24T07:14:30.308+00:00',
      ga_avatars: '2026-10-07T14:58:42.145+00:00',
    }),
  });
  await d.GA.pull();

  assert.deepEqual(JSON.parse(d.values.get('ga_players')), PLAYERS, 'ga_players must stay on the device');
  assert.deepEqual(JSON.parse(d.values.get('ga_avatars')), AVATARS, 'ga_avatars must stay on the device');
});

await test('hidden keys are recorded in ga_cloud_unseen for diagnosis', async () => {
  const api = server([{ k: 'ga_results', v: {}, updated_at: '2026-12-02T06:28:22.000+00:00' }]);
  const d = await device(api, {
    ga_players: JSON.stringify(PLAYERS),
    ga_cloud_ts: JSON.stringify({ ga_players: '2026-11-24T07:14:30.308+00:00' }),
  });
  await d.GA.pull();
  const unseen = get(d, 'ga_cloud_unseen') || {};
  assert.ok(unseen.ga_players, 'ga_players reported as unseen');
  assert.equal(unseen.ga_players.hasLocal, true, 'and it says the device still has data');
});

await test('ga_cloud_unseen is not itself uploaded to the cloud', async () => {
  const api = server([{ k: 'ga_results', v: {}, updated_at: '2026-12-02T06:28:22.000+00:00' }]);
  const d = await device(api, {
    ga_players: JSON.stringify(PLAYERS),
    ga_cloud_ts: JSON.stringify({ ga_players: '2026-11-24T07:14:30.308+00:00' }),
  });
  await d.GA.pull();
  set(d, 'ga_cloud_unseen', { ga_players: { at: 'x', hasLocal: true } });
  await d.GA.push('manual');
  const sent = api.calls.filter(c => c.path === '/functions/v1/ga-sync');
  assert.equal(sent.length, 0, 'nothing to upload');
});

/* ── 2) a key that really was deleted on the server (tombstone) is still removed ── */
await test('a real tombstone (__del) still removes the local copy', async () => {
  const api = server([{ k: 'ga_probe', v: { __del: true }, updated_at: '2026-12-02T06:28:22.000+00:00' }]);
  const d = await device(api, { ga_probe: JSON.stringify({ a: 1 }) });
  await d.GA.pull();
  assert.equal(d.values.get('ga_probe'), undefined, 'tombstoned key removed');
});

/* ── 3) keys the server does return are still applied normally ── */
await test('visible keys still apply (no regression)', async () => {
  const api = server([{ k: 'ga_results', v: { t1: { a: 1 } }, updated_at: '2026-12-02T06:28:22.000+00:00' }]);
  const d = await device(api, { ga_results: JSON.stringify({}) });
  await d.GA.pull();
  assert.deepEqual(get(d, 'ga_results'), { t1: { a: 1 } });
});

console.log(`\n${passed} passed`);

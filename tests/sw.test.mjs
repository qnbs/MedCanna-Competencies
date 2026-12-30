// Regression tests for public/sw.js using only Node built-ins (node --test).
// A minimal fake ServiceWorker global + CacheStorage is used; no network, no real data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SW_SOURCE = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://qnbs.github.io';
const HTML = { headers: { 'Content-Type': 'text/html' } };
const BASE = ORIGIN + '/MedCanna-Competencies/';

function makeCacheStorage(initial = {}) {
  const store = new Map();
  const norm = (r) => (typeof r === 'string' ? r : r.url);
  const mk = () => ({
    entries: new Map(),
    async addAll(urls) {
      for (const u of urls)
        this.entries.set(new URL(u, ORIGIN).href, new Response('precached ' + u));
    },
    async put(req, res) {
      this.entries.set(new URL(norm(req), ORIGIN).href, res);
    },
    async match(req) {
      const r = this.entries.get(new URL(norm(req), ORIGIN).href);
      return r ? r.clone() : undefined;
    },
  });
  for (const [name, urls] of Object.entries(initial)) {
    const c = mk();
    for (const u of urls) c.entries.set(u, new Response('seed'));
    store.set(name, c);
  }
  return {
    store,
    async open(name) {
      if (!store.has(name)) store.set(name, mk());
      return store.get(name);
    },
    async keys() {
      return [...store.keys()];
    },
    async delete(name) {
      return store.delete(name);
    },
    // Deliberately present: the SW must NOT use it to look across caches.
    async match() {
      throw new Error('caches.match() across all caches must not be used');
    },
  };
}

function boot({ caches, fetchImpl }) {
  const handlers = {};
  const self = {
    location: new URL(BASE + 'sw.js'),
    addEventListener: (t, fn) => (handlers[t] = fn),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  // Real same-origin fetches yield type "basic"; Node's Response defaults to "default".
  const fetchBasic = async (...args) => {
    const res = await fetchImpl(...args);
    Object.defineProperty(res, 'type', { value: 'basic' });
    return res;
  };
  const ctx = vm.createContext({
    self,
    caches,
    fetch: fetchBasic,
    URL,
    Response,
    Request,
    Promise,
  });
  vm.runInContext(SW_SOURCE, ctx);
  const waits = [];
  const lifecycle = async (type) => {
    let p;
    handlers[type]({ waitUntil: (x) => (p = x) });
    await p;
  };
  const fetchEvent = async (url, { mode = 'cors', method = 'GET' } = {}) => {
    let responded;
    const req = { url, method, mode };
    handlers.fetch({
      request: req,
      respondWith: (p) => (responded = p),
      waitUntil: (p) => waits.push(p),
    });
    if (!responded) return { passedThrough: true };
    const res = await responded;
    await Promise.all(waits.splice(0));
    return { res };
  };
  return { lifecycle, fetchEvent };
}

const online =
  (body = 'net', init = {}) =>
  async () => {
    const r = new Response(body, init);
    return r;
  };
const offline = async () => {
  throw new TypeError('offline');
};

test('activate deletes only obsolete medcanna-* caches, never foreign caches', async () => {
  const caches = makeCacheStorage({
    'medcanna-v1': [],
    'medcanna-v2': [],
    'other-app-v1': [],
    'workbox-precache-v2-https://qnbs.github.io/other/': [],
  });
  const sw = boot({ caches, fetchImpl: online() });
  await sw.lifecycle('activate');
  const keys = await caches.keys();
  assert.deepEqual(
    keys.sort(),
    ['medcanna-v2', 'other-app-v1', 'workbox-precache-v2-https://qnbs.github.io/other/'].sort()
  );
});

test('multi-version update: v1 -> v2 keeps foreign caches and current cache', async () => {
  const caches = makeCacheStorage({ 'medcanna-v0': [], 'medcanna-v1': [], foreign: [] });
  const sw = boot({ caches, fetchImpl: online() });
  await sw.lifecycle('install');
  await sw.lifecycle('activate');
  assert.deepEqual((await caches.keys()).sort(), ['foreign', 'medcanna-v2']);
});

test('fetch ignores cross-origin, non-GET and out-of-scope paths', async () => {
  const sw = boot({ caches: makeCacheStorage(), fetchImpl: online() });
  assert.equal(
    (await sw.fetchEvent('https://generativelanguage.googleapis.com/v1beta/models')).passedThrough,
    true
  );
  assert.equal((await sw.fetchEvent(BASE + 'x', { method: 'POST' })).passedThrough, true);
  assert.equal((await sw.fetchEvent(ORIGIN + '/other-app/app.js')).passedThrough, true);
  assert.equal(
    (await sw.fetchEvent(ORIGIN + '/MedCanna-Competencies-evil/a.js')).passedThrough,
    true
  );
  assert.equal((await sw.fetchEvent(BASE + 'sw.js')).passedThrough, true);
});

test('does not cache non-ok, no-store or opaque responses', async () => {
  const caches = makeCacheStorage();
  let mode = 'notfound';
  const fetchImpl = async () =>
    mode === 'notfound'
      ? new Response('nf', { status: 404 })
      : new Response('secret', { headers: { 'Cache-Control': 'no-store' } });
  const sw = boot({ caches, fetchImpl });
  await sw.fetchEvent(BASE + 'assets/a.js');
  mode = 'nostore';
  await sw.fetchEvent(BASE + 'assets/b.js');
  const own = caches.store.get('medcanna-v2');
  assert.equal(own ? own.entries.size : 0, 0);
});

test('offline: cached asset served; missing asset fails instead of HTML fallback', async () => {
  const caches = makeCacheStorage();
  let up = true;
  const sw = boot({ caches, fetchImpl: async () => (up ? new Response('js-code') : offline()) });
  await sw.lifecycle('install');
  await sw.fetchEvent(BASE + 'assets/app.js');
  up = false;
  const hit = await sw.fetchEvent(BASE + 'assets/app.js');
  assert.equal(await hit.res.text(), 'js-code');
  const miss = await sw.fetchEvent(BASE + 'assets/missing.js');
  assert.equal(miss.res.type, 'error');
});

test('offline navigation falls back to cached app shell only', async () => {
  const caches = makeCacheStorage();
  let up = true;
  const sw = boot({
    caches,
    fetchImpl: async () => (up ? new Response('<html>shell</html>', HTML) : offline()),
  });
  await sw.lifecycle('install');
  await sw.fetchEvent(BASE, { mode: 'navigate' });
  up = false;
  const nav = await sw.fetchEvent(BASE + 'some/deep/link', { mode: 'navigate' });
  assert.equal(await nav.res.text(), '<html>shell</html>');
});

test('offline navigation to BASE returns the newest shell, not the stale precache', async () => {
  const caches = makeCacheStorage();
  let body = 'old-shell';
  let up = true;
  const sw = boot({ caches, fetchImpl: async () => (up ? new Response(body, HTML) : offline()) });
  await sw.lifecycle('install'); // precaches BASE with a placeholder body
  body = 'new-shell';
  await sw.fetchEvent(BASE, { mode: 'navigate' });
  up = false;
  const nav = await sw.fetchEvent(BASE, { mode: 'navigate' });
  assert.equal(await nav.res.text(), 'new-shell');
});

test('a non-HTML navigation (manifest.json) never replaces the app shell', async () => {
  const caches = makeCacheStorage();
  let json = false;
  let up = true;
  const sw = boot({
    caches,
    fetchImpl: async () =>
      up
        ? json
          ? new Response('{}', { headers: { 'Content-Type': 'application/json' } })
          : new Response('<html>shell</html>', HTML)
        : offline(),
  });
  await sw.fetchEvent(BASE, { mode: 'navigate' });
  json = true;
  await sw.fetchEvent(BASE + 'manifest.json', { mode: 'navigate' });
  up = false;
  const nav = await sw.fetchEvent(BASE + 'deep', { mode: 'navigate' });
  assert.equal(await nav.res.text(), '<html>shell</html>');
});

test('never reads foreign caches (even for same URL)', async () => {
  const caches = makeCacheStorage({ 'other-app-v1': [BASE + 'assets/app.js'] });
  const sw = boot({ caches, fetchImpl: offline });
  const r = await sw.fetchEvent(BASE + 'assets/app.js');
  assert.equal(r.res.type, 'error');
});

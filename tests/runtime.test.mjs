import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { test } from 'node:test';

const listeners = new Map();
globalThis.document = {
  addEventListener(name, callback) { listeners.set(name, callback); },
  removeEventListener() {},
  dispatchEvent() {},
  hidden: false,
};
globalThis.window = {
  addEventListener() {},
  removeEventListener() {},
  location: { protocol: 'https:', hostname: 'example.test', host: 'example.test' },
};
globalThis.localStorage = { getItem() { return null; }, setItem() {} };

const { RealtimeSync } = await import('../src/assets/js/components/RealtimeSync.js');

test('one reported browser error produces one record without recursive logging', async () => {
  const source = await readFile(new URL('../src/assets/js/main.js', import.meta.url), 'utf8');
  const reporter = source.slice(source.indexOf('class ErrorReporter {'), source.indexOf('class PerformanceMonitor {'));
  const state = { errors: [], components: new Map() };
  let logs = 0;
  const context = {
    AppState: state, window: { addEventListener() {}, location: { href: 'http://localhost/' } },
    location: { hostname: 'localhost' }, navigator: { userAgent: 'test' },
    document: { dispatchEvent() {} }, CustomEvent: class {},
    console: { error() { logs++; }, group() {}, groupEnd() {}, log() {} },
  };
  vm.runInNewContext(`${reporter}\nErrorReporter.init(); console.error(new Error('test failure'));`, context, { timeout: 1000 });
  assert.equal(state.errors.length, 1);
  assert.equal(state.errors[0].message, 'test failure');
  assert.equal(logs, 2);
});

test('realtime tolerates unavailable browser storage', () => {
  const storage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem() { throw new Error('Storage disabled'); },
    setItem() { throw new Error('Storage disabled'); },
  };
  try {
    const sync = new RealtimeSync({ components: new Map() });
    assert.match(sync.getUserId(), /^anonymous_client_/);
    sync.disconnect();
  } finally { globalThis.localStorage = storage; }
});

test('a synchronous WebSocket failure leaves retries possible', () => {
  const sync = new RealtimeSync({ components: new Map() });
  globalThis.WebSocket = class { constructor() { throw new Error('Connection unavailable'); } };
  let retries = 0;
  sync.scheduleReconnect = () => { retries++; };
  sync.connect();
  assert.equal(sync.isConnecting, false);
  assert.equal(retries, 1);
  sync.disconnect();
});

test('disconnect clears heartbeat and stale-connection timers', () => {
  const originalSet = globalThis.setInterval;
  const originalClear = globalThis.clearInterval;
  const active = new Set();
  let next = 0;
  globalThis.setInterval = () => { active.add(++next); return next; };
  globalThis.clearInterval = id => active.delete(id);
  try {
    const sync = new RealtimeSync({ components: new Map() });
    sync.startHeartbeat();
    assert.equal(active.size, 2);
    sync.disconnect();
    assert.equal(active.size, 0);
  } finally {
    globalThis.setInterval = originalSet;
    globalThis.clearInterval = originalClear;
  }
});

test('offline queue flushing returns without resending the same item forever', () => {
  const sync = new RealtimeSync({ components: new Map() });
  sync.queueMessage({ type: 'ping' });
  let calls = 0;
  const send = sync.send.bind(sync);
  sync.send = message => {
    if (++calls > 3) throw new Error('Offline flush loop');
    return send(message);
  };
  sync.flushQueue();
  assert.equal(sync.messageQueue.length, 1);
  assert.equal(calls, 0);
  sync.disconnect();
});

test('optional visual effects import against the installed Three.js package', async () => {
  const { AdvancedEffects } = await import('../src/assets/js/components/AdvancedEffects.js');
  assert.equal(typeof AdvancedEffects, 'function');
});

test('the default hero creates its catamaran without requesting a missing GLB', async () => {
  const { Hero3D } = await import('../src/assets/js/components/Hero3D.js');
  const { Scene } = await import('three');
  const hero = { appState: {}, container: { dataset: {} }, scene: new Scene() };
  await Hero3D.prototype.loadCatamaran.call(hero);
  assert.equal(hero.catamaran.name, 'CatamaranProcedural');
  assert.ok(hero.catamaran.children.length > 0);
  assert.ok(hero.scene.children.includes(hero.catamaran));
});

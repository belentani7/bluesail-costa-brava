globalThis.window = globalThis;
Object.defineProperty(globalThis.window, 'location', {
  value: { search: '' },
  writable: true,
  configurable: true,
});
globalThis.document = {
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  dispatchEvent: () => {},
  createElement: () => ({ getContext: () => null }),
  location: { search: '' },
  matchMedia: () => ({ matches: false, addEventListener: () => {} }),
};
globalThis.performance = { now: () => Date.now() };
globalThis.$ = () => null;
globalThis.$$ = () => [];

const { Hero3D } = await import('../src/assets/js/components/Hero3D.js');

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const appState = {
  currentLang: 'es',
  translations: {},
  components: new Map(),
};

describe('Hero3D — graceful degradation', () => {
  it('constructs without a container (no DOM)', (t) => {
    const h = new Hero3D(appState);
    assert.ok(h);
    assert.strictEqual(h.container, null);
    assert.strictEqual(h.scene, null);
  });

  it('supportsWebGL returns false without WebGL context', (t) => {
    const h = new Hero3D(appState);
    assert.strictEqual(h.supportsWebGL(), false);
  });

  it('setGpuProfile does not throw without a renderer', (t) => {
    const h = new Hero3D(appState);
    assert.doesNotThrow(() => h.setGpuProfile('eco'));
    assert.doesNotThrow(() => h.setGpuProfile('balanced'));
    assert.doesNotThrow(() => h.setGpuProfile('ultra'));
    assert.doesNotThrow(() => h.setGpuProfile('auto'));
  });

  it('moveCamera does not throw without camera buttons', (t) => {
    const h = new Hero3D(appState);
    assert.doesNotThrow(() => h.moveCamera('bow'));
    assert.doesNotThrow(() => h.moveCamera('deck'));
  });

  it('destroy does not throw without renderer/animation', (t) => {
    const h = new Hero3D(appState);
    assert.doesNotThrow(() => h.destroy());
  });
});

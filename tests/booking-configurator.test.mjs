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
  location: { search: '' },
  matchMedia: () => ({ matches: false, addEventListener: () => {} }),
};
globalThis.performance = { now: () => Date.now() };
globalThis.$ = () => null;
globalThis.$$ = () => [];

const { BookingConfigurator } = await import('../src/assets/js/components/BookingConfigurator.js');

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const appState = {
  currentLang: 'es',
  translations: {},
  components: new Map(),
};

describe('BookingConfigurator — pure logic', () => {
  it('getVesselName returns vessel labels', (t) => {
    const bc = new BookingConfigurator(appState);
    assert.strictEqual(bc.getVesselName('sensation'), 'Maxi Catamarán "Sensation"');
    assert.strictEqual(bc.getVesselName('vip22'), 'Catamarán "Sensation VIP 22"');
    assert.strictEqual(bc.getVesselName('horizon25'), 'Catamarán "Costa Brava Horizon 25"');
    assert.strictEqual(bc.getVesselName('speedboat'), 'Speed Boat "Cuevas de Tossa"');
    assert.strictEqual(bc.getVesselName('unknown'), 'unknown');
  });

  it('getPortName returns port labels', (t) => {
    const bc = new BookingConfigurator(appState);
    assert.strictEqual(bc.getPortName('blanes'), 'Blanes — S\'Abanell');
    assert.strictEqual(bc.getPortName('fenals'), 'Platja de Fenals');
    assert.strictEqual(bc.getPortName('lloret'), 'Lloret de Mar — Playa Grande');
    assert.strictEqual(bc.getPortName('tossa'), 'Tossa de Mar — Playa Gran');
    assert.strictEqual(bc.getPortName('unknown'), 'unknown');
  });

  it('formatDate returns localized date or em dash', (t) => {
    const bc = new BookingConfigurator(appState);
    assert.strictEqual(bc.formatDate(null), '—');
    assert.strictEqual(bc.formatDate(''), '—');
    assert.match(bc.formatDate('2026-07-15'), /2026/);
  });

  it('generateLocator returns BS-YYYY-#### pattern', (t) => {
    const bc = new BookingConfigurator(appState);
    const locator = bc.generateLocator();
    assert.match(locator, /^BS-\d{4}-\d{4}$/);
  });

  it('calculateTotal applies per-pax pricing and partner discount', (t) => {
    const bc = new BookingConfigurator(appState);
    bc.state.vessel = 'sensation';
    bc.state.adults = 2;
    bc.state.children = 1;
    const total = bc.calculateTotal();
    assert.strictEqual(total, 118);
  });

  it('calculateTotal applies 10% partner discount with ref=raco-patricia', (t) => {
    globalThis.window.location.search = '?ref=raco-patricia';
    const bc = new BookingConfigurator(appState);
    bc.state.vessel = 'sensation';
    bc.state.adults = 2;
    bc.state.children = 0;
    const total = bc.calculateTotal();
    assert.strictEqual(total, 86);
    globalThis.window.location.search = '';
  });

  it('flat-rate vessels ignore pax count for base price', (t) => {
    const bc = new BookingConfigurator(appState);
    bc.state.vessel = 'vip22';
    bc.state.adults = 6;
    const total = bc.calculateTotal();
    assert.strictEqual(total, 1290);
  });
});

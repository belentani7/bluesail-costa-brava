/* ==========================================================================
   Bluesail Costa Brava — Main Application Entry Point
   Modular architecture with lazy-loaded components, error boundaries & logging
   Performance monitoring, CSP nonces, PWA support, offline resilience
   ========================================================================== */

import '../css/base.css';
import '../css/widgets.css';
import { I18n } from './modules/i18n.js';
import { BrandSwitcher } from './components/BrandSwitcher.js';
import { LanguageSelector } from './components/LanguageSelector.js';
import { MobileNav } from './components/MobileNav.js';
import { Modals } from './components/Modals.js';
import { RevealAnimations } from './modules/reveal.js';
import { FocusTrap } from './modules/focusTrap.js';

/* ==========================================================================
   CSP Nonce Generator (for inline scripts/styles)
   ========================================================================== */

function generateNonce() {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array)).replace(/[+/=]/g, '');
}

const CSP_NONCE = generateNonce();
document.documentElement.dataset.cspNonce = CSP_NONCE;

/* ==========================================================================
   Application State
   ========================================================================== */

const AppState = {
  currentLang: 'ES',
  currentBrand: 'catamaran',
  translations: null,
  components: new Map(),
  initialized: false,
  errors: [],
  performance: {
    marks: new Map(),
    measures: [],
    observers: [],
  },
  offline: false,
  swRegistration: null,
};

/* ==========================================================================
   Error Handling & Logging with Recovery
   ========================================================================== */

class ErrorReporter {
  static init() {
    window.addEventListener('error', (event) => {
      this.reportError(event.error || new Error(event.message), {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      this.reportError(event.reason, { type: 'unhandledrejection' });
      event.preventDefault(); // Prevent default browser handling
    });

    const originalError = console.error.bind(console);
    this.originalError = originalError;
    console.error = (...args) => {
      originalError(...args);
      const error = args.find(arg => arg instanceof Error) || new Error(args.join(' '));
      this.reportError(error, { source: 'console.error' });
    };
  }

  static reportError(error, context = {}) {
    const errorInfo = {
      message: error?.message || String(error),
      stack: error?.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      context,
      component: this.getCurrentComponent(),
      severity: this.classifySeverity(error),
    };

    AppState.errors.push(errorInfo);
    if (AppState.errors.length > 50) AppState.errors.shift();

    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
      const logError = this.originalError || console.error.bind(console);
      logError(`[Bluesail Error] ${errorInfo.message}`, errorInfo);
    }

    document.dispatchEvent(new CustomEvent('bluesail:error', { detail: errorInfo }));

    // Attempt recovery for known error types
    this.attemptRecovery(errorInfo);
  }

  static classifySeverity(error) {
    const msg = error?.message?.toLowerCase() || '';
    if (msg.includes('webgl') || msg.includes('three') || msg.includes('gpu')) return 'warning';
    if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) return 'warning';
    if (msg.includes('memory') || msg.includes('quota')) return 'critical';
    return 'error';
  }

  static attemptRecovery(errorInfo) {
    const { message, context } = errorInfo;
    if (message.includes('WebGL') || message.includes('three')) {
      // Trigger WebGL fallback
      document.dispatchEvent(new CustomEvent('bluesail:webgl-fallback'));
    }
    if (context.component === 'hero3D' && message.includes('out of memory')) {
      // Reduce GPU profile
      const hero = AppState.components.get('hero3D');
      if (hero) hero.setGpuProfile('eco');
    }
  }

  static getCurrentComponent() {
    const stack = new Error().stack;
    if (stack) {
      for (const line of stack.split('\n')) {
        if (line.includes('components/') || line.includes('modules/')) return line.trim();
      }
    }
    return 'unknown';
  }

  static getErrors() { return [...AppState.errors]; }
  static clearErrors() { AppState.errors = []; }
}

/* ==========================================================================
   Performance Monitoring (Web Vitals + Custom)
   ========================================================================== */

class PerformanceMonitor {
  static init() {
    if (!('PerformanceObserver' in window)) return;

    // Core Web Vitals
    this.observe('largest-contentful-paint', (entries) => {
      const entry = entries[entries.length - 1];
      this.recordMetric('LCP', entry.startTime);
    });

    this.observe('first-input', (entries) => {
      const entry = entries[0];
      this.recordMetric('FID', entry.processingStart - entry.startTime);
    });

    this.observe('layout-shift', (entries) => {
      let cls = 0;
      for (const entry of entries) if (!entry.hadRecentInput) cls += entry.value;
      this.recordMetric('CLS', cls);
    });

    // Navigation timing
    this.observe('navigation', (entries) => {
      const entry = entries[0];
      this.recordMetric('TTFB', entry.responseStart - entry.requestStart);
      this.recordMetric('DOMContentLoaded', entry.domContentLoadedEventEnd - entry.fetchStart);
      this.recordMetric('Load', entry.loadEventEnd - entry.fetchStart);
    });

    // Resource timing
    this.observe('resource', (entries) => {
      for (const entry of entries) {
        if (entry.duration > 1000) {
          this.recordMetric('SlowResource', entry.duration, { name: entry.name });
        }
      }
    });

    // Memory (if available)
    if ('memory' in performance) {
      setInterval(() => {
        const mem = performance.memory;
        this.recordMetric('JSHeapUsed', mem.usedJSHeapSize / 1024 / 1024);
        this.recordMetric('JSHeapTotal', mem.totalJSHeapSize / 1024 / 1024);
      }, 30000);
    }

    // Report to analytics endpoint (if configured)
    this.scheduleReport();
  }

  static observe(type, callback) {
    try {
      const observer = new PerformanceObserver((list) => callback(list.getEntries()));
      observer.observe({ type, buffered: true });
      AppState.performance.observers.push(observer);
    } catch (e) {
      // Type not supported
    }
  }

  static recordMetric(name, value, meta = {}) {
    const metric = { name, value, timestamp: Date.now(), ...meta };
    AppState.performance.measures.push(metric);
    console.log(`[Perf] ${name}: ${typeof value === 'number' ? value.toFixed(2) : value}`, meta);
  }

  static mark(name) {
    performance.mark(`bluesail:${name}`);
    AppState.performance.marks.set(name, performance.now());
  }

  static measure(name, startMark, endMark) {
    try {
      performance.measure(`bluesail:${name}`, startMark, endMark);
      const entries = performance.getEntriesByName(`bluesail:${name}`, 'measure');
      if (entries.length) {
        this.recordMetric(name, entries[entries.length - 1].duration);
      }
    } catch (e) { /* marks not found */ }
  }

  static scheduleReport() {
    const report = () => {
      const vitals = AppState.performance.measures.filter(m =>
        ['LCP', 'FID', 'CLS', 'TTFB'].includes(m.name)
      );
      if (vitals.length && window.Bluesail?.config?.analyticsEndpoint) {
        fetch(window.Bluesail.config.analyticsEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vitals, url: location.href, ua: navigator.userAgent }),
          keepalive: true,
        }).catch(() => {}); // Silent fail
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') report();
    });
    window.addEventListener('beforeunload', report);
  }

  static getMetrics() { return [...AppState.performance.measures]; }
}

/* ==========================================================================
   Service Worker & Offline Support
   ========================================================================== */

class SWManager {
  static async init() {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      AppState.swRegistration = reg;
      console.log('[SW] Registered:', reg.scope);

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        newWorker?.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            this.showUpdatePrompt();
          }
        });
      });

      // Handle offline/online
      window.addEventListener('online', () => this.handleOnline());
      window.addEventListener('offline', () => this.handleOffline());
      AppState.offline = !navigator.onLine;
    } catch (err) {
      console.warn('[SW] Registration failed:', err);
    }
  }

  static handleOffline() {
    AppState.offline = true;
    document.body.classList.add('offline');
    document.dispatchEvent(new CustomEvent('bluesail:offline'));
    this.showToast('offline');
  }

  static handleOnline() {
    AppState.offline = false;
    document.body.classList.remove('offline');
    document.dispatchEvent(new CustomEvent('bluesail:online'));
    this.showToast('online');
    this.syncPendingActions();
  }

  static showUpdatePrompt() {
    const toast = document.createElement('div');
    toast.className = 'toast toast-update';
    toast.innerHTML = `
      <span>New version available!</span>
      <button class="btn btn-sm" onclick="window.location.reload()">Refresh</button>
      <button class="btn btn-ghost btn-sm" onclick="this.parentElement.remove()">Later</button>
    `;
    document.body.appendChild(toast);
  }

  static showToast(type) {
    const messages = {
      offline: 'You\'re offline. Some features may be limited.',
      online: 'Back online! Syncing data...',
    };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = messages[type];
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
  }

  static async syncPendingActions() {
    // Sync pending bookings, form submissions, etc.
    console.log('[SW] Syncing pending actions...');
  }
}

/* ==========================================================================
   Component Factory with Error Boundaries & Lazy Loading
   ========================================================================== */

const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

// Component modules are intentionally small and share these DOM helpers. Expose
// them before any lazy module is evaluated so the widgets work in both Vite and
// the browser without relying on inline scripts from the recovered HTML.
globalThis.$ = $;
globalThis.$$ = $$;

async function createComponent(name, factory, ...args) {
  PerformanceMonitor.mark(`component:${name}:start`);
  try {
    const component = await factory(...args);
    PerformanceMonitor.mark(`component:${name}:end`);
    PerformanceMonitor.measure(`component:${name}:init`, `component:${name}:start`, `component:${name}:end`);
    console.log(`[Bluesail] Component initialized: ${name}`);
    return component;
  } catch (error) {
    ErrorReporter.reportError(error, { component: name, phase: 'initialization' });
    console.warn(`[Bluesail] Component failed: ${name}`, error);
    return null;
  }
}

function createLazyComponent(selector, importFn, componentName, appState, componentKey = componentName.toLowerCase(), eager = false) {
  const load = () => importFn().then(module => {
    const Component = module[componentName] || module.default;
    if (!Component) throw new Error(`Component export not found: ${componentName}`);
    const instance = new Component(appState);
    AppState.components.set(componentKey, instance);
    return instance;
  }).catch(err => {
    ErrorReporter.reportError(err, { component: componentName, phase: 'lazy-load' });
    return null;
  });

  const el = document.querySelector(selector);
  if (!el) return null;

  if (eager || el.dataset.eager === 'true') {
    load();
    return null;
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        load();
      }
    }
  }, { rootMargin: '200px', threshold: 0.01 });

  observer.observe(el);
  return observer;
}

/* ==========================================================================
   Initialization
   ========================================================================== */

async function initApp() {
  if (AppState.initialized) return;
  PerformanceMonitor.mark('app:init:start');

  ErrorReporter.init();
  PerformanceMonitor.init();
  await SWManager.init();

  try {
    // Load translations
    AppState.translations = await I18n.loadAll();

    // Core components (eager)
    const coreComponents = [
      ['i18n', () => new I18n(AppState.translations)],
      ['brandSwitcher', () => new BrandSwitcher(AppState)],
      ['languageSelector', () => new LanguageSelector(AppState)],
      ['mobileNav', () => new MobileNav()],
      ['modals', () => new Modals(AppState)],
      ['reveal', () => new RevealAnimations()],
      ['focusTrap', () => new FocusTrap()],
    ];

    for (const [name, factory] of coreComponents) {
      const component = await createComponent(name, factory);
      if (component) AppState.components.set(name, component);
    }

    // Page-specific components (lazy-loaded via IntersectionObserver)
    initLazyComponents();

    // Apply initial state
    AppState.components.get('i18n')?.setLanguage(AppState.currentLang);
    AppState.components.get('brandSwitcher')?.setBrand(AppState.currentBrand);

    AppState.initialized = true;
    PerformanceMonitor.mark('app:init:end');
    PerformanceMonitor.measure('app:init', 'app:init:start', 'app:init:end');

    document.dispatchEvent(new CustomEvent('bluesail:ready', { detail: { state: AppState } }));
    console.log('[Bluesail] Application initialized');
  } catch (error) {
    ErrorReporter.reportError(error, { phase: 'app-initialization', severity: 'critical' });
    document.body.classList.add('fallback-mode');
  }
}

function initLazyComponents() {
  const lazyComponents = [
    { selector: '#hero-webgl', import: () => import('./components/Hero3D.js'), name: 'Hero3D', key: 'hero3D', eager: true },
    { selector: '#gallery-section', import: () => import('./components/Gallery.js'), name: 'Gallery', key: 'gallery' },
    { selector: '#fleet-section', import: () => import('./components/Fleet.js'), name: 'Fleet', key: 'fleet' },
    { selector: '#deckplan-section', import: () => import('./components/DeckPlan.js'), name: 'DeckPlan', key: 'deckPlan' },
    { selector: '#ports-section', import: () => import('./components/NauticalChart.js'), name: 'NauticalChart', key: 'nauticalChart' },
    { selector: '#configurator-section', import: () => import('./components/BookingConfigurator.js'), name: 'BookingConfigurator', key: 'booking', eager: true },
    { selector: '#nuria-panel', import: () => import('./components/AIAssistant.js'), name: 'AIAssistant', key: 'ai', eager: true },
    { selector: '#ops-modal', import: () => import('./components/OpsPortal.js'), name: 'OpsPortal', key: 'ops', eager: true },
    { selector: '#weather-widget', import: () => import('./components/WeatherWidget.js'), name: 'WeatherWidget', key: 'weather', eager: true },
    { selector: '#loyalty-program', import: () => import('./components/LoyaltyProgram.js'), name: 'LoyaltyProgram', key: 'loyalty', eager: true },
    { selector: '#chat-widget', import: () => import('./components/ChatWidget.js'), name: 'ChatWidget', key: 'chat', eager: true },
  ];

  for (const { selector, import: importFn, name, key, eager } of lazyComponents) {
    if (document.querySelector(selector)) {
      createLazyComponent(selector, importFn, name, AppState, key, eager);
    }
  }

  // Initialize global components (Analytics) that don't need a specific section
  if (!AppState.components.has('analytics')) {
    import('./components/Analytics.js')
      .then(AnalyticsModule => {
        AppState.components.set('analytics', new AnalyticsModule.Analytics(AppState));
        console.log('[Bluesail] Analytics initialized');
      })
      .catch(error => {
        console.warn('[Bluesail] Analytics failed to initialize:', error);
      });
  }
}

/* ==========================================================================
   Language & Brand Handlers
   ========================================================================== */

function handleLanguageChange(newLang) {
  if (newLang === AppState.currentLang) return;
  PerformanceMonitor.mark(`lang:${newLang}:start`);

  AppState.currentLang = newLang;
  AppState.components.get('i18n')?.setLanguage(newLang);

  for (const [, component] of AppState.components) {
    component.onLanguageChange?.(newLang);
  }
  document.documentElement.lang = newLang.toLowerCase();

  document.dispatchEvent(new CustomEvent('bluesail:languagechange', { detail: { lang: newLang } }));
  PerformanceMonitor.mark(`lang:${newLang}:end`);
  PerformanceMonitor.measure(`lang:${newLang}`, `lang:${newLang}:start`, `lang:${newLang}:end`);
}

function handleBrandChange(newBrand) {
  if (newBrand === AppState.currentBrand) return;
  PerformanceMonitor.mark(`brand:${newBrand}:start`);

  AppState.currentBrand = newBrand;
  document.body.classList.toggle('mode-despedidas', newBrand === 'despedidas');
  AppState.components.get('brandSwitcher')?.setBrand(newBrand);

  for (const [, component] of AppState.components) {
    component.onBrandChange?.(newBrand);
  }

  document.dispatchEvent(new CustomEvent('bluesail:brandchange', { detail: { brand: newBrand } }));
  PerformanceMonitor.mark(`brand:${newBrand}:end`);
  PerformanceMonitor.measure(`brand:${newBrand}`, `brand:${newBrand}:start`, `brand:${newBrand}:end`);
}

/* ==========================================================================
   Global Event Listeners
   ========================================================================== */

document.addEventListener('change', (e) => {
  if (e.target.id === 'iso-lang-select') handleLanguageChange(e.target.value);
});

document.addEventListener('click', (e) => {
  const brandBtn = e.target.closest('[data-brand-switch]');
  if (brandBtn) { e.preventDefault(); handleBrandChange(brandBtn.dataset.brandSwitch); }
});

document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-modal-trigger]');
  if (trigger) { e.preventDefault(); AppState.components.get('modals')?.open(trigger.dataset.modalTrigger); }
});

document.addEventListener('click', (e) => {
  const camera = e.target.closest('[data-camera-view]');
  if (camera) {
    e.preventDefault();
    AppState.components.get('hero3D')?.moveCamera(camera.dataset.cameraView);
  }

  const governor = e.target.closest('[data-gpu-profile]');
  if (governor) {
    e.preventDefault();
    AppState.components.get('hero3D')?.setGpuProfile(governor.dataset.gpuProfile);
  }

  const partner = e.target.closest('[data-action="toggle-partner"]');
  if (partner) {
    e.preventDefault();
    AppState.components.get('mobileNav')?.togglePartnerBanner();
  }
});

document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-backdrop')) AppState.components.get('modals')?.closeAll();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') AppState.components.get('modals')?.closeAll();
});

/* ==========================================================================
   Global API
   ========================================================================== */

window.Bluesail = {
  getState: () => ({ ...AppState, errors: undefined, performance: undefined }),
  setLanguage: handleLanguageChange,
  setBrand: handleBrandChange,
  getComponent: (name) => AppState.components.get(name),
  on: (event, handler) => document.addEventListener(`bluesail:${event}`, handler),
  off: (event, handler) => document.removeEventListener(`bluesail:${event}`, handler),
  config: {
    analyticsEndpoint: '', // Set via meta tag or env
    cspNonce: CSP_NONCE,
  },
  perf: PerformanceMonitor,
  errors: ErrorReporter,
};

/* ==========================================================================
   Boot
   ========================================================================== */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

/* ==========================================================================
   Legacy Compatibility (for inline onclick handlers during transition)
   ========================================================================== */

window.switchBrand = (brand) => handleBrandChange(brand);
window.changeLanguage = (lang) => handleLanguageChange(lang);
window.openOpsPortal = () => AppState.components.get('modals')?.open('ops');
window.closeOpsPortal = () => AppState.components.get('modals')?.close('ops');
window.openGatewayModal = () => AppState.components.get('modals')?.open('gateway');
window.closeGatewayModal = () => AppState.components.get('modals')?.close('gateway');
window.closeLightbox = () => AppState.components.get('modals')?.close('lightbox');
window.toggleNuriaPanel = (show) => AppState.components.get('ai')?.togglePanel(show);
window.triggerNuriaAssist = (text) => AppState.components.get('ai')?.triggerAssist(text);
window.moveCamera3D = (camera) => AppState.components.get('hero3D')?.moveCamera(camera);
window.selectDeckZone = (zone) => AppState.components.get('deckPlan')?.selectZone(zone);
window.jumpToDeckCamera = (camera) => AppState.components.get('hero3D')?.moveCamera(camera);
window.focusPort = (port) => AppState.components.get('nauticalChart')?.focusPort(port);
window.filterGallery = (filter) => AppState.components.get('gallery')?.filter(filter);
window.chooseVessel = (vessel) => AppState.components.get('booking')?.selectVessel(vessel);
window.updateQuote = () => AppState.components.get('booking')?.updateQuote();
window.stepPax = (type, delta) => AppState.components.get('booking')?.stepPax(type, delta);
window.submitBooking = (e) => { e.preventDefault(); AppState.components.get('booking')?.submit(); };
window.openWhatsApp = () => AppState.components.get('booking')?.openWhatsApp();
window.openEmail = () => AppState.components.get('booking')?.openEmail();
window.copyBooking = () => AppState.components.get('booking')?.copyToClipboard();
window.toggleMaintenance = (vessel, enabled) => AppState.components.get('ops')?.toggleMaintenance(vessel, enabled);
window.downloadOpsExport = (format) => AppState.components.get('ops')?.downloadExport(format);
window.copyEmbedSnippet = () => AppState.components.get('ops')?.copyEmbedSnippet();
window.completeViaGateway = (gateway) => AppState.components.get('modals')?.completeViaGateway(gateway);
window.toggleNuriaVoiceOut = () => AppState.components.get('ai')?.toggleVoice();
window.startNuriaSpeechRecognition = () => AppState.components.get('ai')?.startSpeechRecognition();
window.handleNuriaForm = (e) => { e.preventDefault(); AppState.components.get('ai')?.handleForm(e); };
window.nuriaQuickAction = (action) => AppState.components.get('ai')?.quickAction(action);
window.setGpuGovernor = (profile) => AppState.components.get('hero3D')?.setGpuProfile(profile);

/* ==========================================================================
   Bluesail Costa Brava — Analytics Component
   Privacy-first analytics, event tracking, conversion funnels, heatmaps
   ========================================================================== */

export class Analytics {
  constructor(appState) {
    this.appState = appState;
    this.events = [];
    this.sessionId = this.generateSessionId();
    this.userId = this.getOrCreateUserId();
    this.consent = this.checkConsent();
    this.queue = [];

    this.init();
  }

  init() {
    // Track page view
    this.track('page_view', {
      path: window.location.pathname,
      referrer: document.referrer,
      language: this.appState.currentLang,
      brand: this.appState.currentBrand,
    });

    // Track engagement
    this.trackEngagement();

    // Track conversions
    this.trackConversions();

    // Track errors
    this.trackErrors();

    // Track performance
    this.trackPerformance();

    // Process queue
    this.processQueue();
  }

  generateSessionId() {
    return 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
  }

  getOrCreateUserId() {
    try {
      let userId = localStorage.getItem('bluesail_user_id');
      if (!userId) {
        userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
        localStorage.setItem('bluesail_user_id', userId);
      }
      return userId;
    } catch (error) {
      console.warn('[Analytics] Local storage unavailable:', error);
      return 'anonymous_' + Date.now();
    }
  }

  checkConsent() {
    try {
      const consent = localStorage.getItem('catamaran_consent');
      if (consent) {
        try {
          return JSON.parse(consent).categories?.analytics === true;
        } catch {
          return false;
        }
      }
      return false;
    } catch (error) {
      console.warn('[Analytics] Consent storage unavailable:', error);
      return false;
    }
  }

  track(eventName, properties = {}) {
    if (!this.consent) return;

    const event = {
      event: eventName,
      timestamp: new Date().toISOString(),
      sessionId: this.sessionId,
      userId: this.userId,
      properties: {
        ...properties,
        url: window.location.href,
        language: this.appState.currentLang,
        brand: this.appState.currentBrand,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        userAgent: navigator.userAgent,
      },
    };

    this.events.push(event);
    this.queue.push(event);

    // Keep only last 100 events in memory
    if (this.events.length > 100) this.events.shift();

    // Send immediately for critical events
    if (this.isCriticalEvent(eventName)) {
      this.sendEvent(event);
    }
  }

  isCriticalEvent(eventName) {
    const criticalEvents = [
      'booking_start',
      'booking_complete',
      'booking_abandoned',
      'payment_initiated',
      'payment_completed',
      'payment_failed',
      'signup',
      'login',
      'signup_completed',
    ];
    return criticalEvents.includes(eventName);
  }

  trackEngagement() {
    let lastActivity = Date.now();
    let isActive = true;

    // Track scroll depth
    let maxScroll = 0;
    window.addEventListener('scroll', () => {
      const scrollPercent = Math.round(
        (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
      );
      if (scrollPercent > maxScroll) {
        maxScroll = scrollPercent;
        if (maxScroll % 25 === 0) {
          this.track('scroll_depth', { depth: maxScroll });
        }
      }
      lastActivity = Date.now();
    }, { passive: true });

    // Track clicks
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-track-click]');
      if (target) {
        this.track('click', {
          element: target.dataset.trackClick,
          text: target.textContent?.slice(0, 50),
          href: target.href,
        });
      }
      lastActivity = Date.now();
    });

    // Track form interactions
    document.addEventListener('focusin', (e) => {
      if (e.target.matches('input, select, textarea')) {
        this.track('form_field_focus', {
          field: e.target.name || e.target.id,
          type: e.target.type,
        });
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target.matches('input, select, textarea')) {
        this.track('form_field_change', {
          field: e.target.name || e.target.id,
          type: e.target.type,
        });
      }
    });

    // Session heartbeat
    setInterval(() => {
      if (isActive && Date.now() - lastActivity < 30000) {
        this.track('heartbeat', { duration: Date.now() - lastActivity });
      }
    }, 30000);

    // Page visibility
    document.addEventListener('visibilitychange', () => {
      isActive = !document.hidden;
      this.track(document.hidden ? 'page_hidden' : 'page_visible', {
        sessionDuration: Date.now() - this.sessionStart,
      });
    });
  }

  trackConversions() {
    // Track booking funnel
    const bookingSteps = [
      { selector: '#configurator-section', event: 'booking_step_view', step: 'view' },
      { selector: '[data-action="select-vessel"]', event: 'booking_step_vessel', step: 'vessel' },
      { selector: '[data-action="step-pax"]', event: 'booking_step_pax', step: 'pax' },
      { selector: '[data-action="update-quote"]', event: 'booking_step_quote', step: 'quote' },
      { selector: '[data-action="submit-booking"]', event: 'booking_step_submit', step: 'submit' },
    ];

    bookingSteps.forEach(({ selector, event, step }) => {
      document.addEventListener('click', (e) => {
        if (e.target.closest(selector)) {
          this.track(event, { step });
        }
      });
    });

    // Track checkout method
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-checkout-method]');
      if (btn) {
        this.track('checkout_method_selected', {
          method: btn.dataset.checkoutMethod,
        });
      }
    });
  }

  trackErrors() {
    window.addEventListener('error', (e) => {
      this.track('js_error', {
        message: e.message,
        filename: e.filename,
        lineno: e.lineno,
        colno: e.colno,
        stack: e.error?.stack,
      });
    });

    window.addEventListener('unhandledrejection', (e) => {
      this.track('unhandled_rejection', {
        reason: String(e.reason),
      });
    });
  }

  trackPerformance() {
    if (!('PerformanceObserver' in window)) return;

    // LCP
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.track('web_vital_lcp', { value: lastEntry.startTime });
    }).observe({ type: 'largest-contentful-paint', buffered: true });

    // FID
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        this.track('web_vital_fid', { value: entry.processingStart - entry.startTime });
      });
    }).observe({ type: 'first-input', buffered: true });

    // CLS
    let clsValue = 0;
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
          this.track('web_vital_cls', { value: clsValue });
        }
      });
    }).observe({ type: 'layout-shift', buffered: true });

    // TTFB
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        this.track('web_vital_ttfb', { value: entry.responseStart - entry.requestStart });
      });
    }).observe({ type: 'navigation', buffered: true });
  }

  async processQueue() {
    if (this.queue.length === 0) return;

    const events = [...this.queue];
    this.queue = [];

    try {
      // In production, send to your analytics endpoint
      // await fetch('/api/analytics', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ events }),
      //   keepalive: true,
      // });

      // For demo, log to console
      if (location.hostname === 'localhost') {
        console.log('[Analytics] Batch sent:', events.length, 'events');
      }
    } catch (error) {
      // Re-queue failed events
      this.queue.unshift(...events);
      console.warn('[Analytics] Failed to send batch:', error);
    }
  }

  sendEvent(event) {
    // Send immediately for critical events
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/analytics', JSON.stringify({ events: [event] }));
    } else {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: [event] }),
        keepalive: true,
      }).catch(() => {});
    }
  }

  // Public API
  static track(eventName, properties) {
    const instance = window.AnalyticsInstance;
    if (instance) instance.track(eventName, properties);
  }

  static identify(userId, traits) {
    const instance = window.AnalyticsInstance;
    if (instance) {
      instance.userId = userId;
      instance.track('identify', traits);
    }
  }

  static page(path, properties) {
    const instance = window.AnalyticsInstance;
    if (instance) instance.track('page_view', { path, ...properties });
  }

  destroy() {
    this.events = [];
    this.queue = [];
  }
}

// Auto-initialize
document.addEventListener('DOMContentLoaded', () => {
  if (!window.AnalyticsInstance) {
    window.AnalyticsInstance = new Analytics(window.Bluesail?.getState?.() || {});
  }
});

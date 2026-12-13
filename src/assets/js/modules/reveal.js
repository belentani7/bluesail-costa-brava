/* ==========================================================================
   Bluesail Costa Brava — Reveal Animations Module
   IntersectionObserver-based scroll reveal with prefers-reduced-motion support
   ========================================================================== */

export class RevealAnimations {
  constructor(options = {}) {
    this.options = {
      rootMargin: '0px 0px -10% 0px',
      threshold: 0.1,
      once: true,
      ...options
    };

    this.observer = null;
    this.elements = new Set();
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.init();
  }

  init() {
    if (this.prefersReducedMotion) {
      // Show all immediately
      this.showAllImmediately();
      return;
    }

    this.observer = new IntersectionObserver(this.handleIntersect.bind(this), {
      rootMargin: this.options.rootMargin,
      threshold: this.options.threshold
    });

    this.observeElements();
    this.watchForNewElements();
  }

  handleIntersect(entries) {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        this.elements.delete(entry.target);

        if (this.options.once) {
          this.observer.unobserve(entry.target);
        }
      }
    });
  }

  observeElements() {
    const selectors = [
      '.reveal',
      '.reveal-section',
      'section[id]',
      '.card',
      '.fleet-card',
      '.gallery-item',
      '.port-card',
      '.zone-inspector',
      '.summary-card',
      '.booking-form'
    ];

    selectors.forEach(selector => {
      $$(selector).forEach(el => {
        if (!el.classList.contains('revealed') && !this.elements.has(el)) {
          el.classList.add('reveal');
          this.elements.add(el);
          this.observer.observe(el);
        }
      });
    });
  }

  watchForNewElements() {
    // Watch for dynamically added content
    const mutationObserver = new MutationObserver(mutations => {
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check if the added node or its children should be revealed
            const revealElements = node.matches?.('.reveal, .reveal-section, section[id], .card, .fleet-card, .gallery-item, .port-card, .zone-inspector, .summary-card, .booking-form')
              ? [node]
              : $$('.reveal, .reveal-section, section[id], .card, .fleet-card, .gallery-item, .port-card, .zone-inspector, .summary-card, .booking-form', node);

            revealElements.forEach(el => {
              if (!el.classList.contains('revealed') && !this.elements.has(el)) {
                el.classList.add('reveal');
                this.elements.add(el);
                this.observer.observe(el);
              }
            });
          }
        });
      });
    });

    mutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  showAllImmediately() {
    $$('.reveal, .reveal-section, section[id], .card, .fleet-card, .gallery-item, .port-card, .zone-inspector, .summary-card, .booking-form').forEach(el => {
      el.classList.add('revealed');
    });
  }

  // Public method to manually trigger reveal for an element
  reveal(element) {
    if (element) {
      element.classList.add('revealed');
      this.elements.delete(element);
      this.observer.unobserve(element);
    }
  }

  // Refresh - re-scan for elements
  refresh() {
    this.observeElements();
  }

  destroy() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.elements.clear();
  }
}

// Global utility for manual reveal
window.revealElement = (selector) => {
  const el = document.querySelector(selector);
  if (el) el.classList.add('revealed');
};
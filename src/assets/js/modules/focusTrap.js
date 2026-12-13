/* ==========================================================================
   Bluesail Costa Brava — Focus Trap Module
   Accessible focus management for modals and dialogs
   ========================================================================== */

export class FocusTrap {
  constructor() {
    this.traps = new Map(); // modalId -> { element, previousActive, cleanup }
    this.focusableSelectors = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ].join(', ');

    this.initGlobalListeners();
  }

  initGlobalListeners() {
    // Handle Tab key globally for any active trap
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;

      // Find the topmost active trap
      const activeTraps = [...this.traps.entries()].filter(([, trap]) => trap.active);
      if (activeTraps.length === 0) return;

      const [, topTrap] = activeTraps[activeTraps.length - 1];
      this.handleTab(topTrap, e);
    });

    // Handle Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const activeTraps = [...this.traps.entries()].filter(([, trap]) => trap.active);
        if (activeTraps.length > 0) {
          const [modalId, topTrap] = activeTraps[activeTraps.length - 1];
          if (topTrap.closeOnEscape !== false) {
            this.deactivate(modalId);
          }
        }
      }
    });
  }

  activate(modalId, element, options = {}) {
    if (this.traps.has(modalId)) {
      console.warn(`[FocusTrap] Trap ${modalId} already active`);
      return;
    }

    const focusableElements = this.getFocusableElements(element);
    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];

    // Store previous active element
    const previousActive = document.activeElement;

    // Focus first element
    if (firstFocusable) {
      firstFocusable.focus({ preventScroll: true });
    }

    const trap = {
      element,
      focusableElements,
      firstFocusable,
      lastFocusable,
      previousActive,
      active: true,
      closeOnEscape: options.closeOnEscape !== false,
      onClose: options.onClose
    };

    this.traps.set(modalId, trap);

    // Add inert to background content (if supported)
    this.setInertBackground(element);

    return () => this.deactivate(modalId);
  }

  deactivate(modalId) {
    const trap = this.traps.get(modalId);
    if (!trap) return;

    // Restore focus to previous element
    if (trap.previousActive && typeof trap.previousActive.focus === 'function') {
      trap.previousActive.focus({ preventScroll: true });
    }

    // Remove inert from background
    this.removeInertBackground();

    // Call onClose callback
    if (typeof trap.onClose === 'function') {
      trap.onClose();
    }

    this.traps.delete(modalId);
  }

  handleTab(trap, event) {
    const { focusableElements, firstFocusable, lastFocusable } = trap;

    if (focusableElements.length === 0) return;

    if (event.shiftKey) {
      // Shift + Tab: moving backward
      if (document.activeElement === firstFocusable) {
        event.preventDefault();
        lastFocusable.focus({ preventScroll: true });
      }
    } else {
      // Tab: moving forward
      if (document.activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable.focus({ preventScroll: true });
      }
    }
  }

  getFocusableElements(container) {
    return [...container.querySelectorAll(this.focusableSelectors)]
      .filter(el => this.isVisible(el));
  }

  isVisible(element) {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' &&
           style.visibility !== 'hidden' &&
           style.opacity !== '0' &&
           element.offsetWidth > 0 &&
           element.offsetHeight > 0;
  }

  setInertBackground(modalElement) {
    // Add inert to all main content except the modal
    const mainContent = document.querySelector('main');
    if (mainContent && !mainContent.contains(modalElement)) {
      mainContent.setAttribute('inert', '');
    }

    // Also handle header/footer
    const header = document.querySelector('header');
    const footer = document.querySelector('footer');
    if (header) header.setAttribute('inert', '');
    if (footer) footer.setAttribute('inert', '');
  }

  removeInertBackground() {
    const mainContent = document.querySelector('main');
    const header = document.querySelector('header');
    const footer = document.querySelector('footer');

    [mainContent, header, footer].forEach(el => {
      if (el) el.removeAttribute('inert');
    });
  }

  // Get currently active trap (topmost)
  getActiveTrap() {
    const activeTraps = [...this.traps.entries()].filter(([, trap]) => trap.active);
    return activeTraps.length > 0 ? activeTraps[activeTraps.length - 1] : null;
  }

  // Check if any trap is active
  hasActiveTrap() {
    return [...this.traps.values()].some(trap => trap.active);
  }

  destroy() {
    // Deactivate all traps
    for (const modalId of this.traps.keys()) {
      this.deactivate(modalId);
    }
    this.traps.clear();
  }
}

/* ==========================================================================
   Focus Management Utilities
   ========================================================================== */

export function focusFirstFocusable(container) {
  const focusable = container.querySelector(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (focusable) {
    focusable.focus({ preventScroll: true });
    return true;
  }
  return false;
}

export function focusLastFocusable(container) {
  const focusable = container.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (focusable.length > 0) {
    focusable[focusable.length - 1].focus({ preventScroll: true });
    return true;
  }
  return false;
}

export function trapFocus(container) {
  const focusable = container.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );

  if (focusable.length === 0) return () => {};

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  function handleTab(e) {
    if (e.key !== 'Tab') return;

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    }
  }

  container.addEventListener('keydown', handleTab);
  first.focus({ preventScroll: true });

  return () => container.removeEventListener('keydown', handleTab);
}

/* ==========================================================================
   Auto-focus for elements with data-auto-focus
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const autoFocusEl = document.querySelector('[data-auto-focus]');
  if (autoFocusEl) {
    autoFocusEl.focus({ preventScroll: true });
  }
});

// Mutation observer for dynamically added modals
const modalObserver = new MutationObserver(mutations => {
  mutations.forEach(mutation => {
    mutation.addedNodes.forEach(node => {
      if (node.nodeType === Node.ELEMENT_NODE && node.matches?.('[data-auto-focus]')) {
        node.focus({ preventScroll: true });
      }
    });
  });
});

modalObserver.observe(document.body, { childList: true, subtree: true });
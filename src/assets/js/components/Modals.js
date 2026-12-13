/* ==========================================================================
   Bluesail Costa Brava — Modals Component
   Manages all modal dialogs with focus trap and accessibility
   ========================================================================== */

import { FocusTrap } from '../modules/focusTrap.js';

// Official FareHarbor checkout for the shared catamaran (verified HTTP 200).
const FAREHARBOR_URL = 'https://fareharbor.com/embeds/book/catamaranlloret/?button-tags=bluesailcostabrava-asn&ref=bluesailcostabrava-asn&asn=bluesailcostabrava-eur&asn-ref=bluesailcostabrava-asn&full-items=yes&flow=935351';

export class Modals {
  constructor(appState) {
    this.appState = appState;
    this.modals = new Map(); // modalId -> { element, focusTrap, cleanup }
    this.focusTrap = new FocusTrap();
    this.init();
  }

  init() {
    // Register all modals
    const modalIds = ['lightbox', 'gateway', 'ops'];
    modalIds.forEach(id => {
      const element = $(`#${id}-modal`);
      if (element) {
        this.modals.set(id, {
          element,
          focusTrap: null,
          isOpen: false
        });

        // Close button
        const closeBtn = element.querySelector('[aria-label="Cerrar"], [onclick*="close"]');
        if (closeBtn) {
          closeBtn.addEventListener('click', () => this.close(id));
        }

        // Backdrop click
        element.addEventListener('click', (e) => {
          if (e.target === element) {
            this.close(id);
          }
        });
      }
    });

    // Lightbox specific
    this.initLightbox();

    // Gateway specific
    this.initGateway();

    // Ops specific
    this.initOps();
  }

  initLightbox() {
    const lightbox = this.modals.get('lightbox');
    if (!lightbox) return;

    const img = $('#lb-img');
    const title = $('#lb-title');
    const cat = $('#lb-cat');

    lightbox.openWithData = (data) => {
      if (img && data.item) {
        img.src = data.item.url;
        img.alt = data.item.title;
      }
      if (title && data.item) {
        title.textContent = data.item.title;
      }
      if (cat && data.item) {
        cat.textContent = data.item.catLabel;
      }
      this.open('lightbox');
    };
  }

  initGateway() {
    const gateway = this.modals.get('gateway');
    if (!gateway) return;

    // Gateway buttons
    $$('[data-gateway], [onclick*="completeViaGateway"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const gatewayName = btn.dataset.gateway || btn.getAttribute('onclick')?.match(/completeViaGateway\('(.+?)'\)/)?.[1];
        this.completeViaGateway(gatewayName);
      });
    });
  }

  initOps() {
    const ops = this.modals.get('ops');
    if (!ops) return;

    // Ops tabs/sections could be initialized here
  }

  open(modalId, data = {}) {
    const modal = this.modals.get(modalId);
    if (!modal || modal.isOpen) return;

    modal.element.setAttribute('aria-hidden', 'false');
    modal.element.classList.remove('hidden');
    modal.isOpen = true;

    // Activate focus trap
    modal.focusTrap = this.focusTrap.activate(modalId, modal.element, {
      closeOnEscape: true,
      onClose: () => this.close(modalId)
    });

    // Handle modal-specific data
    if (modalId === 'lightbox' && modal.openWithData) {
      modal.openWithData(data);
    }

    // Dispatch event
    document.dispatchEvent(new CustomEvent('bluesail:modalopen', {
      detail: { modal: modalId }
    }));

    // Prevent body scroll
    document.body.style.overflow = 'hidden';
  }

  close(modalId) {
    const modal = this.modals.get(modalId);
    if (!modal || !modal.isOpen) return;

    modal.element.setAttribute('aria-hidden', 'true');
    modal.element.classList.add('hidden');
    modal.isOpen = false;

    // Deactivate focus trap
    if (modal.focusTrap) {
      modal.focusTrap();
      modal.focusTrap = null;
    }

    // Restore body scroll if no other modals open
    if (!this.hasOpenModals()) {
      document.body.style.overflow = '';
    }

    // Dispatch event
    document.dispatchEvent(new CustomEvent('bluesail:modalclose', {
      detail: { modal: modalId }
    }));
  }

  closeAll() {
    for (const modalId of this.modals.keys()) {
      this.close(modalId);
    }
  }

  hasOpenModals() {
    return [...this.modals.values()].some(m => m.isOpen);
  }

  completeViaGateway(gatewayName) {
    // Close gateway modal
    this.close('gateway');

    // Dispatch event for tracking
    document.dispatchEvent(new CustomEvent('bluesail:gateway-complete', {
      detail: { gateway: gatewayName }
    }));

    // FareHarbor checkout for individual berths (verified live).
    // helisocode.io does not resolve (NXDOMAIN), so the Helisocode path shows
    // the boarding pass and asks the operator to finish the group booking.
    if (gatewayName === 'fareharbor') {
      window.open(FAREHARBOR_URL, '_blank', 'noopener');
    }

    // Show boarding pass
    const booking = this.appState.components.get('booking');
    if (booking) {
      booking.submit('gateway');
    }
  }

  onLanguageChange(_lang) {
    // Modal content is translated via i18n data attributes
  }

  onBrandChange(_brand) {
    // Modal styling adapts via CSS variables
  }

  destroy() {
    this.closeAll();
    this.focusTrap.destroy();
    this.modals.clear();
  }
}

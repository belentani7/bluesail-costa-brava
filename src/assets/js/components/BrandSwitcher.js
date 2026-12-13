/* ==========================================================================
   Bluesail Costa Brava — Brand Switcher Component
   Handles Catamaran / Despedidas mode switching
   ========================================================================== */

export class BrandSwitcher {
  constructor(appState) {
    this.appState = appState;
    this.buttons = new Map(); // brand -> button element
    this.currentBrand = 'catamaran';
    this.init();
  }

  init() {
    // Find brand switcher buttons
    this.buttons.set('catamaran', $('#switch-catamaran'));
    this.buttons.set('despedidas', $('#switch-despedidas'));

    this.buttons.forEach((button, brand) => {
      if (button) {
        button.addEventListener('click', () => this.switchBrand(brand));
        button.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.switchBrand(brand);
          }
        });
      }
    });

    // Listen for external brand changes
    document.addEventListener('bluesail:brandchange', (e) => {
      this.updateUI(e.detail.brand);
    });
  }

  switchBrand(brand) {
    if (brand === this.currentBrand) return;

    this.currentBrand = brand;
    document.body.classList.toggle('mode-despedidas', brand === 'despedidas');

    // Dispatch event for other components
    document.dispatchEvent(new CustomEvent('bluesail:brandchange', {
      detail: { brand }
    }));
  }

  setBrand(brand) {
    if (brand === this.currentBrand) return;
    this.currentBrand = brand;
    this.updateUI(brand);
  }

  updateUI(brand) {
    this.buttons.forEach((button, b) => {
      if (!button) return;

      const isActive = b === brand;
      button.setAttribute('aria-pressed', String(isActive));

      if (isActive) {
        button.classList.add('bg-[#0E7490]', 'text-white', 'shadow-sm');
        button.classList.remove('opacity-75');
      } else {
        button.classList.remove('bg-[#0E7490]', 'text-white', 'shadow-sm');
        button.classList.add('opacity-75');
      }
    });

    // Update active domain pill
    const domainPill = $('#active-domain-pill');
    if (domainPill) {
      const domain = brand === 'catamaran'
        ? 'catamaran-costabrava.com'
        : 'despedidascostabrava.com';
      domainPill.textContent = domain;
    }

    // Update brand logo color if needed
    const brandLogo = $('#brand-logo-box');
    if (brandLogo) {
      if (brand === 'despedidas') {
        brandLogo.classList.remove('bg-[#061324]', 'text-[#B8935A]', 'border-[#B8935A]/40');
        brandLogo.classList.add('bg-[#E11D48]', 'text-white', 'border-[#E11D48]/40');
      } else {
        brandLogo.classList.remove('bg-[#E11D48]', 'text-white', 'border-[#E11D48]/40');
        brandLogo.classList.add('bg-[#061324]', 'text-[#B8935A]', 'border-[#B8935A]/40');
      }
    }
  }

  onLanguageChange(lang) {
    // Update button text from translations
    const t = this.appState.translations?.[lang];
    if (t && this.buttons.size > 0) {
      const catBtn = this.buttons.get('catamaran');
      const desBtn = this.buttons.get('despedidas');

      if (catBtn) {
        const span = catBtn.querySelector('[data-i18n]');
        if (span) span.textContent = t.brandModes?.catamaran || 'Catamarán Costa Brava';
      }

      if (desBtn) {
        const span = desBtn.querySelector('[data-i18n]');
        if (span) span.textContent = t.brandModes?.despedidas || 'Despedidas Costa Brava';
      }
    }
  }

  onBrandChange(brand) {
    this.updateUI(brand);
  }

  destroy() {
    this.buttons.forEach(button => {
      button.replaceWith(button.cloneNode(true));
    });
    this.buttons.clear();
  }
}
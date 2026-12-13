/* ==========================================================================
   Bluesail Costa Brava — Mobile Navigation Component
   Handles header responsive behavior and partner banner
   ========================================================================== */

export class MobileNav {
  constructor() {
    this.isOpen = false;
    this.toggleBtn = null;
    this.navLinks = null;
    this.partnerBanner = null;
    this.init();
  }

  init() {
    this.toggleBtn = $('.mobile-toggle') || $('#menu');
    this.navLinks = $('#navlinks');

    if (this.toggleBtn && this.navLinks) {
      this.toggleBtn.addEventListener('click', () => this.toggleMenu());
      this.navLinks.addEventListener('click', (event) => {
        if (event.target.closest('a, button')) this.toggleMenu(false);
      });
    }

    // The header in Bluesail doesn't have a traditional mobile nav
    // but we handle the partner banner toggle
    this.partnerBanner = $('#raco-patricia-banner');

    // Toggle partner banner
    const partnerToggle = $('[onclick*="toggleRacoBanner"]');
    if (partnerToggle) {
      partnerToggle.addEventListener('click', (e) => {
        e.preventDefault();
        this.togglePartnerBanner();
      });
    }

    // Make header responsive
    this.handleResize();
    window.addEventListener('resize', this.handleResize.bind(this));
  }

  handleResize() {
    // Adjust header layout on resize if needed
    const header = $('header');
    if (header) {
      // Ensure header glass effect is maintained
      header.classList.toggle('header-glass', true);
    }
  }

  togglePartnerBanner() {
    if (!this.partnerBanner) return;

    const isHidden = this.partnerBanner.classList.contains('hidden');
    this.partnerBanner.classList.toggle('hidden', !isHidden);

    // Update button aria-expanded if exists
    const toggleBtn = $('[onclick*="toggleRacoBanner"]');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', String(isHidden));
    }
  }

  toggleMenu(force) {
    this.isOpen = force === undefined ? !this.isOpen : force;
    this.navLinks?.classList.toggle('is-open', this.isOpen);
    this.toggleBtn?.setAttribute('aria-expanded', String(this.isOpen));
  }

  onLanguageChange(_lang) {
    // No specific handling needed
  }

  onBrandChange(_brand) {
    // No specific handling needed
  }

  destroy() {
    window.removeEventListener('resize', this.handleResize);
  }
}

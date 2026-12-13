/* ==========================================================================
   Bluesail Costa Brava — Fleet Component
   Displays 4 vessels with selection handling
   ========================================================================== */

export class Fleet {
  constructor(appState) {
    this.appState = appState;
    this.vessels = appState.translations?.ES?.fleet?.vessels || {};
    this.init();
  }

  init() {
    // Fleet cards are rendered server-side, just add selection handlers
    const buttons = $$('[data-vessel]');
    const legacyButtons = $$('[onclick*="chooseVessel"]');
    (buttons.length ? buttons : legacyButtons).forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        const vessel = button.dataset.vessel || button.getAttribute('onclick')?.match(/chooseVessel\('(.+?)'\)/)?.[1];
        if (vessel) this.selectVessel(vessel);
      });
    });

    // Listen for language changes
    document.addEventListener('bluesail:languagechange', () => this.onLanguageChange());
  }

  selectVessel(vesselId) {
    // Update booking configurator if present
    const booking = this.appState.components.get('booking');
    if (booking) {
      booking.selectVessel(vesselId);
    }

    // Scroll to configurator
    const configurator = $('#configurator-section');
    if (configurator) {
      configurator.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Dispatch event
    document.dispatchEvent(new CustomEvent('bluesail:vesselselect', {
      detail: { vessel: vesselId }
    }));
  }

  onLanguageChange(_lang) {
    // Fleet content is translated via i18n data attributes
    // No additional JS rendering needed
  }

  destroy() {
    // No cleanup needed
  }
}

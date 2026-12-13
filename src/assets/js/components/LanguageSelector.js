/* ==========================================================================
   Bluesail Costa Brava — Language Selector Component
   Handles 10-language ISO code selector
   ========================================================================== */

export class LanguageSelector {
  constructor(appState) {
    this.appState = appState;
    this.select = null;
    this.currentLang = 'ES';
    this.init();
  }

  init() {
    this.select = $('#iso-lang-select');

    if (this.select) {
      this.select.addEventListener('change', (e) => {
        this.changeLanguage(e.target.value);
      });

      // Keyboard support
      this.select.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.select.blur();
        }
      });
    }

    // Listen for external language changes
    document.addEventListener('bluesail:languagechange', (e) => {
      this.updateUI(e.detail.lang);
    });
  }

  changeLanguage(lang) {
    if (lang === this.currentLang) return;

    this.currentLang = lang;

    // Dispatch event for other components
    document.dispatchEvent(new CustomEvent('bluesail:languagechange', {
      detail: { lang }
    }));
  }

  setLanguage(lang) {
    this.currentLang = lang;
    this.updateUI(lang);
  }

  updateUI(lang) {
    if (this.select) {
      this.select.value = lang;
    }

    // Update document lang
    document.documentElement.lang = lang.toLowerCase();
  }

  getCurrentLanguage() {
    return this.currentLang;
  }

  onLanguageChange(lang) {
    this.updateUI(lang);
  }

  onBrandChange(_brand) {
    // No specific brand handling needed
  }

  destroy() {
    if (this.select) {
      this.select.replaceWith(this.select.cloneNode(true));
      this.select = null;
    }
  }
}
/* ==========================================================================
   Bluesail Costa Brava — I18n Module
   Handles 10-language translations with data-i18n attributes
   ========================================================================== */

import baseSpanish from '../../../locales/es.json';
import { legacyTranslations } from '../../../locales/legacyTranslations.js';

const legacyPathMap = {
  brand_catamaran: ['brandModes', 'catamaran'],
  brand_despedidas: ['brandModes', 'despedidas'],
  cta_nuria: ['hero', 'nuriaCta'],
  hero_3d_tip: ['hero', 'threeDTip'],
  cam_1: ['hero', 'cameras', 'aerial'],
  cam_2: ['hero', 'cameras', 'bow'],
  cam_3: ['hero', 'cameras', 'deck'],
  cam_4: ['hero', 'cameras', 'rigging'],
  gallery_title: ['gallery', 'title'],
  fleet_heading: ['fleet', 'title'],
  day_h1: ['hero', 'title'],
  day_p: ['hero', 'lead'],
  day_cta: ['hero', 'primaryCta'],
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function setAtPath(target, path, value) {
  let cursor = target;
  path.slice(0, -1).forEach(key => {
    cursor[key] ??= {};
    cursor = cursor[key];
  });
  cursor[path.at(-1)] = value;
}

function buildTranslations() {
  return Object.fromEntries(Object.entries(legacyTranslations).map(([lang, labels]) => {
    const locale = clone(baseSpanish);
    Object.entries(legacyPathMap).forEach(([source, path]) => {
      if (labels[source]) setAtPath(locale, path, labels[source]);
    });
    return [lang, locale];
  }));
}

const bundledTranslations = buildTranslations();

export class I18n {
  constructor(translations) {
    this.translations = translations || {};
    this.currentLang = 'ES';
    this.fallbackLang = 'ES';
    this.observers = new Set();
  }

  static async loadAll() {
    return bundledTranslations;
  }

  setLanguage(lang) {
    if (!this.translations[lang]) {
      console.warn(`[I18n] Language ${lang} not found, falling back to ${this.fallbackLang}`);
      lang = this.fallbackLang;
    }

    this.currentLang = lang;
    this.translatePage();
    this.notifyObservers(lang);
  }

  getCurrentLanguage() {
    return this.currentLang;
  }

  t(key, params = {}) {
    const keys = key.split('.');
    let value = this.translations[this.currentLang];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // Fallback to fallback language
        value = this.translations[this.fallbackLang];
        for (const fk of keys) {
          if (value && typeof value === 'object' && fk in value) {
            value = value[fk];
          } else {
            return key; // Return key as fallback
          }
        }
        break;
      }
    }

    if (typeof value !== 'string') return key;

    // Replace parameters
    return value.replace(/\{(\w+)\}/g, (match, param) => params[param] || match);
  }

  translatePage() {
    // Translate elements with data-i18n attribute
    $$('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      const translation = this.t(key);

      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        if (el.type === 'submit' || el.type === 'button') {
          el.value = translation;
        } else {
          el.placeholder = translation;
        }
      } else if (el.tagName === 'OPTION') {
        el.textContent = translation;
      } else {
        el.textContent = translation;
      }
    });

    // Translate elements with data-i18n-html (for HTML content)
    $$('[data-i18n-html]').forEach(el => {
      const key = el.dataset.i18nHtml;
      const translation = this.t(key);
      el.innerHTML = translation;
    });

    // Update select options with data-i18n
    $$('select[data-i18n-options]').forEach(select => {
      const prefix = select.dataset.i18nOptions;
      $$('option', select).forEach(option => {
        const key = `${prefix}.${option.value}`;
        const translation = this.t(key);
        if (translation !== key) {
          option.textContent = translation;
        }
      });
    });
  }

  onLanguageChange(callback) {
    this.observers.add(callback);
    return () => this.observers.delete(callback);
  }

  notifyObservers(lang) {
    this.observers.forEach(cb => cb(lang));
  }

  // Helper to get nested translation object
  getNamespace(namespace) {
    return this.translations[this.currentLang]?.[namespace] || {};
  }
}

// Make globally available for legacy compatibility
window.I18n = I18n;

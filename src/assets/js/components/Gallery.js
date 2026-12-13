/* ==========================================================================
   Bluesail Costa Brava — Gallery Component
   Filterable photo gallery with lightbox modal
   ========================================================================== */

export class Gallery {
  constructor(appState) {
    this.appState = appState;
    this.galleryGrid = $('#gallery-grid');
    this.filterButtons = new Map();
    this.currentFilter = 'all';
    this.items = appState.translations?.ES?.galleryItems || [];
    this.init();
  }

  init() {
    // Get filter buttons
    this.filterButtons.set('all', $('#gal-tab-all'));
    this.filterButtons.set('exterior', $('#gal-tab-exterior'));
    this.filterButtons.set('onboard', $('#gal-tab-onboard'));

    this.filterButtons.forEach((button, filter) => {
      if (button) {
        button.addEventListener('click', () => this.filter(filter));
        button.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.filter(filter);
          }
        });
      }
    });

    // Render initial gallery
    this.render();

    // Listen for language changes
    document.addEventListener('bluesail:languagechange', () => this.onLanguageChange());
  }

  filter(filter) {
    if (filter === this.currentFilter) return;

    this.currentFilter = filter;

    // Update button states
    this.filterButtons.forEach((button, f) => {
      if (!button) return;
      const isActive = f === filter;
      button.setAttribute('aria-pressed', String(isActive));
      if (isActive) {
        button.classList.add('bg-[#0E7490]', 'text-white');
        button.classList.remove('opacity-75');
      } else {
        button.classList.remove('bg-[#0E7490]', 'text-white');
        button.classList.add('opacity-75');
      }
    });

    // Re-render
    this.render();
  }

  render() {
    if (!this.galleryGrid) return;

    const filteredItems = this.currentFilter === 'all'
      ? this.items
      : this.items.filter(item => item.cat === this.currentFilter);

    this.galleryGrid.innerHTML = filteredItems.map(item => `
      <article class="gallery-item reveal" data-gallery-id="${item.id}" tabindex="0" role="button" aria-label="${this.escapeHtml(item.title)}">
        <div class="aspect-[4/3] overflow-hidden relative">
          <img
            src="${this.escapeHtml(item.url)}"
            alt=""
            loading="lazy"
            width="800"
            height="600"
            class="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          >
          <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
        </div>
        <div class="gallery-item-content p-4">
          <span class="gallery-item-cat">${this.escapeHtml(item.catLabel)}</span>
          <h3 class="gallery-item-title font-serif text-xl font-bold mt-1">${this.escapeHtml(item.title)}</h3>
        </div>
      </article>
    `).join('');

    // Add click/keyboard handlers for lightbox
    $$('.gallery-item', this.galleryGrid).forEach(item => {
      item.addEventListener('click', () => this.openLightbox(item.dataset.galleryId));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.openLightbox(item.dataset.galleryId);
        }
      });
    });
  }

  openLightbox(itemId) {
    const item = this.items.find(i => i.id === itemId);
    if (!item) return;

    const modal = this.appState.components.get('modals');
    if (modal) {
      modal.open('lightbox', { item });
    }
  }

  onLanguageChange(lang) {
    const t = this.appState.translations?.[lang];
    if (!t) return;

    this.items = t.galleryItems || this.items;

    // Update filter button labels
    this.filterButtons.forEach((button, filter) => {
      if (button) {
        const span = button.querySelector('[data-i18n]');
        if (span && t.gallery?.filters?.[filter]) {
          span.textContent = t.gallery.filters[filter];
        }
      }
    });

    // Re-render with new language
    this.render();
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  destroy() {
    this.filterButtons.forEach(button => {
      button.replaceWith(button.cloneNode(true));
    });
    this.filterButtons.clear();
  }
}
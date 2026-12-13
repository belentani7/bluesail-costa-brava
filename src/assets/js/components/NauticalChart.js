/* ==========================================================================
   Bluesail Costa Brava — Nautical Chart Component
   Interactive SVG chart with port selection
   ========================================================================== */

export class NauticalChart {
  constructor(appState) {
    this.appState = appState;
    this.ports = appState.translations?.ES?.ports?.ports || {};
    this.currentPort = 'blanes';
    this.portDots = new Map();
    this.init();
  }

  init() {
    // Get port dots from SVG
    const portIds = ['blanes', 'fenals', 'lloret', 'tossa'];
    portIds.forEach(id => {
      const dot = $(`#port-dot-${id}`);
      if (dot) {
        this.portDots.set(id, dot);
        dot.addEventListener('click', () => this.focusPort(id));
        dot.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.focusPort(id);
          }
        });
      }
    });

    // Render port cards
    this.renderPortCards();

    // Listen for language changes
    document.addEventListener('bluesail:languagechange', () => this.onLanguageChange());
  }

  renderPortCards() {
    const container = $('#ports-cards-container');
    if (!container) return;

    container.innerHTML = Object.entries(this.ports).map(([id, port]) => `
      <article class="port-card reveal ${id === this.currentPort ? 'ring-2 ring-cyan-400' : ''}" data-port-id="${id}" tabindex="0" role="button" aria-label="${this.escapeHtml(port.title)}" aria-current="${id === this.currentPort ? 'true' : 'false'}">
        <div class="port-card-header">
          <div>
            <h4 class="port-card-title">${this.escapeHtml(port.title)}</h4>
            <p class="port-card-spot">${this.escapeHtml(port.spot)}</p>
            <p class="port-card-gps">${this.escapeHtml(port.gps)}</p>
            <p class="port-card-hours">${this.escapeHtml(port.hours)}</p>
          </div>
          <div class="port-card-active ${id === this.currentPort ? '' : 'hidden'}" aria-hidden="true"></div>
        </div>
      </article>
    `).join('');

    // Add click handlers to cards
    $$('.port-card', container).forEach(card => {
      card.addEventListener('click', () => this.focusPort(card.dataset.portId));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.focusPort(card.dataset.portId);
        }
      });
    });
  }

  focusPort(portId) {
    if (portId === this.currentPort) return;

    this.currentPort = portId;

    // Update SVG dots
    this.portDots.forEach((dot, id) => {
      const isActive = id === portId;
      dot.setAttribute('aria-current', String(isActive));
      const halo = $(`#port-halo-${id}`, dot);
      if (halo) {
        if (isActive) {
          halo.setAttribute('r', '22');
          halo.style.opacity = '0.35';
        } else {
          halo.setAttribute('r', id === 'blanes' ? '22' : '16');
          halo.style.opacity = '0.16';
        }
      }
    });

    // Update port cards
    $$('.port-card').forEach(card => {
      const isActive = card.dataset.portId === portId;
      card.setAttribute('aria-current', String(isActive));
      card.classList.toggle('ring-2', isActive);
      card.classList.toggle('ring-cyan-400', isActive);

      const activeIndicator = card.querySelector('.port-card-active');
      if (activeIndicator) {
        activeIndicator.classList.toggle('hidden', !isActive);
      }
    });
  }

  onLanguageChange(lang) {
    const t = this.appState.translations?.[lang];
    if (!t) return;

    this.ports = t.ports?.ports || this.ports;

    // Re-render port cards
    this.renderPortCards();

    // Update section title
    const sectionTitle = $('#ports-heading');
    if (sectionTitle && t.ports?.title) {
      sectionTitle.textContent = t.ports.title;
    }

    const subtitle = $('.section-description');
    if (subtitle && t.ports?.subtitle) {
      subtitle.textContent = t.ports.subtitle;
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  destroy() {
    this.portDots.forEach(dot => {
      dot.replaceWith(dot.cloneNode(true));
    });
    this.portDots.clear();
  }
}
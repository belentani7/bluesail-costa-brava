/* ==========================================================================
   Bluesail Costa Brava — Deck Plan Component
   Interactive SVG deck zones with camera sync
   ========================================================================== */

export class DeckPlan {
  constructor(appState) {
    this.appState = appState;
    this.zones = appState.translations?.ES?.deckPlan?.zones || {};
    this.currentZone = 1;
    this.svgZones = new Map(); // zone number -> SVG group element
    this.zoneButtons = new Map(); // zone number -> button element
    this.init();
  }

  init() {
    // Get SVG zone groups
    for (let i = 1; i <= 5; i++) {
      const zoneGroup = $(`#dz-zone-${i}`);
      if (zoneGroup) {
        this.svgZones.set(i, zoneGroup);
        zoneGroup.addEventListener('click', () => this.selectZone(i));
        zoneGroup.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.selectZone(i);
          }
        });
      }
    }

    // Get zone selector buttons
    for (let i = 1; i <= 5; i++) {
      const btn = $(`#dz-btn-${i}`);
      if (btn) {
        this.zoneButtons.set(i, btn);
        btn.addEventListener('click', () => this.selectZone(i));
      }
    }

    // Camera button
    const camBtn = $('#dz-cam-btn');
    if (camBtn) {
      camBtn.addEventListener('click', () => this.jumpToCamera());
    }

    // Listen for language changes
    document.addEventListener('bluesail:languagechange', () => this.onLanguageChange());
  }

  selectZone(zoneNumber) {
    if (zoneNumber === this.currentZone) return;

    this.currentZone = zoneNumber;

    // Update SVG zones
    this.svgZones.forEach((group, num) => {
      const isActive = num === zoneNumber;
      group.setAttribute('aria-current', String(isActive));
      if (isActive) {
        group.classList.add('ring-2', 'ring-cyan-400');
      } else {
        group.classList.remove('ring-2', 'ring-cyan-400');
      }
    });

    // Update selector buttons
    this.zoneButtons.forEach((btn, num) => {
      const isActive = num === zoneNumber;
      btn.setAttribute('aria-pressed', String(isActive));
      if (isActive) {
        btn.classList.add('border-cyan-500', 'text-cyan-600');
        btn.classList.remove('border-current/20');
      } else {
        btn.classList.remove('border-cyan-500', 'text-cyan-600');
        btn.classList.add('border-current/20');
      }
    });

    // Update inspector panel
    this.updateInspector(zoneNumber);
  }

  updateInspector(zoneNumber) {
    const zone = this.zones[zoneNumber];
    if (!zone) return;

    const badge = $('#dz-badge');
    const title = $('#dz-title');
    const desc = $('#dz-desc');
    const spec = $('#dz-spec');
    const camBtn = $('#dz-cam-btn');

    if (badge) badge.textContent = zone.badge;
    if (title) title.textContent = zone.title;
    if (desc) desc.textContent = zone.desc;
    if (spec) spec.textContent = zone.spec;
    if (camBtn) camBtn.dataset.camera = zone.cam;
  }

  jumpToCamera() {
    const camBtn = $('#dz-cam-btn');
    const camera = camBtn?.dataset?.camera;
    if (camera) {
      const hero3D = this.appState.components.get('hero3D');
      if (hero3D) {
        hero3D.moveCamera(camera);
      }
    }
  }

  onLanguageChange(lang) {
    const t = this.appState.translations?.[lang];
    if (!t) return;

    this.zones = t.deckPlan?.zones || this.zones;

    // Update inspector for current zone
    this.updateInspector(this.currentZone);

    // Update zone button labels
    this.zoneButtons.forEach((btn, num) => {
      const span = btn.querySelector('[data-i18n]') || btn;
      if (t.deckPlan?.zones?.[num]?.title) {
        // Extract zone number from title
        const title = t.deckPlan.zones[num].title;
        span.textContent = title;
      }
    });

    // Update section title
    const sectionTitle = $('#deckplan-heading');
    if (sectionTitle && t.deckPlan?.title) {
      sectionTitle.textContent = t.deckPlan.title;
    }
  }

  destroy() {
    this.svgZones.forEach(group => {
      group.replaceWith(group.cloneNode(true));
    });
    this.svgZones.clear();

    this.zoneButtons.forEach(btn => {
      btn.replaceWith(btn.cloneNode(true));
    });
    this.zoneButtons.clear();
  }
}
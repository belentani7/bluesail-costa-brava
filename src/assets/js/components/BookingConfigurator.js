/* ==========================================================================
   Bluesail Costa Brava — Booking Configurator Component
   Smart booking form with live pricing, capacity, and vegan 48h rule
   ========================================================================== */

export class BookingConfigurator {
  constructor(appState) {
    this.appState = appState;
    this.form = $('#booking-config-form');
    this.summary = null;

    // State
    this.state = {
      vessel: 'sensation',
      port: 'blanes',
      date: '',
      slot: '10:30',
      adults: 2,
      children: 0,
      infants: 0,
      vegan: 0,
      extras: {
        openbar: false,
        vippack: false,
        bus: false,
        drone: false
      },
      holder: '',
      contact: ''
    };

    // Vessel data
    this.vessels = {
      sensation: { type: 'per_pax', cap: 146, booked: 28, adult: 48, child: 22 },
      vip22: { type: 'flat', cap: 22, booked: 0, price: 1290 },
      horizon25: { type: 'flat', cap: 25, booked: 0, price: 1550 },
      speedboat: { type: 'flat', cap: 12, booked: 0, price: 350 }
    };

    this.extrasPrices = {
      openbar: { type: 'per_pax', price: 18 },
      vippack: { type: 'flat', price: 95 },
      bus: { type: 'per_pax', price: 14 },
      drone: { type: 'flat', price: 120 }
    };

    this.init();
  }

  init() {
    if (!this.form) return;

    // Get form elements
    this.elements = {
      vessel: $('#in-vessel'),
      port: $('#in-port'),
      date: $('#in-date'),
      slot: $('#in-slot'),
      adults: {
        minus: $('#adults-minus') || $('[onclick*="stepPax(\'adults\', -1)"]'),
        value: $('#val-adults'),
        plus: $('#adults-plus') || $('[onclick*="stepPax(\'adults\', 1)"]')
      },
      children: {
        minus: $('#children-minus') || $('[onclick*="stepPax(\'children\', -1)"]'),
        value: $('#val-children'),
        plus: $('#children-plus') || $('[onclick*="stepPax(\'children\', 1)"]')
      },
      infants: {
        minus: $('#infants-minus') || $('[onclick*="stepPax(\'infants\', -1)"]'),
        value: $('#val-infants'),
        plus: $('#infants-plus') || $('[onclick*="stepPax(\'infants\', 1)"]')
      },
      vegan: {
        minus: $('#vegan-minus') || $('[onclick*="stepPax(\'vegan\', -1)"]'),
        value: $('#val-vegan'),
        plus: $('#vegan-plus') || $('[onclick*="stepPax(\'vegan\', 1)"]')
      },
      holder: $('#in-holder'),
      contact: $('#in-email'),
      submitDirect: $('#btn-direct-confirm'),
      submitGateway: $('#btn-gateway') || $('[onclick*="openGatewayModal"]'),
      alerts: {
        maintenance: $('#alert-maintenance'),
        charterConflict: $('#alert-charter-conflict'),
        capacityMax: $('#alert-capacity-max'),
        vegan48h: $('#alert-vegan-48h')
      }
    };

    // Bind events
    this.bindEvents();

    // Set minimum date
    this.setMinDate();

    // Initial quote
    this.updateQuote();

    // Listen for language changes
    document.addEventListener('bluesail:languagechange', () => this.onLanguageChange());
  }

  bindEvents() {
    // Vessel change
    if (this.elements.vessel) {
      this.elements.vessel.addEventListener('change', () => {
        this.state.vessel = this.elements.vessel.value;
        this.updateQuote();
      });
    }

    // Port change
    if (this.elements.port) {
      this.elements.port.addEventListener('change', () => {
        this.state.port = this.elements.port.value;
        this.updateQuote();
      });
    }

    // Date change
    if (this.elements.date) {
      this.elements.date.addEventListener('change', () => {
        this.state.date = this.elements.date.value;
        this.updateQuote();
        this.checkVegan48hRule();
      });
    }

    // Slot change
    if (this.elements.slot) {
      this.elements.slot.addEventListener('change', () => {
        this.state.slot = this.elements.slot.value;
        this.updateQuote();
        this.checkVegan48hRule();
      });
    }

    // Passenger steppers
    ['adults', 'children', 'infants', 'vegan'].forEach(type => {
      const { minus, plus } = this.elements[type];
      if (minus) {
        minus.addEventListener('click', () => this.stepPax(type, -1));
      }
      if (plus) {
        plus.addEventListener('click', () => this.stepPax(type, 1));
      }
    });

    // Extras checkboxes
    $$('#ext-openbar, #ext-vippack, #ext-bus, #ext-drone').forEach(checkbox => {
      checkbox.addEventListener('change', () => {
        const key = checkbox.id.replace('ext-', '');
        this.state.extras[key] = checkbox.checked;
        this.updateQuote();
      });
    });

    // Holder/contact inputs
    if (this.elements.holder) {
      this.elements.holder.addEventListener('input', () => {
        this.state.holder = this.elements.holder.value;
        this.updateQuote();
      });
    }

    if (this.elements.contact) {
      this.elements.contact.addEventListener('input', () => {
        this.state.contact = this.elements.contact.value;
        this.updateQuote();
      });
    }

    // Submit buttons
    if (this.elements.submitDirect) {
      this.elements.submitDirect.addEventListener('click', (e) => {
        e.preventDefault();
        this.submit('direct');
      });
    }

    if (this.elements.submitGateway) {
      this.elements.submitGateway.addEventListener('click', (e) => {
        e.preventDefault();
        this.openGatewayModal();
      });
    }

    // Form submit
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submit('direct');
    });
  }

  setMinDate() {
    if (!this.elements.date) return;
    const now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    this.elements.date.min = today;
    if (!this.state.date) {
      this.state.date = today;
      this.elements.date.value = today;
    }
  }

  stepPax(type, delta) {
    const vessel = this.vessels[this.state.vessel];
    if (!vessel) return;

    const current = this.state[type] || 0;
    let next = current + delta;

    // Validation
    if (type === 'adults' && next < 1) next = 1;
    if (next < 0) next = 0;

    // Capacity check for per_pax vessels
    if (vessel.type === 'per_pax') {
      const totalPax = (this.state.adults || 0) + (this.state.children || 0) + (this.state.infants || 0) - (type === 'adults' ? current : 0) + next;
      const available = vessel.cap - vessel.booked;
      if (totalPax > available) {
        this.showAlert('capacityMax');
        return;
      }
    }

    this.state[type] = next;
    this.updatePaxDisplay(type);
    this.updateQuote();
    this.checkVegan48hRule();
  }

  updatePaxDisplay(type) {
    const { value } = this.elements[type];
    if (value) value.textContent = this.state[type] || 0;
  }

  checkVegan48hRule() {
    if (!this.state.date || !this.elements.date) return;

    const selectedDate = new Date(this.state.date);
    const now = new Date();
    const diffHours = (selectedDate - now) / (1000 * 60 * 60);

    const vegan48hAlert = this.elements.alerts.vegan48h;
    if (vegan48hAlert) {
      vegan48hAlert.classList.toggle('hidden', diffHours >= 48 || this.state.vegan === 0);
    }

    // Also block vegan stepper if < 48h
    if (diffHours < 48 && this.state.vegan > 0) {
      this.state.vegan = 0;
      this.updatePaxDisplay('vegan');
    }
  }

  showAlert(alertName) {
    const alert = this.elements.alerts[alertName];
    if (alert) {
      alert.classList.remove('hidden');
      // Auto-hide after 5 seconds
      setTimeout(() => alert.classList.add('hidden'), 5000);
    }
  }

  selectVessel(vesselId) {
    if (this.elements.vessel && this.vessels[vesselId]) {
      this.elements.vessel.value = vesselId;
      this.state.vessel = vesselId;
      this.updateQuote();
    }
  }

  updateQuote() {
    const vessel = this.vessels[this.state.vessel];
    if (!vessel) return;

    // Calculate price
    let basePrice = 0;
    if (vessel.type === 'per_pax') {
      basePrice = (this.state.adults * vessel.adult) + (this.state.children * vessel.child);
    } else {
      basePrice = vessel.price;
    }

    // Extras
    let extrasPrice = 0;
    const totalPax = this.state.adults + this.state.children;
    Object.entries(this.state.extras).forEach(([key, enabled]) => {
      if (enabled) {
        const extra = this.extrasPrices[key];
        if (extra.type === 'per_pax') {
          extrasPrice += extra.price * totalPax;
        } else {
          extrasPrice += extra.price;
        }
      }
    });

    // Partner discount (if from El Racó de la Patricia)
    const urlParams = new URLSearchParams(window.location.search);
    const hasPartnerDiscount = urlParams.get('ref') === 'raco-patricia';
    const discount = hasPartnerDiscount ? Math.round(basePrice * 0.1) : 0;

    const total = basePrice + extrasPrice - discount;

    // Update summary panel
    this.updateSummary({
      vessel: this.getVesselName(this.state.vessel),
      port: this.getPortName(this.state.port),
      date: this.state.date,
      slot: this.state.slot,
      adults: this.state.adults,
      children: this.state.children,
      infants: this.state.infants,
      vegan: this.state.vegan,
      extras: this.state.extras,
      basePrice,
      extrasPrice,
      discount,
      total,
      hasPartnerDiscount
    });

    // Update boarding pass preview
    this.updateBoardingPass({
      locator: this.generateLocator(),
      vessel: this.getVesselName(this.state.vessel),
      port: `${this.getPortName(this.state.port)} · ${this.state.slot}`,
      holder: this.state.holder || '—',
      pax: `${this.state.adults} Ad${this.state.children > 0 ? ` · ${this.state.children} Ni` : ''}${this.state.vegan > 0 ? ` · ${this.state.vegan} Tofu` : ''}`,
      amount: `${total.toFixed(2).replace('.', ',')} €`
    });
  }

  updateSummary(data) {
    // Vessel name
    const vesselName = $('#sum-vessel');
    if (vesselName) vesselName.textContent = data.vessel;

    // Port & time
    const portTime = $('#sum-port-time');
    if (portTime) portTime.textContent = `${data.port} · ${data.slot}`;

    // Date
    const date = $('#sum-date');
    if (date) date.textContent = this.formatDate(data.date);

    // Passengers
    const pax = $('#sum-pax');
    if (pax) {
      let paxStr = `${data.adults} Adulto${data.adults !== 1 ? 's' : ''}`;
      if (data.children > 0) paxStr += ` · ${data.children} Niño${data.children !== 1 ? 's' : ''}`;
      pax.textContent = paxStr;
    }

    // Food
    const food = $('#sum-food');
    if (food) {
      food.textContent = data.vegan > 0 ? 'BBQ Mediterránea + Menú Vegano Tofu' : 'BBQ Mediterránea';
    }

    // Extras
    const extras = $('#sum-extras');
    if (extras) {
      extras.textContent = `${data.extrasPrice.toFixed(2).replace('.', ',')} €`;
    }

    // Partner discount
    const partnerRow = $('#sum-partner-row');
    const partnerDisc = $('#sum-partner-disc');
    if (partnerRow && partnerDisc) {
      if (data.hasPartnerDiscount && data.discount > 0) {
        partnerRow.classList.remove('hidden');
        partnerDisc.textContent = `-${data.discount.toFixed(2).replace('.', ',')} €`;
      } else {
        partnerRow.classList.add('hidden');
      }
    }

    // Total
    const total = $('#sum-total');
    if (total) {
      total.textContent = `${data.total.toFixed(2).replace('.', ',')} €`;
    }

    // Update WhatsApp link
    this.updateWhatsAppLink(data);
  }

  updateBoardingPass(data) {
    const bpLocator = $('#bp-locator');
    const bpVessel = $('#bp-vessel');
    const bpPort = $('#bp-port');
    const bpHolder = $('#bp-holder');
    const bpPax = $('#bp-pax');
    const bpAmount = $('#bp-amount');

    if (bpLocator) bpLocator.textContent = data.locator;
    if (bpVessel) bpVessel.textContent = data.vessel;
    if (bpPort) bpPort.textContent = data.port;
    if (bpHolder) bpHolder.textContent = data.holder;
    if (bpPax) bpPax.textContent = data.pax;
    if (bpAmount) bpAmount.textContent = data.amount;
  }

  updateWhatsAppLink(data) {
    const link = $('#whatsapp-capitania-link');
    if (!link) return;

    const message = [
      'Hola Bluesail Costa Brava',
      `Quiero reservar: ${data.vessel}`,
      `Puerto: ${data.port} · ${data.slot}`,
      `Fecha: ${this.formatDate(data.date)}`,
      `Pasajeros: ${data.adults} adultos${data.children > 0 ? `, ${data.children} niños` : ''}`,
      data.vegan > 0 ? `${data.vegan} menús veganos` : '',
      `Extras: ${Object.entries(data.extras).filter(([,v]) => v).map(([k]) => k).join(', ') || 'Ninguno'}`,
      `Total: ${data.total.toFixed(2).replace('.', ',')} €`,
      `Titular: ${this.state.holder || '—'}`
    ].filter(Boolean).join('\n');

    link.href = `https://wa.me/34600000000?text=${encodeURIComponent(message)}`;
  }

  getVesselName(id) {
    const names = {
      sensation: 'Maxi Catamarán "Sensation"',
      vip22: 'Catamarán "Sensation VIP 22"',
      horizon25: 'Catamarán "Costa Brava Horizon 25"',
      speedboat: 'Speed Boat "Cuevas de Tossa"'
    };
    return names[id] || id;
  }

  getPortName(id) {
    const names = {
      blanes: 'Blanes — S\'Abanell',
      fenals: 'Platja de Fenals',
      lloret: 'Lloret de Mar — Playa Grande',
      tossa: 'Tossa de Mar — Playa Gran'
    };
    return names[id] || id;
  }

  formatDate(dateStr) {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  generateLocator() {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 9000) + 1000;
    return `BS-${year}-${random}`;
  }

  submit(type) {
    if (!this.validateForm()) return;

    const boardingPass = $('#boarding-pass-card');
    const summaryCard = $('.summary-card');

    if (boardingPass) {
      boardingPass.classList.remove('hidden');
    }

    if (summaryCard) {
      summaryCard.style.opacity = '0.7';
      summaryCard.style.pointerEvents = 'none';
    }

    // Scroll to boarding pass
    if (boardingPass) {
      boardingPass.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Dispatch event
    document.dispatchEvent(new CustomEvent('bluesail:booking-submit', {
      detail: { type, state: { ...this.state } }
    }));

    // Analytics / tracking could go here
    console.log('[Booking] Submitted:', { type, state: this.state });
  }

  validateForm() {
    if (!this.state.holder.trim()) {
      this.showFieldError('holder');
      return false;
    }

    if (!this.state.contact.trim()) {
      this.showFieldError('contact');
      return false;
    }

    if (!this.state.date) {
      this.showFieldError('date');
      return false;
    }

    const vessel = this.vessels[this.state.vessel];
    if (vessel.type === 'per_pax') {
      const totalPax = this.state.adults + this.state.children + this.state.infants;
      const available = vessel.cap - vessel.booked;
      if (totalPax > available) {
        this.showAlert('capacityMax');
        return false;
      }
    }

    return true;
  }

  showFieldError(field) {
    const input = this.elements[field];
    if (input) {
      input.focus();
      input.style.borderColor = 'var(--color-coral-vip)';
      setTimeout(() => {
        input.style.borderColor = '';
      }, 3000);
    }
  }

  openWhatsApp() {
    this.submit('whatsapp');
  }

  openEmail() {
    if (!this.validateForm()) return;

    const subject = encodeURIComponent('Reserva Bluesail Costa Brava');
    const body = encodeURIComponent(this.composeMessage());
    window.location.href = `mailto:info@bluesailcostabrava.com?subject=${subject}&body=${body}`;
  }

  copyToClipboard() {
    if (!this.validateForm()) return;

    const text = this.composeMessage();
    const copyPromise = navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('Clipboard API unavailable'));
    copyPromise.then(() => {
      const copyBtn = $('#copy');
      if (copyBtn) {
        const originalText = copyBtn.textContent;
        copyBtn.textContent = '¡Copiado!';
        setTimeout(() => copyBtn.textContent = originalText, 2000);
      }
    }).catch(() => {
      const copyBtn = $('#copy');
      if (copyBtn) copyBtn.textContent = 'Selecciona y copia el resumen';
    });
  }

  composeMessage() {
    const vessel = this.getVesselName(this.state.vessel);
    const port = this.getPortName(this.state.port);
    const date = this.formatDate(this.state.date);
    return [
      'Reserva Bluesail Costa Brava',
      `Embarcación: ${vessel}`,
      `Puerto: ${port} · ${this.state.slot}`,
      `Fecha: ${date}`,
      `Pasajeros: ${this.state.adults} adultos${this.state.children > 0 ? `, ${this.state.children} niños` : ''}${this.state.infants > 0 ? `, ${this.state.infants} bebés` : ''}`,
      this.state.vegan > 0 ? `Menús veganos: ${this.state.vegan}` : '',
      `Extras: ${Object.entries(this.state.extras).filter(([,v]) => v).map(([k]) => k).join(', ') || 'Ninguno'}`,
      `Titular: ${this.state.holder}`,
      `Contacto: ${this.state.contact}`,
      `Total: ${this.calculateTotal().toFixed(2).replace('.', ',')} €`
    ].filter(Boolean).join('\n');
  }

  calculateTotal() {
    const vessel = this.vessels[this.state.vessel];
    let basePrice = 0;
    if (vessel.type === 'per_pax') {
      basePrice = (this.state.adults * vessel.adult) + (this.state.children * vessel.child);
    } else {
      basePrice = vessel.price;
    }

    let extrasPrice = 0;
    const totalPax = this.state.adults + this.state.children;
    Object.entries(this.state.extras).forEach(([key, enabled]) => {
      if (enabled) {
        const extra = this.extrasPrices[key];
        if (extra.type === 'per_pax') {
          extrasPrice += extra.price * totalPax;
        } else {
          extrasPrice += extra.price;
        }
      }
    });

    const urlParams = new URLSearchParams(window.location.search);
    const hasPartnerDiscount = urlParams.get('ref') === 'raco-patricia';
    const discount = hasPartnerDiscount ? Math.round(basePrice * 0.1) : 0;

    return basePrice + extrasPrice - discount;
  }

  onLanguageChange(_lang) {
    // Form labels are handled by i18n data attributes
    // Re-render summary with new language
    this.updateQuote();
  }

  destroy() {
    // Cleanup event listeners would go here
  }
}

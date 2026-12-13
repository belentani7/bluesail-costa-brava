/* ==========================================================================
   Bluesail Costa Brava — Ops Portal Component
   Lluís Ops: fleet management, bookings, embed generator, exports
   ========================================================================== */

export class OpsPortal {
  constructor(appState) {
    this.appState = appState;
    this.bookings = this.loadBookings();
    this.maintenance = {
      sensation: false,
      vip22: false,
      horizon25: false,
      speedboat: false
    };
    this.init();
  }

  init() {
    // Maintenance toggles
    $$('[data-maintenance-vessel], [onclick*="toggleMaintenance"]').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        const vessel = checkbox.dataset.maintenanceVessel || checkbox.id.replace('maint-', '');
        this.toggleMaintenance(vessel, e.target.checked);
      });
    });

    // Export buttons
    const csvBtn = $('[data-export="csv"]') || $('[onclick*="downloadOpsExport(\'csv\')"]');
    const jsonBtn = $('[data-export="json"]') || $('[onclick*="downloadOpsExport(\'json\')"]');
    if (csvBtn) csvBtn.addEventListener('click', () => this.downloadExport('csv'));
    if (jsonBtn) jsonBtn.addEventListener('click', () => this.downloadExport('json'));

    // Copy embed snippet
    const copyBtn = $('[data-action="copy-embed"]') || $('[onclick*="copyEmbedSnippet"]');
    if (copyBtn) copyBtn.addEventListener('click', () => this.copyEmbedSnippet());

    // Render bookings table
    this.renderBookings();
    this.updateKPIs();

    // Listen for booking submissions
    document.addEventListener('bluesail:booking-submit', (e) => {
      this.addBooking(e.detail.state);
    });

    // Listen for language changes
    document.addEventListener('bluesail:languagechange', () => this.onLanguageChange());
  }

  loadBookings() {
    try {
      const stored = localStorage.getItem('bluesail-bookings');
      return stored ? JSON.parse(stored) : this.getDemoBookings();
    } catch {
      return this.getDemoBookings();
    }
  }

  getDemoBookings() {
    return [
      {
        id: 'BS-2026-4910',
        holder: 'Laura Martínez',
        vessel: 'sensation',
        port: 'blanes',
        date: '2026-01-20',
        slot: '10:30',
        adults: 2,
        children: 0,
        vegan: 0,
        total: 96
      },
      {
        id: 'BS-2026-4911',
        holder: 'Carlos Ruiz',
        vessel: 'vip22',
        port: 'tossa',
        date: '2026-01-25',
        slot: '18:30',
        adults: 10,
        children: 0,
        vegan: 2,
        total: 1290
      },
      {
        id: 'BS-2026-4912',
        holder: 'María González',
        vessel: 'horizon25',
        port: 'fenals',
        date: '2026-02-01',
        slot: '14:30',
        adults: 15,
        children: 3,
        vegan: 1,
        total: 1550
      }
    ];
  }

  saveBookings() {
    try {
      localStorage.setItem('bluesail-bookings', JSON.stringify(this.bookings));
    } catch (error) {
      console.warn('[Ops] Could not persist local bookings:', error);
    }
  }

  renderBookings() {
    const tbody = $('#ops-bookings-tbody');
    if (!tbody) return;

    tbody.innerHTML = this.bookings.map(booking => `
      <tr>
        <td class="p-3 font-mono">${booking.id}</td>
        <td class="p-3">${this.escapeHtml(booking.holder)}</td>
        <td class="p-3">${this.getVesselName(booking.vessel)} / ${this.getPortName(booking.port)}</td>
        <td class="p-3">${this.formatDate(booking.date)} · ${booking.slot}</td>
        <td class="p-3">${booking.adults} Ad${booking.children > 0 ? ` · ${booking.children} Ni` : ''}${booking.vegan > 0 ? ` · ${booking.vegan} Tofu` : ''}</td>
        <td class="p-3 font-mono">${booking.total.toLocaleString()} €</td>
        <td class="p-3 text-right">
          <div class="flex items-center justify-end gap-2">
            <button type="button" onclick="window.Bluesail.getComponent('ops').reprintBoarding('${booking.id}')" class="px-2 py-1 text-xs border border-current/20 rounded hover:bg-current/5">Reimprimir</button>
            <button type="button" onclick="window.Bluesail.getComponent('ops').cancelBooking('${booking.id}')" class="px-2 py-1 text-xs border border-rose-500/40 text-rose-700 rounded hover:bg-rose-500/10">Cancelar</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  addBooking(state) {
    const vessel = this.appState.components.get('booking')?.vessels?.[state.vessel];
    let total = 0;
    if (vessel) {
      if (vessel.type === 'per_pax') {
        total = (state.adults * vessel.adult) + (state.children * vessel.child);
      } else {
        total = vessel.price;
      }
      // Add extras
      const extrasPrices = { openbar: 18, vippack: 95, bus: 14, drone: 120 };
      const totalPax = state.adults + state.children;
      Object.entries(state.extras).forEach(([key, enabled]) => {
        if (enabled) {
          const extra = extrasPrices[key];
          if (key === 'openbar' || key === 'bus') {
            total += extra * totalPax;
          } else {
            total += extra;
          }
        }
      });
    }

    const booking = {
      id: `BS-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000) + 1000}`,
      holder: state.holder,
      vessel: state.vessel,
      port: state.port,
      date: state.date,
      slot: state.slot,
      adults: state.adults,
      children: state.children,
      vegan: state.vegan,
      total
    };

    this.bookings.unshift(booking);
    this.saveBookings();
    this.renderBookings();
    this.updateKPIs();
  }

  cancelBooking(id) {
    if (!confirm('¿Cancelar esta reserva?')) return;
    this.bookings = this.bookings.filter(b => b.id !== id);
    this.saveBookings();
    this.renderBookings();
    this.updateKPIs();
  }

  reprintBoarding(id) {
    const booking = this.bookings.find(b => b.id === id);
    if (!booking) return;

    const bookingComponent = this.appState.components.get('booking');
    if (bookingComponent) {
      // Populate form with booking data
      bookingComponent.state = {
        ...bookingComponent.state,
        vessel: booking.vessel,
        port: booking.port,
        date: booking.date,
        slot: booking.slot,
        adults: booking.adults,
        children: booking.children,
        infants: 0,
        vegan: booking.vegan,
        holder: booking.holder
      };
      bookingComponent.updateQuote();

      // Show boarding pass
      const bp = $('#boarding-pass-card');
      if (bp) bp.classList.remove('hidden');

      // Close ops modal
      this.appState.components.get('modals')?.close('ops');

      // Scroll to booking
      const configurator = $('#configurator-section');
      if (configurator) configurator.scrollIntoView({ behavior: 'smooth' });
    }
  }

  toggleMaintenance(vessel, enabled) {
    this.maintenance[vessel] = enabled;

    // Notify booking component
    const booking = this.appState.components.get('booking');
    if (booking) {
      booking.checkMaintenance(vessel);
    }

    // Update KPI
    this.updateKPIs();
  }

  updateKPIs() {
    // Revenue
    const revenue = this.bookings.reduce((sum, b) => sum + b.total, 0);
    const kpiRev = $('#ops-kpi-rev');
    if (kpiRev) kpiRev.textContent = `${revenue.toLocaleString()} €`;

    // Total pax
    const pax = this.bookings.reduce((sum, b) => sum + b.adults + b.children, 0);
    const kpiPax = $('#ops-kpi-pax');
    if (kpiPax) kpiPax.textContent = `${pax} pax`;

    // Active trips
    const trips = new Set(this.bookings.map(b => b.date)).size;
    const kpiTrips = $('#ops-kpi-trips');
    if (kpiTrips) kpiTrips.textContent = `${trips}`;

    // Tofu alerts
    const tofu = this.bookings.reduce((sum, b) => sum + b.vegan, 0);
    const kpiTofu = $('#ops-kpi-tofu');
    if (kpiTofu) kpiTofu.textContent = `${tofu} menús`;
  }

  downloadExport(format) {
    if (format === 'csv') {
      this.downloadCSV();
    } else {
      this.downloadJSON();
    }
  }

  downloadCSV() {
    const headers = ['Localizador', 'Titular', 'Embarcación', 'Puerto', 'Fecha', 'Hora', 'Adultos', 'Niños', 'Tofu', 'Importe'];
    const rows = this.bookings.map(b => [
      b.id,
      b.holder,
      this.getVesselName(b.vessel),
      this.getPortName(b.port),
      b.date,
      b.slot,
      b.adults,
      b.children,
      b.vegan,
      b.total
    ]);

    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    this.downloadFile(csv, `bluesail-bookings-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
  }

  downloadJSON() {
    const data = {
      exportedAt: new Date().toISOString(),
      bookings: this.bookings,
      maintenance: this.maintenance
    };
    this.downloadFile(JSON.stringify(data, null, 2), `bluesail-ops-${new Date().toISOString().split('T')[0]}.json`, 'application/json');
  }

  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  copyEmbedSnippet() {
    const textarea = $('#ops-embed-code');
    if (!textarea) return;

    textarea.select();
    try {
      document.execCommand('copy');
      const btn = $('[data-action="copy-embed"]') || $('[onclick*="copyEmbedSnippet"]');
      if (btn) {
        const original = btn.textContent;
        btn.textContent = '¡Copiado!';
        setTimeout(() => btn.textContent = original, 2000);
      }
    } catch (e) {
      console.warn('[Ops] Could not copy:', e);
    }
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
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  onLanguageChange(_lang) {
    // Update table headers and labels via i18n
  }

  onBrandChange(_brand) {
    // No specific handling needed
  }

  destroy() {
    // Cleanup
  }
}

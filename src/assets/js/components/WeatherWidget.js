/* ==========================================================================
   Bluesail Costa Brava — Weather Widget Component
   Real-time marine weather, forecast, sea conditions, UV index
   ========================================================================== */

export class WeatherWidget {
  constructor(appState) {
    this.appState = appState;
    this.container = $('#weather-widget');
    this.weatherData = null;
    this.updateInterval = null;

    this.init();
  }

  async init() {
    if (!this.container) return;

    try {
      await this.fetchWeather();
      this.render();
      this.bindEvents();
      this.startAutoUpdate();
    } catch (error) {
      console.warn('[WeatherWidget] Initialization failed:', error);
      this.showFallback();
    }
  }

  async fetchWeather() {
    // This component deliberately stays local until a verified marine-data source
    // is configured. The UI labels the result as reference data below.
    this.weatherData = {
      current: {
        temperature: 24,
        feelsLike: 26,
        condition: 'sunny',
        description: 'Cielo despejado',
        windSpeed: 12,
        windDirection: 'NE',
        humidity: 65,
        pressure: 1018,
        visibility: 10,
        uvIndex: 8,
        seaTemp: 22,
        waveHeight: 0.5,
        wavePeriod: 4,
        updated: new Date().toISOString(),
      },
      forecast: [
        { time: '10:00', temp: 23, condition: 'sunny', wind: 10, precip: 0 },
        { time: '13:00', temp: 26, condition: 'sunny', wind: 14, precip: 0 },
        { time: '16:00', temp: 27, condition: 'partly-cloudy', wind: 16, precip: 5 },
        { time: '19:00', temp: 25, condition: 'partly-cloudy', wind: 12, precip: 10 },
        { time: '22:00', temp: 22, condition: 'clear', wind: 8, precip: 0 },
      ],
      marine: {
        waveHeight: 0.5,
        wavePeriod: 4,
        swellHeight: 0.6,
        swellDirection: 'E',
        swellPeriod: 5,
        waterTemp: 22,
        tide: [
          { time: '06:30', type: 'high', height: 2.1 },
          { time: '12:45', type: 'low', height: 0.4 },
          { time: '19:15', type: 'high', height: 1.9 },
        ],
      },
      source: 'reference',
    };
  }

  render() {
    if (!this.container || !this.weatherData) return;

    const t = this.appState.translations?.[this.appState.currentLang]?.weather || {};
    const c = this.weatherData.current;
    const m = this.weatherData.marine;

    this.container.innerHTML = `
      <div class="weather-widget" data-weather>
        <header class="weather-widget__header">
          <h3 class="weather-widget__title">${t.title || 'Marine Weather'}</h3>
          <span class="weather-widget__updated" aria-live="polite">
            ${t.updated || 'Updated'} ${this.formatTime(c.updated)}
          </span>
        </header>
        <p class="weather-widget__notice" role="note">Datos de referencia local · no es un parte oficial. Confirma la salida con Capitanía.</p>

        <div class="weather-widget__current">
          <div class="weather-main">
            <div class="weather-icon weather-icon--${c.condition}" aria-hidden="true">
              ${this.getWeatherIcon(c.condition)}
            </div>
            <div class="weather-temp">
              <span class="temp-value">${Math.round(c.temperature)}°</span>
              <span class="temp-unit">C</span>
            </div>
            <p class="weather-desc">${c.description}</p>
            <p class="weather-feels">${t.feelsLike || 'Feels like'} ${Math.round(c.feelsLike)}°</p>
          </div>

          <div class="weather-details" role="list" aria-label="${t.details || 'Weather details'}">
            <div class="weather-detail" role="listitem">
              <span class="detail-icon" aria-hidden="true">${this.getDetailIcon('wind')}</span>
              <span class="detail-label">${t.wind || 'Wind'}</span>
              <span class="detail-value">${c.windSpeed} km/h ${c.windDirection}</span>
            </div>
            <div class="weather-detail" role="listitem">
              <span class="detail-icon" aria-hidden="true">${this.getDetailIcon('humidity')}</span>
              <span class="detail-label">${t.humidity || 'Humidity'}</span>
              <span class="detail-value">${c.humidity}%</span>
            </div>
            <div class="weather-detail" role="listitem">
              <span class="detail-icon" aria-hidden="true">${this.getDetailIcon('uv')}</span>
              <span class="detail-label">${t.uvIndex || 'UV Index'}</span>
              <span class="detail-value">${c.uvIndex} <span class="uv-level uv-${this.getUVLevel(c.uvIndex)}">${this.getUVLevelText(c.uvIndex)}</span></span>
            </div>
            <div class="weather-detail" role="listitem">
              <span class="detail-icon" aria-hidden="true">${this.getDetailIcon('sea')}</span>
              <span class="detail-label">${t.seaTemp || 'Sea Temp'}</span>
              <span class="detail-value">${c.seaTemp}°C</span>
            </div>
            <div class="weather-detail" role="listitem">
              <span class="detail-icon" aria-hidden="true">${this.getDetailIcon('waves')}</span>
              <span class="detail-label">${t.waves || 'Waves'}</span>
              <span class="detail-value">${m.waveHeight}m @ ${m.wavePeriod}s</span>
            </div>
            <div class="weather-detail" role="listitem">
              <span class="detail-icon" aria-hidden="true">${this.getDetailIcon('swell')}</span>
              <span class="detail-label">${t.swell || 'Swell'}</span>
              <span class="detail-value">${m.swellHeight}m ${m.swellDirection} @ ${m.swellPeriod}s</span>
            </div>
          </div>
        </div>

        <div class="weather-widget__forecast" role="region" aria-label="${t.forecast || 'Forecast'}">
          <h4 class="weather-widget__forecast-title">${t.forecast || 'Next 12h'}</h4>
          <div class="weather-forecast__list" role="list">
            ${this.weatherData.forecast.map(f => `
              <article class="weather-forecast__item" role="listitem">
                <time class="forecast-time">${f.time}</time>
                <div class="forecast-icon weather-icon--${f.condition}" aria-hidden="true">${this.getWeatherIcon(f.condition)}</div>
                <span class="forecast-temp">${Math.round(f.temp)}°</span>
                <span class="forecast-precip" aria-label="${t.precip || 'Precipitation'}: ${f.precip}%">${f.precip}%</span>
                <span class="forecast-wind" aria-label="${t.wind || 'Wind'}: ${f.wind} km/h">${f.wind} km/h</span>
              </article>
            `).join('')}
          </div>
        </div>

        <div class="weather-widget__tides" role="region" aria-label="${t.tides || 'Tides'}">
          <h4 class="weather-widget__tides-title">${t.tides || 'Tide Times'}</h4>
          <div class="weather-tides__list">
            ${m.tide.map(tide => `
              <div class="weather-tide">
                <span class="tide-time">${tide.time}</span>
                <span class="tide-type tide-type--${tide.type}">${tide.type === 'high' ? (t.highTide || 'High') : (t.lowTide || 'Low')}</span>
                <span class="tide-height">${tide.height}m</span>
              </div>
            `).join('')}
          </div>
        </div>

        <button class="btn btn-outline btn-sm weather-widget__refresh" data-action="refresh" aria-label="${t.refresh || 'Refresh'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
        </button>
      </div>
    `;
  }

  bindEvents() {
    if (!this.container) return;

    const refreshBtn = this.container.querySelector('[data-action="refresh"]');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => this.refresh());
    }
  }

  async refresh() {
    const refreshBtn = this.container.querySelector('[data-action="refresh"]');
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.innerHTML = '<svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>';
    }

    try {
      await this.fetchWeather();
      this.render();
      this.bindEvents();
    } catch (error) {
      console.warn('[WeatherWidget] Refresh failed:', error);
    } finally {
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>';
      }
    }
  }

  startAutoUpdate() {
    // Update every 15 minutes
    this.updateInterval = setInterval(() => this.refresh(), 15 * 60 * 1000);
  }

  stopAutoUpdate() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  showFallback() {
    if (!this.container) return;

    const t = this.appState.translations?.[this.appState.currentLang]?.weather || {};
    this.container.innerHTML = `
      <div class="weather-widget weather-widget--fallback">
        <p class="weather-fallback__message">${t.unavailable || 'Weather data temporarily unavailable'}</p>
        <button class="btn btn-outline btn-sm" data-action="refresh">${t.retry || 'Retry'}</button>
      </div>
    `;
    this.bindEvents();
  }

  getWeatherIcon(condition) {
    const icons = {
      sunny: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
      'partly-cloudy': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
      cloudy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
      rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><line x1="16" y1="13" x2="16" y2="21"/><line x1="8" y1="13" x2="8" y2="21"/></svg>',
      storm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><polyline points="13 17 15 21 11 21"/></svg>',
      default: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/></svg>',
    };
    return icons[condition] || icons.default;
  }

  getDetailIcon(type) {
    const icons = {
      wind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 14 13H2m18.36-8.27A2.5 2.5 0 1 0 16 8H2"/></svg>',
      humidity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
      uv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
      sea: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12c0 1.5-3 4-7 4s-7-2.5-7-4 3-4 7-4 7 2.5 7 4"/></svg>',
      waves: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 16c0 3 2.5 5 5 5s5-2 5-5"/><path d="M2 12c0 3 2.5 5 5 5s5-2 5-5"/><path d="M2 8c0 3 2.5 5 5 5s5-2 5-5"/></svg>',
      swell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 18c0 2 2 4 5 4s5-2 5-4"/><path d="M2 14c0 2 2 4 5 4s5-2 5-4"/></svg>',
    };
    return icons[type] || '';
  }

  getUVLevel(index) {
    if (index <= 2) return 'low';
    if (index <= 5) return 'moderate';
    if (index <= 7) return 'high';
    if (index <= 10) return 'very-high';
    return 'extreme';
  }

  getUVLevelText(index) {
    const levels = { low: 'Bajo', moderate: 'Moderado', high: 'Alto', 'very-high': 'Muy alto', extreme: 'Extremo' };
    return levels[this.getUVLevel(index)];
  }

  formatTime(isoString) {
    const date = new Date(isoString);
    return date.toLocaleTimeString(this.appState.currentLang.toLowerCase(), {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  onLanguageChange(lang) {
    this.appState.currentLang = lang;
    this.render();
    this.bindEvents();
  }

  onBrandChange(_brand) {
    // Could adjust theme colors
  }

  destroy() {
    this.stopAutoUpdate();
    if (this.container) this.container.innerHTML = '';
  }
}

// Auto-initialize
document.addEventListener('DOMContentLoaded', () => {
  const containers = document.querySelectorAll('[data-weather]');
  containers.forEach(() => {
    window.WeatherWidgetInstances = window.WeatherWidgetInstances || [];
    window.WeatherWidgetInstances.push(new WeatherWidget(window.Bluesail?.getState?.() || {}));
  });
});

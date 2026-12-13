/* ==========================================================================
   Bluesail Costa Brava — Loyalty Program Component
   Points system, tiers, rewards, referral program, gamification
   ========================================================================== */

export class LoyaltyProgram {
  constructor(appState) {
    this.appState = appState;
    this.container = $('#loyalty-program');
    this.userData = this.loadUserData();
    this.tiers = this.getTiers();

    this.init();
  }

  init() {
    if (!this.container) return;

    this.render();
    this.bindEvents();
  }

  loadUserData() {
    try {
      const stored = localStorage.getItem('bluesail_loyalty');
      return stored ? JSON.parse(stored) : this.getDefaultUserData();
    } catch {
      return this.getDefaultUserData();
    }
  }

  getDefaultUserData() {
    return {
      points: 0,
      tier: 'explorer',
      tierProgress: 0,
      lifetimePoints: 0,
      referrals: 0,
      referralCode: this.generateReferralCode(),
      rewards: [],
      history: [],
      joinedDate: new Date().toISOString(),
    };
  }

  saveUserData() {
    try {
      localStorage.setItem('bluesail_loyalty', JSON.stringify(this.userData));
    } catch (error) {
      console.warn('[LoyaltyProgram] Could not persist local data:', error);
    }
  }

  generateReferralCode() {
    return 'BLUE' + Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  getTiers() {
    return [
      {
        id: 'explorer',
        name: 'Explorer',
        nameES: 'Explorador',
        minPoints: 0,
        color: '#64748B',
        benefits: ['Welcome drink', 'Priority support', 'Digital logbook'],
        benefitsES: ['Bebida de bienvenida', 'Atención prioritaria', 'Cuaderno de bitácora digital'],
        icon: 'EX',
      },
      {
        id: 'navigator',
        name: 'Navigator',
        nameES: 'Navegante',
        minPoints: 500,
        color: '#0E7490',
        benefits: ['5% discount', 'Free snorkel gear', 'Priority boarding', 'Birthday gift'],
        benefitsES: ['5% de descuento', 'Equipo de snorkel incluido', 'Embarque prioritario', 'Detalle de cumpleaños'],
        icon: 'NV',
      },
      {
        id: 'captain',
        name: 'Captain',
        nameES: 'Capitán',
        minPoints: 1500,
        color: '#B8935A',
        benefits: ['10% discount', 'Free charter upgrade', 'VIP lounge access', 'Dedicated concierge', 'Annual gift'],
        benefitsES: ['10% de descuento', 'Upgrade de charter', 'Acceso a sala VIP', 'Concierge dedicado', 'Regalo anual'],
        icon: 'CP',
      },
      {
        id: 'admiral',
        name: 'Admiral',
        nameES: 'Almirante',
        minPoints: 5000,
        color: '#E11D48',
        benefits: ['15% discount', 'Free VIP 22 charter/year', 'Private events', 'Name on hull', 'Lifetime benefits'],
        benefitsES: ['15% de descuento', 'Un charter VIP 22 al año', 'Eventos privados', 'Nombre en el casco', 'Beneficios de por vida'],
        icon: 'AD',
      },
    ];
  }

  getCurrentTier() {
    return this.tiers.find(t => t.id === this.userData.tier) || this.tiers[0];
  }

  getNextTier() {
    const currentIndex = this.tiers.findIndex(t => t.id === this.userData.tier);
    return this.tiers[currentIndex + 1] || null;
  }

  getTierBenefits(tier) {
    return this.appState.currentLang === 'ES' ? tier.benefitsES : tier.benefits;
  }

  calculateProgress() {
    const current = this.getCurrentTier();
    const next = this.getNextTier();

    if (!next) return 100;

    const pointsInTier = this.userData.points - current.minPoints;
    const pointsNeeded = next.minPoints - current.minPoints;

    return Math.min(100, Math.max(0, (pointsInTier / pointsNeeded) * 100));
  }

  addPoints(points, reason) {
    this.userData.points += points;
    this.userData.lifetimePoints += points;
    this.userData.history.unshift({
      date: new Date().toISOString(),
      points,
      reason,
      balance: this.userData.points,
    });

    // Check for tier upgrade
    this.checkTierUpgrade();

    this.saveUserData();
    this.render();
    this.showPointsAnimation(points, reason);
  }

  checkTierUpgrade() {
    const nextTier = this.getNextTier();
    if (nextTier && this.userData.points >= nextTier.minPoints) {
      const oldTier = this.userData.tier;
      this.userData.tier = nextTier.id;
      this.userData.tierProgress = 0;

      this.showTierUpgrade(oldTier, nextTier.id);
    } else {
      this.userData.tierProgress = this.calculateProgress();
    }
  }

  showTierUpgrade(_oldTierId, newTierId) {
    const newTier = this.tiers.find(t => t.id === newTierId);

    const toast = document.createElement('div');
    toast.className = 'loyalty-toast loyalty-toast--tier-upgrade';
    toast.innerHTML = `
      <div class="loyalty-toast__icon">${newTier.icon}</div>
      <div class="loyalty-toast__content">
        <h4>🎉 ${this.t('tierUpgraded') || 'Tier Upgraded!'}</h4>
        <p>${this.t('welcomeTo') || 'Welcome to'} ${newTier.name}!</p>
      </div>
    `;
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 8000);
  }

  showPointsAnimation(points, reason) {
    const toast = document.createElement('div');
    toast.className = 'loyalty-toast loyalty-toast--points';
    toast.innerHTML = `
      <div class="loyalty-toast__points">+${points}</div>
      <div class="loyalty-toast__reason">${reason}</div>
    `;
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 4000);
  }

  render() {
    if (!this.container) return;

    const currentTier = this.getCurrentTier();
    const nextTier = this.getNextTier();
    const progress = this.calculateProgress();

    this.container.innerHTML = `
      <div class="loyalty-program" data-loyalty>
        <header class="loyalty-header">
          <div class="loyalty-tier-badge" style="background: ${currentTier.color}">
            <span class="loyalty-tier-icon">${currentTier.icon}</span>
            <span class="loyalty-tier-name">${this.appState.currentLang === 'ES' ? currentTier.nameES : currentTier.name}</span>
          </div>
          <div class="loyalty-points">
            <span class="loyalty-points-value">${this.userData.points.toLocaleString()}</span>
            <span class="loyalty-points-label">${this.t('points') || 'Points'}</span>
          </div>
        </header>

        <div class="loyalty-progress">
          <div class="loyalty-progress__bar" role="progressbar" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100">
            <div class="loyalty-progress__fill" style="width: ${progress}%; background: ${nextTier?.color || currentTier.color}"></div>
          </div>
          <div class="loyalty-progress__labels">
            <span>${currentTier.name}</span>
            ${nextTier ? `<span>${nextTier.name} (${nextTier.minPoints} pts)</span>` : '<span class="loyalty-max-tier">🏆 MAX</span>'}
          </div>
        </div>

        <div class="loyalty-benefits">
          <h4>${this.t('yourBenefits') || 'Your Benefits'}</h4>
          <ul class="loyalty-benefits__list">
            ${this.getTierBenefits(currentTier).map(b => `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> ${b}</li>`).join('')}
          </ul>
        </div>

        ${nextTier ? `
          <div class="loyalty-next-tier">
            <h4>${this.t('nextTier') || 'Next Tier'}: ${this.appState.currentLang === 'ES' ? nextTier.nameES : nextTier.name}</h4>
            <p>${this.t('pointsToGo') || 'Points to go'}: <strong>${(nextTier.minPoints - this.userData.points).toLocaleString()}</strong></p>
            <ul class="loyalty-benefits__list">
              ${this.getTierBenefits(nextTier).map(b => `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> ${b}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        <div class="loyalty-referral">
          <h4>${this.t('referralProgram') || 'Referral Program'}</h4>
          <p>${this.t('referralDesc') || 'Share your code, earn points when friends book!'}</p>
          <div class="loyalty-referral__code">
            <code id="referral-code">${this.userData.referralCode}</code>
            <button class="btn btn-sm btn-outline" data-action="copy-referral" aria-label="${this.t('copyCode') || 'Copy code'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
          </div>
          <p class="loyalty-referral__stats">${this.t('referralsCount') || 'Referrals'}: <strong>${this.userData.referrals}</strong> | ${this.t('pointsEarned') || 'Points earned'}: <strong>${this.userData.referrals * 100}</strong></p>
        </div>

        <details class="loyalty-history">
          <summary>${this.t('history') || 'Points History'}</summary>
          <div class="loyalty-history__list">
            ${this.userData.history.slice(0, 10).map(h => `
              <div class="loyalty-history__item">
                <span class="history-date">${new Date(h.date).toLocaleDateString(this.appState.currentLang.toLowerCase())}</span>
                <span class="history-reason">${h.reason}</span>
                <span class="history-points ${h.points > 0 ? 'positive' : 'negative'}">${h.points > 0 ? '+' : ''}${h.points}</span>
                <span class="history-balance">${this.t('balance') || 'Balance'}: ${h.balance.toLocaleString()}</span>
              </div>
            `).join('') || `<p class="loyalty-empty">${this.t('noHistory') || 'No history yet'}</p>`}
          </div>
        </details>
      </div>
    `;
  }

  bindEvents() {
    if (!this.container) return;

    const copyBtn = this.container.querySelector('[data-action="copy-referral"]');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => this.copyReferralCode());
    }
  }

  copyReferralCode() {
    const code = this.userData.referralCode;
    const copy = navigator.clipboard?.writeText
      ? navigator.clipboard.writeText(code)
      : Promise.reject(new Error('Clipboard API unavailable'));
    copy.then(() => {
      this.showToast(this.t('codeCopied') || 'Code copied!');
    }).catch(() => {
      this.showToast('Copia el código manualmente: ' + code);
    });
  }

  showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'loyalty-toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  t(key) {
    const translations = this.appState.translations?.[this.appState.currentLang]?.loyalty || {};
    return translations[key] || key;
  }

  onLanguageChange(lang) {
    this.appState.currentLang = lang;
    this.render();
    this.bindEvents();
  }

  onBrandChange(_brand) {
    // Could adjust colors
  }

  // Public API
  static addPoints(points, reason) {
    const instance = window.LoyaltyProgramInstance;
    if (instance) instance.addPoints(points, reason);
  }

  static getUserData() {
    const instance = window.LoyaltyProgramInstance;
    return instance?.userData;
  }

  destroy() {
    this.container.innerHTML = '';
  }
}

// Auto-initialize
document.addEventListener('DOMContentLoaded', () => {
  const containers = document.querySelectorAll('[data-loyalty]');
  containers.forEach(() => {
    window.LoyaltyProgramInstance = new LoyaltyProgram(window.Bluesail?.getState?.() || {});
  });
});

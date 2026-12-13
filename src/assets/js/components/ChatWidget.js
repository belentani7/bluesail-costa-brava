/* ==========================================================================
   Bluesail Costa Brava — Chat Widget Component
   Real-time support chat, AI-powered responses, agent handoff, offline forms
   ========================================================================== */

export class ChatWidget {
  constructor(appState) {
    this.appState = appState;
    this.container = $('#chat-widget');
    this.isOpen = false;
    this.messages = [];
    this.unreadCount = 0;
    this.agentAvailable = false;
    this.typingTimeout = null;

    this.init();
  }

  async init() {
    if (!this.container) return;

    this.loadMessages();
    this.checkAgentAvailability();
    this.render();
    this.bindEvents();
    this.startPresenceCheck();
  }

  loadMessages() {
    try {
      const stored = localStorage.getItem('bluesail_chat_messages');
      this.messages = stored ? JSON.parse(stored) : this.getWelcomeMessage();
    } catch {
      this.messages = this.getWelcomeMessage();
    }
  }

  getWelcomeMessage() {
    const t = this.appState.translations?.[this.appState.currentLang]?.chat || {};
    return [
      {
        id: 'welcome',
        type: 'agent',
        content: t.welcome || 'Hello! How can I help you plan your perfect sailing experience?',
        timestamp: new Date().toISOString(),
        read: true,
      },
      {
        id: 'options',
        type: 'options',
        content: '',
        options: [
          { id: 'booking', label: t.bookingHelp || 'Help with booking', action: 'booking' },
          { id: 'info', label: t.generalInfo || 'General information', action: 'info' },
          { id: 'faq', label: t.viewFAQ || 'View FAQ', action: 'faq' },
          { id: 'agent', label: t.talkToAgent || 'Talk to an agent', action: 'agent' },
        ],
        timestamp: new Date().toISOString(),
        read: true,
      },
    ];
  }

  saveMessages() {
    try {
      localStorage.setItem('bluesail_chat_messages', JSON.stringify(this.messages));
    } catch (error) {
      console.warn('[ChatWidget] Could not persist local messages:', error);
    }
  }

  checkAgentAvailability() {
    // Do not present business-hour simulation as a live agent. A real endpoint
    // can opt in through appState.config.chatEndpoint when it is implemented.
    this.agentAvailable = Boolean(this.appState?.config?.chatEndpoint);
  }

  render() {
    if (!this.container) return;

    const t = this.appState.translations?.[this.appState.currentLang]?.chat || {};

    this.container.innerHTML = `
      <div class="chat-widget" data-chat>
        <!-- Chat Button (closed state) -->
        <button
          class="chat-widget__trigger ${this.unreadCount > 0 ? 'has-unread' : ''}"
          aria-label="${t.openChat || 'Open chat'}"
          aria-expanded="${this.isOpen}"
          data-action="toggle"
        >
          <svg class="chat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          ${this.unreadCount > 0 ? `<span class="chat-badge" aria-label="${this.unreadCount} ${t.unreadMessages || 'unread messages'}">${this.unreadCount > 9 ? '9+' : this.unreadCount}</span>` : ''}
          <span class="chat-status ${this.agentAvailable ? 'online' : 'offline'}" aria-hidden="true"></span>
        </button>

        <!-- Chat Window (open state) -->
        <div class="chat-widget__window ${this.isOpen ? 'open' : ''}" role="dialog" aria-label="${t.chatTitle || 'Support Chat'}" aria-modal="true" hidden="${!this.isOpen}">
          <header class="chat-widget__header">
            <div class="chat-widget__agent">
              <div class="chat-widget__avatar" aria-hidden="true">
                <svg viewBox="0 0 40 40" fill="currentColor"><circle cx="20" cy="20" r="20"/><path d="M20 30c-8.284 0-15-6.716-15-15S11.716 5 20 5s15 6.716 15 15-6.716 15-15 15zm0-2c7.18 0 13-5.82 13-13S27.18 7 20 7 7 12.82 7 20s5.82 13 13 13z"/></svg>
              </div>
              <div class="chat-widget__agent-info">
                <span class="chat-widget__agent-name">${t.agentName || 'Núria'}</span>
                <span class="chat-widget__agent-status ${this.agentAvailable ? 'online' : 'offline'}">
                  ${this.agentAvailable ? (t.online || 'Online') : (t.offline || 'Offline - we\'ll reply via email')}
                </span>
              </div>
            </div>
            <button class="chat-widget__close" aria-label="${t.closeChat || 'Close chat'}" data-action="toggle">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </header>

          <div class="chat-widget__messages" role="log" aria-live="polite" aria-label="${t.messages || 'Conversation'}">
            ${this.messages.map(msg => this.renderMessage(msg)).join('')}
          </div>

          <div class="chat-widget__typing" aria-live="polite" hidden>
            <span class="typing-indicator">
              <span></span><span></span><span></span>
            </span>
            <span class="typing-text">${t.typing || 'Núria is typing...'}</span>
          </div>

          <form class="chat-widget__input" data-chat-form>
            <div class="chat-widget__quick-actions" aria-label="${t.quickActions || 'Quick actions'}">
              ${this.getQuickActions().map(action => `
                <button type="button" class="chat-quick-action" data-action="${action.id}" aria-label="${action.label}">${action.icon ? `<span aria-hidden="true">${action.icon}</span>` : ''}${action.label}</button>
              `).join('')}
            </div>
            <div class="chat-widget__input-wrapper">
              <input
                type="text"
                class="chat-widget__input-field"
                placeholder="${t.placeholder || 'Type a message...'}"
                aria-label="${t.messagePlaceholder || 'Message'}"
                autocomplete="off"
                ${!this.agentAvailable ? 'disabled' : ''}
              >
              <button
                type="submit"
                class="chat-widget__send"
                aria-label="${t.send || 'Send'}"
                ${!this.agentAvailable ? 'disabled' : ''}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              </button>
            </div>
            ${!this.agentAvailable ? `
              <p class="chat-widget__offline-notice">${t.offlineNotice || 'We\'re currently offline. Leave a message and we\'ll reply via email.'}</p>
            ` : ''}
          </form>
        </div>
      </div>
    `;

    this.messagesContainer = this.container.querySelector('.chat-widget__messages');
    this.typingIndicator = this.container.querySelector('.chat-widget__typing');
    this.inputField = this.container.querySelector('.chat-widget__input-field');
    this.form = this.container.querySelector('[data-chat-form]');

    this.scrollToBottom();
  }

  getQuickActions() {
    const t = this.appState.translations?.[this.appState.currentLang]?.chat || {};
    return [
      { id: 'booking', label: t.bookingHelp || 'Book a tour', icon: '', action: 'booking' },
      { id: 'info', label: t.generalInfo || 'General info', icon: '', action: 'info' },
      { id: 'faq', label: t.viewFAQ || 'View FAQ', icon: '', action: 'faq' },
      { id: 'agent', label: t.talkToAgent || 'Talk to agent', icon: '', action: 'agent' },
    ];
  }

  renderMessage(msg) {
    const isAgent = msg.type === 'agent';
    const time = new Date(msg.timestamp).toLocaleTimeString(this.appState.currentLang.toLowerCase(), {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (msg.type === 'options') {
      return `
        <div class="chat-message chat-message--options" data-message-id="${msg.id}">
          <div class="chat-message__options">
            ${msg.options.map(opt => `
              <button type="button" class="chat-option-btn" data-option="${opt.action}" data-option-id="${opt.id}">
                ${opt.label}
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div class="chat-message ${isAgent ? 'chat-message--agent' : 'chat-message--user'}" data-message-id="${msg.id}">
        ${isAgent ? `
          <div class="chat-message__avatar" aria-hidden="true">
            <svg viewBox="0 0 40 40" fill="currentColor"><circle cx="20" cy="20" r="20"/><path d="M20 30c-8.284 0-15-6.716-15-15S11.716 5 20 5s15 6.716 15 15-6.716 15-15 15z"/></svg>
          </div>
        ` : ''}
        <div class="chat-message__content">
          ${isAgent ? '<span class="chat-message__sender">Núria</span>' : ''}
          <div class="chat-message__text">${this.escapeHtml(msg.content)}</div>
          <span class="chat-message__time">${time}</span>
        </div>
        ${!isAgent ? `
          <div class="chat-message__avatar" aria-hidden="true">
            <svg viewBox="0 0 40 40" fill="currentColor"><circle cx="20" cy="20" r="20"/><path d="M20 30c-8.284 0-15-6.716-15-15S11.716 5 20 5s15 6.716 15 15-6.716 15-15 15z"/></svg>
          </div>
        ` : ''}
      </div>
    `;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  bindEvents() {
    if (!this.container) return;

    // Toggle chat
    this.container.querySelectorAll('[data-action="toggle"]').forEach(btn => {
      btn.addEventListener('click', () => this.toggle());
    });

    // Form submit
    this.form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.sendMessage();
    });

    // Quick actions
    this.container.querySelectorAll('.chat-quick-action').forEach(btn => {
      btn.addEventListener('click', () => this.handleQuickAction(btn.dataset.action));
    });

    // Option buttons
    this.container.querySelectorAll('.chat-option-btn').forEach(btn => {
      btn.addEventListener('click', () => this.handleOption(btn.dataset.option, btn.dataset.optionId));
    });

    // Auto-resize input
    this.inputField?.addEventListener('input', () => {
      this.inputField.style.height = 'auto';
      this.inputField.style.height = Math.min(this.inputField.scrollHeight, 120) + 'px';
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.toggle();
    });
  }

  toggle() {
    this.isOpen = !this.isOpen;
    const window = this.container.querySelector('.chat-widget__window');
    const trigger = this.container.querySelector('.chat-widget__trigger');

    if (this.isOpen) {
      window.hidden = false;
      requestAnimationFrame(() => window.classList.add('open'));
      trigger.setAttribute('aria-expanded', 'true');
      this.unreadCount = 0;
      this.updateBadge();
      this.scrollToBottom();
      this.inputField?.focus();
    } else {
      window.classList.remove('open');
      window.addEventListener('transitionend', () => { window.hidden = true; }, { once: true });
      trigger.setAttribute('aria-expanded', 'false');
    }
  }

  sendMessage() {
    const text = this.inputField?.value.trim();
    if (!text) return;

    this.addMessage({
      type: 'user',
      content: text,
    });

    this.inputField.value = '';
    this.inputField.style.height = 'auto';

    // Simulate agent response
    this.simulateAgentResponse(text);
  }

  addMessage(message) {
    const msg = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      ...message,
      timestamp: new Date().toISOString(),
      read: false,
    };

    this.messages.push(msg);
    this.saveMessages();
    this.renderMessageInContainer(msg);
    this.scrollToBottom();

    if (!this.isOpen && message.type === 'agent') {
      this.unreadCount++;
      this.updateBadge();
    }
  }

  renderMessageInContainer(msg) {
    if (!this.messagesContainer) return;

    const div = document.createElement('div');
    div.className = `chat-message ${msg.type === 'agent' ? 'chat-message--agent' : 'chat-message--user'}`;
    div.dataset.messageId = msg.id;
    div.innerHTML = this.renderMessage(msg).replace(/^<div class="chat-message[^>]*>/, '').replace(/<\/div>$/, '');
    this.messagesContainer.appendChild(div);
  }

  simulateAgentResponse(userMessage) {
    this.showTyping(true);

    // Simulate thinking time
    setTimeout(() => {
      this.showTyping(false);

      const response = this.getAIResponse(userMessage);

      this.addMessage({
        type: 'agent',
        content: response,
      });
    }, 1000 + Math.random() * 2000);
  }

  getAIResponse(message) {
    const t = this.appState.translations?.[this.appState.currentLang]?.chat || {};
    const lower = message.toLowerCase();

    // Simple keyword-based responses
    if (lower.includes('book') || lower.includes('reserv') || lower.includes('precio') || lower.includes('price')) {
      return t.bookingResponse || 'I\'d be happy to help you book! You can use our booking configurator on the page, or tell me your preferred date, number of people, and type of experience (shared tour, private charter, or sunset).';
    }

    if (lower.includes('weather') || lower.includes('tiempo') || lower.includes('meteo')) {
      return t.weatherResponse || 'The current weather looks great for sailing! Check our weather widget for real-time conditions, or I can check specific dates for you.';
    }

    if (lower.includes('cancel') || lower.includes('reembolso') || lower.includes('refund')) {
      return t.cancelResponse || 'Our cancellation policy: free up to 48h before, 50% from 24-48h, no refund under 24h. Private charters have a 30% non-refundable deposit. Would you like me to check your specific booking?';
    }

    if (lower.includes('agent') || lower.includes('humano') || lower.includes('persona')) {
      this.agentAvailable = true;
      this.checkAgentAvailability();
      return t.agentHandoff || 'I\'ll connect you with a human agent. One moment please...';
    }

    // Default response with options
    return t.defaultResponse || 'Thanks for your message! How else can I help you?';
  }

  handleQuickAction(action) {
    const t = this.appState.translations?.[this.appState.currentLang]?.chat || {};

    switch (action) {
    case 'booking':
      this.addMessage({ type: 'user', content: t.bookingHelp || 'Help with booking' });
      this.simulateAgentResponse('booking');
      break;
    case 'info':
      this.addMessage({ type: 'user', content: t.generalInfo || 'General information' });
      this.simulateAgentResponse('info');
      break;
    case 'faq':
      this.addMessage({ type: 'user', content: t.viewFAQ || 'View FAQ' });
      window.location.href = '#faq';
      break;
    case 'agent':
      this.addMessage({ type: 'user', content: t.talkToAgent || 'Talk to an agent' });
      this.simulateAgentResponse('agent');
      break;
    }
  }

  handleOption(action, optionId) {
    // Mark option as selected
    this.container.querySelectorAll('.chat-option-btn').forEach(btn => {
      btn.disabled = true;
      if (btn.dataset.optionId === optionId) {
        btn.classList.add('selected');
      }
    });

    // Handle the action
    this.handleQuickAction(action);
  }

  showTyping(show) {
    if (this.typingIndicator) {
      this.typingIndicator.hidden = !show;
    }
  }

  updateBadge() {
    const badge = this.container.querySelector('.chat-badge');
    if (badge) {
      if (this.unreadCount > 0) {
        badge.textContent = this.unreadCount > 9 ? '9+' : this.unreadCount;
        badge.style.display = 'flex';
      } else {
        badge.style.display = 'none';
      }
    }

    const trigger = this.container.querySelector('.chat-widget__trigger');
    if (trigger) {
      trigger.classList.toggle('has-unread', this.unreadCount > 0);
    }
  }

  scrollToBottom() {
    if (this.messagesContainer) {
      this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
  }

  startPresenceCheck() {
    // Check agent availability every 5 minutes
    setInterval(() => {
      const wasAvailable = this.agentAvailable;
      this.checkAgentAvailability();

      if (wasAvailable !== this.agentAvailable) {
        this.render();
        this.bindEvents();
      }
    }, 5 * 60 * 1000);
  }

  onLanguageChange(lang) {
    this.appState.currentLang = lang;
    this.render();
    this.bindEvents();
  }

  onBrandChange(_brand) {
    // Could adjust theme
  }

  destroy() {
    this.container.innerHTML = '';
  }
}

// Auto-initialize
document.addEventListener('DOMContentLoaded', () => {
  const containers = document.querySelectorAll('[data-chat]');
  containers.forEach(() => {
    window.ChatWidgetInstance = new ChatWidget(window.Bluesail?.getState?.() || {});
  });
});

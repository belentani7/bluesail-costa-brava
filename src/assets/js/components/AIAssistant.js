/* ==========================================================================
   Bluesail Costa Brava — AI Assistant (Núria) Component
   Voice-enabled conversational UI with quick actions
   ========================================================================== */

export class AIAssistant {
  constructor(appState) {
    this.appState = appState;
    this.panel = $('#nuria-panel');
    this.toggleBtn = null;
    this.chatLog = $('#nuria-chat-log');
    this.textInput = $('#nuria-text-input');
    this.micBtn = $('#nuria-mic-btn');
    this.voiceToggle = $('#nuria-voice-toggle');
    this.form = this.panel?.querySelector('form');

    this.isOpen = false;
    this.voiceEnabled = true;
    this.recognition = null;
    this.synthesis = window.speechSynthesis;

    this.init();
  }

  init() {
    if (!this.panel) return;

    this.toggleBtn = $('[data-action="toggle-nuria"]') || $('[onclick*="toggleNuriaPanel"]');

    // Toggle panel
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.togglePanel());
    }

    // Close button in panel
    const closeBtn = this.panel.querySelector('[data-action="close-nuria"], [onclick*="toggleNuriaPanel(false)"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.togglePanel(false));
    }

    // Voice toggle
    if (this.voiceToggle) {
      this.voiceToggle.addEventListener('click', () => this.toggleVoiceOut());
    }

    // Quick action buttons
    $$('[data-nuria-action], [onclick*="nuriaQuickAction"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const action = btn.dataset.nuriaAction || btn.getAttribute('onclick')?.match(/nuriaQuickAction\('(.+?)'\)/)?.[1];
        this.quickAction(action);
      });
    });

    // Form submit
    if (this.form) {
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleForm(e);
      });
    }

    // Mic button
    if (this.micBtn) {
      this.micBtn.addEventListener('click', () => this.startSpeechRecognition());
    }

    // Initialize speech recognition if available
    this.initSpeechRecognition();

    // Listen for language changes
    document.addEventListener('bluesail:languagechange', () => this.onLanguageChange());
  }

  initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.lang = 'es-ES';
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.maxAlternatives = 1;

      this.recognition.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        this.textInput.value = transcript;
        this.handleForm({ preventDefault: () => {}, target: this.form });
      };

      this.recognition.onerror = (e) => {
        console.warn('[Núria] Speech recognition error:', e.error);
        this.micBtn?.classList.remove('bg-[#0E7490]', 'text-white', 'border-[#0E7490]');
        this.micBtn?.setAttribute('aria-pressed', 'false');
      };

      this.recognition.onend = () => {
        this.micBtn?.classList.remove('bg-[#0E7490]', 'text-white', 'border-[#0E7490]');
        this.micBtn?.setAttribute('aria-pressed', 'false');
      };
    }
  }

  togglePanel(force) {
    this.isOpen = force !== undefined ? force : !this.isOpen;
    this.panel.setAttribute('aria-hidden', String(!this.isOpen));
    this.panel.classList.toggle('hidden', !this.isOpen);

    if (this.toggleBtn) {
      this.toggleBtn.setAttribute('aria-expanded', String(this.isOpen));
    }

    if (this.isOpen) {
      // Focus input
      setTimeout(() => this.textInput?.focus(), 100);
    }
  }

  toggleVoiceOut() {
    this.voiceEnabled = !this.voiceEnabled;
    if (this.voiceToggle) {
      this.voiceToggle.setAttribute('aria-pressed', String(this.voiceEnabled));
    }
  }

  startSpeechRecognition() {
    if (!this.recognition) {
      this.addMessage('Lo siento, el reconocimiento de voz no está disponible en tu navegador.', 'system');
      return;
    }

    this.micBtn?.classList.add('bg-[#0E7490]', 'text-white', 'border-[#0E7490]');
    this.micBtn?.setAttribute('aria-pressed', 'true');

    try {
      this.recognition.start();
    } catch (e) {
      console.warn('[Núria] Could not start recognition:', e);
      this.micBtn?.classList.remove('bg-[#0E7490]', 'text-white', 'border-[#0E7490]');
      this.micBtn?.setAttribute('aria-pressed', 'false');
    }
  }

  handleForm(e) {
    e.preventDefault();

    const text = this.textInput.value.trim();
    if (!text) return;

    this.addMessage(text, 'user');
    this.textInput.value = '';

    // Process command
    this.processCommand(text);
  }

  processCommand(text) {
    const lower = text.toLowerCase();

    // Brand switching
    if (lower.includes('despedida') || lower.includes('vip') || lower.includes('party')) {
      this.executeAction('switchBrand', 'despedidas');
      this.addMessage('Cambiando a modo Despedidas VIP 🎉', 'assistant');
      return;
    }

    if (lower.includes('catamarán') || lower.includes('catamaran') || lower.includes('día') || lower.includes('compartido')) {
      this.executeAction('switchBrand', 'catamaran');
      this.addMessage('Cambiando a modo Catamarán Costa Brava ⛵', 'assistant');
      return;
    }

    // Camera control
    if (lower.includes('proa') || lower.includes('red') || lower.includes('solárium') || lower.includes('bow')) {
      this.executeAction('moveCamera3D', 'bow');
      this.addMessage('Moviendo cámara a las redes de proa 📸', 'assistant');
      return;
    }

    if (lower.includes('cubierta') || lower.includes('deck') || lower.includes('bar') || lower.includes('tobogán')) {
      this.executeAction('moveCamera3D', 'deck');
      this.addMessage('Moviendo cámara a la cubierta 📸', 'assistant');
      return;
    }

    if (lower.includes('aérea') || lower.includes('aerial') || lower.includes('vista') || lower.includes('costa')) {
      this.executeAction('moveCamera3D', 'aerial');
      this.addMessage('Moviendo cámara a vista aérea 📸', 'assistant');
      return;
    }

    if (lower.includes('puente') || lower.includes('velamen') || lower.includes('rigging') || lower.includes('helm')) {
      this.executeAction('moveCamera3D', 'rigging');
      this.addMessage('Moviendo cámara al puente 📸', 'assistant');
      return;
    }

    // Vessel booking
    if (lower.includes('sensation') && lower.includes('vip') && lower.includes('22')) {
      this.executeAction('chooseVessel', 'vip22');
      this.addMessage('Seleccionado Catamarán Sensation VIP 22 para charter privado 💎', 'assistant');
      return;
    }

    if (lower.includes('sensation') || lower.includes('maxi') || lower.includes('compartido')) {
      this.executeAction('chooseVessel', 'sensation');
      this.addMessage('Seleccionado Maxi Catamarán Sensation para tour compartido ⛵', 'assistant');
      return;
    }

    if (lower.includes('horizon') || lower.includes('25')) {
      this.executeAction('chooseVessel', 'horizon25');
      this.addMessage('Seleccionado Horizon 25 para charter premium 🥂', 'assistant');
      return;
    }

    if (lower.includes('tossa') || lower.includes('cueva') || lower.includes('speed') || lower.includes('350')) {
      this.executeAction('chooseVessel', 'speedboat');
      this.addMessage('Seleccionado Speed Boat Cuevas de Tossa (350€) 🚤', 'assistant');
      return;
    }

    // Vegan tofu
    if (lower.includes('tofu') || lower.includes('vegano') || lower.includes('vegan')) {
      const match = text.match(/(\d+)\s*(menú|menu|tofu)/i);
      const count = match ? parseInt(match[1]) : 4;
      for (let i = 0; i < count; i++) {
        this.executeAction('stepPax', 'vegan', 1);
      }
      this.addMessage(`Añadidos ${count} menús veganos de tofu marinado 🌱`, 'assistant');
      return;
    }

    // Help
    if (lower.includes('ayuda') || lower.includes('help') || lower.includes('qué puedes') || lower.includes('what can')) {
      this.addMessage(`Puedo ayudarte con:
• Cambiar entre **Catamarán** y **Despedidas VIP**
• Mover la cámara 3D: **proa**, **cubierta**, **aérea**, **puente**
• Reservar embarcaciones: **Sensation**, **VIP 22**, **Horizon 25**, **Speed Boat Tossa**
• Añadir **menús veganos de tofu**
• Preparar tu reserva completa

¿Qué necesitas?`, 'assistant');
      return;
    }

    // Default response
    this.addMessage('Entendido. ¿Quieres que te ayude con la reserva, cambie la vista 3D o prepare algo específico?', 'assistant');
  }

  executeAction(action, ...args) {
    switch (action) {
    case 'switchBrand':
      window.switchBrand?.(args[0]);
      break;
    case 'moveCamera3D':
      window.moveCamera3D?.(args[0]);
      break;
    case 'chooseVessel':
      window.chooseVessel?.(args[0]);
      break;
    case 'stepPax':
      window.stepPax?.(args[0], args[1]);
      break;
    }
  }

  quickAction(action) {
    const actions = {
      despedida22: () => {
        this.executeAction('switchBrand', 'despedidas');
        this.executeAction('chooseVessel', 'vip22');
        this.addMessage('Configurando Despedida VIP para 22 personas 🎉', 'assistant');
      },
      tossa350: () => {
        this.executeAction('chooseVessel', 'speedboat');
        this.addMessage('Speed Boat Cuevas de Tossa seleccionado (350€) 🚤', 'assistant');
      },
      tofu4: () => {
        for (let i = 0; i < 4; i++) this.executeAction('stepPax', 'vegan', 1);
        this.addMessage('Añadidos 4 menús veganos de tofu marinado 🌱', 'assistant');
      }
    };

    if (actions[action]) {
      actions[action]();
    }
  }

  addMessage(text, sender) {
    if (!this.chatLog) return;

    const message = document.createElement('div');
    message.className = `p-3 rounded-2xl card-subtle border ${sender === 'user' ? 'bg-[#0E7490]/10' : ''}`;
    message.innerHTML = text;
    this.chatLog.appendChild(message);
    this.chatLog.scrollTop = this.chatLog.scrollHeight;

    // Speak if voice enabled
    if (this.voiceEnabled && sender === 'assistant' && this.synthesis) {
      this.speak(text.replace(/<[^>]*>/g, ''));
    }
  }

  speak(text) {
    if (!this.synthesis || !this.voiceEnabled) return;

    // Cancel any ongoing speech
    this.synthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 0.8;

    // Try to find a good Spanish voice
    const voices = this.synthesis.getVoices();
    const spanishVoice = voices.find(v => v.lang.startsWith('es'));
    if (spanishVoice) utterance.voice = spanishVoice;

    this.synthesis.speak(utterance);
  }

  triggerAssist(text) {
    this.togglePanel(true);
    setTimeout(() => {
      this.addMessage(text, 'user');
      this.processCommand(text);
    }, 300);
  }

  onLanguageChange(lang) {
    // Update recognition language
    if (this.recognition) {
      const langMap = {
        ES: 'es-ES', CA: 'ca-ES', EN: 'en-US', FR: 'fr-FR',
        DE: 'de-DE', NL: 'nl-NL', IT: 'it-IT', PT: 'pt-PT',
        PL: 'pl-PL', RU: 'ru-RU'
      };
      this.recognition.lang = langMap[lang] || 'es-ES';
    }

    // Update welcome message
    const t = this.appState.translations?.[lang];
    if (t && this.chatLog) {
      const firstMsg = this.chatLog.querySelector('.p-3');
      if (firstMsg && t.ai?.welcome) {
        firstMsg.innerHTML = t.ai.welcome;
      }
    }
  }

  onBrandChange(_brand) {
    // Could adjust AI personality based on brand
  }

  destroy() {
    this.synthesis?.cancel();
    this.recognition?.abort();
  }
}

/* ==========================================================================
   Bluesail Costa Brava — Real-time Sync Component
   WebSocket connection, presence, live updates, collaborative features
   ========================================================================== */

export class RealtimeSync {
  constructor(appState) {
    this.appState = appState;
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectDelay = 1000;
    this.maxReconnectDelay = 30000;
    this.heartbeatInterval = null;
    this.staleConnectionInterval = null;
    this.reconnectTimeout = null;
    this.messageQueue = [];
    this.subscriptions = new Map();
    this.presence = new Map();
    this.isConnected = false;
    this.isConnecting = false;
    this.clientId = this.generateClientId();
    this.serverUrl = this.getServerUrl();

    this.init();
  }

  init() {
    // Load persisted client ID
    try {
      const stored = localStorage.getItem('bluesail_client_id');
      if (stored) this.clientId = stored;
      else localStorage.setItem('bluesail_client_id', this.clientId);
    } catch {
      // Private browsing can deny storage; retain this session's generated ID.
    }

    // Connect when app is ready
    document.addEventListener('bluesail:ready', () => this.connect());

    // Handle visibility change
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.setStatus('away');
      } else {
        this.setStatus('online');
        this.syncState();
      }
    });

    // Handle online/offline
    window.addEventListener('online', () => this.connect());
    window.addEventListener('offline', () => this.handleOffline());

    // Page unload
    window.addEventListener('beforeunload', () => this.disconnect());
  }

  generateClientId() {
    return 'client_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
  }

  getServerUrl() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname === 'localhost' ? 'localhost:8080' : window.location.host;
    return `${protocol}//${host}/ws`;
  }

  connect() {
    if (this.isConnected || this.isConnecting) return;

    this.isConnecting = true;
    console.log('[RealtimeSync] Connecting to:', this.serverUrl);

    try {
      this.ws = new WebSocket(this.serverUrl);
      this.setupWebSocket();
    } catch (error) {
      this.isConnecting = false;
      console.error('[RealtimeSync] Connection failed:', error);
      this.scheduleReconnect();
    }
  }

  setupWebSocket() {
    this.ws.onopen = () => this.onOpen();
    this.ws.onclose = (e) => this.onClose(e);
    this.ws.onerror = (e) => this.onError(e);
    this.ws.onmessage = (e) => this.onMessage(e);
  }

  onOpen() {
    console.log('[RealtimeSync] Connected');
    this.isConnected = true;
    this.isConnecting = false;
    this.reconnectAttempts = 0;

    // Send authentication
    this.send({
      type: 'auth',
      payload: {
        clientId: this.clientId,
        userId: this.getUserId(),
        brand: this.appState.currentBrand,
        language: this.appState.currentLang,
        version: window.Bluesail?.config?.version || '2.0.0',
      },
    });

    // Subscribe to channels
    this.subscribe('booking');
    this.subscribe('chat');
    this.subscribe('notifications');
    this.subscribe('presence');
    this.subscribe('fleet');

    // Start heartbeat
    this.startHeartbeat();

    // Flush message queue
    this.flushQueue();

    // Notify app
    document.dispatchEvent(new CustomEvent('bluesail:realtime-connected', {
      detail: { clientId: this.clientId }
    }));

    // Request initial state sync
    this.syncState();
  }

  onClose(event) {
    console.log('[RealtimeSync] Disconnected:', event.code, event.reason);
    this.isConnected = false;
    this.isConnecting = false;
    this.stopHeartbeat();

    document.dispatchEvent(new CustomEvent('bluesail:realtime-disconnected', {
      detail: { code: event.code, reason: event.reason }
    }));

    // Don't reconnect if intentionally closed
    if (event.code !== 1000) {
      this.scheduleReconnect();
    }
  }

  onError(error) {
    console.error('[RealtimeSync] WebSocket error:', error);
  }

  onMessage(event) {
    try {
      const message = JSON.parse(event.data);
      this.handleMessage(message);
    } catch (error) {
      console.error('[RealtimeSync] Failed to parse message:', error);
    }
  }

  handleMessage(message) {
    const { type, payload, requestId } = message;

    switch (type) {
    case 'auth_success':
      this.handleAuthSuccess(payload);
      break;
    case 'auth_failed':
      this.handleAuthFailed(payload);
      break;
    case 'pong':
      this.handlePong(payload);
      break;
    case 'presence_update':
      this.handlePresenceUpdate(payload);
      break;
    case 'presence_leave':
      this.handlePresenceLeave(payload);
      break;
    case 'booking_update':
      this.handleBookingUpdate(payload);
      break;
    case 'booking_created':
      this.handleBookingCreated(payload);
      break;
    case 'booking_cancelled':
      this.handleBookingCancelled(payload);
      break;
    case 'chat_message':
      this.handleChatMessage(payload);
      break;
    case 'notification':
      this.handleNotification(payload);
      break;
    case 'fleet_update':
      this.handleFleetUpdate(payload);
      break;
    case 'weather_update':
      this.handleWeatherUpdate(payload);
      break;
    case 'ops_alert':
      this.handleOpsAlert(payload);
      break;
    case 'state_sync':
      this.handleStateSync(payload);
      break;
    case 'error':
      this.handleServerError(payload);
      break;
    default:
      console.warn('[RealtimeSync] Unknown message type:', type);
    }

    // Handle request-response
    if (requestId) {
      const resolver = this.pendingRequests.get(requestId);
      if (resolver) {
        resolver.resolve(payload);
        this.pendingRequests.delete(requestId);
      }
    }
  }

  // ========== HEARTBEAT ==========

  startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected) {
        this.send({ type: 'ping', payload: { timestamp: Date.now() } });
      }
    }, 30000);

    // Track last pong
    this.lastPong = Date.now();

    // Check for stale connection
    this.staleConnectionInterval = setInterval(() => {
      if (this.isConnected && this.ws && Date.now() - this.lastPong > 60000) {
        console.warn('[RealtimeSync] Connection stale, reconnecting...');
        this.ws.close(4000, 'Stale connection');
      }
    }, 10000);
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.staleConnectionInterval) {
      clearInterval(this.staleConnectionInterval);
      this.staleConnectionInterval = null;
    }
  }

  handlePong(payload) {
    this.lastPong = Date.now();
    this.latency = Date.now() - payload.timestamp;
  }

  // ========== PRESENCE ==========

  subscribe(channel) {
    if (!this.subscriptions.has(channel)) {
      this.subscriptions.set(channel, new Set());
    }
    this.send({ type: 'subscribe', payload: { channel } });
  }

  unsubscribe(channel) {
    this.subscriptions.delete(channel);
    this.send({ type: 'unsubscribe', payload: { channel } });
  }

  setStatus(status) {
    this.send({
      type: 'presence_status',
      payload: { status, brand: this.appState.currentBrand }
    });
  }

  handlePresenceUpdate(payload) {
    const { userId, userName, status, brand, language, lastSeen, metadata } = payload;

    this.presence.set(userId, {
      userId,
      userName,
      status,
      brand,
      language,
      lastSeen: lastSeen || Date.now(),
      metadata: metadata || {},
    });

    document.dispatchEvent(new CustomEvent('bluesail:presence-update', {
      detail: this.presence.get(userId)
    }));
  }

  handlePresenceLeave(payload) {
    const { userId } = payload;
    this.presence.delete(userId);

    document.dispatchEvent(new CustomEvent('bluesail:presence-leave', {
      detail: { userId }
    }));
  }

  // ========== BOOKING ==========

  handleBookingUpdate(payload) {
    const { bookingId, status, updates, timestamp } = payload;

    document.dispatchEvent(new CustomEvent('bluesail:booking-update', {
      detail: { bookingId, status, updates, timestamp }
    }));

    // Update booking configurator if open
    const configurator = this.appState.components.get('booking');
    if (configurator) {
      configurator.onBookingUpdate(payload);
    }
  }

  handleBookingCreated(payload) {
    const { booking, userId } = payload;

    document.dispatchEvent(new CustomEvent('bluesail:booking-created', {
      detail: { booking, userId }
    }));

    // Show notification
    this.showNotification('booking_created', {
      bookingId: booking.id,
      experience: booking.experience,
    });
  }

  handleBookingCancelled(payload) {
    const { bookingId, reason, cancelledBy } = payload;

    document.dispatchEvent(new CustomEvent('bluesail:booking-cancelled', {
      detail: { bookingId, reason, cancelledBy }
    }));
  }

  // ========== CHAT ==========

  handleChatMessage(payload) {
    const { messageId, fromUserId, fromUserName, content, timestamp, type, metadata } = payload;

    document.dispatchEvent(new CustomEvent('bluesail:chat-message', {
      detail: { messageId, fromUserId, fromUserName, content, timestamp, type, metadata }
    }));

    // Update chat widget if open
    const chat = this.appState.components.get('chat');
    if (chat) {
      chat.onMessage(payload);
    }
  }

  sendChatMessage(content, type = 'text', metadata = {}) {
    return this.sendRequest('chat_send', {
      content,
      type,
      metadata: {
        ...metadata,
        brand: this.appState.currentBrand,
        language: this.appState.currentLang,
      },
    });
  }

  // ========== NOTIFICATIONS ==========

  handleNotification(payload) {
    const { notificationId, type, title, body, actionUrl, priority, timestamp } = payload;

    document.dispatchEvent(new CustomEvent('bluesail:notification', {
      detail: { notificationId, type, title, body, actionUrl, priority, timestamp }
    }));

    // Show browser notification if permitted
    this.showBrowserNotification(title, body, actionUrl, priority);
  }

  showNotification(type, data) {
    const notifications = {
      booking_created: {
        title: 'New Booking!',
        body: `Booking ${data.bookingId} for ${data.experience} created`,
      },
      booking_cancelled: {
        title: 'Booking Cancelled',
        body: `Booking ${data.bookingId} was cancelled`,
      },
      payment_received: {
        title: 'Payment Received',
        body: 'Your payment has been confirmed',
      },
      weather_alert: {
        title: 'Weather Alert',
        body: data.message,
      },
      fleet_maintenance: {
        title: 'Fleet Maintenance',
        body: `${data.vessel} is now under maintenance`,
      },
    };

    const notification = notifications[type];
    if (notification) {
      this.showBrowserNotification(notification.title, notification.body);
    }
  }

  showBrowserNotification(title, body, actionUrl, priority = 'normal') {
    if (!('Notification' in window)) return;

    if (Notification.permission === 'granted') {
      const notification = new Notification(title, {
        body,
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-72x72.png',
        tag: 'bluesail-notification',
        requireInteraction: priority === 'high',
        data: { actionUrl },
      });

      notification.onclick = () => {
        if (actionUrl) window.location.href = actionUrl;
        notification.close();
      };

      setTimeout(() => notification.close(), 10000);
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          this.showBrowserNotification(title, body, actionUrl, priority);
        }
      });
    }
  }

  // ========== FLEET ==========

  handleFleetUpdate(payload) {
    const { vesselId, status, location, maintenance, timestamp } = payload;

    document.dispatchEvent(new CustomEvent('bluesail:fleet-update', {
      detail: { vesselId, status, location, maintenance, timestamp }
    }));

    const fleet = this.appState.components.get('fleet');
    if (fleet) {
      fleet.onFleetUpdate(payload);
    }
  }

  handleWeatherUpdate(payload) {
    const { conditions, forecast, alerts, timestamp } = payload;

    document.dispatchEvent(new CustomEvent('bluesail:weather-update', {
      detail: { conditions, forecast, alerts, timestamp }
    }));

    const weather = this.appState.components.get('weather');
    if (weather) {
      weather.onWeatherUpdate(payload);
    }
  }

  handleOpsAlert(payload) {
    const { alertId, type, severity, message, vesselId, timestamp } = payload;

    document.dispatchEvent(new CustomEvent('bluesail:ops-alert', {
      detail: { alertId, type, severity, message, vesselId, timestamp }
    }));

    // Show high-priority alert
    if (severity === 'critical' || severity === 'high') {
      this.showBrowserNotification(
        `Ops Alert: ${type}`,
        message,
        `/ops?alert=${alertId}`,
        'high'
      );
    }
  }

  // ========== STATE SYNC ==========

  syncState() {
    this.send({ type: 'sync_request', payload: { clientId: this.clientId } });
  }

  handleStateSync(payload) {
    const { bookings, fleet, weather, chat, notifications, presence } = payload;

    // Update each subsystem
    if (bookings) {
      document.dispatchEvent(new CustomEvent('bluesail:bookings-sync', { detail: bookings }));
    }
    if (fleet) {
      document.dispatchEvent(new CustomEvent('bluesail:fleet-sync', { detail: fleet }));
    }
    if (weather) {
      document.dispatchEvent(new CustomEvent('bluesail:weather-sync', { detail: weather }));
    }
    if (chat) {
      document.dispatchEvent(new CustomEvent('bluesail:chat-sync', { detail: chat }));
    }
    if (notifications) {
      document.dispatchEvent(new CustomEvent('bluesail:notifications-sync', { detail: notifications }));
    }
    if (presence) {
      presence.forEach(p => this.handlePresenceUpdate(p));
    }

    document.dispatchEvent(new CustomEvent('bluesail:state-synced', { detail: payload }));
  }

  // ========== REQUEST-RESPONSE ==========

  pendingRequests = new Map();

  sendRequest(type, payload) {
    return new Promise((resolve, reject) => {
      const requestId = 'req_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);

      this.pendingRequests.set(requestId, { resolve, reject, timestamp: Date.now() });

      this.send({ type, payload, requestId });

      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId);
          reject(new Error('Request timeout'));
        }
      }, 30000);
    });
  }

  // ========== UTILITIES ==========

  send(message) {
    if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
      return true;
    } else {
      this.queueMessage(message);
      return false;
    }
  }

  queueMessage(message) {
    this.messageQueue.push(message);
    if (this.messageQueue.length > 100) {
      this.messageQueue.shift(); // Drop oldest
    }
  }

  flushQueue() {
    while (this.isConnected && this.ws?.readyState === WebSocket.OPEN && this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      this.send(message);
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimeout) return;
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[RealtimeSync] Max reconnect attempts reached');
      this.showNotification('connection_lost', {
        title: 'Connection Lost',
        body: 'Unable to reconnect. Please refresh the page.',
      });
      return;
    }

    const delay = Math.min(
      this.reconnectDelay * Math.pow(2, this.reconnectAttempts) + Math.random() * 1000,
      this.maxReconnectDelay
    );

    this.reconnectAttempts++;
    console.log(`[RealtimeSync] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = null;
      this.connect();
    }, delay);
  }

  handleOffline() {
    this.isConnected = false;
    this.stopHeartbeat();

    // Queue all outgoing messages
    document.dispatchEvent(new CustomEvent('bluesail:offline'));
  }

  handleServerError(payload) {
    console.error('[RealtimeSync] Server error:', payload);
    document.dispatchEvent(new CustomEvent('bluesail:server-error', { detail: payload }));
  }

  handleAuthSuccess(payload) {
    console.log('[RealtimeSync] Authenticated:', payload.userId);
  }

  handleAuthFailed(payload) {
    console.error('[RealtimeSync] Auth failed:', payload.reason);
    this.ws.close(4001, 'Authentication failed');
  }

  getUserId() {
    // In real app, get from auth system
    try {
      return localStorage.getItem('bluesail_user_id') || 'anonymous_' + this.clientId;
    } catch {
      return 'anonymous_' + this.clientId;
    }
  }

  getPresence(userId) {
    return this.presence.get(userId);
  }

  getAllPresence() {
    return Array.from(this.presence.values());
  }

  getOnlineUsers() {
    return Array.from(this.presence.values()).filter(p => p.status === 'online');
  }

  isOnline(userId) {
    const presence = this.presence.get(userId);
    return presence?.status === 'online';
  }

  disconnect() {
    clearTimeout(this.reconnectTimeout);
    this.reconnectTimeout = null;
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
    this.stopHeartbeat();
    this.isConnected = false;
    this.isConnecting = false;
  }

  getConnectionState() {
    return {
      connected: this.isConnected,
      connecting: this.isConnecting,
      clientId: this.clientId,
      latency: this.latency,
      reconnectAttempts: this.reconnectAttempts,
      subscriptions: Array.from(this.subscriptions.keys()),
      presenceCount: this.presence.size,
    };
  }

  // Request methods
  async createBooking(bookingData) {
    return this.sendRequest('booking_create', bookingData);
  }

  async cancelBooking(bookingId) {
    return this.sendRequest('booking_cancel', { bookingId });
  }

  async updateFleetStatus(vesselId, status) {
    return this.sendRequest('fleet_status', { vesselId, status });
  }

  async requestWeather(lat, lng) {
    return this.sendRequest('weather_request', { lat, lng });
  }

  async triggerOpsAction(action, params) {
    return this.sendRequest('ops_action', { action, params });
  }
}

// Auto-initialize
document.addEventListener('DOMContentLoaded', () => {
  // Wait for app to be ready
  const checkApp = setInterval(() => {
    if (window.Bluesail?.getState?.()) {
      clearInterval(checkApp);
      window.RealtimeSyncInstance = new RealtimeSync(window.Bluesail.getState());
    }
  }, 500);
});

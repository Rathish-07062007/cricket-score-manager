/**
 * CricMaster Pro - Real-Time Multi-Tab Synchronization
 * Employs BroadcastChannel API and fallback Storage Events to sync live scoring,
 * ball updates, and match state instantaneously across tabs/devices.
 */

class RealtimeManager {
  static init(onMessageCallback) {
    this.channelName = 'cricmaster_live_sync_channel';
    this.listeners = [];
    if (onMessageCallback) this.addListener(onMessageCallback);

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.bc = new BroadcastChannel(this.channelName);
        this.bc.onmessage = (event) => {
          this.notify(event.data);
        };
      } catch (e) {
        console.warn('BroadcastChannel not available, using storage event fallback.');
      }
    }

    // Fallback using Window storage events
    window.addEventListener('storage', (e) => {
      if (e.key === 'cricmaster_broadcast_event' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          this.notify(data);
        } catch (err) {}
      }
    });
  }

  static addListener(cb) {
    if (typeof cb === 'function' && !this.listeners.includes(cb)) {
      this.listeners.push(cb);
    }
  }

  static removeListener(cb) {
    this.listeners = this.listeners.filter(l => l !== cb);
  }

  static notify(message) {
    this.listeners.forEach(cb => {
      try { cb(message); } catch (e) { console.error('Realtime listener error', e); }
    });
  }

  static broadcast(type, payload) {
    const msg = { type, payload, timestamp: Date.now() };
    if (this.bc) {
      try { this.bc.postMessage(msg); } catch (e) {}
    }
    try {
      localStorage.setItem('cricmaster_broadcast_event', JSON.stringify(msg));
    } catch (e) {}
    // Also notify local listeners
    this.notify(msg);
  }
}

if (typeof window !== 'undefined') {
  window.RealtimeManager = RealtimeManager;
}

// notification.js - Custom Notification System

class NotificationSystem {
  constructor() {
    this.container = null;
    this.init();
  }

  init() {
    if (!document.getElementById("notification-container")) {
      const container = document.createElement("div");
      container.id = "notification-container";
      container.className = "notification-container";
      document.body.appendChild(container);
      this.container = container;
    } else {
      this.container = document.getElementById("notification-container");
    }
  }

  show(message, type = "info", duration = 5000) {
    const notification = document.createElement("div");
    notification.className = `notification notification-${type}`;

    const icons = {
      success: "✓",
      error: "✕",
      warning: "⚠",
      info: "ℹ",
    };

    const icon = icons[type] || icons.info;

    notification.innerHTML = `
      <div class="notification-icon">${icon}</div>
      <div class="notification-content">
        <div class="notification-message">${message}</div>
      </div>
      <button class="notification-close" onclick="this.parentElement.remove()">×</button>
    `;

    this.container.appendChild(notification);

    setTimeout(() => {
      notification.classList.add("show");
    }, 10);

    if (duration > 0) {
      setTimeout(() => {
        this.hide(notification);
      }, duration);
    }

    return notification;
  }

  hide(notification) {
    notification.classList.remove("show");
    notification.classList.add("hide");
    setTimeout(() => {
      notification.remove();
    }, 300);
  }

  success(message, duration = 5000) {
    return this.show(message, "success", duration);
  }

  error(message, duration = 5000) {
    return this.show(message, "error", duration);
  }

  warning(message, duration = 5000) {
    return this.show(message, "warning", duration);
  }

  info(message, duration = 5000) {
    return this.show(message, "info", duration);
  }

  loading(message) {
    const notification = this.show(message, "loading", 0);
    notification.querySelector(".notification-icon").innerHTML = `
      <div class="spinner"></div>
    `;
    return notification;
  }

  confirm(message, onConfirm, onCancel) {
    const overlay = document.createElement("div");
    overlay.className = "notification-overlay";

    const modal = document.createElement("div");
    modal.className = "notification-modal";
    modal.innerHTML = `
      <div class="notification-modal-content">
        <div class="notification-modal-icon">⚠️</div>
        <h3 class="notification-modal-title">Konfirmasi</h3>
        <p class="notification-modal-message">${message}</p>
        <div class="notification-modal-actions">
          <button class="notification-btn notification-btn-cancel">Batal</button>
          <button class="notification-btn notification-btn-confirm">Ya, Lanjutkan</button>
        </div>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    setTimeout(() => {
      overlay.classList.add("show");
    }, 10);

    const close = () => {
      overlay.classList.remove("show");
      setTimeout(() => overlay.remove(), 300);
    };

    modal.querySelector(".notification-btn-cancel").onclick = () => {
      close();
      if (onCancel) onCancel();
    };

    modal.querySelector(".notification-btn-confirm").onclick = () => {
      close();
      if (onConfirm) onConfirm();
    };

    overlay.onclick = (e) => {
      if (e.target === overlay) {
        close();
        if (onCancel) onCancel();
      }
    };
  }
}

const notify = new NotificationSystem();

// Override default alert, confirm
window.alert = (message) => notify.info(message);
window.confirmOriginal = window.confirm;

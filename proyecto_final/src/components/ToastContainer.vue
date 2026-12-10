<template>
  <TransitionGroup
    name="toast-pop"
    tag="div"
    class="toast-container"
    aria-live="polite"
    aria-atomic="false"
  >
    <div v-for="t in toasts" :key="t.id" :class="['toast-item', t.type]" role="alert">
      <div class="toast-icon" aria-hidden="true">
        <svg v-if="t.type === 'success'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
        <svg v-else-if="t.type === 'error'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
        <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      </div>

      <div class="toast-body">
        <span class="toast-title">{{ titles[t.type] || titles.info }}</span>
        <span class="toast-message">{{ t.message }}</span>
      </div>

      <button
        type="button"
        class="toast-close"
        aria-label="Cerrar notificación"
        @click="remove(t.id)"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  </TransitionGroup>
</template>

<script setup>
import { useToast } from '../stores/toast'

const { toasts, remove } = useToast()

const titles = {
  success: 'Operación exitosa',
  error: 'Error del sistema',
  info: 'Notificación',
}
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: calc(var(--nav-height, 80px) + 1rem);
  right: 1.5rem;
  z-index: 20000;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: min(390px, calc(100vw - 2rem));
  pointer-events: none;
}

.toast-item {
  pointer-events: auto;
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 0.85rem;
  padding: 0.95rem 1rem;
  border-radius: 12px;
  background: rgba(14, 14, 14, 0.95);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-left: 4px solid var(--info, #00d4ff);
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.85), 0 0 25px rgba(0, 0, 0, 0.45);
  color: var(--text-primary, #ffffff);
}

.toast-item.success {
  border-left-color: var(--success, #00ff88);
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.85), 0 0 24px rgba(0, 255, 136, 0.12);
}

.toast-item.error {
  border-left-color: var(--danger, #ff003c);
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.85), 0 0 24px rgba(255, 0, 60, 0.18);
}

.toast-item.info {
  border-left-color: var(--info, #00d4ff);
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.85), 0 0 24px rgba(0, 212, 255, 0.12);
}

.toast-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  flex-shrink: 0;
  margin-top: 1px;
}

.toast-item.success .toast-icon {
  background: rgba(0, 255, 136, 0.12);
  color: var(--success, #00ff88);
}

.toast-item.error .toast-icon {
  background: rgba(255, 0, 60, 0.14);
  color: var(--danger, #ff003c);
}

.toast-item.info .toast-icon {
  background: rgba(0, 212, 255, 0.12);
  color: var(--info, #00d4ff);
}

.toast-body {
  display: flex;
  flex-direction: column;
  gap: 0.18rem;
  flex: 1;
  min-width: 0;
}

.toast-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: var(--text-secondary, #a3a3a3);
}

.toast-item.success .toast-title { color: var(--success, #00ff88); }
.toast-item.error .toast-title { color: var(--danger, #ff003c); }
.toast-item.info .toast-title { color: var(--info, #00d4ff); }

.toast-message {
  font-size: 0.9rem;
  line-height: 1.4;
  color: #ffffff;
  word-break: break-word;
}

.toast-close {
  background: transparent;
  border: none;
  color: var(--text-secondary, #a3a3a3);
  padding: 4px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
  transition: color 0.2s ease, background 0.2s ease;
}

.toast-close:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.08);
}

.toast-pop-enter-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}
.toast-pop-leave-active {
  transition: all 0.22s ease;
}
.toast-pop-enter-from {
  opacity: 0;
  transform: translateX(28px) scale(0.95);
}
.toast-pop-leave-to {
  opacity: 0;
  transform: translateX(28px) scale(0.95);
}
.toast-pop-move {
  transition: transform 0.25s ease;
}

@media (max-width: 640px) {
  .toast-container {
    top: calc(var(--nav-height, 80px) + 0.75rem);
    right: 1rem;
    left: 1rem;
    width: auto;
  }
}
</style>

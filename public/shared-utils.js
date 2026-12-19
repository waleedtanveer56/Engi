/**
 * shared-utils.js
 * Common XSS-safe rendering, URL sanitization, accessible in-app modals,
 * word counting, and live-region utilities shared across all Engi modules.
 */

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

export function sanitizeUrl(rawUrl, allowRelative = true) {
  if (!rawUrl || typeof rawUrl !== 'string') return '#';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';
  if (allowRelative && (trimmed.startsWith('/') || trimmed.startsWith('#')) && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, typeof window !== 'undefined' ? window.location.origin : 'https://engi.local');
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return '#';
  } catch {
    return '#';
  }
}

export function safeJsonParse(raw, fallback = null) {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function countWords(text) {
  if (!text || typeof text !== 'string') return 0;
  const normalized = text.replace(/\u00a0/g, ' ').trim();
  if (!normalized) return 0;
  return normalized.split(/\s+/).filter(Boolean).length;
}

export function announceToScreenReader(message, politeness = 'polite') {
  if (typeof document === 'undefined' || !message) return;
  let region = document.getElementById('engi-sr-live-region');
  if (!region) {
    region = document.createElement('div');
    region.id = 'engi-sr-live-region';
    region.className = 'sr-only';
    region.setAttribute('aria-live', politeness);
    region.setAttribute('aria-atomic', 'true');
    document.body.appendChild(region);
  }
  region.setAttribute('aria-live', politeness);
  region.textContent = '';
  setTimeout(() => {
    region.textContent = String(message);
  }, 30);
}

/**
 * Accessible, dark-mode-aware in-app confirmation modal (replaces window.confirm/alert).
 * @returns {Promise<boolean>}
 */
export function showConfirmModal({
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = false,
  hideCancel = false
} = {}) {
  if (typeof document === 'undefined') return Promise.resolve(false);

  return new Promise((resolve) => {
    const previouslyFocused = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 z-[10050] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const card = document.createElement('div');
    card.className = 'w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4';

    const titleEl = document.createElement('h3');
    titleEl.className = 'text-lg font-black text-slate-900 dark:text-white';
    titleEl.textContent = title;

    const msgEl = document.createElement('p');
    msgEl.className = 'text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line';
    msgEl.textContent = message;

    const actions = document.createElement('div');
    actions.className = 'flex items-center justify-end gap-2.5 pt-2';

    const cleanup = (result) => {
      document.removeEventListener('keydown', onKeyDown);
      overlay.remove();
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
      resolve(result);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(false);
      }
    };

    if (!hideCancel) {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer';
      cancelBtn.textContent = cancelText;
      cancelBtn.addEventListener('click', () => cleanup(false));
      actions.appendChild(cancelBtn);
    }

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = danger
      ? 'px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer'
      : 'px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer';
    confirmBtn.textContent = confirmText;
    confirmBtn.addEventListener('click', () => cleanup(true));
    actions.appendChild(confirmBtn);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cleanup(false);
    });

    card.appendChild(titleEl);
    card.appendChild(msgEl);
    card.appendChild(actions);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKeyDown);
    confirmBtn.focus();
  });
}

/**
 * Accessible, dark-mode-aware in-app text input modal (replaces window.prompt).
 * @returns {Promise<string|null>}
 */
export function showInputModal({
  title = 'Enter Value',
  message = '',
  placeholder = '',
  defaultValue = '',
  confirmText = 'Apply',
  cancelText = 'Cancel',
  validator = null
} = {}) {
  if (typeof document === 'undefined') return Promise.resolve(null);

  return new Promise((resolve) => {
    const previouslyFocused = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 z-[10050] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const card = document.createElement('form');
    card.className = 'w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4';

    const titleEl = document.createElement('h3');
    titleEl.className = 'text-lg font-black text-slate-900 dark:text-white';
    titleEl.textContent = title;
    card.appendChild(titleEl);

    if (message) {
      const msgEl = document.createElement('p');
      msgEl.className = 'text-sm text-slate-600 dark:text-slate-300';
      msgEl.textContent = message;
      card.appendChild(msgEl);
    }

    const input = document.createElement('input');
    input.type = 'text';
    input.value = defaultValue;
    input.placeholder = placeholder;
    input.className = 'w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500';
    card.appendChild(input);

    const errEl = document.createElement('p');
    errEl.className = 'hidden text-xs font-semibold text-red-600 dark:text-red-400';
    card.appendChild(errEl);

    const actions = document.createElement('div');
    actions.className = 'flex items-center justify-end gap-2.5 pt-1';

    const cleanup = (val) => {
      document.removeEventListener('keydown', onKeyDown);
      overlay.remove();
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
      resolve(val);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(null);
      }
    };

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer';
    cancelBtn.textContent = cancelText;
    cancelBtn.addEventListener('click', () => cleanup(null));

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer';
    submitBtn.textContent = confirmText;

    actions.appendChild(cancelBtn);
    actions.appendChild(submitBtn);
    card.appendChild(actions);

    card.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (validator) {
        const errMsg = validator(val);
        if (errMsg) {
          errEl.textContent = errMsg;
          errEl.classList.remove('hidden');
          return;
        }
      }
      cleanup(val);
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cleanup(null);
    });

    overlay.appendChild(card);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKeyDown);
    input.focus();
    input.select();
  });
}

if (typeof window !== 'undefined') {
  window.EngiUtils = {
    escapeHtml,
    sanitizeUrl,
    safeJsonParse,
    countWords,
    announceToScreenReader,
    showConfirmModal,
    showInputModal
  };
}

/**
 * onboarding-modal.js
 * Handles optional student profile setup, dark-mode-ready onboarding & settings modals,
 * optional Gemini API key sync, and XSS-safe toast notifications.
 */

const KEY_USER_NAME = 'engi_user_name';
const KEY_USER_GENDER = 'engi_user_gender';
const KEY_API_PRIMARY = 'engi_user_api_key';
const KEY_API_ALT = 'engi_gemini_key';
const KEY_ONBOARDING_DISMISSED = 'engi_onboarding_dismissed';

function getStoredKey() {
  return (localStorage.getItem(KEY_API_PRIMARY) || localStorage.getItem(KEY_API_ALT) || '').trim();
}

function saveStoredKey(val) {
  const trimmed = (val || '').trim();
  if (trimmed) {
    localStorage.setItem(KEY_API_PRIMARY, trimmed);
    localStorage.setItem(KEY_API_ALT, trimmed);
  } else {
    localStorage.removeItem(KEY_API_PRIMARY);
    localStorage.removeItem(KEY_API_ALT);
  }
}

function injectModalHTML() {
  if (document.getElementById('engiOnboardingModal')) return;

  const modalHTML = `
    <!-- OPTIONAL ONBOARDING MODAL -->
    <div id="engiOnboardingModal" role="dialog" aria-modal="true" aria-labelledby="onboardingModalTitle" class="fixed inset-0 z-[9999] hidden items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 sm:p-8 relative">
        <button id="closeOnboardingModalBtn" type="button" aria-label="Continue without setup" class="absolute top-5 right-5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div class="text-center mb-5">
          <div class="w-14 h-14 bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
          </div>
          <h2 id="onboardingModalTitle" class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Welcome to Engi</h2>
          <p class="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mt-1">ICAP ECS Preparation Workspace</p>
          <p class="text-slate-600 dark:text-slate-300 text-xs sm:text-sm mt-2">Personalize your study greeting and voice reader. Adding a Gemini API key is optional — curated practice works offline.</p>
        </div>

        <form id="engiOnboardingForm" class="space-y-4">
          <div>
            <label for="modalUserName" class="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">Your Name (Optional)</label>
            <input type="text" id="modalUserName" placeholder="e.g. Ali Ahmed" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-950">
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Voice Reader Preference</label>
            <div class="grid grid-cols-2 gap-3">
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-indigo-400 transition-all cursor-pointer font-bold text-sm text-slate-700 dark:text-slate-200">
                <input type="radio" name="modalUserGender" value="male" checked class="text-indigo-600 focus:ring-indigo-500">
                <span>Male Voice</span>
              </label>
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-indigo-400 transition-all cursor-pointer font-bold text-sm text-slate-700 dark:text-slate-200">
                <input type="radio" name="modalUserGender" value="female" class="text-indigo-600 focus:ring-indigo-500">
                <span>Female Voice</span>
              </label>
            </div>
          </div>

          <div>
            <label for="modalApiKey" class="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">Gemini API Key (Optional)</label>
            <div class="relative">
              <input type="password" id="modalApiKey" placeholder="Optional: AIzaSy... (for AI writing grading)" class="w-full px-4 py-3 pr-14 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-mono text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-950">
              <button type="button" id="toggleApiKeyVisibility" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-indigo-600 text-xs font-bold px-1.5 py-1 cursor-pointer">
                Show
              </button>
            </div>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Stored locally in your browser's <code class="font-mono">localStorage</code> on this device and sent to Engi's <code class="font-mono">/api/gemini</code> route when AI evaluation is requested.
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold ml-1">Get a free key</a>
            </p>
          </div>

          <div class="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button type="button" id="continueOfflineBtn" class="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs sm:text-sm transition-colors cursor-pointer">
              Continue in Offline Curated Mode
            </button>
            <button type="submit" class="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-5 rounded-xl transition-all shadow-md text-xs sm:text-sm cursor-pointer">
              Save &amp; Start Learning
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ACCOUNT SETTINGS MODAL -->
    <div id="engiSettingsModal" role="dialog" aria-modal="true" aria-labelledby="settingsModalTitle" class="fixed inset-0 z-[9998] hidden items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 sm:p-8">
        <div class="flex justify-between items-center mb-5 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 id="settingsModalTitle" class="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Account &amp; AI Settings</span>
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage your name, TTS voice preference, and optional Gemini API key</p>
          </div>
          <button id="closeSettingsModalBtn" type="button" aria-label="Close settings" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form id="engiSettingsForm" class="space-y-4">
          <div>
            <label for="settingsUserName" class="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">Student Name</label>
            <input type="text" id="settingsUserName" placeholder="CA Candidate" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-950">
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Voice Reader Gender</label>
            <div class="grid grid-cols-2 gap-3">
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-indigo-400 transition-all cursor-pointer font-bold text-sm text-slate-700 dark:text-slate-200">
                <input type="radio" name="settingsUserGender" value="male" class="text-indigo-600 focus:ring-indigo-500">
                <span>Male Voice</span>
              </label>
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-indigo-400 transition-all cursor-pointer font-bold text-sm text-slate-700 dark:text-slate-200">
                <input type="radio" name="settingsUserGender" value="female" class="text-indigo-600 focus:ring-indigo-500">
                <span>Female Voice</span>
              </label>
            </div>
          </div>

          <div>
            <label for="settingsApiKey" class="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">Gemini API Key (Optional — leave blank for Offline Mode)</label>
            <div class="relative">
              <input type="password" id="settingsApiKey" placeholder="Optional: AIzaSy..." class="w-full px-4 py-3 pr-14 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-mono text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-950">
              <button type="button" id="toggleSettingsKeyVisibility" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-indigo-600 text-xs font-bold px-1.5 py-1 cursor-pointer">
                Show
              </button>
            </div>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              Stored in browser <code class="font-mono">localStorage</code> on this device. Leave empty to use curated offline study banks without AI scoring.
            </p>
          </div>

          <div class="flex flex-wrap justify-between items-center gap-3 pt-2">
            <button type="button" id="clearApiKeyBtn" class="px-3.5 py-2 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer">
              Clear Stored Key
            </button>
            <div class="flex gap-2.5">
              <button type="button" id="cancelSettingsBtn" class="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm transition-colors cursor-pointer">
                Cancel
              </button>
              <button type="submit" class="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold text-white text-sm transition-colors shadow-sm cursor-pointer">
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- TOAST CONTAINER -->
    <div id="engiToastContainer" aria-live="polite" class="fixed bottom-5 right-5 z-[10000] flex flex-col gap-2 pointer-events-none max-w-sm"></div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHTML);
  setupModalListeners();
}

export function showToast(message, type = 'info') {
  injectModalHTML();
  const container = document.getElementById('engiToastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  let bgColors = 'bg-slate-900 text-white border-slate-800';
  if (type === 'error') bgColors = 'bg-red-600 text-white border-red-700';
  if (type === 'success') bgColors = 'bg-emerald-600 text-white border-emerald-700';
  if (type === 'warning') bgColors = 'bg-amber-600 text-white border-amber-700';

  toast.className = `pointer-events-auto px-4 py-3 rounded-2xl border shadow-xl text-xs sm:text-sm font-semibold flex items-center gap-3 transition-all duration-300 transform translate-y-4 opacity-0 ${bgColors}`;

  const textSpan = document.createElement('span');
  textSpan.textContent = String(message || '');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.className = 'ml-auto opacity-75 hover:opacity-100 text-lg leading-none cursor-pointer px-1';
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', () => toast.remove());

  toast.appendChild(textSpan);
  toast.appendChild(closeBtn);
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.remove('translate-y-4', 'opacity-0');
  }, 10);

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

export function checkAndTriggerOnboarding() {
  injectModalHTML();
  const userName = localStorage.getItem(KEY_USER_NAME);
  const dismissed = localStorage.getItem(KEY_ONBOARDING_DISMISSED) === '1';

  if (!userName && !dismissed) {
    openOnboardingModal();
  }

  updateHeaderGreetings();
  return true;
}

export function openOnboardingModal() {
  injectModalHTML();
  const modal = document.getElementById('engiOnboardingModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

export function closeOnboardingModal() {
  const modal = document.getElementById('engiOnboardingModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

export function openSettingsModal() {
  injectModalHTML();
  const modal = document.getElementById('engiSettingsModal');
  const nameInput = document.getElementById('settingsUserName');
  const keyInput = document.getElementById('settingsApiKey');
  const userGender = localStorage.getItem(KEY_USER_GENDER) || 'male';

  if (nameInput) nameInput.value = localStorage.getItem(KEY_USER_NAME) || '';
  if (keyInput) keyInput.value = getStoredKey();

  const genderRadio = document.querySelector(`input[name="settingsUserGender"][value="${userGender}"]`);
  if (genderRadio) genderRadio.checked = true;

  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

export function closeSettingsModal() {
  const modal = document.getElementById('engiSettingsModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

export function updateHeaderGreetings() {
  const userName = (localStorage.getItem(KEY_USER_NAME) || '').trim();
  const greetings = document.querySelectorAll('#userGreeting, [data-user-greeting]');
  greetings.forEach((el) => {
    el.textContent = userName ? `Welcome back, ${userName}` : 'Welcome, CA Candidate';
  });

  const spaceBanners = document.querySelectorAll('#userSpaceTitle, [data-user-space]');
  spaceBanners.forEach((el) => {
    el.textContent = userName ? `${userName}'s ICAP ECS Workspace` : 'ICAP ECS Student Workspace';
  });

  // Bind any static [data-open-settings] triggers across navbars/footers/mobile drawers
  document.querySelectorAll('[data-open-settings]').forEach((btn) => {
    if (!btn.dataset.settingsBound) {
      btn.dataset.settingsBound = '1';
      btn.addEventListener('click', openSettingsModal);
    }
  });
}

function setupModalListeners() {
  const toggleBtn = document.getElementById('toggleApiKeyVisibility');
  const keyInput = document.getElementById('modalApiKey');
  if (toggleBtn && keyInput) {
    toggleBtn.addEventListener('click', () => {
      const nextType = keyInput.type === 'password' ? 'text' : 'password';
      keyInput.type = nextType;
      toggleBtn.textContent = nextType === 'password' ? 'Show' : 'Hide';
    });
  }

  const toggleSettingsBtn = document.getElementById('toggleSettingsKeyVisibility');
  const settingsKeyInput = document.getElementById('settingsApiKey');
  if (toggleSettingsBtn && settingsKeyInput) {
    toggleSettingsBtn.addEventListener('click', () => {
      const nextType = settingsKeyInput.type === 'password' ? 'text' : 'password';
      settingsKeyInput.type = nextType;
      toggleSettingsBtn.textContent = nextType === 'password' ? 'Show' : 'Hide';
    });
  }

  const dismissToOffline = () => {
    localStorage.setItem(KEY_ONBOARDING_DISMISSED, '1');
    if (!localStorage.getItem(KEY_USER_NAME)) {
      localStorage.setItem(KEY_USER_NAME, 'CA Candidate');
    }
    const selectedGender = document.querySelector('input[name="modalUserGender"]:checked');
    if (selectedGender) {
      localStorage.setItem(KEY_USER_GENDER, selectedGender.value);
    }
    closeOnboardingModal();
    updateHeaderGreetings();
    showToast('Offline Curated Mode ready. You can add an optional Gemini key in Settings anytime.', 'info');
  };

  const closeOnboardingBtn = document.getElementById('closeOnboardingModalBtn');
  const continueOfflineBtn = document.getElementById('continueOfflineBtn');
  if (closeOnboardingBtn) closeOnboardingBtn.addEventListener('click', dismissToOffline);
  if (continueOfflineBtn) continueOfflineBtn.addEventListener('click', dismissToOffline);

  const onboardingForm = document.getElementById('engiOnboardingForm');
  if (onboardingForm) {
    onboardingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('modalUserName')?.value || '').trim() || 'CA Candidate';
      const apiKey = (document.getElementById('modalApiKey')?.value || '').trim();
      const selectedGender = document.querySelector('input[name="modalUserGender"]:checked');
      const gender = selectedGender ? selectedGender.value : 'male';

      localStorage.setItem(KEY_USER_NAME, name);
      localStorage.setItem(KEY_USER_GENDER, gender);
      localStorage.setItem(KEY_ONBOARDING_DISMISSED, '1');
      saveStoredKey(apiKey);
      closeOnboardingModal();
      updateHeaderGreetings();
      showToast(
        apiKey
          ? `Welcome ${name}! Profile and AI key saved locally.`
          : `Welcome ${name}! Continuing in Offline Curated Mode.`,
        'success'
      );
    });
  }

  const settingsForm = document.getElementById('engiSettingsForm');
  if (settingsForm) {
    settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('settingsUserName')?.value || '').trim() || 'CA Candidate';
      const apiKey = (document.getElementById('settingsApiKey')?.value || '').trim();
      const selectedGender = document.querySelector('input[name="settingsUserGender"]:checked');
      const gender = selectedGender ? selectedGender.value : 'male';

      localStorage.setItem(KEY_USER_NAME, name);
      localStorage.setItem(KEY_USER_GENDER, gender);
      localStorage.setItem(KEY_ONBOARDING_DISMISSED, '1');
      saveStoredKey(apiKey);
      closeSettingsModal();
      updateHeaderGreetings();
      showToast('Settings saved successfully.', 'success');
    });
  }

  const clearApiKeyBtn = document.getElementById('clearApiKeyBtn');
  if (clearApiKeyBtn) {
    clearApiKeyBtn.addEventListener('click', () => {
      saveStoredKey('');
      if (settingsKeyInput) settingsKeyInput.value = '';
      showToast('Stored API key removed from this browser.', 'info');
    });
  }

  const closeSettingsBtn = document.getElementById('closeSettingsModalBtn');
  const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');
  if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeSettingsModal);
  if (cancelSettingsBtn) cancelSettingsBtn.addEventListener('click', closeSettingsModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const onboardingModal = document.getElementById('engiOnboardingModal');
      const settingsModal = document.getElementById('engiSettingsModal');
      if (onboardingModal && !onboardingModal.classList.contains('hidden')) {
        dismissToOffline();
      }
      if (settingsModal && !settingsModal.classList.contains('hidden')) {
        closeSettingsModal();
      }
    }
  });
}

if (typeof window !== 'undefined') {
  window.openSettingsModal = openSettingsModal;
  window.openOnboardingModal = openOnboardingModal;
  window.checkAndTriggerOnboarding = checkAndTriggerOnboarding;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAndTriggerOnboarding);
  } else {
    checkAndTriggerOnboarding();
  }
}

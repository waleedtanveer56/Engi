/**
 * onboarding-modal.js
 * Handles student onboarding, API key initialization, account settings modal, and greeting header updates.
 */



// Inject Modal HTML into body if not already present
function injectModalHTML() {
  if (document.getElementById('engiOnboardingModal')) return;

  const modalHTML = `
    <!-- ONBOARDING MODAL -->
    <div id="engiOnboardingModal" class="fixed inset-0 z-[9999] hidden flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 transition-opacity duration-300">
      <div class="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-lg w-full p-6 sm:p-8 transform transition-all">
        <div class="text-center mb-6">
          <div class="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-9 w-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457-.312-2.841-.873-4.084" />
            </svg>
          </div>
          <h2 class="text-2xl font-black text-slate-900 tracking-tight">Welcome to Engi</h2>
          <p class="text-xs font-bold text-indigo-600 uppercase tracking-widest mt-1">ICAP CA English Mastery</p>
          <p class="text-slate-600 text-sm mt-2">Please set up your student profile, voice preference, and Gemini API key.</p>
        </div>

        <form id="engiOnboardingForm" class="space-y-4">
          <div>
            <label for="modalUserName" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Enter Your Full Name</label>
            <input type="text" id="modalUserName" required placeholder="e.g. Ali Ahmed" class="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm font-medium text-slate-800 bg-slate-50 transition-all">
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Select Voice Reader Gender</label>
            <div class="grid grid-cols-2 gap-3">
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 transition-all cursor-pointer font-bold text-sm text-slate-700">
                <input type="radio" name="modalUserGender" value="male" checked class="text-indigo-600 focus:ring-indigo-500">
                👨 Male
              </label>
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 transition-all cursor-pointer font-bold text-sm text-slate-700">
                <input type="radio" name="modalUserGender" value="female" class="text-indigo-600 focus:ring-indigo-500">
                👩 Female
              </label>
            </div>
          </div>

          <div>
            <label for="modalApiKey" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Enter Your Free Gemini API Key</label>
            <div class="relative">
              <input type="password" id="modalApiKey" required placeholder="AIzaSy..." class="w-full px-4 py-3 pr-10 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm font-mono text-slate-800 bg-slate-50 transition-all">
              <button type="button" id="toggleApiKeyVisibility" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-semibold px-1 py-1">
                Show
              </button>
            </div>
            <p class="text-xs text-slate-500 mt-2 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-indigo-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Don't have a key? 
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" class="text-indigo-600 hover:underline font-semibold">Get your free key from Google AI Studio in 1 minute.</a>
            </p>
          </div>

          <div id="modalFormError" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            Name, Gender, and Gemini API Key are required.
          </div>

          <button type="submit" class="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-md hover:shadow-lg focus:ring-4 focus:ring-indigo-100 text-sm mt-2">
            Start Learning & Practice
          </button>
        </form>
      </div>
    </div>

    <!-- ACCOUNT SETTINGS MODAL -->
    <div id="engiSettingsModal" class="fixed inset-0 z-[9998] hidden flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 transition-opacity duration-300">
      <div class="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 sm:p-8 transform transition-all">
        <div class="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
          <div>
            <h2 class="text-xl font-bold text-slate-900 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Account & System Settings
            </h2>
            <p class="text-xs text-slate-500 mt-1">Manage your student credentials, gender voice preference, and API configuration</p>
          </div>
          <button id="closeSettingsModalBtn" type="button" class="text-slate-400 hover:text-slate-600 p-2 rounded-lg hover:bg-slate-100">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form id="engiSettingsForm" class="space-y-4">
          <div>
            <label for="settingsUserName" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Student Full Name</label>
            <input type="text" id="settingsUserName" required placeholder="Full Name" class="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium text-slate-800 bg-slate-50">
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Voice Reader Gender</label>
            <div class="grid grid-cols-2 gap-3">
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 transition-all cursor-pointer font-bold text-sm text-slate-700">
                <input type="radio" name="settingsUserGender" value="male" class="text-indigo-600 focus:ring-indigo-500">
                👨 Male
              </label>
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 transition-all cursor-pointer font-bold text-sm text-slate-700">
                <input type="radio" name="settingsUserGender" value="female" class="text-indigo-600 focus:ring-indigo-500">
                👩 Female
              </label>
            </div>
          </div>

          <div>
            <label for="settingsApiKey" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Gemini API Key</label>
            <div class="relative">
              <input type="password" id="settingsApiKey" required placeholder="AIzaSy..." class="w-full px-4 py-3 pr-10 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-mono text-slate-800 bg-slate-50">
              <button type="button" id="toggleSettingsKeyVisibility" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-semibold px-1 py-1">
                Show
              </button>
            </div>
            <p class="text-xs text-slate-500 mt-2">
              Need a key? 
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" class="text-indigo-600 hover:underline font-semibold">Get a free key from Google AI Studio</a>
            </p>
          </div>

          <div id="settingsFormError" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            Inputs cannot be empty.
          </div>

          <div class="flex justify-end gap-3 pt-2">
            <button type="button" id="cancelSettingsBtn" class="px-5 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-100 text-sm transition-colors">
              Cancel
            </button>
            <button type="submit" class="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold text-white text-sm transition-colors shadow-sm focus:ring-4 focus:ring-indigo-100">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- TOAST CONTAINER -->
    <div id="engiToastContainer" class="fixed bottom-5 right-5 z-[10000] flex flex-col gap-2 pointer-events-none"></div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHTML);

  setupModalListeners();
}

/**
 * Modern Toast Alert
 */
export function showToast(message, type = 'info') {
  const container = document.getElementById('engiToastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  let bgColors = 'bg-slate-900 text-white border-slate-800';
  if (type === 'error') bgColors = 'bg-red-600 text-white border-red-700';
  if (type === 'success') bgColors = 'bg-emerald-600 text-white border-emerald-700';
  if (type === 'warning') bgColors = 'bg-amber-600 text-white border-amber-700';

  toast.className = `pointer-events-auto px-5 py-3.5 rounded-2xl border shadow-xl text-sm font-semibold flex items-center gap-3 transition-all duration-300 transform translate-y-4 opacity-0 ${bgColors}`;
  toast.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()" class="ml-auto opacity-70 hover:opacity-100 text-lg leading-none">&times;</button>
  `;

  container.appendChild(toast);

  // Animate in
  setTimeout(() => {
    toast.classList.remove('translate-y-4', 'opacity-0');
  }, 10);

  // Auto remove after 5s
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 5000);
}

/**
 * Checks if user credentials exist in localStorage.
 * If missing, opens the un-dismissible onboarding modal.
 */
export function checkAndTriggerOnboarding() {
  injectModalHTML();
  const userName = localStorage.getItem('engi_user_name');
  const apiKey = localStorage.getItem('engi_user_api_key');

  if (!userName || !userName.trim() || !apiKey || !apiKey.trim()) {
    openOnboardingModal();
    return false;
  }

  updateHeaderGreetings();
  return true;
}

export function openOnboardingModal() {
  injectModalHTML();
  const modal = document.getElementById('engiOnboardingModal');
  if (modal) {
    modal.classList.remove('hidden');
  }
}

export function closeOnboardingModal() {
  const modal = document.getElementById('engiOnboardingModal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

export function openSettingsModal() {
  injectModalHTML();
  const modal = document.getElementById('engiSettingsModal');
  const nameInput = document.getElementById('settingsUserName');
  const keyInput = document.getElementById('settingsApiKey');
  const userGender = localStorage.getItem('engi_user_gender') || 'male';

  if (nameInput) nameInput.value = localStorage.getItem('engi_user_name') || '';
  if (keyInput) keyInput.value = localStorage.getItem('engi_user_api_key') || '';

  const genderRadio = document.querySelector(`input[name="settingsUserGender"][value="${userGender}"]`);
  if (genderRadio) genderRadio.checked = true;

  if (modal) {
    modal.classList.remove('hidden');
  }
}

export function closeSettingsModal() {
  const modal = document.getElementById('engiSettingsModal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

/**
 * Updates navbar greetings and headers across all pages
 */
export function updateHeaderGreetings() {
  const userName = localStorage.getItem('engi_user_name');
  if (!userName) return;

  const formattedName = userName.trim();

  // 1. Update elements with id="userGreeting" or data-user-greeting
  const greetings = document.querySelectorAll('#userGreeting, [data-user-greeting]');
  greetings.forEach(el => {
    el.textContent = `Welcome back, ${formattedName}!`;
  });

  // 2. Update dashboard title banner if present
  const spaceBanners = document.querySelectorAll('#userSpaceTitle, [data-user-space]');
  spaceBanners.forEach(el => {
    el.textContent = `${formattedName}'s ICAP Learning Space`;
  });

  // 3. Inject "Account Settings" button into navbars if not already added
  const navbars = document.querySelectorAll('nav .max-w-7xl > div, nav .flex.justify-between');
  navbars.forEach(nav => {
    const linkContainer = nav.querySelector('.hidden.md\\:flex, .flex.space-x-6');
    if (linkContainer && !linkContainer.querySelector('.settings-nav-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'settings-nav-btn text-slate-600 hover:text-indigo-600 font-medium transition-colors text-sm flex items-center gap-1.5 ml-2 cursor-pointer bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg border border-slate-200';
      btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        Account Settings
      `;
      btn.addEventListener('click', openSettingsModal);
      linkContainer.appendChild(btn);
    }
  });

  // 4. Inject Account Settings link into footer if not present
  const footers = document.querySelectorAll('footer .flex.space-x-6');
  footers.forEach(footerNav => {
    if (!footerNav.querySelector('.settings-footer-btn')) {
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'settings-footer-btn text-slate-400 hover:text-white transition-colors cursor-pointer';
      link.textContent = 'Account Settings';
      link.addEventListener('click', openSettingsModal);
      footerNav.appendChild(link);
    }
  });
}

function setupModalListeners() {
  // Toggle Key Visibility (Onboarding)
  const toggleBtn = document.getElementById('toggleApiKeyVisibility');
  const keyInput = document.getElementById('modalApiKey');
  if (toggleBtn && keyInput) {
    toggleBtn.addEventListener('click', () => {
      const type = keyInput.type === 'password' ? 'text' : 'password';
      keyInput.type = type;
      toggleBtn.textContent = type === 'password' ? 'Show' : 'Hide';
    });
  }

  // Toggle Key Visibility (Settings)
  const toggleSettingsBtn = document.getElementById('toggleSettingsKeyVisibility');
  const settingsKeyInput = document.getElementById('settingsApiKey');
  if (toggleSettingsBtn && settingsKeyInput) {
    toggleSettingsBtn.addEventListener('click', () => {
      const type = settingsKeyInput.type === 'password' ? 'text' : 'password';
      settingsKeyInput.type = type;
      toggleSettingsBtn.textContent = type === 'password' ? 'Show' : 'Hide';
    });
  }

  // Onboarding Form Submit
  const onboardingForm = document.getElementById('engiOnboardingForm');
  const modalError = document.getElementById('modalFormError');
  if (onboardingForm) {
    onboardingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('modalUserName').value.trim();
      const apiKey = document.getElementById('modalApiKey').value.trim();
      const selectedGenderRadio = document.querySelector('input[name="modalUserGender"]:checked');
      const gender = selectedGenderRadio ? selectedGenderRadio.value : 'male';

      if (!name || !apiKey) {
        if (modalError) modalError.classList.remove('hidden');
        return;
      }

      localStorage.setItem('engi_user_name', name);
      localStorage.setItem('engi_user_api_key', apiKey);
      localStorage.setItem('engi_user_gender', gender);
      if (modalError) modalError.classList.add('hidden');
      closeOnboardingModal();
      updateHeaderGreetings();
      showToast(`Welcome ${name}! Your API key and ${gender === 'female' ? 'Female 👩' : 'Male 👨'} voice reader have been set.`, 'success');
    });
  }

  // Settings Form Submit
  const settingsForm = document.getElementById('engiSettingsForm');
  const settingsError = document.getElementById('settingsFormError');
  if (settingsForm) {
    settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('settingsUserName').value.trim();
      const apiKey = document.getElementById('settingsApiKey').value.trim();
      const selectedGenderRadio = document.querySelector('input[name="settingsUserGender"]:checked');
      const gender = selectedGenderRadio ? selectedGenderRadio.value : 'male';

      if (!name || !apiKey) {
        if (settingsError) settingsError.classList.remove('hidden');
        return;
      }

      localStorage.setItem('engi_user_name', name);
      localStorage.setItem('engi_user_api_key', apiKey);
      localStorage.setItem('engi_user_gender', gender);
      if (settingsError) settingsError.classList.add('hidden');
      closeSettingsModal();
      updateHeaderGreetings();
      showToast('Settings & voice preferences saved successfully!', 'success');
    });
  }

  // Close Settings Listeners
  const closeSettingsBtn = document.getElementById('closeSettingsModalBtn');
  const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');
  if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeSettingsModal);
  if (cancelSettingsBtn) cancelSettingsBtn.addEventListener('click', closeSettingsModal);
}

// Auto initialize on DOM ready
if (typeof window !== 'undefined') {
  window.openSettingsModal = openSettingsModal;
  window.checkAndTriggerOnboarding = checkAndTriggerOnboarding;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAndTriggerOnboarding);
  } else {
    checkAndTriggerOnboarding();
  }
}

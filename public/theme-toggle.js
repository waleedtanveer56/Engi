/**
 * theme-toggle.js
 * Engi Global Theme Management System
 * Supports both dark and light modes with smooth animated transitions.
 */

const THEME_KEY = 'engi_theme';

export function getSavedTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) return saved;
  // Default: light theme
  return 'light';
}

export function applyTheme(theme) {
  const root = document.documentElement;

  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  // Smooth cross-page transition
  root.style.colorScheme = theme;
  localStorage.setItem(THEME_KEY, theme);
  updateToggleIcons(theme);
  updateMetaThemeColor(theme);
}

export function toggleTheme() {
  const current = getSavedTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}

function updateMetaThemeColor(theme) {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = theme === 'dark' ? '#090d16' : '#f8fafc';
}

function updateToggleIcons(theme) {
  const toggleBtns = document.querySelectorAll('.theme-toggle-btn, #themeToggleBtn');

  toggleBtns.forEach(btn => {
    // Remove old class-based color in dark mode so it doesn't fight Tailwind
    btn.classList.remove('text-amber-400', 'text-slate-600');

    if (theme === 'dark') {
      // Show Sun icon → clicking will switch to light
      btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-amber-400 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
        <span class="sr-only">Switch to Light</span>
      `;
      btn.setAttribute('title', 'Switch to Light Theme');
      btn.setAttribute('aria-label', 'Switch to Light Theme');
    } else {
      // Show Moon icon → clicking will switch to dark
      btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-slate-600 dark:text-slate-300 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
        <span class="sr-only">Switch to Dark</span>
      `;
      btn.setAttribute('title', 'Switch to Dark Theme');
      btn.setAttribute('aria-label', 'Switch to Dark Theme');
    }
  });
}

// Add smooth CSS transition globally when theme changes
function injectTransitionStyles() {
  if (document.getElementById('engi-theme-transition')) return;
  const style = document.createElement('style');
  style.id = 'engi-theme-transition';
  style.textContent = `
    *, *::before, *::after {
      transition-property: background-color, border-color, color, fill, stroke, box-shadow;
      transition-duration: 200ms;
      transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
    }
  `;
  document.head.appendChild(style);
}

// Universal Mobile Navigation Menu Initializer
export function initMobileMenu() {
  const menuButtons = document.querySelectorAll('#mobileMenuBtn, .mobile-menu-btn');
  const menuDrawers = document.querySelectorAll('#mobileMenu, .mobile-menu-drawer');

  menuButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      menuDrawers.forEach(menu => {
        const isHidden = menu.classList.contains('hidden');
        if (isHidden) {
          menu.classList.remove('hidden');
          btn.setAttribute('aria-expanded', 'true');
        } else {
          menu.classList.add('hidden');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    });
  });

  // Close mobile menu when clicking any link inside
  document.querySelectorAll('#mobileMenu a, .mobile-menu-drawer a').forEach(link => {
    link.addEventListener('click', () => {
      menuDrawers.forEach(menu => menu.classList.add('hidden'));
      menuButtons.forEach(btn => btn.setAttribute('aria-expanded', 'false'));
    });
  });

  // Close when clicking outside
  document.addEventListener('click', (e) => {
    menuDrawers.forEach(menu => {
      if (!menu.classList.contains('hidden')) {
        const clickedInsideMenu = menu.contains(e.target);
        let clickedOnToggle = false;
        menuButtons.forEach(btn => {
          if (btn.contains(e.target)) clickedOnToggle = true;
        });

        if (!clickedInsideMenu && !clickedOnToggle) {
          menu.classList.add('hidden');
          menuButtons.forEach(btn => btn.setAttribute('aria-expanded', 'false'));
        }
      }
    });
  });
}

// Auto Initialize
(function init() {
  const theme = getSavedTheme();
  applyTheme(theme);

  document.addEventListener('DOMContentLoaded', () => {
    injectTransitionStyles();
    applyTheme(theme);
    initMobileMenu();

    const toggleBtns = document.querySelectorAll('.theme-toggle-btn, #themeToggleBtn');
    toggleBtns.forEach(btn => {
      btn.removeEventListener('click', toggleTheme);
      btn.addEventListener('click', () => {
        // Briefly pause transition injection during toggle to prevent flash
        const style = document.getElementById('engi-theme-transition');
        if (style) style.remove();
        toggleTheme();
        setTimeout(injectTransitionStyles, 50);
      });
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js').catch(() => {});
    }
  });
})();

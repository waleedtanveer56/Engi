/**
 * theme-toggle.js
 * Engi Light Academic Theme Enforcer & Mobile Navigation Initializer
 * Ensures a unified high-contrast Light Academic theme across all pages,
 * initializes the mobile navigation drawer, and registers the PWA service worker.
 */

const THEME_KEY = 'engi_theme';

export function getSavedTheme() {
  return 'light';
}

export function applyTheme() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark');
  root.style.colorScheme = 'light';
  try {
    localStorage.setItem(THEME_KEY, 'light');
  } catch {}
  updateMetaThemeColor();
}

export function toggleTheme() {
  applyTheme();
  return 'light';
}

function updateMetaThemeColor() {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = '#167A68';
}

export function initMobileMenu() {
  const menuButtons = document.querySelectorAll('#mobileMenuBtn, .mobile-menu-btn');
  const menuDrawers = document.querySelectorAll('#mobileMenu, .mobile-menu-drawer');

  menuButtons.forEach((btn) => {
    if (btn.dataset.menuBound) return;
    btn.dataset.menuBound = '1';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      menuDrawers.forEach((menu) => {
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

  document.querySelectorAll('#mobileMenu a, .mobile-menu-drawer a').forEach((link) => {
    link.addEventListener('click', () => {
      menuDrawers.forEach((menu) => menu.classList.add('hidden'));
      menuButtons.forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
    });
  });

  document.addEventListener('click', (e) => {
    menuDrawers.forEach((menu) => {
      if (!menu.classList.contains('hidden')) {
        const clickedInsideMenu = menu.contains(e.target);
        let clickedOnToggle = false;
        menuButtons.forEach((btn) => {
          if (btn.contains(e.target)) clickedOnToggle = true;
        });

        if (!clickedInsideMenu && !clickedOnToggle) {
          menu.classList.add('hidden');
          menuButtons.forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
        }
      }
    });
  });
}

(function init() {
  if (typeof document === 'undefined') return;
  applyTheme();

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    initMobileMenu();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js').catch(() => {});
    }
  });
})();

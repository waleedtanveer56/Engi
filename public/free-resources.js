/**
 * free-resources.js
 * Curated Free Resources Hub logic for Engi ICAP CA Platform.
 * Features 4 verified YouTube embedded videos + British Council Audio resources.
 */

import { updateHeaderGreetings } from './onboarding-modal.js';
import { escapeHtml, sanitizeUrl } from './shared-utils.js';

// -------------------------------------------------------------
// 1. CURATED RESOURCE DATABASE
// -------------------------------------------------------------
const resourcesData = [
  {
    id: "res_1",
    title: "Business English Phrases and Idioms Every Businessperson Should Know",
    creator: "Oxford Online English",
    type: "youtube",
    category: "business",
    categoryTag: "Business English",
    badge: "YouTube Masterclass",
    badgeColor: "bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800",
    embedId: "lDH7jPlEWXI",
    externalUrl: "https://www.youtube.com/embed/lDH7jPlEWXI",
    description: "Learn essential corporate phrases, business idioms, and professional expressions needed in meetings, emails, and ICAP CA workplace environments.",
    thumbnail: "https://img.youtube.com/vi/lDH7jPlEWXI/hqdefault.jpg"
  },
  {
    id: "res_2",
    title: "How To Talk About Your Job in English | Easy English Conversation for Beginners",
    creator: "Easy English Podcast",
    type: "youtube",
    category: "spoken",
    categoryTag: "Spoken Conversations",
    badge: "Daily Conversation",
    badgeColor: "bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    embedId: "lqvZb_3cv-I",
    externalUrl: "https://www.youtube.com/embed/lqvZb_3cv-I",
    description: "Practice describing your work, daily responsibilities, and office routines in clear, natural spoken English.",
    thumbnail: "https://img.youtube.com/vi/lqvZb_3cv-I/hqdefault.jpg"
  },
  {
    id: "res_3",
    title: "Formal English and Informal English — BBC English Masterclass",
    creator: "BBC Learning English",
    type: "youtube",
    category: "spoken",
    categoryTag: "BBC Masterclass",
    badge: "BBC Masterclass",
    badgeColor: "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    embedId: "hdKYl8Tg_FQ",
    externalUrl: "https://www.youtube.com/embed/hdKYl8Tg_FQ",
    description: "Understand the key differences between formal workplace communication and informal casual English through BBC's structured examples.",
    thumbnail: "https://img.youtube.com/vi/hdKYl8Tg_FQ/hqdefault.jpg"
  },
  {
    id: "res_4",
    title: "Welcome to Rachel's English — American Pronunciation Guide",
    creator: "Rachel's English",
    type: "youtube",
    category: "spoken",
    categoryTag: "Pronunciation",
    badge: "Pronunciation",
    badgeColor: "bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    embedId: "zash7H0eMQ4",
    externalUrl: "https://www.youtube.com/embed/zash7H0eMQ4",
    description: "Master English mouth movements, vowel clarity, accent reduction, and rhythm for clear, confident speaking.",
    thumbnail: "https://img.youtube.com/vi/zash7H0eMQ4/hqdefault.jpg"
  },
  {
    id: "res_5",
    title: "English Speaking Practice — Natural Conversation Skills",
    creator: "YouTube English Lesson",
    type: "youtube",
    category: "spoken",
    categoryTag: "Spoken Conversations",
    badge: "YouTube Lesson",
    badgeColor: "bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800",
    embedId: "vULoIGxBYA4",
    externalUrl: "https://www.youtube.com/embed/vULoIGxBYA4",
    description: "Improve your natural English conversation skills with real spoken practice, everyday phrases, and fluency-building techniques.",
    thumbnail: "https://img.youtube.com/vi/vULoIGxBYA4/hqdefault.jpg"
  },
  {
    id: "res_6",
    title: "British Council LearnEnglish — Everyday Conversations Portal",
    creator: "British Council LearnEnglish",
    type: "british-council",
    category: "british-council",
    categoryTag: "British Council Audio",
    badge: "British Council Audio",
    badgeColor: "bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800",
    embedId: null,
    externalUrl: "https://learnenglish.britishcouncil.org/free-resources/listening",
    description: "Access authentic British Council audio dialogues for elementary and pre-intermediate learners, with transcripts, audio series and exercises.",
    thumbnail: null
  },
  {
    id: "res_7",
    title: "British Council — Business English Workplace Podcasts",
    creator: "British Council Podcasts",
    type: "british-council",
    category: "british-council",
    categoryTag: "British Council Podcast",
    badge: "British Council Podcast",
    badgeColor: "bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800",
    embedId: null,
    externalUrl: "https://learnenglish.britishcouncil.org/general-english/podcasts",
    description: "Series of British Council podcasts discussing workplace scenarios, business culture, professional dialogues, and audio activities.",
    thumbnail: null
  }
];

// -------------------------------------------------------------
// 2. DOM ELEMENTS & STATE
// -------------------------------------------------------------
let currentFilter = 'all';
let currentSearchQuery = '';

const gridContainer = document.getElementById('resource-grid');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('resource-search');
const filterPills = document.querySelectorAll('.filter-pill');

const mediaModal = document.getElementById('media-modal');
const modalTitle = document.getElementById('modal-title');
const modalCreator = document.getElementById('modal-creator');
const modalCategory = document.getElementById('modal-category');
const modalMediaContainer = document.getElementById('modal-media-container');
const modalDescription = document.getElementById('modal-description');
const closeModalBtn = document.getElementById('close-modal-btn');

// -------------------------------------------------------------
// 3. RENDER CARD GRID
// -------------------------------------------------------------
function renderGrid() {
  if (!gridContainer) return;

  const filtered = resourcesData.filter(item => {
    let matchesCategory = false;
    if (currentFilter === 'all') {
      matchesCategory = true;
    } else if (currentFilter === 'youtube') {
      matchesCategory = item.type === 'youtube';
    } else if (currentFilter === 'british-council') {
      matchesCategory = item.type === 'british-council' || item.category === 'british-council';
    } else if (currentFilter === 'spoken') {
      matchesCategory = item.category === 'spoken';
    } else if (currentFilter === 'business') {
      matchesCategory = item.category === 'business';
    }

    let matchesSearch = true;
    if (currentSearchQuery.trim() !== '') {
      const q = currentSearchQuery.toLowerCase();
      matchesSearch = item.title.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q) ||
        item.categoryTag.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
    }

    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    gridContainer.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  gridContainer.innerHTML = filtered.map(res => {
    const isYT = res.type === 'youtube' && !!res.embedId;
    const thumbSrc = sanitizeUrl(res.thumbnail || '', false);
    const safeId = escapeHtml(res.id);
    const safeTitle = escapeHtml(res.title);
    const safeCreator = escapeHtml(res.creator);
    const safeBadge = escapeHtml(res.badge);
    const safeTag = escapeHtml(res.categoryTag);
    const safeDesc = escapeHtml(res.description);

    return `
      <div class="bg-white dark:bg-slate-800/90 rounded-3xl border border-slate-200 dark:border-slate-700/60 shadow-sm hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden group hover:-translate-y-1">
        
        <!-- Top Media Preview -->
        <div class="relative h-48 bg-slate-950 flex items-center justify-center overflow-hidden cursor-pointer" data-open-resource="${safeId}" role="button" tabindex="0" aria-label="Open ${safeTitle}">
          ${isYT && thumbSrc ? `
            <img src="${escapeHtml(thumbSrc)}" alt="${safeTitle}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90 group-hover:opacity-100">
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"></div>
            
            <!-- Play Button Overlay -->
            <div class="absolute inset-0 flex items-center justify-center">
              <div class="w-14 h-14 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                <svg class="w-7 h-7 fill-current ml-1" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              </div>
            </div>
          ` : `
            <!-- British Council Audio Card Preview -->
            <div class="w-full h-full bg-gradient-to-br from-cyan-950 via-slate-950 to-indigo-950 flex flex-col items-center justify-center p-6 text-center space-y-3 group-hover:scale-105 transition-transform">
              <div class="w-14 h-14 rounded-full bg-cyan-600/30 border border-cyan-500/50 text-cyan-300 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/>
                </svg>
              </div>
              <span class="text-xs font-extrabold text-cyan-300 uppercase tracking-widest">British Council Audio</span>
            </div>
          `}

          <span class="absolute top-3 left-3 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md border ${res.badgeColor} shadow-2xs backdrop-blur-md">
            ${safeBadge}
          </span>
        </div>

        <!-- Card Body -->
        <div class="p-6 flex-grow space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">${safeTag}</span>
            <span class="text-xs text-slate-400 dark:text-slate-500 font-medium truncate max-w-[140px]">${safeCreator}</span>
          </div>
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors cursor-pointer" data-open-resource="${safeId}">
            ${safeTitle}
          </h3>
          <p class="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed font-medium">
            ${safeDesc}
          </p>
        </div>

        <!-- Card Footer -->
        <div class="p-6 pt-0">
          <button type="button" data-open-resource="${safeId}" class="w-full ${isYT ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-slate-900 dark:bg-slate-700 hover:bg-cyan-600'} text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer">
            ${isYT ? '⏯️ Play Lesson Inside Web' : '🎙️ Open British Council Audio'}
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------
// 4. MEDIA PLAYER MODAL
// -------------------------------------------------------------
function openResourceModal(id) {
  const item = resourcesData.find(r => r.id === id);
  if (!item || !mediaModal) return;

  if (modalTitle) modalTitle.textContent = item.title;
  if (modalCreator) modalCreator.textContent = `By ${item.creator}`;
  if (modalCategory) modalCategory.textContent = item.categoryTag;
  if (modalDescription) modalDescription.textContent = item.description;

  if (modalMediaContainer) {
    const validEmbedId = item.embedId && /^[a-zA-Z0-9_-]{6,20}$/.test(item.embedId) ? item.embedId : null;
    if (validEmbedId) {
      // YouTube Video Embed
      modalMediaContainer.innerHTML = `
        <div class="w-full relative rounded-2xl overflow-hidden shadow-2xl bg-black" style="aspect-ratio:16/9;">
          <iframe
            src="https://www.youtube.com/embed/${validEmbedId}?autoplay=1&rel=0&modestbranding=1"
            title="${escapeHtml(item.title)}"
            class="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen>
          </iframe>
        </div>
      `;
    } else {
      const safeExternalUrl = sanitizeUrl(item.externalUrl, false) || 'https://learnenglish.britishcouncil.org';
      // British Council Audio Info & Portal Panel
      modalMediaContainer.innerHTML = `
        <div class="w-full p-8 flex flex-col items-center justify-center space-y-5 text-center bg-gradient-to-br from-cyan-950 via-slate-950 to-indigo-950 min-h-[240px] rounded-2xl border border-cyan-900/50">
          <div class="w-16 h-16 rounded-full bg-cyan-600/30 border border-cyan-400/40 text-cyan-300 flex items-center justify-center shadow-xl">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/>
            </svg>
          </div>
          <div class="space-y-2 max-w-lg">
            <h4 class="text-base font-extrabold text-white">British Council LearnEnglish Audio Portal</h4>
            <p class="text-xs text-cyan-200/80 leading-relaxed">
              This official British Council audio series features listening conversations, workplace podcasts, transcripts, and interactive exercises.
            </p>
          </div>
          <a href="${escapeHtml(safeExternalUrl)}" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-6 py-3 rounded-xl text-sm transition-all shadow-lg hover:scale-105">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
            </svg>
            Open Lesson on British Council Portal ↗
          </a>
        </div>
      `;
    }
  }

  mediaModal.classList.remove('hidden');
}

function closeModal() {
  if (!mediaModal) return;
  mediaModal.classList.add('hidden');
  // Clear media to stop video audio on modal exit
  if (modalMediaContainer) modalMediaContainer.innerHTML = '';
}

// -------------------------------------------------------------
// 5. EVENT BINDINGS
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  updateHeaderGreetings();

  if (gridContainer) {
    gridContainer.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open-resource]');
      if (!trigger) return;
      const id = trigger.getAttribute('data-open-resource');
      if (id) openResourceModal(id);
    });
    gridContainer.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const trigger = e.target.closest('[data-open-resource]');
        if (!trigger) return;
        e.preventDefault();
        const id = trigger.getAttribute('data-open-resource');
        if (id) openResourceModal(id);
      }
    });
  }

  // Search
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentSearchQuery = e.target.value;
      renderGrid();
    });
  }

  // Filter Pills
  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => {
        p.classList.remove('bg-indigo-600', 'text-white', 'border-indigo-600');
        p.classList.add(
          'bg-white', 'dark:bg-slate-800/90',
          'text-slate-700', 'dark:text-slate-300',
          'border-slate-200', 'dark:border-slate-700/60'
        );
      });
      pill.classList.remove(
        'bg-white', 'dark:bg-slate-800/90',
        'text-slate-700', 'dark:text-slate-300',
        'border-slate-200', 'dark:border-slate-700/60'
      );
      pill.classList.add('bg-indigo-600', 'text-white', 'border-indigo-600');
      currentFilter = pill.getAttribute('data-category') || 'all';
      renderGrid();
    });
  });

  // Modal Close
  if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
  if (mediaModal) {
    mediaModal.addEventListener('click', (e) => {
      if (e.target === mediaModal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mediaModal && !mediaModal.classList.contains('hidden')) {
      closeModal();
    }
  });

  // Initial render
  renderGrid();
});

/**
 * free-resources.js
 * Curated Free Resources Hub logic for Engi ICAP CA Platform.
 * Features verified YouTube embedded lessons + British Council Audio resources.
 */

import { updateHeaderGreetings } from './onboarding-modal.js';
import { escapeHtml, sanitizeUrl } from './shared-utils.js';

const resourcesData = [
  {
    id: 'res_1',
    title: 'Business English Phrases and Idioms Every Businessperson Should Know',
    creator: 'Oxford Online English',
    type: 'youtube',
    category: 'business',
    categoryTag: 'Business English',
    badge: 'YouTube Masterclass',
    badgeColor: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
    embedId: 'lDH7jPlEWXI',
    externalUrl: 'https://www.youtube.com/embed/lDH7jPlEWXI',
    description:
      'Learn essential corporate phrases, business idioms, and professional expressions needed in meetings, emails, and ICAP CA workplace environments.',
    thumbnail: 'https://img.youtube.com/vi/lDH7jPlEWXI/hqdefault.jpg'
  },
  {
    id: 'res_2',
    title: 'How To Talk About Your Job in English | Easy English Conversation for Beginners',
    creator: 'Easy English Podcast',
    type: 'youtube',
    category: 'spoken',
    categoryTag: 'Spoken Conversations',
    badge: 'Daily Conversation',
    badgeColor: 'bg-[#E8F3F0] text-[#105B50] border-[#BFDAD2]',
    embedId: 'lqvZb_3cv-I',
    externalUrl: 'https://www.youtube.com/embed/lqvZb_3cv-I',
    description:
      'Practice describing your work, daily responsibilities, and office routines in clear, natural spoken English.',
    thumbnail: 'https://img.youtube.com/vi/lqvZb_3cv-I/hqdefault.jpg'
  },
  {
    id: 'res_3',
    title: 'Formal English and Informal English — BBC English Masterclass',
    creator: 'BBC Learning English',
    type: 'youtube',
    category: 'spoken',
    categoryTag: 'BBC Masterclass',
    badge: 'BBC Masterclass',
    badgeColor: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
    embedId: 'hdKYl8Tg_FQ',
    externalUrl: 'https://www.youtube.com/embed/hdKYl8Tg_FQ',
    description:
      "Understand the key differences between formal workplace communication and informal casual English through BBC's structured examples.",
    thumbnail: 'https://img.youtube.com/vi/hdKYl8Tg_FQ/hqdefault.jpg'
  },
  {
    id: 'res_4',
    title: "Welcome to Rachel's English — American Pronunciation Guide",
    creator: "Rachel's English",
    type: 'youtube',
    category: 'spoken',
    categoryTag: 'Pronunciation',
    badge: 'Pronunciation',
    badgeColor: 'bg-[#F5EFE2] text-[#8E692A] border-[#E3D1AE]',
    embedId: 'zash7H0eMQ4',
    externalUrl: 'https://www.youtube.com/embed/zash7H0eMQ4',
    description:
      'Master English mouth movements, vowel clarity, accent reduction, and rhythm for clear, confident speaking.',
    thumbnail: 'https://img.youtube.com/vi/zash7H0eMQ4/hqdefault.jpg'
  },
  {
    id: 'res_5',
    title: 'English Speaking Practice — Natural Conversation Skills',
    creator: 'YouTube English Lesson',
    type: 'youtube',
    category: 'spoken',
    categoryTag: 'Spoken Conversations',
    badge: 'YouTube Lesson',
    badgeColor: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
    embedId: 'vULoIGxBYA4',
    externalUrl: 'https://www.youtube.com/embed/vULoIGxBYA4',
    description:
      'Improve your natural English conversation skills with real spoken practice, everyday phrases, and fluency-building techniques.',
    thumbnail: 'https://img.youtube.com/vi/vULoIGxBYA4/hqdefault.jpg'
  },
  {
    id: 'res_6',
    title: 'British Council LearnEnglish — Everyday Conversations Portal',
    creator: 'British Council LearnEnglish',
    type: 'british-council',
    category: 'british-council',
    categoryTag: 'British Council Audio',
    badge: 'British Council Audio',
    badgeColor: 'bg-[#E8F3F0] text-[#105B50] border-[#BFDAD2]',
    embedId: null,
    externalUrl: 'https://learnenglish.britishcouncil.org/free-resources/listening',
    description:
      'Access authentic British Council audio dialogues for elementary and pre-intermediate learners, with transcripts, audio series and exercises.',
    thumbnail: null
  },
  {
    id: 'res_7',
    title: 'British Council — Business English Workplace Podcasts',
    creator: 'British Council Podcasts',
    type: 'british-council',
    category: 'british-council',
    categoryTag: 'British Council Podcast',
    badge: 'British Council Podcast',
    badgeColor: 'bg-[#E8F3F0] text-[#105B50] border-[#BFDAD2]',
    embedId: null,
    externalUrl: 'https://learnenglish.britishcouncil.org/general-english/podcasts',
    description:
      'Series of British Council podcasts discussing workplace scenarios, business culture, professional dialogues, and audio activities.',
    thumbnail: null
  }
];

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

function renderGrid() {
  if (!gridContainer) return;

  const filtered = resourcesData.filter((item) => {
    let matchesCategory = false;
    if (currentFilter === 'all') matchesCategory = true;
    else if (currentFilter === 'youtube') matchesCategory = item.type === 'youtube';
    else if (currentFilter === 'british-council')
      matchesCategory = item.type === 'british-council' || item.category === 'british-council';
    else if (currentFilter === 'spoken') matchesCategory = item.category === 'spoken';
    else if (currentFilter === 'business') matchesCategory = item.category === 'business';

    let matchesSearch = true;
    if (currentSearchQuery.trim() !== '') {
      const q = currentSearchQuery.toLowerCase();
      matchesSearch =
        item.title.toLowerCase().includes(q) ||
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

  gridContainer.innerHTML = filtered
    .map((res) => {
      const isYT = res.type === 'youtube' && !!res.embedId;
      const thumbSrc = sanitizeUrl(res.thumbnail || '', false);
      const safeId = escapeHtml(res.id);
      const safeTitle = escapeHtml(res.title);
      const safeCreator = escapeHtml(res.creator);
      const safeBadge = escapeHtml(res.badge);
      const safeTag = escapeHtml(res.categoryTag);
      const safeDesc = escapeHtml(res.description);

      return `
      <div class="bg-white rounded-3xl border border-[#DDE4DF] shadow-2xs hover:border-[#167A68] transition-colors flex flex-col justify-between overflow-hidden group">
        
        <!-- Top Media Preview -->
        <div class="relative h-48 bg-[#172B3A] flex items-center justify-center overflow-hidden cursor-pointer" data-open-resource="${safeId}" role="button" tabindex="0" aria-label="Open ${safeTitle}">
          ${
            isYT && thumbSrc
              ? `
            <img src="${escapeHtml(thumbSrc)}" alt="${safeTitle}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90 group-hover:opacity-100">
            <div class="absolute inset-0 bg-gradient-to-t from-[#172B3A]/70 via-transparent to-transparent"></div>
            <div class="absolute inset-0 flex items-center justify-center">
              <div class="w-14 h-14 rounded-full bg-[#B91C1C]/90 text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                <svg class="w-7 h-7 fill-current ml-1" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              </div>
            </div>
          `
              : `
            <div class="w-full h-full bg-[#172B3A] flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div class="w-14 h-14 rounded-full bg-[#167A68]/30 border border-[#BFDAD2]/50 text-[#E8F3F0] flex items-center justify-center">
                <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/>
                </svg>
              </div>
              <span class="text-xs font-extrabold text-[#E8F3F0] uppercase tracking-widest">British Council Audio</span>
            </div>
          `
          }

          <span class="absolute top-3 left-3 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md border ${res.badgeColor}">
            ${safeBadge}
          </span>
        </div>

        <!-- Card Body -->
        <div class="p-6 flex-grow space-y-2.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="text-xs font-bold text-[#167A68]">${safeTag}</span>
            <span class="text-xs text-[#64727D] font-medium truncate max-w-[150px]">${safeCreator}</span>
          </div>
          <h3 class="text-base font-bold text-[#172B3A] line-clamp-2 leading-snug group-hover:text-[#167A68] transition-colors cursor-pointer" data-open-resource="${safeId}">
            ${safeTitle}
          </h3>
          <p class="text-xs text-[#64727D] line-clamp-2 leading-relaxed font-medium">
            ${safeDesc}
          </p>
        </div>

        <!-- Card Footer -->
        <div class="p-6 pt-0">
          <button type="button" data-open-resource="${safeId}" class="w-full ${isYT ? 'bg-[#167A68] hover:bg-[#105B50]' : 'bg-[#172B3A] hover:bg-[#167A68]'} text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer">
            ${isYT ? 'Play Lesson Inside Web' : 'Open British Council Audio'}
          </button>
        </div>
      </div>
    `;
    })
    .join('');
}

function openResourceModal(id) {
  const item = resourcesData.find((r) => r.id === id);
  if (!item || !mediaModal) return;

  if (modalTitle) modalTitle.textContent = item.title;
  if (modalCreator) modalCreator.textContent = `By ${item.creator}`;
  if (modalCategory) modalCategory.textContent = item.categoryTag;
  if (modalDescription) modalDescription.textContent = item.description;

  if (modalMediaContainer) {
    const validEmbedId = item.embedId && /^[a-zA-Z0-9_-]{6,20}$/.test(item.embedId) ? item.embedId : null;
    if (validEmbedId) {
      modalMediaContainer.innerHTML = `
        <div class="w-full relative rounded-2xl overflow-hidden bg-black" style="aspect-ratio:16/9;">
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
      modalMediaContainer.innerHTML = `
        <div class="w-full p-8 flex flex-col items-center justify-center space-y-5 text-center bg-[#F5F6F2] min-h-[240px] rounded-2xl border border-[#DDE4DF]">
          <div class="w-16 h-16 rounded-full bg-[#E8F3F0] border border-[#BFDAD2] text-[#167A68] flex items-center justify-center">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/>
            </svg>
          </div>
          <div class="space-y-2 max-w-lg">
            <h4 class="text-base font-extrabold text-[#172B3A]">British Council LearnEnglish Audio Portal</h4>
            <p class="text-xs text-[#64727D] leading-relaxed">
              This official British Council audio series features listening conversations, workplace podcasts, transcripts, and interactive exercises.
            </p>
          </div>
          <a href="${escapeHtml(safeExternalUrl)}" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center gap-2 bg-[#167A68] hover:bg-[#105B50] text-white font-bold px-6 py-3 rounded-xl text-sm transition-colors">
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
  if (modalMediaContainer) modalMediaContainer.innerHTML = '';
}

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

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentSearchQuery = e.target.value;
      renderGrid();
    });
  }

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      filterPills.forEach((p) => {
        p.classList.remove('bg-[#167A68]', 'text-white', 'border-[#167A68]');
        p.classList.add('bg-white', 'text-[#172B3A]', 'border-[#DDE4DF]');
      });
      pill.classList.remove('bg-white', 'text-[#172B3A]', 'border-[#DDE4DF]');
      pill.classList.add('bg-[#167A68]', 'text-white', 'border-[#167A68]');
      currentFilter = pill.getAttribute('data-category') || 'all';
      renderGrid();
    });
  });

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

  renderGrid();
});

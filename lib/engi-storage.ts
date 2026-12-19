/**
 * Shared localStorage helpers for Next.js React components (e.g. app/page.tsx)
 * ensuring schema parity and non-destructive migration with /public/progress-engine.js.
 */

export const ENGI_KEYS = {
  SAVED_ITEMS: 'engi_saved_items_v2',
  LEGACY_FLASHCARDS: 'engi_custom_flashcards',
  MIGRATION_DONE: 'engi_migration_v2_done',
  MIGRATION_SAVED_DONE: 'engi_migration_saved_v2_done',
  MIGRATION_HISTORY_DONE: 'engi_migration_history_v2_done',
  USER_NAME: 'engi_user_name',
  USER_GENDER: 'engi_user_gender',
  USER_API_KEY: 'engi_user_api_key',
  GEMINI_KEY_ALT: 'engi_gemini_key',
  THEME: 'engi_theme',
} as const;

export interface SavedItemRecord {
  id: string;
  type: 'vocab' | 'phrase' | 'error' | 'story' | 'grammar';
  title: string;
  subtitle: string;
  explanation?: string;
  category: string;
  difficulty: string;
  source?: string;
  dateSaved: string;
  savedAt: string;
  timestamp: number;
  data: Record<string, unknown>;
}

export function migrateNextStorageIfNeeded(): void {
  if (typeof window === 'undefined') return;
  if (localStorage.getItem(ENGI_KEYS.MIGRATION_SAVED_DONE) === '1') return;

  try {
    const existingRaw = localStorage.getItem(ENGI_KEYS.SAVED_ITEMS);
    const existing: SavedItemRecord[] = existingRaw ? JSON.parse(existingRaw) : [];
    const safeExisting = Array.isArray(existing) ? existing : [];
    const seen = new Set(
      safeExisting
        .filter((item) => item && typeof item.title === 'string')
        .map((item) => `${item.type}:${item.title.trim().toLowerCase()}`)
    );

    const legacyRaw = localStorage.getItem(ENGI_KEYS.LEGACY_FLASHCARDS);
    const legacy = legacyRaw ? JSON.parse(legacyRaw) : [];
    const merged = [...safeExisting];

    if (Array.isArray(legacy)) {
      legacy.forEach((card: { word?: string; urdu?: string; category?: string; savedAt?: string }, idx: number) => {
        if (!card?.word) return;
        const cat = String(card.category || '').toUpperCase();
        const type: SavedItemRecord['type'] =
          cat === 'GRAMMAR' ? 'error' : cat === 'URDU' ? 'phrase' : 'vocab';
        const dedupeKey = `${type}:${card.word.trim().toLowerCase()}`;
        if (seen.has(dedupeKey)) return;
        seen.add(dedupeKey);

        const iso = card.savedAt || new Date().toISOString();
        merged.push({
          id: `save_mig_${Date.now()}_${idx}`,
          type,
          title: card.word.trim(),
          subtitle: String(card.urdu || card.category || 'Saved from Homepage'),
          explanation: String(card.urdu || ''),
          category: String(card.category || 'General'),
          difficulty: 'medium',
          source: 'homepage-flashcard-migration',
          dateSaved: iso,
          savedAt: new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          timestamp: new Date(iso).getTime() || Date.now(),
          data:
            type === 'phrase'
              ? { english: card.word, thought: card.urdu || '', tip: 'Quick Trainer' }
              : type === 'error'
                ? { incorrect: card.word, correct: card.urdu || '', rule: 'Saved Grammar Note' }
                : { word: card.word, romanUrdu: card.urdu || '', category: card.category || 'General', definition: card.urdu || '' },
        });
      });
    }

    localStorage.setItem(ENGI_KEYS.SAVED_ITEMS, JSON.stringify(merged));
    const verified = localStorage.getItem(ENGI_KEYS.SAVED_ITEMS);
    if (verified !== null) {
      const k1 = localStorage.getItem(ENGI_KEYS.USER_API_KEY);
      const k2 = localStorage.getItem(ENGI_KEYS.GEMINI_KEY_ALT);
      if (k1 && !k2) localStorage.setItem(ENGI_KEYS.GEMINI_KEY_ALT, k1);
      if (!k1 && k2) localStorage.setItem(ENGI_KEYS.USER_API_KEY, k2);
      localStorage.setItem(ENGI_KEYS.MIGRATION_SAVED_DONE, '1');
      if (localStorage.getItem(ENGI_KEYS.MIGRATION_HISTORY_DONE) === '1') {
        localStorage.setItem(ENGI_KEYS.MIGRATION_DONE, '1');
      }
    }
  } catch {
    // Non-fatal: retry next load
  }
}

export function saveHomepageItemToUnifiedBank(input: {
  type: SavedItemRecord['type'];
  title: string;
  subtitle: string;
  category: string;
  data: Record<string, unknown>;
}): boolean {
  if (typeof window === 'undefined') return false;
  migrateNextStorageIfNeeded();

  try {
    const raw = localStorage.getItem(ENGI_KEYS.SAVED_ITEMS);
    const items: SavedItemRecord[] = raw ? JSON.parse(raw) : [];
    const safeItems = Array.isArray(items) ? items : [];
    const normalized = input.title.trim().toLowerCase();
    const exists = safeItems.some(
      (i) => i.type === input.type && i.title.trim().toLowerCase() === normalized
    );
    if (exists) return false;

    const iso = new Date().toISOString();
    safeItems.unshift({
      id: `save_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: input.type,
      title: input.title.trim(),
      subtitle: input.subtitle.trim(),
      explanation: input.subtitle.trim(),
      category: input.category,
      difficulty: 'medium',
      source: 'homepage-simulator',
      dateSaved: iso,
      savedAt: new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      timestamp: Date.now(),
      data: input.data,
    });

    localStorage.setItem(ENGI_KEYS.SAVED_ITEMS, JSON.stringify(safeItems));
    window.dispatchEvent(new CustomEvent('engi_saved_items_change', { detail: { items: safeItems, count: safeItems.length } }));
    return true;
  } catch {
    return false;
  }
}

export function syncGeminiApiKeyStorage(value: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = value.trim();
  if (trimmed) {
    localStorage.setItem(ENGI_KEYS.USER_API_KEY, trimmed);
    localStorage.setItem(ENGI_KEYS.GEMINI_KEY_ALT, trimmed);
  } else {
    localStorage.removeItem(ENGI_KEYS.USER_API_KEY);
    localStorage.removeItem(ENGI_KEYS.GEMINI_KEY_ALT);
  }
}

export function getSyncedGeminiApiKey(): string {
  if (typeof window === 'undefined') return '';
  return (
    localStorage.getItem(ENGI_KEYS.USER_API_KEY) ||
    localStorage.getItem(ENGI_KEYS.GEMINI_KEY_ALT) ||
    ''
  );
}

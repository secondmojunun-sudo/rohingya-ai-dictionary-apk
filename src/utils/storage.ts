import { SEED_WORDS } from '../data/seedWords';
import { TranslationHistoryItem, WordCategory, WordEntry, CATEGORIES } from '../types';

const WORDS_STORAGE_KEY = 'rohingya_ai_dictionary_words_v1';
const HISTORY_STORAGE_KEY = 'rohingya_ai_dictionary_history_v1';

function isValidCategory(val: unknown): val is WordCategory {
  return typeof val === 'string' && CATEGORIES.includes(val as WordCategory);
}

export function loadWords(): WordEntry[] {
  try {
    const raw = window.localStorage.getItem(WORDS_STORAGE_KEY);
    if (!raw) return SEED_WORDS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_WORDS;

    const normalized: WordEntry[] = parsed
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map((item, idx) => ({
        id: typeof item.id === 'string' && item.id ? item.id : `word-${Date.now()}-${idx}`,
        english: typeof item.english === 'string' ? item.english : '',
        bangla: typeof item.bangla === 'string' ? item.bangla : '',
        rohingya: typeof item.rohingya === 'string' ? item.rohingya : '',
        phonetic: typeof item.phonetic === 'string' ? item.phonetic : undefined,
        partOfSpeech: typeof item.partOfSpeech === 'string' ? item.partOfSpeech : undefined,
        category: isValidCategory(item.category) ? item.category : 'Everyday',
        exampleEn: typeof item.exampleEn === 'string' ? item.exampleEn : undefined,
        exampleBn: typeof item.exampleBn === 'string' ? item.exampleBn : undefined,
        exampleRh: typeof item.exampleRh === 'string' ? item.exampleRh : undefined,
        favorite: Boolean(item.favorite),
        source: (
          item.source === 'custom' || item.source === 'ai' || item.source === 'starter'
            ? item.source
            : 'custom'
        ) as WordEntry['source'],
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      }))
      .filter((w) => w.english.trim() || w.bangla.trim() || w.rohingya.trim());

    return normalized.length > 0 ? normalized : SEED_WORDS;
  } catch {
    return SEED_WORDS;
  }
}

export function saveWords(words: WordEntry[]): void {
  try {
    window.localStorage.setItem(WORDS_STORAGE_KEY, JSON.stringify(words));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadHistory(): TranslationHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function saveHistory(history: TranslationHistoryItem[]): void {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 12)));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function exportWordsToJson(words: WordEntry[]): void {
  const blob = new Blob([JSON.stringify(words, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'rohingya-ai-dictionary.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function copyText(text: string): Promise<boolean> {
  if (!text.trim()) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

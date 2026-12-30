export type Language = 'English' | 'Bangla' | 'Rohingya';

export type WordCategory =
  | 'Everyday'
  | 'Greetings'
  | 'Family'
  | 'Food'
  | 'Learning'
  | 'Health'
  | 'Nature';

export interface WordEntry {
  id: string;
  english: string;
  bangla: string;
  rohingya: string; // Hanifi Rohingya Unicode script
  phonetic?: string; // Latin Rohingyalish pronunciation guide
  partOfSpeech?: string;
  category: WordCategory;
  exampleEn?: string;
  exampleBn?: string;
  exampleRh?: string;
  favorite: boolean;
  source?: 'starter' | 'custom' | 'ai';
  createdAt: number;
}

export interface TranslationResult {
  translation: string;
  phonetic: string;
  english: string;
  bangla: string;
  rohingyaHanifi: string;
  rohingyaPhonetic: string;
  partOfSpeech: string;
  note: string;
}

export interface TranslationHistoryItem {
  id: string;
  source: Language;
  target: Language;
  input: string;
  result: TranslationResult;
  createdAt: number;
}

export type ActiveTab = 'dictionary' | 'translate' | 'saved';

export const CATEGORIES: readonly WordCategory[] = [
  'Everyday',
  'Greetings',
  'Family',
  'Food',
  'Learning',
  'Health',
  'Nature',
] as const;

export const LANGUAGES: readonly Language[] = ['English', 'Bangla', 'Rohingya'] as const;

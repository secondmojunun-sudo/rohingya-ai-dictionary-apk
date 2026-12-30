import { FormEvent, useEffect, useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { CATEGORIES, WordCategory, WordEntry } from '../types';

interface WordEditorModalProps {
  initialWord: WordEntry | null;
  onClose: () => void;
  onSave: (entry: Omit<WordEntry, 'id' | 'createdAt' | 'favorite'> & { id?: string }) => void;
}

export function WordEditorModal({ initialWord, onClose, onSave }: WordEditorModalProps) {
  const [english, setEnglish] = useState(initialWord?.english ?? '');
  const [bangla, setBangla] = useState(initialWord?.bangla ?? '');
  const [rohingya, setRohingya] = useState(initialWord?.rohingya ?? '');
  const [phonetic, setPhonetic] = useState(initialWord?.phonetic ?? '');
  const [partOfSpeech, setPartOfSpeech] = useState(initialWord?.partOfSpeech ?? 'Noun');
  const [category, setCategory] = useState<WordCategory>(initialWord?.category ?? 'Everyday');
  const [exampleEn, setExampleEn] = useState(initialWord?.exampleEn ?? '');
  const [exampleBn, setExampleBn] = useState(initialWord?.exampleBn ?? '');
  const [exampleRh, setExampleRh] = useState(initialWord?.exampleRh ?? '');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  async function handleSuggest() {
    if (!english.trim() && !bangla.trim() && !rohingya.trim() && !phonetic.trim()) {
      setError('Type a word in English, Bangla, or Rohingya first.');
      return;
    }

    setError('');
    setIsSuggesting(true);
    try {
      const response = await fetch('/api/suggest-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          english: english.trim(),
          bangla: bangla.trim(),
          rohingya: rohingya.trim(),
          phonetic: phonetic.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not complete entry right now.');
        return;
      }

      if (typeof data.english === 'string' && !english.trim()) setEnglish(data.english);
      if (typeof data.bangla === 'string' && !bangla.trim()) setBangla(data.bangla);
      if (typeof data.rohingya === 'string' && !rohingya.trim()) setRohingya(data.rohingya);
      if (typeof data.phonetic === 'string' && !phonetic.trim()) setPhonetic(data.phonetic);
      if (typeof data.partOfSpeech === 'string' && data.partOfSpeech) setPartOfSpeech(data.partOfSpeech);
      if (typeof data.category === 'string' && CATEGORIES.includes(data.category as WordCategory)) {
        setCategory(data.category as WordCategory);
      }
      if (typeof data.exampleEn === 'string' && !exampleEn.trim()) setExampleEn(data.exampleEn);
      if (typeof data.exampleBn === 'string' && !exampleBn.trim()) setExampleBn(data.exampleBn);
      if (typeof data.exampleRh === 'string' && !exampleRh.trim()) setExampleRh(data.exampleRh);
    } catch {
      setError('Network error while contacting the translation service.');
    } finally {
      setIsSuggesting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!english.trim() && !bangla.trim() && !rohingya.trim()) {
      setError('Please enter at least one language field before saving.');
      return;
    }

    onSave({
      id: initialWord?.id,
      english: english.trim(),
      bangla: bangla.trim(),
      rohingya: rohingya.trim(),
      phonetic: phonetic.trim() || undefined,
      partOfSpeech: partOfSpeech.trim() || undefined,
      category,
      exampleEn: exampleEn.trim() || undefined,
      exampleBn: exampleBn.trim() || undefined,
      exampleRh: exampleRh.trim() || undefined,
      source: initialWord?.source ?? 'custom',
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B1F33]/55 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <h2 id="editor-title" className="text-lg font-bold text-[#102A43]">
            {initialWord ? 'Edit dictionary word' : 'Add a new word'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#102A43] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <p className="text-xs text-slate-600 leading-relaxed">
              Enter any language below, then fill the remaining translations with AI or type them
              yourself.
            </p>
            <button
              type="button"
              onClick={handleSuggest}
              disabled={isSuggesting}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#E6F7F5] hover:bg-[#d2f1ec] text-[#0F766E] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 transition-colors"
            >
              {isSuggesting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Completing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Complete with AI</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-[#102A43] mb-1.5">
                English word
              </span>
              <input
                type="text"
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
                placeholder="e.g., Water"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-[#102A43] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-[#102A43] mb-1.5">
                বাংলা অর্থ
              </span>
              <input
                type="text"
                value={bangla}
                onChange={(e) => setBangla(e.target.value)}
                placeholder="যেমন: পানি"
                className="font-bangla w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-[#102A43] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-[#102A43] mb-1.5">
                Rohingya (Hanifi script)
              </span>
              <input
                type="text"
                dir="rtl"
                lang="rhg"
                value={rohingya}
                onChange={(e) => setRohingya(e.target.value)}
                placeholder="𐴉𐴝𐴕𐴞"
                className="font-rohingya w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 bg-white text-lg text-[#0F766E] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-[#102A43] mb-1.5">
                Pronunciation (Latin)
              </span>
              <input
                type="text"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
                placeholder="e.g., fáni"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-[#102A43] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-semibold text-[#102A43] mb-1.5">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as WordCategory)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#102A43] focus:border-[#0F766E] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-[#102A43] mb-1.5">
                Part of speech
              </span>
              <input
                type="text"
                value={partOfSpeech}
                onChange={(e) => setPartOfSpeech(e.target.value)}
                placeholder="Noun, Verb, Phrase..."
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-[#102A43] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
              />
            </label>
          </div>

          <div className="pt-2 space-y-3 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500">Optional example sentence</p>
            <input
              type="text"
              value={exampleEn}
              onChange={(e) => setExampleEn(e.target.value)}
              placeholder="English example sentence"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-[#102A43] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
            />
            <input
              type="text"
              value={exampleBn}
              onChange={(e) => setExampleBn(e.target.value)}
              placeholder="বাংলা উদাহরণ বাক্য"
              className="font-bangla w-full min-h-[42px] px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-[#102A43] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
            />
            <input
              type="text"
              value={exampleRh}
              onChange={(e) => setExampleRh(e.target.value)}
              placeholder="Rohingya example sentence"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-[#102A43] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-[#102A43] cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0d625b] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              {initialWord ? 'Save changes' : 'Save word'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

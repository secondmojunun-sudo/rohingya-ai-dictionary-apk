import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Search, Upload, X } from 'lucide-react';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { TranslateView } from './components/TranslateView';
import { WordCard } from './components/WordCard';
import { WordDetailPanel } from './components/WordDetailPanel';
import { WordEditorModal } from './components/WordEditorModal';
import {
  ActiveTab,
  CATEGORIES,
  TranslationHistoryItem,
  TranslationResult,
  WordCategory,
  WordEntry,
} from './types';
import {
  exportWordsToJson,
  loadHistory,
  loadWords,
  saveHistory,
  saveWords,
} from './utils/storage';
import { useSpeech } from './utils/tts';

export default function App() {
  const [words, setWords] = useState<WordEntry[]>(() => loadWords());
  const [history, setHistory] = useState<TranslationHistoryItem[]>(() => loadHistory());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dictionary');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | WordCategory>('All');
  const [selectedId, setSelectedId] = useState<string | null>(() => loadWords()[0]?.id ?? null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [editorState, setEditorState] = useState<{ open: boolean; word: WordEntry | null }>({
    open: false,
    word: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const speech = useSpeech();

  useEffect(() => {
    if (speech.error) {
      showToast(speech.error);
      speech.clearError();
    }
  }, [speech.error]);

  useEffect(() => {
    saveWords(words);
  }, [words]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        activeTab !== 'translate' &&
        !editorState.open &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, editorState.open]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2600);
  }

  const savedCount = useMemo(() => words.filter((w) => w.favorite).length, [words]);

  const filteredWords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return words.filter((w) => {
      if (activeTab === 'saved' && !w.favorite) return false;
      if (categoryFilter !== 'All' && w.category !== categoryFilter) return false;
      if (!query) return true;
      const haystack = `${w.english} ${w.bangla} ${w.rohingya} ${w.phonetic ?? ''} ${w.category}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [words, activeTab, categoryFilter, search]);

  const selectedWord = useMemo(
    () => filteredWords.find((w) => w.id === selectedId) ?? filteredWords[0] ?? null,
    [filteredWords, selectedId],
  );

  function handleSelectWord(word: WordEntry) {
    setSelectedId(word.id);
    if (window.innerWidth < 1024) {
      setMobileModalOpen(true);
    }
  }

  function handleToggleFavorite(id: string) {
    setWords((prev) =>
      prev.map((w) => (w.id === id ? { ...w, favorite: !w.favorite } : w)),
    );
  }

  function handleSaveWord(
    entry: Omit<WordEntry, 'id' | 'createdAt' | 'favorite'> & { id?: string },
  ) {
    if (entry.id) {
      setWords((prev) =>
        prev.map((w) => (w.id === entry.id ? { ...w, ...entry, id: w.id } : w)),
      );
      setSelectedId(entry.id);
      showToast('Word updated.');
    } else {
      const created: WordEntry = {
        ...entry,
        id: `word-${Date.now()}`,
        favorite: false,
        createdAt: Date.now(),
      };
      setWords((prev) => [created, ...prev]);
      setSelectedId(created.id);
      if (activeTab === 'translate') setActiveTab('dictionary');
      showToast('New word saved to dictionary.');
    }
    setEditorState({ open: false, word: null });
  }

  function handleDeleteWord(id: string) {
    setWords((prev) => prev.filter((w) => w.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
    }
    setMobileModalOpen(false);
    showToast('Word deleted.');
  }

  function handleSaveFromTranslation(result: TranslationResult) {
    const newEntry: WordEntry = {
      id: `ai-${Date.now()}`,
      english: result.english.trim(),
      bangla: result.bangla.trim(),
      rohingya: result.rohingyaHanifi.trim(),
      phonetic: result.rohingyaPhonetic.trim() || result.phonetic.trim() || undefined,
      partOfSpeech: result.partOfSpeech.trim() || undefined,
      category: 'Everyday',
      favorite: true,
      source: 'ai',
      createdAt: Date.now(),
    };
    setWords((prev) => [newEntry, ...prev]);
    setSelectedId(newEntry.id);
    showToast('Translation saved to your dictionary.');
  }

  function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          showToast('Invalid JSON file. Expected an array of words.');
          return;
        }
        const imported: WordEntry[] = parsed
          .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
          .map((item, idx) => ({
            id: `imp-${Date.now()}-${idx}`,
            english: typeof item.english === 'string' ? item.english : typeof item.en === 'string' ? item.en : '',
            bangla: typeof item.bangla === 'string' ? item.bangla : typeof item.bn === 'string' ? item.bn : '',
            rohingya: typeof item.rohingya === 'string' ? item.rohingya : typeof item.rh === 'string' ? item.rh : '',
            phonetic: typeof item.phonetic === 'string' ? item.phonetic : undefined,
            partOfSpeech: typeof item.partOfSpeech === 'string' ? item.partOfSpeech : undefined,
            category: CATEGORIES.includes(item.category as WordCategory)
              ? (item.category as WordCategory)
              : 'Everyday',
            exampleEn: typeof item.exampleEn === 'string' ? item.exampleEn : undefined,
            exampleBn: typeof item.exampleBn === 'string' ? item.exampleBn : undefined,
            exampleRh: typeof item.exampleRh === 'string' ? item.exampleRh : undefined,
            favorite: Boolean(item.favorite ?? item.fav),
            source: 'custom' as const,
            createdAt: Date.now(),
          }))
          .filter((w) => w.english.trim() || w.bangla.trim() || w.rohingya.trim());

        if (imported.length === 0) {
          showToast('No valid words found in that file.');
          return;
        }
        setWords((prev) => [...imported, ...prev]);
        showToast(`Imported ${imported.length} word${imported.length === 1 ? '' : 's'}.`);
      } catch {
        showToast('Could not read that JSON file.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F7FA] text-[#102A43] pb-16 md:pb-0">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onAddWord={() => setEditorState({ open: true, word: null })}
        savedCount={savedCount}
      />

      <main className="flex-1">
        {activeTab === 'translate' ? (
          <TranslateView
            history={history}
            onAddHistory={(item) => setHistory((prev) => [item, ...prev].slice(0, 12))}
            onClearHistory={() => setHistory([])}
            onSaveToDictionary={handleSaveFromTranslation}
            activeSpeechKey={speech.activeKey}
            loadingSpeechKey={speech.loadingKey}
            onSpeak={speech.speak}
          />
        ) : (
          <>
            {/* Compact Navy Intro Band */}
            <section className="bg-[#102A43] text-white">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-6 sm:pt-7 sm:pb-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="max-w-xl">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                      {activeTab === 'saved' ? 'Saved words' : 'Trilingual dictionary'}
                    </h1>
                    <p className="text-sm sm:text-base text-[#B9D8E8] mt-1.5 flex flex-wrap items-center gap-x-2">
                      <span>English</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bangla">বাংলা</span>
                      <span aria-hidden="true">·</span>
                      <span lang="rhg" className="font-rohingya text-lg leading-none">
                        𐴌𐴟𐴇𐴝𐴚𐴒𐴙𐴝
                      </span>
                    </p>
                  </div>

                  <div className="text-xs sm:text-sm text-[#B9D8E8] tabular-nums flex items-center gap-3">
                    <span>{words.length} entries</span>
                    <span aria-hidden="true">·</span>
                    <span>{savedCount} saved</span>
                  </div>
                </div>

                <div className="mt-5 relative max-w-2xl">
                  <Search
                    className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search in English, বাংলা, or Rohingya..."
                    aria-label="Search dictionary in three languages"
                    className="w-full min-h-[48px] pl-11 pr-11 rounded-xl bg-white text-[#102A43] placeholder:text-slate-400 text-sm sm:text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-[#12B8A6]"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label="Clear search"
                      className="min-w-[40px] min-h-[40px] absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-slate-400 hover:text-[#102A43] rounded-lg cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Workspace Toolbar + Split List / Detail */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div
                  className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0"
                  role="group"
                  aria-label="Filter by category"
                >
                  {(['All', ...CATEGORIES] as const).map((cat) => {
                    const isActive = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#102A43] text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-[#102A43] border border-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      exportWordsToJson(words);
                      showToast('Exported dictionary backup.');
                    }}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-[#0F766E] whitespace-nowrap cursor-pointer transition-colors py-1"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-[#0F766E] whitespace-nowrap cursor-pointer transition-colors py-1"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Import</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>
              </div>

              {filteredWords.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                  <h2 className="text-base font-bold text-[#102A43]">
                    {activeTab === 'saved' && !search
                      ? 'No saved words yet'
                      : 'No matching words found'}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
                    {activeTab === 'saved' && !search
                      ? 'Tap the heart on any dictionary word to keep it handy here.'
                      : 'Try another spelling, clear the category filter, or add this word to your dictionary.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    {(search || categoryFilter !== 'All') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setCategoryFilter('All');
                        }}
                        className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#102A43] cursor-pointer transition-colors"
                      >
                        Reset filters
                      </button>
                    )}
                    {activeTab === 'saved' ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab('dictionary')}
                        className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0d625b] text-white text-sm font-semibold cursor-pointer transition-colors"
                      >
                        Browse Dictionary
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditorState({ open: true, word: null })}
                        className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0d625b] text-white text-sm font-semibold cursor-pointer transition-colors"
                      >
                        Add a new word
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 xl:col-span-8">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-medium text-slate-500 tabular-nums">
                        Showing {filteredWords.length}{' '}
                        {filteredWords.length === 1 ? 'word' : 'words'}
                        {categoryFilter !== 'All' ? ` in ${categoryFilter}` : ''}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {filteredWords.map((w) => (
                        <WordCard
                          key={w.id}
                          word={w}
                          isSelected={selectedWord?.id === w.id}
                          onSelect={handleSelectWord}
                          onToggleFavorite={handleToggleFavorite}
                          activeSpeechKey={speech.activeKey}
                          loadingSpeechKey={speech.loadingKey}
                          onSpeak={speech.speak}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Desktop Sticky Detail Panel */}
                  <aside className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20">
                    {selectedWord && (
                      <WordDetailPanel
                        word={selectedWord}
                        onToggleFavorite={handleToggleFavorite}
                        onEdit={(w) => setEditorState({ open: true, word: w })}
                        onDelete={handleDeleteWord}
                        activeSpeechKey={speech.activeKey}
                        loadingSpeechKey={speech.loadingKey}
                        onSpeak={speech.speak}
                      />
                    )}
                  </aside>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="hidden md:block border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4 text-xs text-slate-500">
          <span>Rohingya AI Dictionary · English, বাংলা &amp; Hanifi Rohingya</span>
          <span>Words saved on this device · Export anytime</span>
        </div>
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        savedCount={savedCount}
      />

      {/* Mobile / Tablet Word Detail Sheet */}
      {mobileModalOpen && selectedWord && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B1F33]/55 backdrop-blur-[2px] sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileModalOpen(false)}
        >
          <div className="w-full sm:max-w-md" onClick={(e) => e.stopPropagation()}>
            <WordDetailPanel
              word={selectedWord}
              onToggleFavorite={handleToggleFavorite}
              onEdit={(w) => {
                setMobileModalOpen(false);
                setEditorState({ open: true, word: w });
              }}
              onDelete={handleDeleteWord}
              onClose={() => setMobileModalOpen(false)}
              isModal
              activeSpeechKey={speech.activeKey}
              loadingSpeechKey={speech.loadingKey}
              onSpeak={speech.speak}
            />
          </div>
        </div>
      )}

      {/* Add / Edit Word Modal */}
      {editorState.open && (
        <WordEditorModal
          initialWord={editorState.word}
          onClose={() => setEditorState({ open: false, word: null })}
          onSave={handleSaveWord}
        />
      )}

      {/* Toast confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Check,
  Copy,
  History,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  LANGUAGES,
  Language,
  TranslationHistoryItem,
  TranslationResult,
} from '../types';
import { copyText } from '../utils/storage';
import { SpeakButton } from './SpeakButton';

interface TranslateViewProps {
  history: TranslationHistoryItem[];
  onAddHistory: (item: TranslationHistoryItem) => void;
  onClearHistory: () => void;
  onSaveToDictionary: (result: TranslationResult) => void;
  activeSpeechKey: string | null;
  loadingSpeechKey: string | null;
  onSpeak: (opts: { key: string; text: string; language: Language; phonetic?: string }) => void;
}

const QUICK_PHRASES: { label: string; source: Language; target: Language; text: string }[] = [
  { label: 'Good morning', source: 'English', target: 'Rohingya', text: 'Good morning' },
  { label: 'How are you?', source: 'English', target: 'Rohingya', text: 'How are you?' },
  { label: 'Where is the school?', source: 'English', target: 'Bangla', text: 'Where is the school?' },
  { label: 'আমি ভালো আছি', source: 'Bangla', target: 'Rohingya', text: 'আমি ভালো আছি' },
  { label: 'ধন্যবাদ', source: 'Bangla', target: 'English', text: 'ধন্যবাদ' },
];

export function TranslateView({
  history,
  onAddHistory,
  onClearHistory,
  onSaveToDictionary,
  activeSpeechKey,
  loadingSpeechKey,
  onSpeak,
}: TranslateViewProps) {
  const [source, setSource] = useState<Language>('English');
  const [target, setTarget] = useState<Language>('Rohingya');
  const [input, setInput] = useState('');
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  function handleSwap() {
    const prevSource = source;
    setSource(target);
    setTarget(prevSource);
    setError('');
  }

  function handleSelectSource(next: Language) {
    if (next === target) {
      setTarget(source);
    }
    setSource(next);
    setError('');
  }

  function handleSelectTarget(next: Language) {
    if (next === source) {
      setSource(target);
    }
    setTarget(next);
    setError('');
  }

  async function runTranslate(textOverride?: string, srcOverride?: Language, tgtOverride?: Language) {
    const activeText = (textOverride ?? input).trim();
    const activeSource = srcOverride ?? source;
    const activeTarget = tgtOverride ?? target;

    if (!activeText) {
      setError('Enter a word or sentence to translate.');
      return;
    }

    setError('');
    setSavedNotice(false);
    setIsLoading(true);
    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: activeText,
          source: activeSource,
          target: activeTarget,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Translation failed. Please try again.');
        return;
      }

      const typedResult = data as TranslationResult;
      setResult(typedResult);
      onAddHistory({
        id: `tr-${Date.now()}`,
        source: activeSource,
        target: activeTarget,
        input: activeText,
        result: typedResult,
        createdAt: Date.now(),
      });
    } catch {
      setError('Could not reach the translation server. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopyTranslation() {
    if (!result) return;
    const ok = await copyText(result.translation);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  function handleSaveEntry() {
    if (!result) return;
    onSaveToDictionary(result);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43] tracking-tight">
          AI Translation
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl">
          Translate words and everyday phrases between English, বাংলা, and Hanifi Rohingya with
          pronunciation guides and all three equivalents together.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Input Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <label className="flex-1 min-w-0">
              <span className="sr-only">Source language</span>
              <select
                value={source}
                onChange={(e) => handleSelectSource(e.target.value as Language)}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 bg-[#F3F7FA] text-sm font-semibold text-[#102A43] focus:border-[#0F766E] focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang === 'Bangla' ? 'Bangla (বাংলা)' : lang === 'Rohingya' ? 'Rohingya (Hanifi)' : lang}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap languages"
              className="min-w-[44px] min-h-[44px] rounded-lg border border-slate-200 bg-white hover:bg-[#E6F7F5] hover:border-[#12B8A6] text-[#0F766E] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <label className="flex-1 min-w-0">
              <span className="sr-only">Target language</span>
              <select
                value={target}
                onChange={(e) => handleSelectTarget(e.target.value as Language)}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 bg-[#F3F7FA] text-sm font-semibold text-[#102A43] focus:border-[#0F766E] focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang === 'Bangla' ? 'Bangla (বাংলা)' : lang === 'Rohingya' ? 'Rohingya (Hanifi)' : lang}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                runTranslate();
              }
            }}
            dir={source === 'Rohingya' ? 'rtl' : 'ltr'}
            maxLength={1000}
            rows={5}
            placeholder={
              source === 'Bangla'
                ? 'একটি শব্দ বা বাক্য লিখুন...'
                : source === 'Rohingya'
                  ? '𐴀𐴠𐴑 𐴓𐴡𐴉𐴢 𐴘𐴝 𐴅𐴟𐴔𐴓𐴝 𐴓𐴠𐴑𐴡...'
                  : 'Enter a word or sentence...'
            }
            className={`w-full flex-1 min-h-[148px] p-4 rounded-lg border border-slate-200 bg-white text-base text-[#102A43] placeholder:text-slate-400 resize-none focus:border-[#0F766E] focus:outline-none leading-relaxed ${
              source === 'Bangla'
                ? 'font-bangla'
                : source === 'Rohingya'
                  ? 'font-rohingya text-xl'
                  : ''
            }`}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 tabular-nums">{input.length} / 1000</span>
            <div className="flex items-center gap-2">
              {input && (
                <button
                  type="button"
                  onClick={() => {
                    setInput('');
                    setError('');
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium text-slate-500 hover:text-[#102A43] hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => runTranslate()}
                disabled={isLoading || !input.trim()}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#0d625b] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Translating...</span>
                  </>
                ) : (
                  <span>Translate</span>
                )}
              </button>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">Try a phrase</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase.label}
                  type="button"
                  onClick={() => {
                    setSource(phrase.source);
                    setTarget(phrase.target);
                    setInput(phrase.text);
                    runTranslate(phrase.text, phrase.source, phrase.target);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#F3F7FA] hover:bg-[#E6F7F5] text-xs font-medium text-[#102A43] hover:text-[#0F766E] cursor-pointer transition-colors"
                >
                  {phrase.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Output Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500">
              {target === 'Bangla'
                ? 'Bangla translation'
                : target === 'Rohingya'
                  ? 'Rohingya translation'
                  : 'English translation'}
            </span>
            {result?.partOfSpeech && (
              <span className="text-xs text-slate-500">{result.partOfSpeech}</span>
            )}
          </div>

          <div className="flex-1 py-5 flex flex-col justify-center">
            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-800 space-y-2"
              >
                <p className="font-medium">{error}</p>
                <button
                  type="button"
                  onClick={() => runTranslate()}
                  className="text-xs font-semibold text-red-800 underline cursor-pointer"
                >
                  Try again
                </button>
              </div>
            )}

            {!error && isLoading && (
              <div className="flex flex-col items-center justify-center py-10 text-slate-500 gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" aria-hidden="true" />
                <p className="text-sm">Translating from {source} to {target}...</p>
              </div>
            )}

            {!error && !isLoading && !result && (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-600">
                  Your translation will appear here.
                </p>
                <p className="text-xs text-slate-400 mt-1.5">
                  Press Translate or Ctrl+Enter after typing a word or sentence.
                </p>
              </div>
            )}

            {!error && !isLoading && result && (
              <div className="space-y-5">
                <div>
                  <p
                    dir={target === 'Rohingya' ? 'rtl' : 'ltr'}
                    lang={target === 'Rohingya' ? 'rhg' : target === 'Bangla' ? 'bn' : 'en'}
                    className={`font-semibold text-[#102A43] leading-relaxed ${
                      target === 'Rohingya'
                        ? 'font-rohingya text-3xl text-[#0F766E] text-right'
                        : target === 'Bangla'
                          ? 'font-bangla text-2xl'
                          : 'text-2xl'
                    }`}
                  >
                    {result.translation}
                  </p>
                  {result.phonetic && (
                    <p className="text-sm text-slate-600 italic mt-2">{result.phonetic}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <p className="text-xs text-slate-500">English</p>
                      {result.english && (
                        <SpeakButton
                          ariaLabel={`Listen to English: ${result.english}`}
                          isPlaying={activeSpeechKey === 'tr-en'}
                          isLoading={loadingSpeechKey === 'tr-en'}
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            onSpeak({ key: 'tr-en', text: result.english, language: 'English' })
                          }
                        />
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#102A43]">{result.english}</p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <p className="text-xs text-slate-500">Bangla</p>
                      {result.bangla && (
                        <SpeakButton
                          ariaLabel={`Listen to Bangla: ${result.bangla}`}
                          isPlaying={activeSpeechKey === 'tr-bn'}
                          isLoading={loadingSpeechKey === 'tr-bn'}
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            onSpeak({ key: 'tr-bn', text: result.bangla, language: 'Bangla' })
                          }
                        />
                      )}
                    </div>
                    <p className="font-bangla text-sm font-medium text-[#102A43]">
                      {result.bangla}
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <p className="text-xs text-slate-500">Rohingya</p>
                      {(result.rohingyaHanifi || result.rohingyaPhonetic) && (
                        <SpeakButton
                          ariaLabel={`Listen to Rohingya: ${result.rohingyaPhonetic || result.rohingyaHanifi}`}
                          isPlaying={activeSpeechKey === 'tr-rh'}
                          isLoading={loadingSpeechKey === 'tr-rh'}
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            onSpeak({
                              key: 'tr-rh',
                              text: result.rohingyaHanifi || result.rohingyaPhonetic,
                              language: 'Rohingya',
                              phonetic: result.rohingyaPhonetic,
                            })
                          }
                        />
                      )}
                    </div>
                    <p
                      dir="rtl"
                      lang="rhg"
                      className="font-rohingya text-base font-medium text-[#0F766E] text-right sm:text-left"
                    >
                      {result.rohingyaHanifi}
                    </p>
                    {result.rohingyaPhonetic && (
                      <p className="text-xs text-slate-500 italic">{result.rohingyaPhonetic}</p>
                    )}
                  </div>
                </div>

                {result.note && (
                  <p className="text-xs text-slate-600 bg-[#F3F7FA] rounded-lg px-3.5 py-2.5 leading-relaxed">
                    {result.note}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <SpeakButton
                    label="Listen"
                    ariaLabel={`Listen to ${target} translation`}
                    isPlaying={activeSpeechKey === 'tr-main'}
                    isLoading={loadingSpeechKey === 'tr-main'}
                    onClick={() =>
                      onSpeak({
                        key: 'tr-main',
                        text: result.translation,
                        language: target,
                        phonetic: target === 'Rohingya' ? result.rohingyaPhonetic || result.phonetic : undefined,
                      })
                    }
                  />

                  <button
                    type="button"
                    onClick={handleSaveEntry}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#102A43] hover:bg-[#1a3d5c] text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="w-4 h-4 text-[#12B8A6]" aria-hidden="true" />
                        <span>Added to Dictionary</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
                        <span>Save to Dictionary</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyTranslation}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#102A43] text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
            Note: Rohingya translations should be reviewed by a fluent speaker for accuracy.
          </p>
        </div>
      </div>

      {/* Recent history */}
      {history.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-sm font-bold text-[#102A43] flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span>Recent translations</span>
            </h2>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear history</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSource(item.source);
                  setTarget(item.target);
                  setInput(item.input);
                  setResult(item.result);
                  setError('');
                }}
                className="w-full px-4 py-3 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F3F7FA] cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 mb-0.5">
                    {item.source} → {item.target}
                  </div>
                  <p className="text-sm font-medium text-[#102A43] truncate">{item.input}</p>
                </div>
                <p
                  dir={item.target === 'Rohingya' ? 'rtl' : 'ltr'}
                  className={`text-sm font-semibold text-[#0F766E] truncate max-w-xs ${
                    item.target === 'Rohingya'
                      ? 'font-rohingya text-lg'
                      : item.target === 'Bangla'
                        ? 'font-bangla'
                        : ''
                  }`}
                >
                  {item.result.translation}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

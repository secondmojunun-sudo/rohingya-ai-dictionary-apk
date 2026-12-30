import { useState } from 'react';
import { Check, Copy, Heart, Pencil, Trash2, X } from 'lucide-react';
import { Language, WordEntry } from '../types';
import { copyText } from '../utils/storage';
import { SpeakButton } from './SpeakButton';

interface WordDetailPanelProps {
  word: WordEntry;
  onToggleFavorite: (id: string) => void;
  onEdit: (word: WordEntry) => void;
  onDelete: (id: string) => void;
  onClose?: () => void;
  isModal?: boolean;
  activeSpeechKey: string | null;
  loadingSpeechKey: string | null;
  onSpeak: (opts: { key: string; text: string; language: Language; phonetic?: string }) => void;
}

export function WordDetailPanel({
  word,
  onToggleFavorite,
  onEdit,
  onDelete,
  onClose,
  isModal = false,
  activeSpeechKey,
  loadingSpeechKey,
  onSpeak,
}: WordDetailPanelProps) {
  const [copiedField, setCopiedField] = useState<'all' | 'hanifi' | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const enKey = `detail-${word.id}-en`;
  const bnKey = `detail-${word.id}-bn`;
  const rhKey = `detail-${word.id}-rh`;
  const exEnKey = `detail-${word.id}-ex-en`;
  const exBnKey = `detail-${word.id}-ex-bn`;
  const exRhKey = `detail-${word.id}-ex-rh`;

  async function handleCopy(field: 'all' | 'hanifi') {
    const content =
      field === 'hanifi'
        ? word.rohingya
        : [
            word.english ? `English: ${word.english}` : '',
            word.bangla ? `বাংলা: ${word.bangla}` : '',
            word.rohingya ? `Rohingya: ${word.rohingya}` : '',
            word.phonetic ? `Pronunciation: ${word.phonetic}` : '',
          ]
            .filter(Boolean)
            .join('\n');

    const ok = await copyText(content);
    if (ok) {
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    }
  }

  return (
    <div
      className={`bg-white ${
        isModal
          ? 'rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[88vh] overflow-y-auto'
          : 'rounded-xl border border-slate-200'
      }`}
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
              <span>{word.category}</span>
              {word.partOfSpeech && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{word.partOfSpeech}</span>
                </>
              )}
              {word.source && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {word.source === 'ai'
                      ? 'Saved from AI Translate'
                      : word.source === 'starter'
                        ? 'Starter entry'
                        : 'Added by you'}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold text-[#102A43] tracking-tight break-words">
                {word.english || 'Untitled'}
              </h2>
              {word.english && (
                <SpeakButton
                  ariaLabel={`Listen to English word ${word.english}`}
                  isPlaying={activeSpeechKey === enKey}
                  isLoading={loadingSpeechKey === enKey}
                  size="sm"
                  onClick={() =>
                    onSpeak({ key: enKey, text: word.english, language: 'English' })
                  }
                />
              )}
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close word details"
              className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#102A43] cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          <div className="py-4">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-xs font-medium text-slate-500">Bangla · বাংলা</p>
              {word.bangla && (
                <SpeakButton
                  label="Listen"
                  ariaLabel={`Listen to Bangla meaning ${word.bangla}`}
                  isPlaying={activeSpeechKey === bnKey}
                  isLoading={loadingSpeechKey === bnKey}
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    onSpeak({ key: bnKey, text: word.bangla, language: 'Bangla' })
                  }
                />
              )}
            </div>
            <p className="font-bangla text-2xl font-medium text-[#102A43]">
              {word.bangla || 'বাংলা অর্থ যোগ করা হয়নি'}
            </p>
          </div>

          <div className="py-4">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-xs font-medium text-slate-500">Rohingya · Hanifi script</p>
              <div className="flex items-center gap-2">
                {(word.rohingya || word.phonetic) && (
                  <SpeakButton
                    label="Listen"
                    ariaLabel={`Listen to Rohingya pronunciation ${word.phonetic || word.rohingya}`}
                    isPlaying={activeSpeechKey === rhKey}
                    isLoading={loadingSpeechKey === rhKey}
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onSpeak({
                        key: rhKey,
                        text: word.rohingya || word.phonetic || '',
                        language: 'Rohingya',
                        phonetic: word.phonetic,
                      })
                    }
                  />
                )}
                {word.rohingya && (
                  <button
                    type="button"
                    onClick={() => handleCopy('hanifi')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#102A43] cursor-pointer transition-colors px-1.5 py-1"
                  >
                    {copiedField === 'hanifi' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
            {word.rohingya ? (
              <p
                dir="rtl"
                lang="rhg"
                className="font-rohingya text-3xl font-medium text-[#0F766E] text-right mt-1"
              >
                {word.rohingya}
              </p>
            ) : (
              <p className="text-sm text-slate-400">Not added yet — click Edit to fill in.</p>
            )}
            {word.phonetic && (
              <p className="text-sm text-slate-600 mt-2">
                <span className="text-slate-400">Pronunciation: </span>
                <span className="italic font-medium text-[#102A43]">{word.phonetic}</span>
              </p>
            )}
          </div>

          {(word.exampleEn || word.exampleBn || word.exampleRh) && (
            <div className="py-4 space-y-2.5">
              <p className="text-xs font-medium text-slate-500">Example sentence</p>
              {word.exampleEn && (
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-[#102A43] leading-relaxed">{word.exampleEn}</p>
                  <SpeakButton
                    ariaLabel="Listen to English example sentence"
                    isPlaying={activeSpeechKey === exEnKey}
                    isLoading={loadingSpeechKey === exEnKey}
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onSpeak({ key: exEnKey, text: word.exampleEn!, language: 'English' })
                    }
                  />
                </div>
              )}
              {word.exampleBn && (
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bangla text-sm text-slate-700 leading-relaxed">
                    {word.exampleBn}
                  </p>
                  <SpeakButton
                    ariaLabel="Listen to Bangla example sentence"
                    isPlaying={activeSpeechKey === exBnKey}
                    isLoading={loadingSpeechKey === exBnKey}
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onSpeak({ key: exBnKey, text: word.exampleBn!, language: 'Bangla' })
                    }
                  />
                </div>
              )}
              {word.exampleRh && (
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-[#0F766E] italic leading-relaxed">{word.exampleRh}</p>
                  <SpeakButton
                    ariaLabel="Listen to Rohingya example sentence"
                    isPlaying={activeSpeechKey === exRhKey}
                    isLoading={loadingSpeechKey === exRhKey}
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onSpeak({
                        key: exRhKey,
                        text: word.exampleRh!,
                        language: 'Rohingya',
                        phonetic: word.exampleRh,
                      })
                    }
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(word.id)}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              word.favorite
                ? 'bg-[#E6F7F5] text-[#0F766E] hover:bg-[#d2f1ec]'
                : 'bg-[#102A43] text-white hover:bg-[#1a3d5c]'
            }`}
          >
            <Heart
              className="w-4 h-4"
              fill={word.favorite ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span>{word.favorite ? 'Saved' : 'Save Word'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopy('all')}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#102A43] text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
          >
            {copiedField === 'all' ? (
              <>
                <Check className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy All</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onEdit(word)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#102A43] text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
            <span>Edit</span>
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer transition-colors py-1"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete entry</span>
            </button>
          ) : (
            <div className="flex items-center gap-3 text-xs">
              <span className="text-red-700 font-medium">Remove this word?</span>
              <button
                type="button"
                onClick={() => {
                  onDelete(word.id);
                  setConfirmingDelete(false);
                }}
                className="font-semibold text-red-700 hover:underline cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="font-medium text-slate-600 hover:text-[#102A43] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
          Note: Rohingya spellings and examples should be reviewed by a fluent speaker for local
          accuracy.
        </p>
      </div>
    </div>
  );
}

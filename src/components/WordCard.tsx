import { Heart } from 'lucide-react';
import { Language, WordEntry } from '../types';
import { SpeakButton } from './SpeakButton';

interface WordCardProps {
  word: WordEntry;
  isSelected: boolean;
  onSelect: (word: WordEntry) => void;
  onToggleFavorite: (id: string) => void;
  activeSpeechKey: string | null;
  loadingSpeechKey: string | null;
  onSpeak: (opts: { key: string; text: string; language: Language; phonetic?: string }) => void;
}

export function WordCard({
  word,
  isSelected,
  onSelect,
  onToggleFavorite,
  activeSpeechKey,
  loadingSpeechKey,
  onSpeak,
}: WordCardProps) {
  const speechKey = `card-${word.id}-en`;

  return (
    <article
      className={`group relative rounded-xl bg-white transition-all duration-150 ${
        isSelected
          ? 'ring-2 ring-[#0F766E] shadow-sm'
          : 'border border-slate-200/90 hover:border-[#12B8A6]/60'
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(word)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(word);
          }
        }}
        className="w-full text-left p-4 pr-14 rounded-xl cursor-pointer block focus-visible:outline-2 focus-visible:outline-[#12B8A6]"
      >
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
          <span>{word.category}</span>
          {word.partOfSpeech && (
            <>
              <span aria-hidden="true">·</span>
              <span>{word.partOfSpeech}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <h3 className="text-lg font-bold text-[#102A43] tracking-tight leading-snug">
            {word.english || 'Untitled'}
          </h3>
          {word.english && (
            <SpeakButton
              ariaLabel={`Listen to ${word.english}`}
              isPlaying={activeSpeechKey === speechKey}
              isLoading={loadingSpeechKey === speechKey}
              size="sm"
              variant="ghost"
              onClick={() =>
                onSpeak({ key: speechKey, text: word.english, language: 'English' })
              }
            />
          )}
        </div>

        <p className="font-bangla text-base text-slate-700 mt-1 leading-relaxed">
          {word.bangla || 'বাংলা অর্থ যোগ করা হয়নি'}
        </p>

        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-baseline justify-between gap-3">
          {word.rohingya ? (
            <span
              dir="rtl"
              lang="rhg"
              className="font-rohingya text-xl font-medium text-[#0F766E] leading-snug"
            >
              {word.rohingya}
            </span>
          ) : (
            <span className="text-xs text-slate-400">Hanifi script not added</span>
          )}
          {word.phonetic && (
            <span className="text-xs text-slate-500 italic shrink-0">{word.phonetic}</span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(word.id);
        }}
        aria-label={word.favorite ? `Remove ${word.english} from saved` : `Save ${word.english}`}
        aria-pressed={word.favorite}
        className={`absolute top-2.5 right-2.5 min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
          word.favorite
            ? 'text-[#0F766E] bg-[#E6F7F5]/70 hover:bg-[#E6F7F5]'
            : 'text-slate-400 hover:text-[#102A43] hover:bg-slate-100'
        }`}
      >
        <Heart
          className="w-5 h-5"
          fill={word.favorite ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      </button>
    </article>
  );
}

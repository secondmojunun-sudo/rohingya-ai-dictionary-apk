import { Loader2, Square, Volume2 } from 'lucide-react';

interface SpeakButtonProps {
  label?: string;
  ariaLabel: string;
  isPlaying: boolean;
  isLoading: boolean;
  onClick: () => void;
  size?: 'sm' | 'md';
  variant?: 'ghost' | 'subtle';
}

export function SpeakButton({
  label,
  ariaLabel,
  isPlaying,
  isLoading,
  onClick,
  size = 'md',
  variant = 'subtle',
}: SpeakButtonProps) {
  const sizeClass =
    size === 'sm'
      ? label
        ? 'min-h-[36px] px-2.5 py-1.5 text-xs gap-1.5'
        : 'min-w-[36px] min-h-[36px] p-1.5'
      : label
        ? 'min-h-[42px] px-3.5 py-2 text-sm gap-1.5'
        : 'min-w-[44px] min-h-[44px] p-2';

  const colorClass = isPlaying
    ? 'bg-[#0F766E] text-white hover:bg-[#0d625b]'
    : variant === 'ghost'
      ? 'text-slate-500 hover:text-[#0F766E] hover:bg-[#E6F7F5]/80'
      : 'bg-[#E6F7F5] text-[#0F766E] hover:bg-[#d2f1ec]';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={isPlaying ? `Stop ${ariaLabel.toLowerCase()}` : ariaLabel}
      aria-pressed={isPlaying}
      title={isPlaying ? 'Stop audio' : ariaLabel}
      className={`inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${sizeClass} ${colorClass}`}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : isPlaying ? (
        <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
      ) : (
        <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      {label && <span>{isLoading ? 'Loading...' : isPlaying ? 'Stop' : label}</span>}
    </button>
  );
}

import { Plus } from 'lucide-react';
import { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onAddWord: () => void;
  savedCount: number;
}

export function Header({ activeTab, onSelectTab, onAddWord, savedCount }: HeaderProps) {
  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'dictionary', label: 'Dictionary' },
    { id: 'translate', label: 'AI Translate' },
    { id: 'saved', label: `Saved (${savedCount})` },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#102A43] text-white border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('dictionary')}
          className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-[#12B8A6] transition-colors"
        >
          Rohingya AI
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive ? 'text-white' : 'text-[#B9D8E8] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#12B8A6]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onAddWord}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#12B8A6] hover:bg-[#0ea594] text-[#0B1F33] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add Word</span>
          </button>
        </div>
      </div>
    </header>
  );
}

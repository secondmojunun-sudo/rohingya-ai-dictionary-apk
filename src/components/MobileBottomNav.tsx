import { BookOpen, Heart, Languages } from 'lucide-react';
import { ActiveTab } from '../types';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  savedCount: number;
}

export function MobileBottomNav({ activeTab, onSelectTab, savedCount }: MobileBottomNavProps) {
  const items: { id: ActiveTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'dictionary', label: 'Dictionary', icon: BookOpen },
    { id: 'translate', label: 'AI Translate', icon: Languages },
    { id: 'saved', label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved', icon: Heart },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
    >
      <div className="grid grid-cols-3 h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors ${
                isActive ? 'text-[#0F766E]' : 'text-slate-500 hover:text-[#102A43]'
              }`}
            >
              <Icon
                className="w-5 h-5"
                strokeWidth={isActive ? 2.4 : 1.8}
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

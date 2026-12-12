import { memo } from 'react';
import {
  CalendarDays,
  Home,
  Menu,
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';

export type TaMainTab =
  | 'home'
  | 'schedule'
  | 'sections'
  | 'students'
  | 'assignments'
  | 'gradebook'
  | 'materials'
  | 'more'
  | 'messages'
  | 'office-hours'
  | 'map'
  | 'cafeteria';

interface TaBottomNavProps {
  activeTab: TaMainTab;
  onSelectTab: (tab: TaMainTab) => void;
  moreBadgeCount?: number;
}

export const TaBottomNav = memo(function TaBottomNav({
  activeTab,
  onSelectTab,
  moreBadgeCount = 0,
}: TaBottomNavProps) {
  const { isDark } = useTheme();

  const isHighlighted = (slot: 'home' | 'schedule' | 'more') => {
    if (slot === 'home') {
      return (
        activeTab === 'home' ||
        activeTab === 'sections' ||
        activeTab === 'students' ||
        activeTab === 'assignments'
      );
    }
    if (slot === 'schedule') return activeTab === 'schedule';
    return (
      activeTab === 'more' ||
      activeTab === 'gradebook' ||
      activeTab === 'materials' ||
      activeTab === 'messages' ||
      activeTab === 'office-hours' ||
      activeTab === 'map' ||
      activeTab === 'cafeteria'
    );
  };

  const navBg = isDark ? 'rgba(15, 19, 44, 0.96)' : 'var(--nav-bg)';
  const activeColor = isDark ? '#F2C94C' : '#332052';
  const inactiveColor = isDark ? '#9BA4C8' : '#525066';

  const items: Array<{
    key: 'home' | 'schedule' | 'more';
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'schedule', label: 'Schedule', icon: CalendarDays },
    { key: 'more', label: 'More', icon: Menu, badge: moreBadgeCount },
  ];

  return (
    <nav
      aria-label="Teaching Assistant navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 px-4 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+10px)] backdrop-blur-md"
      style={{
        backgroundColor: navBg,
        borderTop: isDark
          ? '1px solid rgba(242, 201, 76, 0.16)'
          : '1px solid var(--border-color)',
        boxShadow: isDark
          ? '0 -8px 24px rgba(5, 8, 22, 0.55)'
          : 'var(--nav-shadow)',
      }}
    >
      <div className="grid grid-cols-3 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isHighlighted(item.key);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2C94C] rounded-xl"
              style={{ color: active ? activeColor : inactiveColor }}
            >
              <div className="relative">
                <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.75} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#D97706] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10.5px] font-sans font-semibold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});

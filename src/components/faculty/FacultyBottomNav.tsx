import { memo } from 'react';
import {
  CalendarDays,
  FileSpreadsheet,
  LayoutDashboard,
  Mail,
} from 'lucide-react';

export type FacultyTab = 'overview' | 'sessions' | 'grades' | 'messages';

interface FacultyBottomNavProps {
  activeTab: FacultyTab;
  onSelectTab: (tab: FacultyTab) => void;
  role: 'Doctor' | 'Teaching Assistant';
  pendingSubmissionsCount?: number;
}

export const FacultyBottomNav = memo(function FacultyBottomNav({
  activeTab,
  onSelectTab,
  role,
  pendingSubmissionsCount = 0,
}: FacultyBottomNavProps) {
  const items: { id: FacultyTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'sessions', label: role === 'Doctor' ? 'Lectures' : 'Sections', icon: CalendarDays },
    {
      id: 'grades',
      label: role === 'Doctor' ? 'Grades' : 'Grading',
      icon: FileSpreadsheet,
      badge: pendingSubmissionsCount > 0 ? pendingSubmissionsCount : undefined,
    },
    { id: 'messages', label: 'Gmail', icon: Mail },
  ];

  return (
    <nav
      aria-label="Faculty portal navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 px-2.5 pt-2 pb-[calc(env(safe-area-inset-bottom)+10px)]"
      style={{
        backgroundColor: 'var(--nav-bg)',
        boxShadow: 'var(--nav-shadow)',
        borderTop: '1px solid var(--border-color)',
      }}
    >
      <div className="grid grid-cols-4 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="relative flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-[14px] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8]"
              style={{
                backgroundColor: isActive ? 'var(--nav-active-bg)' : 'transparent',
                color: isActive ? 'var(--nav-active-text)' : 'var(--nav-inactive-text)',
              }}
            >
              <div className="relative">
                <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.1 : 1.75} />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D97706] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10.5px] font-sans font-semibold leading-none tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
